import type { ContributionStatus, FieldDef, HighRiskReason } from '../domain/types';

/** "2026-11-28T16:37:05.000Z" → "2026-11-28 16:37:05 UTC" */
export function formatTimestamp(iso: string): string {
  return `${iso.slice(0, 10)} ${iso.slice(11, 19)} UTC`;
}

export function shortId(id: string): string {
  return id.slice(0, 8);
}

export function reasonText(reason: HighRiskReason, ruleName?: string): string {
  if (reason.type === 'score_threshold') return `Score ≥ ${reason.threshold}`;
  return ruleName ? `Rule ${reason.ruleId} matched (${ruleName})` : `Rule ${reason.ruleId} matched`;
}

export const STATUS_TEXT: Record<ContributionStatus, { icon: string; text: string }> = {
  matched: { icon: '✓', text: 'Matched' },
  not_matched: { icon: '—', text: 'Not matched' },
  unavailable: { icon: '?', text: 'Data not provided' },
};

const GROUPED = new Intl.NumberFormat('en-IN');

/** Helper text describing the allowed range. Built from the schema only. */
export function rangeText(field: FieldDef): string {
  if (field.type === 'enum') return '';
  const fmt = (n: number) => (field.unit === 'INR / year' ? GROUPED.format(n) : String(n));
  const unit = field.unit === '%' ? ' %' : field.unit === 'months' ? ' months' : '';
  const decimals =
    field.decimals === 0 ? 'Whole numbers only.' : `Up to ${field.decimals} decimal places.`;
  return `Allowed: ${fmt(field.min)} to ${fmt(field.max)}${unit}. ${decimals}`;
}

export function unitLabel(field: FieldDef): string | null {
  if (field.type === 'enum') return null;
  return field.unit === 'count' ? 'count' : field.unit;
}

export const pad2 = (n: number) => String(n).padStart(2, '0');
