import { describe, expect, it } from 'vitest';
import { applicantSchema } from '../../src/validation/applicantSchema';

describe('approved applicant input schema', () => {
  it('declares version, status and currency', () => {
    expect(applicantSchema).toMatchObject({
      inputSchemaVersion: '1.0',
      status: 'illustrative',
      currency: 'INR',
    });
  });

  it('lists exactly the seven schema fields, in order', () => {
    expect(applicantSchema.fields.map((f) => f.id)).toEqual([
      'annualIncome',
      'debtToIncomeRatio',
      'creditUtilization',
      'monthsAtCurrentEmployer',
      'delinquenciesLast24Months',
      'employmentType',
      'creditHistoryMonths',
    ]);
  });

  it('collects no direct identifiers', () => {
    const ids = applicantSchema.fields.map((f) => f.id.toLowerCase()).join(' ');
    for (const banned of ['name', 'email', 'phone', 'address', 'pan', 'aadhaar', 'dob', 'birth']) {
      expect(ids).not.toContain(banned);
    }
  });

  it('gives every field a label and help; numeric fields a valid range and decimals', () => {
    for (const f of applicantSchema.fields) {
      expect(f.label.trim()).not.toBe('');
      expect(f.help.trim()).not.toBe('');
      if (f.type === 'enum') {
        expect(f.options.length).toBeGreaterThan(0);
      } else {
        expect(f.min).toBeLessThan(f.max);
        expect(Number.isInteger(f.decimals)).toBe(true);
        if (f.type === 'integer') expect(f.decimals).toBe(0);
      }
    }
  });

  it('marks only credit history as optional', () => {
    expect(applicantSchema.fields.filter((f) => !f.required).map((f) => f.id)).toEqual([
      'creditHistoryMonths',
    ]);
  });
});
