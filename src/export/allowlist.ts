import type { Contribution, HighRiskReason, ScoreResult } from '../domain/types';

/**
 * The single source of truth for what may leave the app (FR-11, FR-12).
 * Exports are built by PICKING these keys from the result, never by deleting
 * keys from it, so a new result field can never leak by accident.
 * No raw applicant values and no applicant identifiers are allowlisted.
 */
export const EXPORT_SCHEMA_VERSION = '1.0';
export const EXPORT_NOTICE =
  'Decision support only. Not an approval or rejection. Not a validated predictive model. Illustrative rules.';

export const SUMMARY_KEYS = [
  'evaluationId',
  'evaluatedAt',
  'ruleSetVersion',
  'ruleSetStatus',
  'inputSchemaVersion',
  'score',
  'scoreRange',
  'direction',
  'riskBand',
  'highRisk',
  'highRiskReasons',
] as const satisfies readonly (keyof ScoreResult)[];

export const RISK_BAND_KEYS = ['id', 'label'] as const;

export const CONTRIBUTION_KEYS = [
  'ruleId',
  'ruleName',
  'condition',
  'status',
  'weightApplied',
  'explanation',
] as const satisfies readonly (keyof Contribution)[];

export const CSV_COLUMNS = [
  'evaluationId',
  'evaluatedAt',
  'ruleSetVersion',
  'ruleSetStatus',
  'score',
  'scoreMin',
  'scoreMax',
  'riskBand',
  'highRisk',
  'highRiskReasons',
  'ruleId',
  'ruleName',
  'condition',
  'status',
  'weightApplied',
  'explanation',
] as const;

export type ExportedContribution = Pick<Contribution, (typeof CONTRIBUTION_KEYS)[number]>;

export interface ExportDocument {
  readonly exportSchemaVersion: string;
  readonly notice: string;
  readonly evaluationId: string;
  readonly evaluatedAt: string;
  readonly ruleSetVersion: string;
  readonly ruleSetStatus: string;
  readonly inputSchemaVersion: string;
  readonly score: number;
  readonly scoreRange: { readonly min: number; readonly max: number };
  readonly direction: string;
  readonly riskBand: { readonly id: string; readonly label: string };
  readonly highRisk: boolean;
  readonly highRiskReasons: readonly HighRiskReason[];
  readonly contributions: readonly ExportedContribution[];
}

function pick<T extends object, K extends keyof T>(source: T, keys: readonly K[]): Pick<T, K> {
  const out = {} as Pick<T, K>;
  for (const key of keys) out[key] = source[key];
  return out;
}

function pickReason(r: HighRiskReason): HighRiskReason {
  return r.type === 'score_threshold'
    ? { type: 'score_threshold', threshold: r.threshold }
    : { type: 'trigger_rule', ruleId: r.ruleId };
}

export function buildExportDocument(result: ScoreResult): ExportDocument {
  const summary = pick(result, SUMMARY_KEYS);
  return {
    exportSchemaVersion: EXPORT_SCHEMA_VERSION,
    notice: EXPORT_NOTICE,
    evaluationId: summary.evaluationId,
    evaluatedAt: summary.evaluatedAt,
    ruleSetVersion: summary.ruleSetVersion,
    ruleSetStatus: summary.ruleSetStatus,
    inputSchemaVersion: summary.inputSchemaVersion,
    score: summary.score,
    scoreRange: { min: summary.scoreRange.min, max: summary.scoreRange.max },
    direction: summary.direction,
    riskBand: pick(summary.riskBand, RISK_BAND_KEYS),
    highRisk: summary.highRisk,
    highRiskReasons: summary.highRiskReasons.map(pickReason),
    contributions: result.contributions.map((c) => pick(c, CONTRIBUTION_KEYS)),
  };
}

/** `risk-review_<ruleSetVersion>_<yyyyMMddTHHmmssZ>.<ext>` */
export function exportFileName(result: ScoreResult, ext: 'json' | 'csv'): string {
  const stamp = result.evaluatedAt.replace(/\.\d{3}Z$/, 'Z').replace(/[-:]/g, '');
  return `risk-review_${result.ruleSetVersion}_${stamp}.${ext}`;
}
