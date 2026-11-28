import { describe, expect, it } from 'vitest';
import { describeCondition, formatQuantity, ruleMatches } from '../../src/domain/operators';
import type { EnumFieldDef, NumericFieldDef, Rule } from '../../src/domain/types';
import { applicantSchema } from '../../src/validation/applicantSchema';

const base = { id: 'R-T', name: 'T', field: 'f', weight: 1, explanation: 'x', enabled: true };
const num = (operator: 'lt' | 'lte' | 'gt' | 'gte', value: number): Rule => ({
  ...base,
  operator,
  value,
});

describe('numeric comparison operators at, below and above the boundary', () => {
  const cases: [Rule['operator'], number, number, boolean][] = [
    ['lt', 40, 39.99, true],
    ['lt', 40, 40, false],
    ['lt', 40, 40.01, false],
    ['lte', 40, 39.99, true],
    ['lte', 40, 40, true],
    ['lte', 40, 40.01, false],
    ['gt', 40, 39.99, false],
    ['gt', 40, 40, false],
    ['gt', 40, 40.01, true],
    ['gte', 40, 39.99, false],
    ['gte', 40, 40, true],
    ['gte', 40, 40.01, true],
  ];
  it.each(cases)('%s %d with input %d → %s', (op, threshold, input, expected) => {
    expect(ruleMatches(num(op as 'lt', threshold), input)).toBe(expected);
  });

  it('numeric operators never match a string input', () => {
    for (const op of ['lt', 'lte', 'gt', 'gte'] as const) {
      expect(ruleMatches(num(op, 40), '40')).toBe(false);
    }
  });
});

describe('between is min-inclusive and max-exclusive', () => {
  const rule: Rule = { ...base, operator: 'between', value: { min: 30, max: 40 } };
  it.each([
    [29.99, false],
    [30, true],
    [30.01, true],
    [39.99, true],
    [40, false],
    [40.01, false],
  ])('input %d → %s', (input, expected) => {
    expect(ruleMatches(rule, input)).toBe(expected);
  });
  it('never matches a string', () => expect(ruleMatches(rule, '35')).toBe(false));
});

describe('eq', () => {
  it('matches numbers exactly', () => {
    const rule: Rule = { ...base, operator: 'eq', value: 3 };
    expect(ruleMatches(rule, 3)).toBe(true);
    expect(ruleMatches(rule, 2.99)).toBe(false);
    expect(ruleMatches(rule, 3.01)).toBe(false);
    expect(ruleMatches(rule, '3')).toBe(false);
  });
  it('matches enum strings exactly', () => {
    const rule: Rule = { ...base, operator: 'eq', value: 'retired' };
    expect(ruleMatches(rule, 'retired')).toBe(true);
    expect(ruleMatches(rule, 'Retired')).toBe(false);
  });
});

describe('in', () => {
  const rule: Rule = { ...base, operator: 'in', value: ['unemployed', 'retired'] };
  it('matches members only', () => {
    expect(ruleMatches(rule, 'unemployed')).toBe(true);
    expect(ruleMatches(rule, 'retired')).toBe(true);
    expect(ruleMatches(rule, 'salaried')).toBe(false);
    expect(ruleMatches(rule, 1)).toBe(false);
  });
});

describe('condition text', () => {
  const field = (id: string) => applicantSchema.fields.find((f) => f.id === id)!;
  const pct = field('debtToIncomeRatio') as NumericFieldDef;
  const inr = field('annualIncome') as NumericFieldDef;
  const months = field('monthsAtCurrentEmployer') as NumericFieldDef;
  const count = field('delinquenciesLast24Months') as NumericFieldDef;
  const emp = field('employmentType') as EnumFieldDef;

  it('formats each unit', () => {
    expect(formatQuantity(40, pct)).toBe('40 %');
    expect(formatQuantity(300000, inr)).toBe('₹3,00,000 / year');
    expect(formatQuantity(12, months)).toBe('12 months');
    expect(formatQuantity(1, months)).toBe('1 month');
    expect(formatQuantity(3, count)).toBe('3');
    expect(formatQuantity(5, { ...pct, unit: 'points' })).toBe('5 points');
  });

  it('describes every operator', () => {
    expect(describeCondition(num('gte', 40), pct)).toBe('≥ 40 %');
    expect(describeCondition(num('lte', 40), pct)).toBe('≤ 40 %');
    expect(describeCondition(num('gt', 40), pct)).toBe('> 40 %');
    expect(describeCondition(num('lt', 300000), inr)).toBe('< ₹3,00,000 / year');
    expect(
      describeCondition({ ...base, operator: 'between', value: { min: 30, max: 40 } }, pct),
    ).toBe('≥ 30 % and < 40 %');
    expect(describeCondition({ ...base, operator: 'eq', value: 2 }, count)).toBe('= 2');
    expect(describeCondition({ ...base, operator: 'eq', value: 'retired' }, emp)).toBe(
      'is Retired',
    );
    expect(describeCondition({ ...base, operator: 'in', value: ['unemployed'] }, emp)).toBe(
      'is Unemployed',
    );
    expect(
      describeCondition({ ...base, operator: 'in', value: ['unemployed', 'retired'] }, emp),
    ).toBe('is one of Unemployed, Retired');
  });

  it('falls back to raw values when labels or units are unavailable', () => {
    expect(describeCondition(num('gte', 4), emp)).toBe('≥ 4');
    expect(describeCondition({ ...base, operator: 'in', value: ['other'] }, emp)).toBe('is other');
    expect(describeCondition({ ...base, operator: 'eq', value: 'x' }, pct)).toBe('is x');
  });
});
