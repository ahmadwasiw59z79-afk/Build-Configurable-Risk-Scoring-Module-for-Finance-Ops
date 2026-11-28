import { describe, expect, it } from 'vitest';
import { evaluate } from '../../src/domain/scorer';
import type { ScoreResult } from '../../src/domain/types';
import {
  buildExportDocument,
  CONTRIBUTION_KEYS,
  CSV_COLUMNS,
  EXPORT_NOTICE,
  exportFileName,
} from '../../src/export/allowlist';
import { formatReason, neutralizeFormula, quoteCell, toCsv } from '../../src/export/toCsv';
import { toJson } from '../../src/export/toJson';
import { ctx, fixture, FIXED_ID, mustInput, RS } from '../helpers';

const fx04 = evaluate(mustInput(fixture('FX-04').profile), RS['1.0.0'], ctx());

/** Minimal RFC 4180 parser for assertions. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && text[i + 1] === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i += 1;
    } else cell += ch;
  }
  return rows;
}

describe('JSON export', () => {
  it('contains exactly the allowlisted keys', () => {
    const doc = JSON.parse(toJson(fx04));
    expect(Object.keys(doc)).toEqual([
      'exportSchemaVersion',
      'notice',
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
      'contributions',
    ]);
    expect(doc).toMatchObject({
      exportSchemaVersion: '1.0',
      notice: EXPORT_NOTICE,
      evaluationId: FIXED_ID,
      evaluatedAt: '2026-11-28T16:37:05.000Z',
      ruleSetVersion: '1.0.0',
      score: 65,
      riskBand: { id: 'elevated', label: 'Elevated review priority' },
      highRisk: true,
      highRiskReasons: [{ type: 'trigger_rule', ruleId: 'R-DELINQ-SEVERE' }],
    });
    for (const c of doc.contributions) expect(Object.keys(c)).toEqual([...CONTRIBUTION_KEYS]);
    expect(doc.contributions).toHaveLength(9);
  });

  it('picks keys, so extra result fields can never leak', () => {
    const polluted = {
      ...fx04,
      applicantName: 'Someone',
      rawValues: { annualIncome: 600000 },
      riskBand: { ...fx04.riskBand, secret: 'x' },
      highRiskReasons: [{ type: 'trigger_rule', ruleId: 'R-DELINQ-SEVERE', note: 'x' }],
      contributions: fx04.contributions.map((c) => ({ ...c, rawValue: 600000 })),
    } as unknown as ScoreResult;
    const text = toJson(polluted) + toCsv(polluted);
    for (const leak of ['Someone', 'rawValues', '600000', 'secret', 'note', 'rawValue']) {
      expect(text).not.toContain(leak);
    }
    expect(buildExportDocument(polluted)).toEqual(buildExportDocument(fx04));
  });

  it('carries the score-threshold reason shape too', () => {
    const fx05 = evaluate(mustInput(fixture('FX-05').profile), RS['1.0.0'], ctx());
    expect(buildExportDocument(fx05).highRiskReasons).toEqual([
      { type: 'score_threshold', threshold: 70 },
    ]);
  });

  it('names files risk-review_<version>_<yyyyMMddTHHmmssZ>', () => {
    expect(exportFileName(fx04, 'json')).toBe('risk-review_1.0.0_20261128T163705Z.json');
    expect(exportFileName(fx04, 'csv')).toBe('risk-review_1.0.0_20261128T163705Z.csv');
  });
});

describe('CSV export', () => {
  it('has the documented header and one row per contribution', () => {
    const rows = parseCsv(toCsv(fx04));
    expect(rows[0]).toEqual([...CSV_COLUMNS]);
    expect(rows).toHaveLength(1 + fx04.contributions.length);
    const row = Object.fromEntries(CSV_COLUMNS.map((c, i) => [c, rows[1]![i]]));
    expect(row).toMatchObject({
      evaluationId: FIXED_ID,
      ruleSetVersion: '1.0.0',
      score: '65',
      scoreMin: '0',
      scoreMax: '100',
      riskBand: 'Elevated review priority',
      highRisk: 'true',
      highRiskReasons: 'trigger_rule:R-DELINQ-SEVERE',
      ruleId: 'R-DTI-HIGH',
      status: 'matched',
      weightApplied: '20',
    });
  });

  it('uses RFC 4180 quoting and CRLF', () => {
    expect(quoteCell('plain')).toBe('plain');
    expect(quoteCell('a,b')).toBe('"a,b"');
    expect(quoteCell('say "hi"')).toBe('"say ""hi"""');
    expect(quoteCell('two\nlines')).toBe('"two\nlines"');
    expect(toCsv(fx04).endsWith('\r\n')).toBe(true);
  });

  it('neutralizes spreadsheet formulas', () => {
    for (const bad of ['=SUM(A1)', '+1', '-1', '@cmd', '\tx', '\rx']) {
      expect(neutralizeFormula(bad).startsWith("'")).toBe(true);
    }
    expect(neutralizeFormula('≥ 40 %')).toBe('≥ 40 %');
    const evil = {
      ...fx04,
      contributions: [{ ...fx04.contributions[0]!, ruleName: '=HYPERLINK("http://x")' }],
    } as ScoreResult;
    const rows = parseCsv(toCsv(evil));
    expect(rows[1]![CSV_COLUMNS.indexOf('ruleName')]).toBe('\'=HYPERLINK("http://x")');
  });

  it('formats reasons', () => {
    expect(formatReason({ type: 'score_threshold', threshold: 70 })).toBe('score_threshold:70');
    expect(formatReason({ type: 'trigger_rule', ruleId: 'R-X' })).toBe('trigger_rule:R-X');
  });
});
