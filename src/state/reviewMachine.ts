import type { ScoreResult } from '../domain/types';
import type { ConfigIssue } from '../validation/configValidator';
import type { FieldIssue } from '../validation/inputValidator';

/**
 * Explicit review state machine (Section 8.2). Pure: no React, no side effects.
 *
 *   empty ──edit/load──▶ editing ──Evaluate──▶ evaluating ──▶ complete
 *     ▲                    │  ▲                    │              │
 *     │                    │  └──edit (stale)──────┼──────────────┤
 *     └──── clear ─────────┤                       └──▶ invalid   └──export fails──▶ exportError
 *                          └── invalid rule set ──▶ configError
 */

export type ReviewStatus =
  'empty' | 'editing' | 'invalid' | 'evaluating' | 'configError' | 'complete' | 'exportError';

export type FormValues = Readonly<Record<string, string>>;

export interface ConfigProblem {
  /** Repository-relative path of the rule-set file. */
  readonly source: string;
  readonly ruleSetVersion: string | null;
  readonly issues: readonly ConfigIssue[];
}

export interface ReviewState {
  readonly status: ReviewStatus;
  readonly values: FormValues;
  readonly result: ScoreResult | null;
  /** True when inputs or the rule-set version changed after `result` was produced. */
  readonly stale: boolean;
  readonly issues: readonly FieldIssue[];
  readonly configProblem: ConfigProblem | null;
  /** Token of the evaluation in flight. Results with any other token are discarded. */
  readonly pendingToken: number | null;
  /** Incremented whenever focus should move to the first invalid field. */
  readonly focusRequest: number;
  readonly confirmingClear: boolean;
}

export type ReviewEvent =
  | { readonly type: 'FIELD_CHANGED'; readonly field: string; readonly value: string }
  | {
      readonly type: 'SAMPLE_LOADED';
      readonly values: FormValues;
      readonly issues: readonly FieldIssue[];
    }
  | { readonly type: 'CLEAR_REQUESTED' }
  | { readonly type: 'CLEAR_CANCELLED' }
  | { readonly type: 'CLEAR_CONFIRMED' }
  | { readonly type: 'EVALUATE_REQUESTED'; readonly token: number }
  | { readonly type: 'EVALUATION_SUCCEEDED'; readonly token: number; readonly result: ScoreResult }
  | {
      readonly type: 'EVALUATION_INVALID';
      readonly token: number;
      readonly issues: readonly FieldIssue[];
    }
  | { readonly type: 'EVALUATION_FAILED'; readonly token: number; readonly problem: ConfigProblem }
  | { readonly type: 'RULESET_VALID' }
  | { readonly type: 'RULESET_INVALID'; readonly problem: ConfigProblem }
  | { readonly type: 'EXPORT_SUCCEEDED' }
  | { readonly type: 'EXPORT_FAILED' };

export const initialReviewState: ReviewState = {
  status: 'empty',
  values: {},
  result: null,
  stale: false,
  issues: [],
  configProblem: null,
  pendingToken: null,
  focusRequest: 0,
  confirmingClear: false,
};

const hasAnyValue = (values: FormValues) => Object.values(values).some((v) => v.trim() !== '');

/** Where the machine rests when nothing is in flight and the config is valid. */
function resting(values: FormValues, result: ScoreResult | null): ReviewStatus {
  return result || hasAnyValue(values) ? 'editing' : 'empty';
}

export function reviewReducer(state: ReviewState, event: ReviewEvent): ReviewState {
  const configBlocked = state.configProblem !== null;

  switch (event.type) {
    case 'FIELD_CHANGED': {
      if (state.values[event.field] === event.value) return state;
      const values = { ...state.values, [event.field]: event.value };
      return {
        ...state,
        values,
        status: configBlocked ? 'configError' : resting(values, state.result),
        stale: state.result !== null,
        issues: state.issues.filter((i) => i.field !== event.field),
        pendingToken: null,
        confirmingClear: false,
      };
    }

    case 'SAMPLE_LOADED': {
      const invalid = event.issues.length > 0;
      let status: ReviewStatus = resting(event.values, state.result);
      if (invalid) status = 'invalid';
      if (configBlocked) status = 'configError';
      return {
        ...state,
        values: event.values,
        status,
        stale: state.result !== null,
        issues: event.issues,
        pendingToken: null,
        focusRequest: invalid ? state.focusRequest + 1 : state.focusRequest,
        confirmingClear: false,
      };
    }

    case 'CLEAR_REQUESTED':
      if (state.result !== null && !state.confirmingClear) {
        return { ...state, confirmingClear: true };
      }
      return reviewReducer(state, { type: 'CLEAR_CONFIRMED' });

    case 'CLEAR_CANCELLED':
      return { ...state, confirmingClear: false };

    case 'CLEAR_CONFIRMED':
      return {
        ...initialReviewState,
        configProblem: state.configProblem,
        status: configBlocked ? 'configError' : 'empty',
        focusRequest: state.focusRequest,
      };

    case 'EVALUATE_REQUESTED':
      if (!canEvaluate(state, true)) return state;
      return {
        ...state,
        status: 'evaluating',
        pendingToken: event.token,
        confirmingClear: false,
      };

    case 'EVALUATION_SUCCEEDED':
      if (event.token !== state.pendingToken) return state;
      return {
        ...state,
        status: 'complete',
        result: event.result,
        stale: false,
        issues: [],
        pendingToken: null,
      };

    case 'EVALUATION_INVALID':
      if (event.token !== state.pendingToken) return state;
      return {
        ...state,
        status: 'invalid',
        issues: event.issues,
        stale: state.result !== null,
        pendingToken: null,
        focusRequest: state.focusRequest + 1,
      };

    case 'EVALUATION_FAILED':
      if (event.token !== state.pendingToken) return state;
      return {
        ...state,
        status: 'configError',
        configProblem: event.problem,
        result: null,
        stale: false,
        pendingToken: null,
      };

    case 'RULESET_VALID':
      return {
        ...state,
        configProblem: null,
        status: state.issues.length > 0 ? 'invalid' : resting(state.values, state.result),
        stale: state.result !== null,
        pendingToken: null,
      };

    case 'RULESET_INVALID':
      return {
        ...state,
        configProblem: event.problem,
        status: 'configError',
        // Fail closed: no result is shown while the configuration is invalid.
        result: null,
        stale: false,
        pendingToken: null,
        confirmingClear: false,
      };

    case 'EXPORT_FAILED':
      if (!canExport(state)) return state;
      return { ...state, status: 'exportError' };

    case 'EXPORT_SUCCEEDED':
      if (!canExport(state)) return state;
      return { ...state, status: 'complete' };
  }
}

/** Evaluate is available when nothing blocks it and every required field has a value. */
export function canEvaluate(state: ReviewState, requiredPresent: boolean): boolean {
  if (!requiredPresent) return false;
  return (
    state.status !== 'evaluating' && state.status !== 'configError' && state.status !== 'invalid'
  );
}

/** Export is available only for a complete, current result. */
export function canExport(state: ReviewState): boolean {
  return (
    (state.status === 'complete' || state.status === 'exportError') &&
    state.result !== null &&
    !state.stale
  );
}
