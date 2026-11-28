import { describe, expect, it } from 'vitest';
import type { ScoreResult } from '../../src/domain/types';
import { evaluate } from '../../src/domain/scorer';
import {
  canEvaluate,
  canExport,
  initialReviewState as S0,
  reviewReducer as r,
  type ConfigProblem,
  type ReviewEvent,
  type ReviewState,
} from '../../src/state/reviewMachine';
import { ctx, fixture, mustInput, RS } from '../helpers';

const result: ScoreResult = evaluate(mustInput(fixture('FX-01').profile), RS['1.0.0'], ctx());
const problem: ConfigProblem = {
  source: 'fixtures/invalid-configs/unknown-operator.json',
  ruleSetVersion: null,
  issues: [{ code: 'UNKNOWN_OPERATOR', path: '/rules/0/operator', message: 'x' }],
};
const values = { annualIncome: '900000', debtToIncomeRatio: '32' };
const run = (...events: ReviewEvent[]) => events.reduce<ReviewState>(r, S0);
const complete = () =>
  run(
    { type: 'SAMPLE_LOADED', values, issues: [] },
    { type: 'EVALUATE_REQUESTED', token: 1 },
    { type: 'EVALUATION_SUCCEEDED', token: 1, result },
  );

describe('review state machine', () => {
  it('starts empty with nothing to evaluate or export', () => {
    expect(S0.status).toBe('empty');
    expect(canEvaluate(S0, false)).toBe(false);
    expect(canExport(S0)).toBe(false);
  });

  it('empty → editing on first edit, back to empty when cleared', () => {
    const s = run({ type: 'FIELD_CHANGED', field: 'annualIncome', value: '1' });
    expect(s.status).toBe('editing');
    expect(r(s, { type: 'FIELD_CHANGED', field: 'annualIncome', value: ' ' }).status).toBe('empty');
    expect(r(s, { type: 'CLEAR_REQUESTED' }).status).toBe('empty');
  });

  it('ignores a no-op edit', () => {
    const s = run({ type: 'FIELD_CHANGED', field: 'a', value: '1' });
    expect(r(s, { type: 'FIELD_CHANGED', field: 'a', value: '1' })).toBe(s);
  });

  it('editing → evaluating → complete', () => {
    const s = complete();
    expect(s.status).toBe('complete');
    expect(s.result).toBe(result);
    expect(canExport(s)).toBe(true);
    expect(canEvaluate(s, true)).toBe(true);
  });

  it('evaluating disables Evaluate (no double submit) and Export', () => {
    const s = run(
      { type: 'SAMPLE_LOADED', values, issues: [] },
      { type: 'EVALUATE_REQUESTED', token: 1 },
    );
    expect(s.status).toBe('evaluating');
    expect(canEvaluate(s, true)).toBe(false);
    expect(canExport(s)).toBe(false);
    expect(r(s, { type: 'EVALUATE_REQUESTED', token: 2 })).toBe(s);
  });

  it('discards out-of-date results by request token', () => {
    const s = run(
      { type: 'SAMPLE_LOADED', values, issues: [] },
      { type: 'EVALUATE_REQUESTED', token: 2 },
    );
    expect(r(s, { type: 'EVALUATION_SUCCEEDED', token: 1, result })).toBe(s);
    expect(r(s, { type: 'EVALUATION_INVALID', token: 1, issues: [] })).toBe(s);
    expect(r(s, { type: 'EVALUATION_FAILED', token: 1, problem })).toBe(s);
    // An edit while evaluating cancels the request.
    const edited = r(s, { type: 'FIELD_CHANGED', field: 'annualIncome', value: '1' });
    expect(r(edited, { type: 'EVALUATION_SUCCEEDED', token: 2, result }).result).toBeNull();
  });

  it('complete → editing marks the result stale and disables export', () => {
    const s = r(complete(), { type: 'FIELD_CHANGED', field: 'annualIncome', value: '1' });
    expect(s.status).toBe('editing');
    expect(s.stale).toBe(true);
    expect(s.result).toBe(result);
    expect(canExport(s)).toBe(false);
  });

  it('changing the rule-set version after evaluation marks the result stale', () => {
    const s = r(complete(), { type: 'RULESET_VALID' });
    expect(s.stale).toBe(true);
    expect(canExport(s)).toBe(false);
  });

  it('invalid input → invalid state, focus requested, Evaluate blocked until an edit', () => {
    const issues = [{ field: 'debtToIncomeRatio', code: 'OUT_OF_RANGE' as const, message: 'm' }];
    const s = run({ type: 'SAMPLE_LOADED', values, issues });
    expect(s.status).toBe('invalid');
    expect(s.focusRequest).toBe(1);
    expect(canEvaluate(s, true)).toBe(false);
    const edited = r(s, { type: 'FIELD_CHANGED', field: 'debtToIncomeRatio', value: '30' });
    expect(edited.status).toBe('editing');
    expect(edited.issues).toEqual([]);
    expect(canEvaluate(edited, true)).toBe(true);
  });

  it('evaluation rejected by validation → invalid with issues', () => {
    const issues = [{ field: 'annualIncome', code: 'COMMA' as const, message: 'm' }];
    const s = run(
      { type: 'SAMPLE_LOADED', values, issues: [] },
      { type: 'EVALUATE_REQUESTED', token: 1 },
      { type: 'EVALUATION_INVALID', token: 1, issues },
    );
    expect(s.status).toBe('invalid');
    expect(s.issues).toEqual(issues);
    expect(s.focusRequest).toBe(1);
  });

  it('config error: no result, nothing enabled, no fallback; recovers on a valid version', () => {
    const s = r(complete(), { type: 'RULESET_INVALID', problem });
    expect(s.status).toBe('configError');
    expect(s.result).toBeNull();
    expect(canEvaluate(s, true)).toBe(false);
    expect(canExport(s)).toBe(false);
    // Edits and samples keep the config error.
    expect(r(s, { type: 'FIELD_CHANGED', field: 'x', value: '1' }).status).toBe('configError');
    expect(r(s, { type: 'SAMPLE_LOADED', values, issues: [] }).status).toBe('configError');
    expect(r(s, { type: 'CLEAR_CONFIRMED' }).status).toBe('configError');
    const back = r(s, { type: 'RULESET_VALID' });
    expect(back.status).toBe('editing');
    expect(back.configProblem).toBeNull();
  });

  it('returning to a valid version keeps pending input issues', () => {
    const issues = [{ field: 'annualIncome', code: 'COMMA' as const, message: 'm' }];
    const s = run(
      { type: 'SAMPLE_LOADED', values, issues },
      { type: 'RULESET_INVALID', problem },
      { type: 'RULESET_VALID' },
    );
    expect(s.status).toBe('invalid');
  });

  it('scoring failure → configError with no score', () => {
    const s = run(
      { type: 'SAMPLE_LOADED', values, issues: [] },
      { type: 'EVALUATE_REQUESTED', token: 1 },
      { type: 'EVALUATION_FAILED', token: 1, problem },
    );
    expect(s.status).toBe('configError');
    expect(s.result).toBeNull();
  });

  it('export failure keeps the identical result; retry success returns to complete', () => {
    const done = complete();
    const failed = r(done, { type: 'EXPORT_FAILED' });
    expect(failed.status).toBe('exportError');
    expect(failed.result).toBe(done.result);
    expect(canExport(failed)).toBe(true);
    expect(canEvaluate(failed, true)).toBe(true);
    expect(r(failed, { type: 'EXPORT_SUCCEEDED' }).status).toBe('complete');
  });

  it('ignores export events when export is not allowed', () => {
    expect(r(S0, { type: 'EXPORT_FAILED' })).toBe(S0);
    expect(r(S0, { type: 'EXPORT_SUCCEEDED' })).toBe(S0);
  });

  it('Clear asks for confirmation when a result exists', () => {
    const asked = r(complete(), { type: 'CLEAR_REQUESTED' });
    expect(asked.confirmingClear).toBe(true);
    expect(asked.result).toBe(result);
    expect(r(asked, { type: 'CLEAR_CANCELLED' }).confirmingClear).toBe(false);
    const cleared = r(asked, { type: 'CLEAR_REQUESTED' });
    expect(cleared.status).toBe('empty');
    expect(cleared.result).toBeNull();
    expect(r(asked, { type: 'CLEAR_CONFIRMED' })).toMatchObject({ status: 'empty', values: {} });
  });

  it('Evaluate is disabled until required fields are present', () => {
    const s = run({ type: 'FIELD_CHANGED', field: 'annualIncome', value: '1' });
    expect(canEvaluate(s, false)).toBe(false);
    expect(canEvaluate(s, true)).toBe(true);
  });
});
