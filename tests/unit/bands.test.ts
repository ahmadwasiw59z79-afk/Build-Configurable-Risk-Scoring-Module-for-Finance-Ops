import { describe, expect, it } from 'vitest';
import { assignBand, computeHighRisk } from '../../src/domain/bands';
import { evaluate } from '../../src/domain/scorer';
import { ctx, mustInput, DEFAULT_PROFILE, RS, unitWeightRuleSet } from '../helpers';

describe('band assignment is lower-inclusive', () => {
  it.each([
    [0, 'low'],
    [29, 'low'],
    [30, 'moderate'],
    [59, 'moderate'],
    [60, 'elevated'],
    [100, 'elevated'],
  ])('score %d → %s (reached through weight-1 rules)', (score, band) => {
    const result = evaluate(mustInput(DEFAULT_PROFILE), unitWeightRuleSet(score), ctx());
    expect(result.score).toBe(score);
    expect(result.riskBand.id).toBe(band);
  });

  it('returns undefined below the first band', () => {
    expect(assignBand(-1, RS['1.0.0'].riskBands)).toBeUndefined();
  });
});

describe('high-risk flag', () => {
  const cfg = { scoreAtOrAbove: 70, triggerRuleIds: ['R-DELINQ-SEVERE'] };
  it('neither', () => {
    expect(computeHighRisk(69, new Set(['R-DTI-HIGH']), cfg)).toEqual({
      highRisk: false,
      reasons: [],
    });
  });
  it('score threshold only (at the threshold)', () => {
    expect(computeHighRisk(70, new Set(), cfg)).toEqual({
      highRisk: true,
      reasons: [{ type: 'score_threshold', threshold: 70 }],
    });
  });
  it('trigger rule only', () => {
    expect(computeHighRisk(10, new Set(['R-DELINQ-SEVERE']), cfg)).toEqual({
      highRisk: true,
      reasons: [{ type: 'trigger_rule', ruleId: 'R-DELINQ-SEVERE' }],
    });
  });
  it('both, threshold reason first', () => {
    expect(computeHighRisk(85, new Set(['R-DELINQ-SEVERE']), cfg).reasons).toEqual([
      { type: 'score_threshold', threshold: 70 },
      { type: 'trigger_rule', ruleId: 'R-DELINQ-SEVERE' },
    ]);
  });
  it('flag via score through the engine at exactly 70', () => {
    const r = evaluate(mustInput(DEFAULT_PROFILE), unitWeightRuleSet(70), ctx());
    expect(r.highRisk).toBe(true);
    expect(r.highRiskReasons).toEqual([{ type: 'score_threshold', threshold: 70 }]);
    const below = evaluate(mustInput(DEFAULT_PROFILE), unitWeightRuleSet(69), ctx());
    expect(below.highRisk).toBe(false);
  });
});
