import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { evaluate } from '../../src/domain/scorer';
import { applicantSchema } from '../../src/validation/applicantSchema';
import { validateApplicantInput } from '../../src/validation/inputValidator';
import { ctx, RS, VERSIONS } from '../helpers';

/** Arbitrary valid applicant profiles drawn from the approved schema ranges. */
const pct = fc.integer({ min: 0, max: 10000 }).map((n) => n / 100);
const validProfile = fc.record(
  {
    annualIncome: fc.integer({ min: 0, max: 100_000_000 }),
    debtToIncomeRatio: pct,
    creditUtilization: pct,
    monthsAtCurrentEmployer: fc.integer({ min: 0, max: 600 }),
    delinquenciesLast24Months: fc.integer({ min: 0, max: 50 }),
    employmentType: fc.constantFrom('salaried', 'self_employed', 'unemployed', 'retired'),
    creditHistoryMonths: fc.integer({ min: 0, max: 600 }),
  },
  {
    requiredKeys: [
      'annualIncome',
      'debtToIncomeRatio',
      'creditUtilization',
      'monthsAtCurrentEmployer',
      'delinquenciesLast24Months',
      'employmentType',
    ],
  },
);

describe.each(VERSIONS)('properties under rule set %s (1,000 runs)', (version) => {
  it('every valid input scores within [0, 100], reconciles, and is deterministic', () => {
    fc.assert(
      fc.property(validProfile, (profile) => {
        const parsed = validateApplicantInput(profile, applicantSchema);
        expect(parsed.ok).toBe(true);
        if (!parsed.ok) return;
        const a = evaluate(parsed.input, RS[version], ctx());
        const b = evaluate(parsed.input, RS[version], ctx());
        expect(a.score).toBeGreaterThanOrEqual(0);
        expect(a.score).toBeLessThanOrEqual(100);
        expect(Number.isInteger(a.score)).toBe(true);
        expect(a.contributions.reduce((s, c) => s + c.weightApplied, 0)).toBe(a.score);
        expect(a).toEqual(b);
        expect(a.highRisk).toBe(a.highRiskReasons.length > 0);
      }),
      { numRuns: 1000 },
    );
  });

  it('form-typed strings and numeric fixtures parse identically', () => {
    fc.assert(
      fc.property(validProfile, (profile) => {
        const asText = Object.fromEntries(Object.entries(profile).map(([k, v]) => [k, String(v)]));
        const a = validateApplicantInput(profile, applicantSchema);
        const b = validateApplicantInput(asText, applicantSchema);
        expect(a).toEqual(b);
      }),
      { numRuns: 1000 },
    );
  });
});
