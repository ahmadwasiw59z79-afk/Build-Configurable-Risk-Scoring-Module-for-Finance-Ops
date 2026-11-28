import { describe, expect, it } from 'vitest';
import { applicantSchema } from '../../src/validation/applicantSchema';
import {
  requiredFieldsPresent,
  validateApplicantInput,
  type FieldIssue,
} from '../../src/validation/inputValidator';
import { DEFAULT_PROFILE } from '../helpers';

const text = Object.fromEntries(Object.entries(DEFAULT_PROFILE).map(([k, v]) => [k, String(v)]));
const withField = (field: string, value: unknown) => ({ ...text, [field]: value });

function issuesFor(raw: Record<string, unknown>): FieldIssue[] {
  const r = validateApplicantInput(raw, applicantSchema);
  return r.ok ? [] : [...r.issues];
}
function onlyIssue(field: string, value: unknown): FieldIssue {
  const issues = issuesFor(withField(field, value));
  expect(issues).toHaveLength(1);
  return issues[0]!;
}

describe('accepts valid input', () => {
  it('parses numbers and enum values, trimming whitespace', () => {
    const r = validateApplicantInput(
      { ...text, annualIncome: '  900000 ', debtToIncomeRatio: '39.99' },
      applicantSchema,
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.input.values.annualIncome).toBe(900000);
      expect(r.input.values.debtToIncomeRatio).toBe(39.99);
      expect(r.input.values.employmentType).toBe('salaried');
      expect(r.input.inputSchemaVersion).toBe('1.0');
      expect(Object.isFrozen(r.input)).toBe(true);
    }
  });

  it('accepts the inclusive range ends', () => {
    expect(issuesFor(withField('debtToIncomeRatio', '0'))).toEqual([]);
    expect(issuesFor(withField('debtToIncomeRatio', '100'))).toEqual([]);
    expect(issuesFor(withField('annualIncome', '100000000'))).toEqual([]);
  });

  it('treats an empty optional field as absent, not 0', () => {
    for (const empty of ['', '   ', undefined, null]) {
      const r = validateApplicantInput(withField('creditHistoryMonths', empty), applicantSchema);
      expect(r.ok).toBe(true);
      if (r.ok) expect('creditHistoryMonths' in r.input.values).toBe(false);
    }
  });
});

describe('rejects with a specific code and message', () => {
  it.each([
    ['annualIncome', '9,00,000', 'COMMA', 'Enter digits only, without commas or currency symbols.'],
    [
      'annualIncome',
      '₹900000',
      'CURRENCY_SYMBOL',
      'Remove the currency symbol and enter digits only.',
    ],
    [
      'annualIncome',
      'INR 900000',
      'CURRENCY_SYMBOL',
      'Remove the currency symbol and enter digits only.',
    ],
    [
      'annualIncome',
      '1e5',
      'EXPONENT',
      'Scientific notation is not accepted. Enter the full number.',
    ],
    ['annualIncome', 'NaN', 'NOT_FINITE', 'Enter a finite number.'],
    ['annualIncome', 'Infinity', 'NOT_FINITE', 'Enter a finite number.'],
    ['annualIncome', Number.POSITIVE_INFINITY, 'NOT_FINITE', 'Enter a finite number.'],
    [
      'annualIncome',
      1e21,
      'EXPONENT',
      'Scientific notation is not accepted. Enter the full number.',
    ],
    ['monthsAtCurrentEmployer', '-2', 'NEGATIVE', 'Negative values are not accepted.'],
    ['monthsAtCurrentEmployer', -2, 'NEGATIVE', 'Negative values are not accepted.'],
    [
      'annualIncome',
      '12abc',
      'NOT_A_NUMBER',
      'Enter a number using digits and at most one decimal point.',
    ],
    [
      'annualIncome',
      '+5',
      'NOT_A_NUMBER',
      'Enter a number using digits and at most one decimal point.',
    ],
    [
      'annualIncome',
      '1.',
      'NOT_A_NUMBER',
      'Enter a number using digits and at most one decimal point.',
    ],
    [
      'monthsAtCurrentEmployer',
      '6.5',
      'NOT_WHOLE_NUMBER',
      'Enter a whole number, without decimals.',
    ],
    ['debtToIncomeRatio', '39.999', 'TOO_MANY_DECIMALS', 'Use at most 2 decimal places.'],
    ['debtToIncomeRatio', '140', 'OUT_OF_RANGE', 'Enter a value from 0 to 100.'],
    ['debtToIncomeRatio', '100.01', 'OUT_OF_RANGE', 'Enter a value from 0 to 100.'],
    ['monthsAtCurrentEmployer', '601', 'OUT_OF_RANGE', 'Enter a whole number from 0 to 600.'],
    ['annualIncome', '100000001', 'OUT_OF_RANGE', 'Enter a value from 0 to 10,00,00,000.'],
    ['employmentType', 'Salaried', 'INVALID_OPTION', 'Select one of the listed options.'],
    ['employmentType', 3, 'INVALID_OPTION', 'Select one of the listed options.'],
    ['annualIncome', '', 'REQUIRED', 'Required.'],
    ['employmentType', '', 'REQUIRED', 'Required.'],
    ['annualIncome', true, 'INVALID_TYPE', 'Enter this value as digits or select an option.'],
    ['annualIncome', { v: 1 }, 'INVALID_TYPE', 'Enter this value as digits or select an option.'],
  ])('%s = %j → %s', (field, value, code, message) => {
    expect(onlyIssue(field, value)).toEqual({ field, code, message });
  });

  it('rejects a missing required key', () => {
    const { annualIncome: _drop, ...rest } = text;
    expect(issuesFor(rest)).toEqual([
      { field: 'annualIncome', code: 'REQUIRED', message: 'Required.' },
    ]);
  });

  it('rejects unknown keys', () => {
    expect(issuesFor({ ...text, applicantName: 'Test Person' })).toEqual([
      {
        field: 'applicantName',
        code: 'UNKNOWN_FIELD',
        message: 'This field is not part of the input schema in use.',
      },
    ]);
  });

  it('lists issues in form order', () => {
    const issues = issuesFor({
      ...text,
      creditUtilization: 'x',
      annualIncome: '-1',
      employmentType: '',
    });
    expect(issues.map((i) => i.field)).toEqual([
      'annualIncome',
      'creditUtilization',
      'employmentType',
    ]);
  });

  it('never echoes the rejected value in any message', () => {
    const nasty = [
      '9,87,654',
      '₹123456',
      '7.77e7',
      '-424242',
      '33.333',
      '987654321',
      'Retiredish',
      'abc<script>',
    ];
    for (const field of ['annualIncome', 'debtToIncomeRatio', 'employmentType']) {
      for (const value of nasty) {
        for (const issue of issuesFor(withField(field, value))) {
          expect(issue.message).not.toContain(value);
          for (const digits of value.match(/\d{3,}/g) ?? [])
            expect(issue.message).not.toContain(digits);
        }
      }
    }
  });
});

describe('requiredFieldsPresent', () => {
  it('is false until every required field has a value', () => {
    expect(requiredFieldsPresent({}, applicantSchema)).toBe(false);
    expect(requiredFieldsPresent(withField('employmentType', ''), applicantSchema)).toBe(false);
    expect(requiredFieldsPresent(withField('creditHistoryMonths', ''), applicantSchema)).toBe(true);
    expect(requiredFieldsPresent(text, applicantSchema)).toBe(true);
  });
});
