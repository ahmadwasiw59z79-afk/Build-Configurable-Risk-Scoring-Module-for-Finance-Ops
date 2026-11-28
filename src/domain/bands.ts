import type { HighRiskReason, RiskBandDef, RuleSet } from './types';

/**
 * Lower-inclusive band assignment: a band applies when score >= band.min and
 * score < the next band's min. The last band runs to score.max inclusive.
 * Bands are guaranteed ascending by the config validator.
 */
export function assignBand(score: number, bands: readonly RiskBandDef[]): RiskBandDef | undefined {
  let current: RiskBandDef | undefined;
  for (const band of bands) {
    if (score >= band.min) current = band;
    else break;
  }
  return current;
}

/**
 * The high-risk flag is separate from the band. It is raised when the score
 * reaches the configured threshold, or when any configured trigger rule
 * matched. Reasons are listed in a stable order: threshold first, then
 * trigger rules in configuration order.
 */
export function computeHighRisk(
  score: number,
  matchedRuleIds: ReadonlySet<string>,
  config: RuleSet['highRisk'],
): { highRisk: boolean; reasons: HighRiskReason[] } {
  const reasons: HighRiskReason[] = [];
  if (score >= config.scoreAtOrAbove) {
    reasons.push({ type: 'score_threshold', threshold: config.scoreAtOrAbove });
  }
  for (const ruleId of config.triggerRuleIds) {
    if (matchedRuleIds.has(ruleId)) reasons.push({ type: 'trigger_rule', ruleId });
  }
  return { highRisk: reasons.length > 0, reasons };
}
