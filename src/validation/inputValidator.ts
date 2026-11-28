import type {
  ApplicantSchema,
  EnumFieldDef,
  FieldDef,
  FieldValue,
  NumericFieldDef,
  ValidatedApplicantInput,
} from '../domain/types';

/**
 * Strict applicant-input validation (FR-02). Nothing is silently coerced.
 * Messages never echo the rejected value.
 */

export type FieldIssueCode =
  | 'REQUIRED'
  | 'UNKNOWN_FIELD'
  | 'INVALID_TYPE'
  | 'COMMA'
  | 'CURRENCY_SYMBOL'
  | 'EXPONENT'
  | 'NOT_FINITE'
  | 'NEGATIVE'
  | 'NOT_A_NUMBER'
  | 'NOT_WHOLE_NUMBER'
  | 'TOO_MANY_DECIMALS'
  | 'OUT_OF_RANGE'
  | 'INVALID_OPTION';

export interface FieldIssue {
  readonly field: string;
  readonly code: FieldIssueCode;
  readonly message: string;
}

export type InputValidationResult =
  | { readonly ok: true; readonly input: ValidatedApplicantInput }
  | { readonly ok: false; readonly issues: readonly FieldIssue[] };

/** Raw values, as typed into the form (strings) or loaded from a fixture. */
export type RawProfile = Readonly<Record<string, unknown>>;

const PLAIN_DECIMAL = /^\d+(\.\d+)?$/;
const CURRENCY = /[₹$€£¥]|\bINR\b|\bRs\.?/i;
const NON_FINITE = /^[+-]?(nan|inf|infinity)$/i;
const EXPONENT = /^[+-]?(\d+\.?\d*|\.\d+)e[+-]?\d+$/i;

const GROUPED = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

function rangeMessage(field: NumericFieldDef): string {
  const lo = field.unit === 'INR / year' ? GROUPED.format(field.min) : String(field.min);
  const hi = field.unit === 'INR / year' ? GROUPED.format(field.max) : String(field.max);
  if (field.type === 'integer') return `Enter a whole number from ${lo} to ${hi}.`;
  return `Enter a value from ${lo} to ${hi}.`;
}

type Parsed<T> = { ok: true; value: T } | { ok: false; code: FieldIssueCode; message: string };
const fail = (code: FieldIssueCode, message: string) => ({ ok: false, code, message }) as const;

function toText(raw: unknown): Parsed<string> {
  if (raw === undefined || raw === null) return { ok: true, value: '' };
  if (typeof raw === 'string') return { ok: true, value: raw.trim() };
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return fail('NOT_FINITE', 'Enter a finite number.');
    return { ok: true, value: String(raw) };
  }
  return fail('INVALID_TYPE', 'Enter this value as digits or select an option.');
}

function parseNumeric(text: string, field: NumericFieldDef): Parsed<number> {
  if (CURRENCY.test(text)) {
    return fail('CURRENCY_SYMBOL', 'Remove the currency symbol and enter digits only.');
  }
  if (text.includes(',')) {
    return fail('COMMA', 'Enter digits only, without commas or currency symbols.');
  }
  if (NON_FINITE.test(text)) return fail('NOT_FINITE', 'Enter a finite number.');
  if (EXPONENT.test(text)) {
    return fail('EXPONENT', 'Scientific notation is not accepted. Enter the full number.');
  }
  if (text.startsWith('-')) return fail('NEGATIVE', 'Negative values are not accepted.');
  if (!PLAIN_DECIMAL.test(text)) {
    return fail('NOT_A_NUMBER', 'Enter a number using digits and at most one decimal point.');
  }
  const decimals = text.includes('.') ? (text.split('.')[1] ?? '').length : 0;
  if (decimals > 0 && field.decimals === 0) {
    return fail('NOT_WHOLE_NUMBER', 'Enter a whole number, without decimals.');
  }
  if (decimals > field.decimals) {
    return fail('TOO_MANY_DECIMALS', `Use at most ${field.decimals} decimal places.`);
  }
  const value = Number(text);
  if (value < field.min || value > field.max) return fail('OUT_OF_RANGE', rangeMessage(field));
  return { ok: true, value };
}

function parseEnum(raw: unknown, field: EnumFieldDef): Parsed<string> {
  if (typeof raw !== 'string' || !field.options.some((o) => o.value === raw)) {
    return fail('INVALID_OPTION', 'Select one of the listed options.');
  }
  return { ok: true, value: raw };
}

function isEmpty(raw: unknown): boolean {
  return raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '');
}

function parseField(
  raw: unknown,
  field: FieldDef,
): Parsed<FieldValue> | { ok: true; value: undefined } {
  if (isEmpty(raw)) {
    return field.required ? fail('REQUIRED', 'Required.') : { ok: true, value: undefined };
  }
  if (field.type === 'enum') return parseEnum(raw, field);
  const text = toText(raw);
  if (!text.ok) return text;
  return parseNumeric(text.value, field);
}

export function validateApplicantInput(
  raw: RawProfile,
  schema: ApplicantSchema,
): InputValidationResult {
  const issues: FieldIssue[] = [];
  const values: Record<string, FieldValue> = {};

  for (const field of schema.fields) {
    const parsed = parseField(raw[field.id], field);
    if (!parsed.ok) issues.push({ field: field.id, code: parsed.code, message: parsed.message });
    else if (parsed.value !== undefined) values[field.id] = parsed.value;
  }

  const known = new Set(schema.fields.map((f) => f.id));
  for (const key of Object.keys(raw)) {
    if (!known.has(key)) {
      issues.push({
        field: key,
        code: 'UNKNOWN_FIELD',
        message: 'This field is not part of the input schema in use.',
      });
    }
  }

  if (issues.length > 0) return { ok: false, issues };
  return {
    ok: true,
    input: Object.freeze({
      inputSchemaVersion: schema.inputSchemaVersion,
      values: Object.freeze(values),
    }) as ValidatedApplicantInput,
  };
}

/** True when every required field has some (not necessarily valid) value. */
export function requiredFieldsPresent(raw: RawProfile, schema: ApplicantSchema): boolean {
  return schema.fields.every((f) => !f.required || !isEmpty(raw[f.id]));
}
