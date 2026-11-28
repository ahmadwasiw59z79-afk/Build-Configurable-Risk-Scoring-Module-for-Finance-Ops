import type { FieldDef, FieldValue, NumericFieldDef, Rule } from './types';

/**
 * Operator semantics (Section 6.2). Every operator is defined explicitly:
 *   lt       input <  value
 *   lte      input <= value
 *   gt       input >  value
 *   gte      input >= value
 *   eq       input === value
 *   between  min <= input < max   (min-inclusive, max-exclusive)
 *   in       input is one of value[]
 */
export function ruleMatches(rule: Rule, input: FieldValue): boolean {
  switch (rule.operator) {
    case 'lt':
      return typeof input === 'number' && input < rule.value;
    case 'lte':
      return typeof input === 'number' && input <= rule.value;
    case 'gt':
      return typeof input === 'number' && input > rule.value;
    case 'gte':
      return typeof input === 'number' && input >= rule.value;
    case 'eq':
      return input === rule.value;
    case 'between':
      return typeof input === 'number' && rule.value.min <= input && input < rule.value.max;
    case 'in':
      return typeof input === 'string' && rule.value.includes(input);
  }
}

const INR_GROUPING = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

/** Formats a configured threshold (never an applicant value) with its unit. */
export function formatQuantity(value: number, field: NumericFieldDef): string {
  switch (field.unit) {
    case '%':
      return `${value} %`;
    case 'INR / year':
      return `₹${INR_GROUPING.format(value)} / year`;
    case 'months':
      return value === 1 ? '1 month' : `${value} months`;
    case 'count':
      return String(value);
    default:
      return `${value} ${field.unit}`;
  }
}

function optionLabel(field: FieldDef, value: string): string {
  if (field.type !== 'enum') return value;
  return field.options.find((o) => o.value === value)?.label ?? value;
}

const SYMBOL = { lt: '<', lte: '≤', gt: '>', gte: '≥' } as const;

/** Unit-aware formatting; enum fields never reach here in a validated rule set. */
function qty(value: number, field: FieldDef): string {
  return field.type === 'enum' ? String(value) : formatQuantity(value, field);
}

/** Human-readable condition, e.g. "≥ 40 %". Built from configuration only. */
export function describeCondition(rule: Rule, field: FieldDef): string {
  switch (rule.operator) {
    case 'lt':
    case 'lte':
    case 'gt':
    case 'gte':
      return `${SYMBOL[rule.operator]} ${qty(rule.value, field)}`;
    case 'eq':
      return typeof rule.value === 'string'
        ? `is ${optionLabel(field, rule.value)}`
        : `= ${qty(rule.value, field)}`;
    case 'between':
      return `≥ ${qty(rule.value.min, field)} and < ${qty(rule.value.max, field)}`;
    case 'in': {
      const labels = rule.value.map((v) => optionLabel(field, v));
      return labels.length === 1 ? `is ${labels[0]}` : `is one of ${labels.join(', ')}`;
    }
  }
}
