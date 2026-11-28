import type { Contribution, ScoreResult } from './types';

/**
 * FR-13 (stretch): compare one profile's results under two rule-set versions.
 * Pure. Works on two ScoreResults, so both sides were produced by the same
 * validated engine; it never re-implements scoring.
 */

export type RuleChange = 'unchanged' | 'rule_changed' | 'outcome_changed' | 'added' | 'removed';

export interface RuleSide {
  readonly status: Contribution['status'];
  readonly condition: string;
  readonly weightConfigured: number;
  readonly weightApplied: number;
}

export interface RuleDiff {
  readonly ruleId: string;
  readonly ruleName: string;
  readonly a: RuleSide | null;
  readonly b: RuleSide | null;
  /** The rule definition differs (condition text or configured weight). */
  readonly definitionChanged: boolean;
  /** The rule's outcome for this profile differs (status or applied weight). */
  readonly outcomeChanged: boolean;
  readonly change: RuleChange;
}

export interface Comparison {
  readonly versionA: string;
  readonly versionB: string;
  readonly scoreA: number;
  readonly scoreB: number;
  readonly scoreDelta: number;
  readonly bandA: string;
  readonly bandB: string;
  readonly flagA: boolean;
  readonly flagB: boolean;
  readonly rows: readonly RuleDiff[];
}

const side = (c: Contribution): RuleSide => ({
  status: c.status,
  condition: c.condition,
  weightConfigured: c.weightConfigured,
  weightApplied: c.weightApplied,
});

export function compareResults(a: ScoreResult, b: ScoreResult): Comparison {
  const byIdB = new Map(b.contributions.map((c) => [c.ruleId, c]));
  const seen = new Set<string>();
  const rows: RuleDiff[] = [];

  for (const ca of a.contributions) {
    seen.add(ca.ruleId);
    const cb = byIdB.get(ca.ruleId);
    if (!cb) {
      rows.push({
        ruleId: ca.ruleId,
        ruleName: ca.ruleName,
        a: side(ca),
        b: null,
        definitionChanged: true,
        outcomeChanged: ca.weightApplied !== 0,
        change: 'removed',
      });
      continue;
    }
    const definitionChanged =
      ca.condition !== cb.condition || ca.weightConfigured !== cb.weightConfigured;
    const outcomeChanged = ca.status !== cb.status || ca.weightApplied !== cb.weightApplied;
    rows.push({
      ruleId: ca.ruleId,
      ruleName: cb.ruleName,
      a: side(ca),
      b: side(cb),
      definitionChanged,
      outcomeChanged,
      change: outcomeChanged ? 'outcome_changed' : definitionChanged ? 'rule_changed' : 'unchanged',
    });
  }
  for (const cb of b.contributions) {
    if (seen.has(cb.ruleId)) continue;
    rows.push({
      ruleId: cb.ruleId,
      ruleName: cb.ruleName,
      a: null,
      b: side(cb),
      definitionChanged: true,
      outcomeChanged: cb.weightApplied !== 0,
      change: 'added',
    });
  }

  return {
    versionA: a.ruleSetVersion,
    versionB: b.ruleSetVersion,
    scoreA: a.score,
    scoreB: b.score,
    scoreDelta: b.score - a.score,
    bandA: a.riskBand.label,
    bandB: b.riskBand.label,
    flagA: a.highRisk,
    flagB: b.highRisk,
    rows,
  };
}
