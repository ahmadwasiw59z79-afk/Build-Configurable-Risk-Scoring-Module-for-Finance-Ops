# Architecture

The G495 module is a single-page, client-only React app. There is no backend. Everything the reviewer sees is computed in the browser from two kinds of versioned JSON configuration and the values typed into the form.

```mermaid
flowchart LR
  A["Profile form<br/>or synthetic fixture<br/>(ApplicantSource)"] --> B["Input validator<br/>src/validation/inputValidator.ts"]
  R["Rule-set JSON<br/>config/rulesets/*.json"] --> C["Rule validator<br/>structural (Ajv, precompiled)<br/>+ semantic"]
  B -- "ValidatedApplicantInput" --> D["Scoring engine<br/>src/domain/scorer.ts (pure)"]
  C -- "ValidatedRuleSet" --> D
  D --> E["ScoreResult<br/>contributions · band · flag<br/>version · timestamp · id"]
  E --> F["Review surface<br/>src/ui"]
  E --> G["Allowlisted export<br/>JSON / CSV"]
  B -. "issues" .-> F
  C -. "diagnostics (fail closed)" .-> F
```

## Modules and boundaries

| Module                       | Responsibility                                                                                                                                                                                    | May depend on                 | Must not                                                                                                                                                                                                      |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config/`                    | Applicant input schema, rule-set JSON Schema, rule sets, app default version. Policy lives here, not in code.                                                                                     | —                             | —                                                                                                                                                                                                             |
| `src/domain/`                | **Pure** scoring: operators, condition text, bands, high-risk flag, `evaluate()`.                                                                                                                 | `src/domain` only             | Import React or UI; use `Date`, `Math.random`, `crypto`, `fetch`, `console`, `window`, `document`, storage. **Lint-enforced** (`no-restricted-imports`, `no-restricted-globals`, `no-restricted-properties`). |
| `src/validation/`            | `inputValidator` (strict parsing, field issues), `configValidator` (structural + semantic, fail closed), the generated Ajv validator, the applicant schema loader.                                | `src/domain` types, `config/` | Coerce silently; echo rejected values in messages.                                                                                                                                                            |
| `src/adapters/`              | Integration boundary. `ApplicantSource` interface, `fixtureAdapter` (synthetic data), `ApiApplicantSource` stub (`NotConfiguredError`), `rulesetLoader` (discovers and validates rule-set files). | validation, domain            | Fall back to another rule-set version.                                                                                                                                                                        |
| `src/export/`                | `allowlist.ts` (single source of truth), `toJson`, `toCsv` (RFC 4180 + CSV-injection protection), `download.ts` (injectable).                                                                     | domain types                  | Copy whole objects; exports are built by **picking** allowlisted keys.                                                                                                                                        |
| `src/state/reviewMachine.ts` | Explicit, pure review state machine.                                                                                                                                                              | domain/validation types       | Perform side effects.                                                                                                                                                                                         |
| `src/lib/`                   | `logger.ts` (the only `console` user; typed events carry codes and ids only) and `clock.ts` (injectable clock and UUID source).                                                                   | —                             | Log values.                                                                                                                                                                                                   |
| `src/ui/`                    | React components, design tokens and styles.                                                                                                                                                       | everything above              | Use `dangerouslySetInnerHTML` (lint + test), storage, or put data in URLs.                                                                                                                                    |
| `scripts/`                   | `validate-config.ts` CLI, `generate-schema-validator.ts`, `screenshots.ts`.                                                                                                                       | validation                    | —                                                                                                                                                                                                             |

### Why the structural validator is precompiled

Ajv normally compiles JSON Schemas at runtime with `new Function`. The production build ships a strict Content-Security-Policy (`default-src 'self'; script-src 'self'`, no `'unsafe-eval'`), and the project bans `eval`/`new Function`. So `npm run generate:validator` compiles `config/ruleset.schema.json` ahead of time into `src/validation/generated/rulesetStructural.js`. `tests/schema/generatedValidator.test.ts` fails if that file drifts from the schema.

### Type-level guarantees

`evaluate()` accepts only the branded types `ValidatedApplicantInput` and `ValidatedRuleSet`. The only code that produces them is `validateApplicantInput()` and `validateRuleSet()`. Unvalidated data cannot reach the scorer without an explicit cast, which code review would catch.

## Result contract

```ts
evaluate(input: ValidatedApplicantInput, ruleSet: ValidatedRuleSet,
         ctx: { evaluationId: string; now: () => Date }): ScoreResult

ScoreResult = {
  evaluationId, score, scoreRange: { min, max }, direction,
  riskBand: { id, label, meaning },
  highRisk, highRiskReasons: ({ type: 'score_threshold', threshold } | { type: 'trigger_rule', ruleId })[],
  contributions: {
    ruleId, ruleName, field, condition, status: 'matched' | 'not_matched' | 'unavailable',
    weightConfigured, weightApplied, explanation
  }[],                       // no raw applicant values
  ruleSetVersion, ruleSetStatus, inputSchemaVersion,
  evaluatedAt                // ISO 8601 UTC
}
```

- Enabled rules are evaluated in configuration order. Disabled rules are skipped and not listed.
- `score = Σ weightApplied` (integers). The validator guarantees enabled weights ≤ `max − min`, so there is no clamping. The scorer still asserts `min ≤ score ≤ max` and throws `ScoringInvariantError` otherwise; the UI then shows a safe error and no score.
- Bands are lower-inclusive. The high-risk flag is computed separately from the band.
- Identical input, rule set, clock and id give a deep-equal result (unit and property tests).

## Review state machine

```mermaid
stateDiagram-v2
  [*] --> empty
  empty --> editing: edit / load valid sample
  empty --> invalid: load invalid sample
  editing --> empty: all fields cleared / Clear
  editing --> evaluating: Evaluate (all required present)
  invalid --> editing: edit a field
  evaluating --> complete: scored (current token)
  evaluating --> invalid: input rejected
  evaluating --> configError: scoring invariant failed
  evaluating --> editing: edit (token discarded)
  complete --> editing: edit / version change (result STALE)
  complete --> evaluating: re-evaluate
  complete --> exportError: download throws
  exportError --> complete: retry succeeds
  exportError --> editing: edit (STALE)
  editing --> configError: invalid rule set selected
  complete --> configError: invalid rule set selected (result cleared)
  configError --> editing: valid rule set selected
  configError --> empty: valid rule set selected, no values
```

| State         | Evaluate                                                                | Export                             |
| ------------- | ----------------------------------------------------------------------- | ---------------------------------- |
| `empty`       | disabled until every required field has a value                         | disabled                           |
| `editing`     | enabled (when required fields present)                                  | disabled while the result is stale |
| `invalid`     | blocked until a field is edited                                         | disabled                           |
| `evaluating`  | disabled (no double submit; request token discards out-of-date results) | disabled                           |
| `configError` | disabled                                                                | disabled                           |
| `complete`    | enabled                                                                 | enabled                            |
| `exportError` | enabled                                                                 | enabled (Retry)                    |

Implementation: `src/state/reviewMachine.ts`; tests: `tests/unit/reviewMachine.test.ts`.

## Security and privacy controls

- **CSP** (production build): `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'`. Fonts are self-hosted. No third-party scripts.
- **No persistence.** No `localStorage`, `sessionStorage`, IndexedDB or cookies (lint + source scan).
- **No data in URLs.** The form never submits (handler calls `preventDefault`, and CSP `form-action 'none'`). The only query parameter the app reads is `?demo=config-error`.
- **Logging.** `logger.diag({ category, code, ruleId?, field?, ruleSetVersion? })` only; a sanitizer drops anything that does not look like an identifier. In production builds nothing is written to the console.
- **Rendering.** All rule text renders as React text nodes. `dangerouslySetInnerHTML` is banned by lint and a source-scan test.
- **Production build** has sourcemaps off.
