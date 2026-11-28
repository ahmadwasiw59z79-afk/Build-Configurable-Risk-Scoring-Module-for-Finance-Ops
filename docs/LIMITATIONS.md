# Limitations

Read this before showing the prototype to anyone as more than a demonstration.

## What this is not

- **Not a credit decision system.** There is no approve, decline or eligibility path in the code, the interface, the copy or the exports. The score routes a reviewer's attention; a person decides.
- **Not a predictive model.** The score is a sum of hand-set weights for configured conditions. It has never been fitted to, or validated against, outcome data. It makes **no claim** about the likelihood of any future event.
- **No fairness, bias or causal analysis** has been done. The illustrative rules use income, employment type and tenure, which may correlate with protected characteristics. Any real use would need a fairness assessment, legal review and policy sign-off first.

## Illustrative configuration

- Every rule, threshold, weight, band edge and flag condition is **illustrative**, chosen to exercise the engine's edges for the OJT demonstration. None is policy. Every rule set ships with `status: "illustrative"` and `approvedBy: null`.
- The open decisions in `docs/DECISIONS.md` (score range, aggregation, band and threshold edge semantics, missing-data handling and others) are defaults **pending mentor approval**.
- The input fields and ranges in `config/applicant-schema.v1.json` are illustrative too, and need privacy and policy review.

## Data

- **Synthetic data only.** The FX fixtures are invented values. No real applicant data has been used, and the app has no way to load any.
- **No persistence.** Nothing is stored between sessions: no database, no browser storage, no history. The downloaded export is the only record of an evaluation, and it is the reviewer's responsibility to store it appropriately.
- **No applicant identifier.** Each evaluation gets a random `evaluationId`. Linking an export to a case file is outside this prototype.

## Integration

- **No API.** The only applicant source is the fixture adapter. `ApiApplicantSource` is a stub that throws `NotConfiguredError`. A real integration needs authentication, transport security, a data-minimization review and an audit design.
- **No server-side enforcement.** All validation runs in the browser. In a real deployment, the same validators and scorer would also have to run on a trusted server, because client-side checks can be bypassed.
- **No access control or audit log.** Anyone who can open the page can use it.

## Rule-set management

- Rule sets are discovered **at build time**. A new rule-set file appears after the next `npm run dev` or `npm run build`; a running deployment does not pick up new files.
- Sign-off is recorded in the rule-set file (`status`, `approvedBy`, `approvedOn`) but is not cryptographically signed or enforced.

## Browser support and accessibility

- E2E tests run in Chromium and WebKit (Playwright), desktop and a 390 px mobile viewport. Firefox is not in the automated matrix.
- Automated accessibility testing (axe) finds a subset of WCAG issues. A manual screen-reader review (NVDA/JAWS/VoiceOver) has not been done.
- The keyboard-only E2E journey runs in Chromium only, because native `<select>` keyboard behaviour differs in WebKit.

## Performance (sample workload only)

Measured with `npm run perf` (`tests/perf/perf.test.ts`): 10,000 validate-and-evaluate cycles over the eight valid FX fixtures, rule set 1.0.0, after a 500-cycle warm-up.

| Run        | Total   | Per evaluation | Machine                                         | Node     |
| ---------- | ------- | -------------- | ----------------------------------------------- | -------- |
| 2026-11-28 | 60.9 ms | 6.1 µs         | Intel Xeon @ 2.10 GHz, 2 vCPU (cloud container) | v22.23.5 |
| 2026-11-28 | 62.3 ms | 6.2 µs         | same                                            | same     |
| 2026-11-28 | 53.1 ms | 5.3 µs         | Apple M3, 8 cores (macOS laptop)                | v26.13.0 |

This is a **sample workload, not a production claim**. It measures pure in-memory computation on one machine. It says nothing about rendering, a real network, larger rule sets, or concurrent use.
