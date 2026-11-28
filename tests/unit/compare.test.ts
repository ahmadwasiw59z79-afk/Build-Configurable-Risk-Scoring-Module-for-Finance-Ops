import { describe, expect, it } from 'vitest';
import { compareResults } from '../../src/domain/compare';
import { evaluate } from '../../src/domain/scorer';
import type { ScoreResult } from '../../src/domain/types';
import { applicantSchema } from '../../src/validation/applicantSchema';
import { validateApplicantInput } from '../../src/validation/inputValidator';
import { cloneBase, ctx, fixture, FIXTURES, mustInput, mustRuleSet, RS } from '../helpers';

const run = (id: string, v: '1.0.0' | '1.1.0') =>
  evaluate(mustInput(fixture(id).profile), RS[v], ctx());

describe('FR-13 compareResults', () => {
  it('FX-07: only R-UTIL-HIGH changes outcome; score +15, band Low → Moderate', () => {
    const c = compareResults(run('FX-07', '1.0.0'), run('FX-07', '1.1.0'));
    expect(c).toMatchObject({
      versionA: '1.0.0',
      versionB: '1.1.0',
      scoreA: 20,
      scoreB: 35,
      scoreDelta: 15,
      bandA: 'Low review priority',
      bandB: 'Moderate review priority',
      flagA: false,
      flagB: false,
    });
    expect(c.rows.filter((r) => r.outcomeChanged).map((r) => r.ruleId)).toEqual(['R-UTIL-HIGH']);
    const util = c.rows.find((r) => r.ruleId === 'R-UTIL-HIGH')!;
    expect(util.change).toBe('outcome_changed');
    expect(util.a?.condition).toBe('≥ 75 %');
    expect(util.b?.condition).toBe('≥ 70 %');
  });

  it('a profile below both thresholds sees the rule change but the same outcome', () => {
    const c = compareResults(run('FX-01', '1.0.0'), run('FX-01', '1.1.0'));
    expect(c.scoreDelta).toBe(0);
    const util = c.rows.find((r) => r.ruleId === 'R-UTIL-HIGH')!;
    expect(util.change).toBe('rule_changed');
    expect(c.rows.filter((r) => r.change === 'unchanged')).toHaveLength(8);
  });

  it('agrees with AC-03 across every valid fixture: outcome changes only for FX-07 and FX-02a', () => {
    const changed: string[] = [];
    for (const f of FIXTURES) {
      const p = validateApplicantInput(f.profile, applicantSchema);
      if (!p.ok) continue;
      const c = compareResults(
        evaluate(p.input, RS['1.0.0'], ctx()),
        evaluate(p.input, RS['1.1.0'], ctx()),
      );
      expect(c.scoreDelta).toBe(
        c.rows.reduce((s, r) => s + (r.b?.weightApplied ?? 0) - (r.a?.weightApplied ?? 0), 0),
      );
      if (c.rows.some((r) => r.outcomeChanged)) changed.push(f.id);
    }
    expect(changed.sort()).toEqual(['FX-02a', 'FX-07']);
  });

  it('reports added and removed rules', () => {
    const raw = cloneBase();
    raw.ruleSetVersion = '2.0.0';
    raw.rules = raw.rules.filter((r: { id: string }) => r.id !== 'R-INCOME-LOW');
    raw.rules.push({
      id: 'R-RETIRED',
      name: 'Retired',
      field: 'employmentType',
      operator: 'in',
      value: ['retired'],
      weight: 5,
      explanation: 'Test rule.',
      enabled: true,
    });
    const b = evaluate(mustInput(fixture('FX-05').profile), mustRuleSet(raw), ctx());
    const c = compareResults(run('FX-05', '1.0.0'), b);
    expect(c.rows.find((r) => r.ruleId === 'R-INCOME-LOW')).toMatchObject({
      change: 'removed',
      b: null,
      outcomeChanged: true,
    });
    expect(c.rows.find((r) => r.ruleId === 'R-RETIRED')).toMatchObject({
      change: 'added',
      a: null,
      outcomeChanged: false,
    });
    expect(c.scoreDelta).toBe(-5);
  });

  it('identical results compare as unchanged', () => {
    const a: ScoreResult = run('FX-04', '1.0.0');
    const c = compareResults(a, a);
    expect(c.rows.every((r) => r.change === 'unchanged')).toBe(true);
    expect(c.scoreDelta).toBe(0);
  });
});
