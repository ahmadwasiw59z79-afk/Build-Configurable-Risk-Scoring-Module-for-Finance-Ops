import { useId, useState } from 'react';
import { validateReleaseNow, type RuleSetSource } from '../adapters/rulesetLoader';
import { compareResults, type Comparison, type RuleDiff, type RuleSide } from '../domain/compare';
import { evaluate } from '../domain/scorer';
import type { ScoreResult } from '../domain/types';
import type { FormValues } from '../state/reviewMachine';
import { applicantSchema } from '../validation/applicantSchema';
import { validateApplicantInput } from '../validation/inputValidator';
import { pad2, STATUS_TEXT } from './format';
import { ScrollRegion } from './ScrollRegion';

interface Props {
  releases: readonly RuleSetSource[];
  values: FormValues;
  /** The current, non-stale result. */
  result: ScoreResult;
}

type Outcome = ({ ok: true; comparison: Comparison } | { ok: false; message: string }) & {
  /** The result this outcome was computed for; a newer result hides it. */
  readonly forResult: ScoreResult;
};

const CHANGE_TEXT: Record<RuleDiff['change'], string> = {
  unchanged: '—',
  rule_changed: 'Rule changed; same outcome',
  outcome_changed: 'Outcome changed',
  added: 'Added',
  removed: 'Removed',
};

function Side({ s }: { s: RuleSide | null }) {
  if (!s) return <span className="cell-id">Not in this version</span>;
  const st = STATUS_TEXT[s.status];
  return (
    <>
      <span className="cell-strong">
        <span aria-hidden="true">{st.icon} </span>
        {st.text} · {s.weightApplied > 0 ? `+${s.weightApplied}` : '0'}
      </span>
      <span className="cell-id">
        {s.condition} · weight {s.weightConfigured}
      </span>
    </>
  );
}

/** FR-13 (stretch): the same profile under two rule-set versions, with a per-rule diff. */
export function ComparePanel({ releases, values, result }: Props) {
  const selectId = useId();
  const others = releases.filter((r) => r.label !== result.ruleSetVersion);
  const [otherKey, setOtherKey] = useState(others[0]?.key ?? '');
  const [stored, setOutcome] = useState<Outcome | null>(null);
  const outcome = stored?.forResult === result ? stored : null;

  if (others.length === 0) return null;

  const run = () => {
    const src = others.find((r) => r.key === otherKey);
    if (!src) return;
    const loaded = validateReleaseNow(src);
    if (!loaded.result.ok) {
      setOutcome({
        forResult: result,
        ok: false,
        message: `Version ${src.label} failed validation (${loaded.result.issues[0]?.code ?? 'UNKNOWN'}). Nothing to compare.`,
      });
      return;
    }
    const parsed = validateApplicantInput(values, applicantSchema);
    if (!parsed.ok) {
      setOutcome({
        forResult: result,
        ok: false,
        message: 'The profile is no longer valid. Re-evaluate first.',
      });
      return;
    }
    try {
      const other = evaluate(parsed.input, loaded.result.ruleSet, {
        evaluationId: result.evaluationId,
        now: () => new Date(result.evaluatedAt),
      });
      setOutcome({ forResult: result, ok: true, comparison: compareResults(result, other) });
    } catch {
      setOutcome({
        forResult: result,
        ok: false,
        message: 'The comparison version could not produce a trustworthy score.',
      });
    }
  };

  const c = outcome?.ok ? outcome.comparison : null;
  const changed = c ? c.rows.filter((r) => r.change !== 'unchanged').length : 0;

  return (
    <section className="section section--compare" aria-labelledby="compare-heading">
      <p className="eyebrow">06 / Compare versions</p>
      <h2 id="compare-heading" className="section__title">
        Same profile, another rule set
      </h2>
      <p className="section__lede">
        See how this profile scores under another rule-set version, rule by rule. Comparisons are
        for review only and are not exported.
      </p>
      <div className="version-row">
        <div className="version-row__select">
          <label className="field__label" htmlFor={selectId}>
            Compare {result.ruleSetVersion} with
          </label>
          <select
            id={selectId}
            className="control"
            value={otherKey}
            onChange={(e) => {
              setOtherKey(e.target.value);
              setOutcome(null);
            }}
          >
            {others.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <button type="button" className="btn btn--secondary" onClick={run}>
          Compare
        </button>
      </div>

      <div aria-live="polite">
        {outcome && !outcome.ok ? <p className="field__error">{outcome.message}</p> : null}
        {c ? (
          <div data-testid="comparison">
            <p className="compare-summary" data-testid="compare-summary">
              <span>
                {c.versionA}: <strong>{c.scoreA}</strong> · {c.bandA} ·{' '}
                {c.flagA ? 'flagged' : 'not flagged'}
              </span>
              <span aria-hidden="true"> → </span>
              <span className="sr-only"> compared with </span>
              <span>
                {c.versionB}: <strong>{c.scoreB}</strong> · {c.bandB} ·{' '}
                {c.flagB ? 'flagged' : 'not flagged'}
              </span>
              <span className="compare-delta">
                {c.scoreDelta === 0
                  ? 'No score change'
                  : `Score ${c.scoreDelta > 0 ? '+' : '−'}${Math.abs(c.scoreDelta)}`}{' '}
                · {changed} {changed === 1 ? 'rule differs' : 'rules differ'}
              </span>
            </p>
            <ScrollRegion label={`Per-rule comparison of ${c.versionA} and ${c.versionB}`}>
              <table className="table table--compare">
                <caption className="sr-only">
                  Per-rule comparison of rule sets {c.versionA} and {c.versionB}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">Rule</th>
                    <th scope="col">{c.versionA}</th>
                    <th scope="col">{c.versionB}</th>
                    <th scope="col">Difference</th>
                  </tr>
                </thead>
                <tbody>
                  {c.rows.map((row, i) => (
                    <tr key={row.ruleId} data-rule-id={row.ruleId} data-change={row.change}>
                      <td className="rownum">{pad2(i + 1)}</td>
                      <td>
                        <span className="cell-strong">{row.ruleName}</span>
                        <span className="cell-id">{row.ruleId}</span>
                      </td>
                      <td>
                        <Side s={row.a} />
                      </td>
                      <td>
                        <Side s={row.b} />
                      </td>
                      <td className="change-cell">{CHANGE_TEXT[row.change]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollRegion>
          </div>
        ) : null}
      </div>
    </section>
  );
}
