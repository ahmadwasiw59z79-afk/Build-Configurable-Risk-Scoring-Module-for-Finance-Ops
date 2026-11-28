# Rule-set changelog

All rule sets are **illustrative** examples for the G495 OJT prototype. None is policy, and none is a validated predictive model. Every version is `status: "illustrative"` with `approvedBy: null` until a mentor or policy owner approves it.

Format: one entry per version, newest first. Each entry says what changed, why, and which synthetic fixtures change result.

## 1.1.0 — illustrative

- **Changed** `R-UTIL-HIGH`: threshold `gte 75` → `gte 70`. Explanation now reads "Revolving credit use is 70% of limit or higher."
- **Reason:** Illustrative tuning example for AC-03.
- **Expected fixture impact:** FX-07 20 Low → 35 Moderate; FX-02a 10 Low → 25 Low. Every other fixture is unchanged.
- **Status:** illustrative — pending mentor approval.

## 1.0.0 — illustrative

- **Added** the baseline rule set: nine rules (`R-DTI-HIGH`, `R-DTI-MOD`, `R-UTIL-HIGH`, `R-DELINQ-ANY`, `R-DELINQ-SEVERE`, `R-TENURE-SHORT`, `R-EMP-NONE`, `R-HISTORY-THIN`, `R-INCOME-LOW`), enabled weights summing to exactly 100.
- Bands: Low review priority (0–29), Moderate review priority (30–59), Elevated review priority (60–100).
- High-risk flag: score ≥ 70, or `R-DELINQ-SEVERE` matched.
- **Reason:** Illustrative baseline for OJT demonstration.
- **Status:** illustrative — pending mentor approval.
