# Tuning the rules without touching code

This guide is for a mentor or policy owner. You change scoring behaviour by adding a new **rule-set file**. You never edit TypeScript. Every value is illustrative until you sign it off.

> Ground rule: never edit a released rule-set file in place. Old exports name the version they were scored with, so `1.0.0` must always mean the same rules. Make a new version instead.

## 1. Copy the latest version

```bash
cp config/rulesets/ruleset-1.1.0.json config/rulesets/ruleset-1.2.0.json
```

The file name and the `ruleSetVersion` inside it must match (`ruleset-1.2.0.json` ↔ `"1.2.0"`). The validator reports `FILE_NAME_VERSION_MISMATCH` if they differ.

## 2. Edit the new file

Open `config/rulesets/ruleset-1.2.0.json` and change what you need:

| You want to…       | Edit                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------- |
| Change the version | `"ruleSetVersion": "1.2.0"` (required; semantic version)                                    |
| Move a threshold   | the rule's `value`, e.g. `"value": 65`                                                      |
| Re-weight a factor | the rule's `weight` (a non-negative whole number)                                           |
| Switch a rule off  | `"enabled": false` (it stays visible in the rules panel, marked disabled)                   |
| Add a rule         | append `{ "id", "name", "field", "operator", "value", "weight", "explanation", "enabled" }` |
| Change band edges  | `riskBands[].min` (ascending; the first must equal `score.min`)                             |
| Change the flag    | `highRisk.scoreAtOrAbove`, `highRisk.triggerRuleIds`                                        |
| Record sign-off    | `"status": "signed_off"`, `"approvedBy": "<name>"`, `"approvedOn": "YYYY-MM-DD"`            |

Rules you must respect (the validator enforces every one):

- `field` must be one of the input schema fields: `annualIncome`, `debtToIncomeRatio`, `creditUtilization`, `monthsAtCurrentEmployer`, `delinquenciesLast24Months`, `employmentType`, `creditHistoryMonths`.
- `operator` must be one of `lt`, `lte`, `gt`, `gte`, `eq`, `between`, `in`.
  - Numeric operators only on numeric fields; `in` (and `eq` with text) only on `employmentType`.
  - `between` takes `{ "min": a, "max": b }` with `a < b`, and matches **a ≤ x < b**.
  - Values must lie inside the field's allowed range; option values must be real options.
- Weights are whole numbers ≥ 0, and the **enabled** weights must add up to **at most 100** (`max − min`). That is what keeps every score inside 0–100 with no clamping, so the factor table always adds up.
- Every rule needs a non-empty `name` and `explanation`. Unique `id`s only.
- Every `triggerRuleIds` entry must name an existing, enabled rule.

## 3. Validate

```bash
npm run validate:config
```

Example output:

```
PASS config/rulesets/ruleset-1.0.0.json  version 1.0.0 (illustrative), 9/9 rules enabled, weights 100/100
PASS config/rulesets/ruleset-1.1.0.json  version 1.1.0 (illustrative), 9/9 rules enabled, weights 100/100
PASS config/rulesets/ruleset-1.2.0.json  version 1.2.0 (illustrative), 8/9 rules enabled, weights 95/100
```

On a mistake, the command exits with code 1 and names the problem precisely:

```
FAIL config/rulesets/ruleset-1.2.0.json
  UNKNOWN_OPERATOR  /rules/0/operator  R-DTI-HIGH
    Operator "approximately" is not allowed (allowed: lt, lte, gt, gte, eq, between, in).
```

You can also validate a single file: `npm run validate:config -- path/to/file.json`.

## 4. Add a changelog entry

Add a section at the top of `config/rulesets/CHANGELOG.md`:

```markdown
## 1.2.0 — illustrative

- **Changed** `R-…`: what changed.
- **Reason:** why.
- **Expected fixture impact:** which FX profiles change score or band.
- **Status:** illustrative — pending mentor approval.
```

## 5. See it in the app

```bash
npm run dev
```

The new version appears in the **Rule-set version** selector automatically (files matching `config/rulesets/ruleset-*.json` are discovered at build time). Select it, load a synthetic sample, and select **Evaluate**. Use FX-07 and FX-02a to see a threshold change at work.

To make it the version the app opens with, set `config/app-config.json`:

```json
{ "defaultRuleSetVersion": "1.2.0" }
```

If the default version is missing or invalid, the app shows a configuration error. It never silently falls back to another version.

## 6. Check the expected results

If the change is meant to alter fixture outcomes, add the new version's expected values to `fixtures/synthetic-profiles.json` and the version to `tests/helpers.ts` (`RS`), then run `npm test`. That step is a test update, not an app change.
