import type { HighRiskReason, ScoreResult } from '../domain/types';
import { buildExportDocument, CSV_COLUMNS } from './allowlist';

/** Cells that a spreadsheet could interpret as a formula. */
const FORMULA_START = /^[=+\-@\t\r]/;

/** CSV-injection protection: prefix risky cells with an apostrophe. */
export function neutralizeFormula(cell: string): string {
  return FORMULA_START.test(cell) ? `'${cell}` : cell;
}

/** RFC 4180 quoting. */
export function quoteCell(cell: string): string {
  return /[",\r\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
}

export function formatReason(r: HighRiskReason): string {
  return r.type === 'score_threshold'
    ? `score_threshold:${r.threshold}`
    : `trigger_rule:${r.ruleId}`;
}

/** One row per contribution, with the summary columns repeated. CRLF line endings. */
export function toCsv(result: ScoreResult): string {
  const doc = buildExportDocument(result);
  const summary = {
    evaluationId: doc.evaluationId,
    evaluatedAt: doc.evaluatedAt,
    ruleSetVersion: doc.ruleSetVersion,
    ruleSetStatus: doc.ruleSetStatus,
    score: String(doc.score),
    scoreMin: String(doc.scoreRange.min),
    scoreMax: String(doc.scoreRange.max),
    riskBand: doc.riskBand.label,
    highRisk: String(doc.highRisk),
    highRiskReasons: doc.highRiskReasons.map(formatReason).join('|'),
  };
  const rows = doc.contributions.map((c) => {
    const row: Record<(typeof CSV_COLUMNS)[number], string> = {
      ...summary,
      ruleId: c.ruleId,
      ruleName: c.ruleName,
      condition: c.condition,
      status: c.status,
      weightApplied: String(c.weightApplied),
      explanation: c.explanation,
    };
    return CSV_COLUMNS.map((col) => quoteCell(neutralizeFormula(row[col]))).join(',');
  });
  return [CSV_COLUMNS.join(','), ...rows].join('\r\n') + '\r\n';
}
