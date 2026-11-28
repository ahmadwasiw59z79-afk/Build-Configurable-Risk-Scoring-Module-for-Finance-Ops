import { describe, expect, it } from 'vitest';
import { evaluate } from '../../src/domain/scorer';
import { applicantSchema } from '../../src/validation/applicantSchema';
import { validateApplicantInput } from '../../src/validation/inputValidator';
import { ctx, FIXTURES, RS, VERSIONS, type ExpectedBlocked, type ExpectedScored } from '../helpers';

/**
 * Table-driven: every synthetic fixture under every rule-set version.
 * The expected values were hand-computed from the rules. If one fails,
 * the code is wrong, not the fixture.
 */
const rows = FIXTURES.flatMap((f) => VERSIONS.map((v) => [f.id, v, f] as const));

describe.each(rows)('%s under rule set %s', (_id, version, f) => {
  const expected = f.expected[version];

  if ('blocked' in expected) {
    it('is blocked with the documented field issues', () => {
      const r = validateApplicantInput(f.profile, applicantSchema);
      expect(r.ok).toBe(false);
      if (r.ok) return;
      expect(r.issues.map((i) => ({ field: i.field, code: i.code }))).toEqual(
        (expected as ExpectedBlocked).issues,
      );
    });
    return;
  }

  const e = expected as ExpectedScored;
  it(`scores ${e.score}, band ${e.riskBand}, flag ${e.highRisk}`, () => {
    const input = validateApplicantInput(f.profile, applicantSchema);
    expect(input.ok).toBe(true);
    if (!input.ok) return;
    const r = evaluate(input.input, RS[version], ctx());
    expect(r.score).toBe(e.score);
    expect(r.riskBand.id).toBe(e.riskBand);
    expect(r.highRisk).toBe(e.highRisk);
    expect(r.highRiskReasons).toEqual(e.highRiskReasons);
    expect(r.contributions.filter((c) => c.status === 'matched').map((c) => c.ruleId)).toEqual(
      e.matched,
    );
    expect(r.contributions.filter((c) => c.status === 'unavailable').map((c) => c.ruleId)).toEqual(
      e.unavailable,
    );
    expect(r.contributions.reduce((s, c) => s + c.weightApplied, 0)).toBe(r.score);
    expect(r.ruleSetVersion).toBe(version);
  });
});

describe('AC-03: tuning 1.0.0 → 1.1.0 changes FX-07 and FX-02a only', () => {
  it('only the documented fixtures change, and only through R-UTIL-HIGH', () => {
    const changed: string[] = [];
    for (const f of FIXTURES) {
      const input = validateApplicantInput(f.profile, applicantSchema);
      if (!input.ok) continue;
      const a = evaluate(input.input, RS['1.0.0'], ctx());
      const b = evaluate(input.input, RS['1.1.0'], ctx());
      if (a.score !== b.score) {
        changed.push(f.id);
        const diff = a.contributions
          .filter((c, i) => c.status !== b.contributions[i]!.status)
          .map((c) => c.ruleId);
        expect(diff).toEqual(['R-UTIL-HIGH']);
      }
    }
    expect(changed.sort()).toEqual(['FX-02a', 'FX-07']);
  });
});
