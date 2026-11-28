# Build-Configurable-Risk-Scoring-Module-for-Finance-Ops

Built a credit-risk review prototype with editable scoring weights, applicant inputs, a transparent factor-by-factor score, high-risk flags, and JSON export. It frames results as decision support, not an approval or rejection, and notes that the rules are not a validated predictive model.

---

## G495 · Configurable Finance Risk Scoring Module

> **Decision support, not a credit decision.** This prototype helps a finance-operations reviewer see _why_ a synthetic profile draws attention. It never approves, declines or rates anyone's eligibility, and it has no control that does. It is **not a validated predictive model**. Every rule, threshold and weight is **illustrative** and pending mentor approval.

A reviewer loads (or types) a **synthetic** applicant profile. The app applies a **validated, versioned JSON rule set** and shows:

- a **reproducible score** (0–100, higher = more review attention),
- **factor-level explanations** that add up exactly to the score,
- a **score composition scale** showing each matched factor as a segment on the 0–100 axis, with band edges and the flag threshold,
- a **review-priority band** and a separate **high-risk human-review flag** with its reasons,
- the **rule-set version**, the **evaluation timestamp** (UTC) and a random evaluation id,
- an **allowlisted JSON or CSV export** with no applicant values in it,
- _(stretch, FR-13)_ a side-by-side **comparison** of the same profile under another rule-set version, rule by rule.

![Review surface with FX-04 evaluated: score 65, Elevated review priority, flagged for human review](docs/screenshots/flagged-fx04.png)

More screenshots: [empty](docs/screenshots/empty.png) · [stale result](docs/screenshots/stale.png) · [invalid input](docs/screenshots/invalid-fx08.png) · [configuration error](docs/screenshots/config-error.png) · [mobile](docs/screenshots/mobile-fx05.png) · [version comparison](docs/screenshots/compare-fx07.png)

### Live demo

**https://ahmadwasiw59z79-afk.github.io/Build-Configurable-Risk-Scoring-Module-for-Finance-Ops/**

Synthetic data only; nothing you type leaves the browser. Every push to `main` re-deploys it through `.github/workflows/deploy-pages.yml`, which runs the typecheck, rule-set validation and unit tests first and deploys nothing if any fail. Add `?demo=config-error` to the link to see a rule set fail closed.

### Quick start

Requires Node ≥ 22.12 (see `.nvmrc`).

```bash
npm ci
npm run dev            # http://localhost:5173
```

Try: **Load synthetic sample → FX-04 → Load sample → Evaluate**, then **Export JSON**. Switch the rule-set version to 1.1.0 with FX-07 loaded to see a tuning change. Open `http://localhost:5173/?demo=config-error` to see a rule set fail closed.

### Verify everything

```bash
npm ci && npm run verify
```

`verify` runs, in order: `typecheck` → `lint` → `validate:config` → `test` (Vitest with coverage) → `build` → `test:e2e` (Playwright, Chromium + WebKit, against the production build) → `npm audit --omit=dev`. `test:e2e` installs the Playwright browsers it needs on first run. On a bare Linux machine, Playwright may also need system libraries: `npx playwright install-deps`.

| Script                              | What it does                                                                                    |
| ----------------------------------- | ----------------------------------------------------------------------------------------------- |
| `npm run dev` / `build` / `preview` | Vite dev server / production build / serve the build on :4173                                   |
| `npm run typecheck` / `lint`        | TypeScript strict + `noUncheckedIndexedAccess`; ESLint incl. domain boundaries and privacy bans |
| `npm test`                          | Unit, schema, fixture, property, integration and privacy tests with coverage                    |
| `npm run test:e2e`                  | Playwright journeys 1–11, axe scans, runtime privacy monitor                                    |
| `npm run validate:config [files…]`  | Validates rule-set files; exits non-zero on any error                                           |
| `npm run generate:validator`        | Re-compiles `config/ruleset.schema.json` into the CSP-safe standalone validator                 |
| `npm run perf`                      | 10,000-evaluation sample timing (see `docs/LIMITATIONS.md`)                                     |
| `npm run screenshots`               | Re-captures `docs/screenshots/` (needs `npm run preview` running)                               |

### Architecture

```mermaid
flowchart LR
  P["Profile form / synthetic fixture"] --> I["Input validator"]
  R["Rule-set JSON (versioned)"] --> V["Rule validator<br/>structural + semantic"]
  I -- "validated input" --> S["Scoring engine (pure)"]
  V -- "validated rule set" --> S
  S --> E["Explanation + band + flag<br/>+ version + timestamp"]
  E --> X["CSV / JSON export (allowlist)"]
  V -. "invalid → configuration error, no score" .-> E
```

- `src/domain/` is pure and deterministic (lint-enforced: no React, DOM, clock, randomness, network or console).
- `src/validation/` fails closed: invalid input or configuration never produces a score, never a partial one, and never falls back to another version.
- `src/state/reviewMachine.ts` is an explicit state machine: `empty`, `editing`, `invalid`, `evaluating`, `configError`, `complete`, `exportError`.
- No backend. A fixture adapter sits behind the `ApplicantSource` interface; `ApiApplicantSource` is a documented stub.

Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

### Configuration overview

| File                                 | Purpose                                                                             |
| ------------------------------------ | ----------------------------------------------------------------------------------- |
| `config/applicant-schema.v1.json`    | The only input fields collected (7, no identifiers). The form is generated from it. |
| `config/ruleset.schema.json`         | JSON Schema (draft 2020-12) for rule-set files.                                     |
| `config/rulesets/ruleset-1.0.0.json` | Illustrative baseline: 9 rules, enabled weights sum to exactly 100.                 |
| `config/rulesets/ruleset-1.1.0.json` | Illustrative tuning: `R-UTIL-HIGH` ≥ 75 → ≥ 70 (AC-03).                             |
| `config/rulesets/CHANGELOG.md`       | What changed in each version, why, and which fixtures move.                         |
| `config/app-config.json`             | `defaultRuleSetVersion` the app opens with (currently 1.0.0).                       |

Scoring: `score = Σ weights of matched enabled rules`, 0–100, no clamping (the validator rejects rule sets whose enabled weights exceed 100). Bands are lower-inclusive: Low 0–29, Moderate 30–59, Elevated 60–100. The flag is raised when score ≥ 70 or `R-DELINQ-SEVERE` matches. `between` is min-inclusive, max-exclusive. A missing optional field shows "Data not provided" and contributes 0.

To change rules without touching code, follow [docs/TUNING.md](docs/TUNING.md). Every default awaiting approval is listed in [docs/DECISIONS.md](docs/DECISIONS.md).

### Synthetic fixtures and expected results

Defaults unless changed: income 900000, DTI 25, utilization 45, tenure 36, delinquencies 0, salaried, credit history 84. All values are invented.

| Fixture                | Changes                                                                    | 1.0.0                                      | 1.1.0             | Shows                                         |
| ---------------------- | -------------------------------------------------------------------------- | ------------------------------------------ | ----------------- | --------------------------------------------- |
| FX-01 Typical          | DTI 32                                                                     | 10 · Low · no flag                         | same              | normal journey                                |
| FX-02a Below threshold | DTI 39.99, util 74.99                                                      | 10 · Low                                   | **25 · Low**      | ≥ rules do not match just below               |
| FX-02b At threshold    | DTI 40, util 75                                                            | 35 · Moderate                              | same              | ≥ matches at threshold; `between` excludes 40 |
| FX-02c Above threshold | DTI 40.01, util 75.01                                                      | 35 · Moderate                              | same              |                                               |
| FX-03 Band edge        | DTI 40, tenure 6                                                           | 30 · Moderate                              | same              | band lower bound is inclusive                 |
| FX-04 Flag via trigger | income 600000, DTI 45, util 85, tenure 8, delinq 4, history 60             | 65 · Elevated · **flag** (R-DELINQ-SEVERE) | same              | flag below the score threshold                |
| FX-05 Flag via score   | income 200000, DTI 45, util 90, tenure 3, delinq 1, unemployed, history 12 | 80 · Elevated · **flag** (score ≥ 70)      | same              | flag from score alone                         |
| FX-06 Missing optional | FX-01 without credit history                                               | 10 · Low                                   | same              | `R-HISTORY-THIN` = Data not provided          |
| FX-07 Tuning           | DTI 40, util 72                                                            | 20 · Low                                   | **35 · Moderate** | AC-03                                         |
| FX-08 Invalid          | DTI 140, tenure −2, no employment type                                     | blocked (3 issues)                         | blocked           | fail closed on input                          |

Invalid rule-set fixtures live in `fixtures/invalid-configs/` (10 files, each with its expected diagnostic code in `expected-codes.json`).

### Test results

Latest `npm run verify` from a fresh clone (`git clone … && npm ci && npm run verify`, 2026-11-28, Node v26.13.0, macOS on Apple M3). Exit code 0.

| Stage                                    | Result                                                                                                                                 |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| typecheck, lint                          | pass (0 warnings)                                                                                                                      |
| validate:config                          | 2/2 rule-set files valid                                                                                                               |
| Vitest                                   | **302 tests in 18 files, all passing**                                                                                                 |
| Coverage `src/domain` + `src/validation` | **100% lines** (78/78 and 191/191; threshold 95%)                                                                                      |
| Coverage all of `src/`                   | 95.2% lines                                                                                                                            |
| Playwright                               | **33 passed, 1 skipped** (11d keyboard journey runs in Chromium only) across Chromium + WebKit                                         |
| axe                                      | 0 serious/critical violations in empty, editing, stale, invalid, complete, flagged, confirm-clear, configError, exportError and mobile |
| `npm audit --omit=dev`                   | 0 vulnerabilities                                                                                                                      |

Earlier run on Linux (Node 22.23.5) passed the same suite before the score composition scale was added.

Requirement-to-test mapping: [docs/TRACEABILITY.md](docs/TRACEABILITY.md).

### Scope and non-goals

In scope: one review surface; version comparison (FR-13); schema-driven input; versioned, validated rule sets; deterministic scoring with explanations; band; human-review flag; allowlisted export; accessibility (WCAG 2.2 AA target); privacy by design.

Not in scope: credit decisions of any kind; predictive modelling; real applicant data; persistence or history; a backend or API integration; authentication; rule editing in the UI (rules change through reviewed JSON files).

### Privacy and security

No analytics, telemetry or third-party scripts; fonts are self-hosted. No browser storage. No applicant data in URLs, logs or the console. Exports are built by picking allowlisted keys. CSV cells are protected against formula injection. The production build ships a strict Content-Security-Policy and no sourcemaps. These rules are enforced by lint, static source scans and a runtime monitor in every E2E test.

### Limitations

Illustrative rules only; no predictive validity, fairness or causal claims; synthetic data only; no persistence; no API; client-side only. See [docs/LIMITATIONS.md](docs/LIMITATIONS.md), including the performance sample.

### PRD

The G495 PRD is not in this repository. The FR/AC references in [docs/TRACEABILITY.md](docs/TRACEABILITY.md) follow the build prompt. Add the PRD link here when it is shared.

### License

MIT — see [LICENSE](LICENSE).
