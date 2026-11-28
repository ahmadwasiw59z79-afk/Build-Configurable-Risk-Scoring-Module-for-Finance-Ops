/**
 * The only module allowed to call `console` (lint-enforced).
 *
 * The diagnostic event type admits identifiers and codes only. There is no
 * free-text or value field, so applicant values cannot be logged.
 */
export type DiagCategory = 'config' | 'input' | 'scoring' | 'export' | 'app';

export interface DiagEvent {
  readonly category: DiagCategory;
  /** A machine code such as "UNKNOWN_OPERATOR" or "EXPORT_FAILED". */
  readonly code: Uppercase<string>;
  readonly ruleId?: string;
  /** A field id from the input schema, never a field value. */
  readonly field?: string;
  readonly ruleSetVersion?: string;
}

export type LogSink = (event: DiagEvent) => void;

const SAFE_ID = /^[A-Za-z0-9_.\-/]{1,80}$/;

/** Drops anything that does not look like an identifier. */
function sanitize(event: DiagEvent): DiagEvent {
  const out: { -readonly [K in keyof DiagEvent]: DiagEvent[K] } = {
    category: event.category,
    code: (SAFE_ID.test(event.code) ? event.code : 'INVALID_CODE') as Uppercase<string>,
  };
  if (event.ruleId && SAFE_ID.test(event.ruleId)) out.ruleId = event.ruleId;
  if (event.field && SAFE_ID.test(event.field)) out.field = event.field;
  if (event.ruleSetVersion && SAFE_ID.test(event.ruleSetVersion))
    out.ruleSetVersion = event.ruleSetVersion;
  return out;
}

const consoleSink: LogSink = (event) => {
  if (import.meta.env.DEV) console.info('[g495]', event);
};

let sink: LogSink = consoleSink;

export const logger = {
  diag(event: DiagEvent): void {
    sink(sanitize(event));
  },
  /** Test seam. */
  setSink(next: LogSink | null): void {
    sink = next ?? consoleSink;
  },
};
