import { assignBand, computeHighRisk } from './bands';
import { describeCondition, ruleMatches } from './operators';
import {
  ScoringInvariantError,
  type Contribution,
  type EvaluationContext,
  type ScoreResult,
  type ValidatedApplicantInput,
  type ValidatedRuleSet,
} from './types';

/**
 * Pure, deterministic scoring (FR-06 to FR-09).
 *
 * Enabled rules are evaluated in configuration order. The score is the
 * integer sum of applied weights. The config validator guarantees the enabled
 * weights sum to at most (max - min), so no clamping is needed and the
 * contributions always reconcile exactly to the score.
 */
export function evaluate(
  input: ValidatedApplicantInput,
  ruleSet: ValidatedRuleSet,
  ctx: EvaluationContext,
): ScoreResult {
  if (input.inputSchemaVersion !== ruleSet.inputSchemaVersion) {
    throw new ScoringInvariantError('INPUT_SCHEMA_MISMATCH');
  }

  const contributions: Contribution[] = [];
  const matched = new Set<string>();

  for (const rule of ruleSet.rules) {
    if (!rule.enabled) continue;
    const field = ruleSet.fieldIndex[rule.field];
    // The validator rejects unknown fields; this guards hand-built rule sets.
    if (!field) throw new ScoringInvariantError('INPUT_SCHEMA_MISMATCH');

    const value = input.values[rule.field];
    let status: Contribution['status'];
    if (value === undefined) status = 'unavailable';
    else if (ruleMatches(rule, value)) status = 'matched';
    else status = 'not_matched';

    if (status === 'matched') matched.add(rule.id);

    contributions.push({
      ruleId: rule.id,
      ruleName: rule.name,
      field: rule.field,
      condition: describeCondition(rule, field),
      status,
      weightConfigured: rule.weight,
      weightApplied: status === 'matched' ? rule.weight : 0,
      explanation: rule.explanation,
    });
  }

  const score = contributions.reduce((sum, c) => sum + c.weightApplied, 0);
  const { min, max } = ruleSet.score;
  if (!Number.isInteger(score) || score < min || score > max) {
    throw new ScoringInvariantError('SCORE_OUT_OF_RANGE');
  }

  const band = assignBand(score, ruleSet.riskBands);
  if (!band) throw new ScoringInvariantError('NO_BAND');

  const { highRisk, reasons } = computeHighRisk(score, matched, ruleSet.highRisk);

  return {
    evaluationId: ctx.evaluationId,
    score,
    scoreRange: { min, max },
    direction: ruleSet.score.direction,
    riskBand: { id: band.id, label: band.label, meaning: band.meaning },
    highRisk,
    highRiskReasons: reasons,
    contributions,
    ruleSetVersion: ruleSet.ruleSetVersion,
    ruleSetStatus: ruleSet.status,
    inputSchemaVersion: ruleSet.inputSchemaVersion,
    evaluatedAt: ctx.now().toISOString(),
  };
}
