import { describe, expect, it } from 'vitest';
import { evaluate } from '../../src/domain/scorer';
import { ScoringInvariantError, type ValidatedRuleSet } from '../../src/domain/types';
import {
  cloneBase,
  ctx,
  DEFAULT_PROFILE,
  FIXED_ID,
  FIXED_NOW,
  fixture,
  mustInput,
  mustRuleSet,
  RS,
} from '../helpers';

describe('evaluate()', () => {
  it('returns the full result contract', () => {
    const r = evaluate(mustInput(fixture('FX-04').profile), RS['1.0.0'], ctx());
    expect(r).toMatchObject({
      evaluationId: FIXED_ID,
      score: 65,
      scoreRange: { min: 0, max: 100 },
      direction: 'higher_is_more_risk',
      riskBand: { id: 'elevated', label: 'Elevated review priority' },
      highRisk: true,
      ruleSetVersion: '1.0.0',
      ruleSetStatus: 'illustrative',
      inputSchemaVersion: '1.0',
      evaluatedAt: FIXED_NOW,
    });
    expect(r.riskBand.meaning).toMatch(/factors matched/);
  });

  it('evaluates enabled rules in configuration order', () => {
    const r = evaluate(mustInput(DEFAULT_PROFILE), RS['1.0.0'], ctx());
    expect(r.contributions.map((c) => c.ruleId)).toEqual(RS['1.0.0'].rules.map((x) => x.id));
  });

  it('contributions carry no raw applicant values', () => {
    const r = evaluate(mustInput(fixture('FX-05').profile), RS['1.0.0'], ctx());
    for (const c of r.contributions) {
      expect(Object.keys(c).sort()).toEqual(
        [
          'condition',
          'explanation',
          'field',
          'ruleId',
          'ruleName',
          'status',
          'weightApplied',
          'weightConfigured',
        ].sort(),
      );
    }
    const text = JSON.stringify(r);
    for (const v of ['200000', '"45"', '90', '"unemployed"']) expect(text).not.toContain(v);
  });

  it('reconciles: score equals the sum of applied weights', () => {
    const r = evaluate(mustInput(fixture('FX-05').profile), RS['1.0.0'], ctx());
    expect(r.contributions.reduce((s, c) => s + c.weightApplied, 0)).toBe(r.score);
  });

  it('is deterministic for identical input, rule set, clock and id', () => {
    const input = mustInput(fixture('FX-04').profile);
    expect(evaluate(input, RS['1.1.0'], ctx())).toEqual(evaluate(input, RS['1.1.0'], ctx()));
  });

  it('missing optional field → unavailable, weight 0, shown not hidden', () => {
    const r = evaluate(mustInput(fixture('FX-06').profile), RS['1.0.0'], ctx());
    const thin = r.contributions.find((c) => c.ruleId === 'R-HISTORY-THIN')!;
    expect(thin).toMatchObject({ status: 'unavailable', weightApplied: 0, weightConfigured: 10 });
  });

  it('disabled rules are not evaluated and not in contributions', () => {
    const raw = cloneBase();
    raw.rules.find((r: { id: string }) => r.id === 'R-DTI-MOD').enabled = false;
    const rs = mustRuleSet(raw);
    const r = evaluate(mustInput(fixture('FX-01').profile), rs, ctx());
    expect(r.contributions.map((c) => c.ruleId)).not.toContain('R-DTI-MOD');
    expect(r.score).toBe(0);
    expect(r.riskBand.id).toBe('low');
  });

  it('throws ScoringInvariantError if a hand-built rule set breaks the bounds', () => {
    const broken = {
      ...RS['1.0.0'],
      rules: RS['1.0.0'].rules.map((r) => ({
        ...r,
        value: 0,
        operator: 'gte',
        field: 'annualIncome',
        weight: 20,
      })),
    } as unknown as ValidatedRuleSet;
    expect(() => evaluate(mustInput(DEFAULT_PROFILE), broken, ctx())).toThrow(
      ScoringInvariantError,
    );
    try {
      evaluate(mustInput(DEFAULT_PROFILE), broken, ctx());
    } catch (e) {
      expect((e as ScoringInvariantError).code).toBe('SCORE_OUT_OF_RANGE');
    }
  });

  it('throws when no band covers the score', () => {
    const broken = {
      ...RS['1.0.0'],
      riskBands: [{ id: 'x', label: 'x', min: 50, meaning: 'x' }],
    } as unknown as ValidatedRuleSet;
    expect(() => evaluate(mustInput(DEFAULT_PROFILE), broken, ctx())).toThrow(/NO_BAND/);
  });

  it('throws on an input-schema mismatch or an unknown field', () => {
    const otherSchema = {
      ...RS['1.0.0'],
      inputSchemaVersion: '2.0',
    } as unknown as ValidatedRuleSet;
    expect(() => evaluate(mustInput(DEFAULT_PROFILE), otherSchema, ctx())).toThrow(
      /INPUT_SCHEMA_MISMATCH/,
    );
    const noIndex = { ...RS['1.0.0'], fieldIndex: {} } as unknown as ValidatedRuleSet;
    expect(() => evaluate(mustInput(DEFAULT_PROFILE), noIndex, ctx())).toThrow(
      ScoringInvariantError,
    );
  });
});
