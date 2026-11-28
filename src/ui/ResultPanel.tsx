import type { ScoreResult } from '../domain/types';
import type { ConfigProblem, ReviewStatus } from '../state/reviewMachine';
import { formatTimestamp, reasonText, shortId } from './format';
import { ScoreScale, type ScaleMarks } from './ScoreScale';

interface Props {
  status: ReviewStatus;
  result: ScoreResult | null;
  stale: boolean;
  configProblem: ConfigProblem | null;
  /** Band edges and flag threshold of the rule set that produced `result`, if known. */
  scaleMarks?: ScaleMarks | null;
}

function FlagIcon() {
  return (
    <svg className="flag__icon" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
      <path d="M4 2h2v16H4z" fill="currentColor" />
      <path d="M6 3h10l-2.5 4L16 11H6z" fill="currentColor" />
    </svg>
  );
}

function ConfigErrorBody({ problem }: { problem: ConfigProblem }) {
  return (
    <div className="config-error" role="alert">
      <p className="result__eyebrow">Configuration error</p>
      <h2 className="config-error__title">No score is shown.</h2>
      <p className="config-error__text">
        Rule set <code>{problem.source}</code>
        {problem.ruleSetVersion ? ` (version ${problem.ruleSetVersion})` : ''} failed validation.
        The app does not fall back to another version. Fix the file and run{' '}
        <code>npm run validate:config</code>, or choose a valid version.
      </p>
      <ol className="config-error__list">
        {problem.issues.map((issue, i) => (
          <li key={`${issue.code}-${issue.path}-${i}`}>
            <span className="config-error__code">{issue.code}</span>
            <span className="config-error__where">
              {issue.path}
              {issue.ruleId ? ` · ${issue.ruleId}` : ''}
            </span>
            <span className="config-error__msg">{issue.message}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function ResultPanel({ status, result, stale, configProblem, scaleMarks = null }: Props) {
  const nameOf = (ruleId: string) =>
    result?.contributions.find((c) => c.ruleId === ruleId)?.ruleName;

  return (
    <section
      className="result"
      aria-labelledby="result-heading"
      data-state={status}
      data-stale={stale ? 'true' : undefined}
    >
      <p className="result__eyebrow" id="result-heading">
        03 / Scoring output
      </p>

      {status === 'configError' && configProblem ? (
        <ConfigErrorBody problem={configProblem} />
      ) : (
        <div aria-live="polite" aria-busy={status === 'evaluating'}>
          {status === 'evaluating' ? (
            <p className="result__placeholder" role="status">
              Evaluating…
            </p>
          ) : null}

          {!result && status !== 'evaluating' ? (
            <p className="result__placeholder">
              No score yet. Complete the required fields or load a synthetic sample, then select
              Evaluate.
            </p>
          ) : null}

          {result ? (
            <div
              className="result__body"
              data-testid="result"
              data-evaluation-id={result.evaluationId}
            >
              {stale ? (
                <p className="stale-banner" role="status">
                  <span className="stale-banner__tag">Stale</span>
                  Inputs changed since this evaluation. Re-evaluate to update.
                </p>
              ) : null}

              <div className="result__headline">
                <div className="score">
                  <p className="score__value" data-testid="score">
                    {result.score}
                  </p>
                  <p className="score__scale">
                    / {result.scoreRange.max} · higher = more review attention
                  </p>
                </div>
                <div className="band">
                  <p className="band__label" data-testid="band">
                    {result.riskBand.label}
                  </p>
                  <p className="band__meaning">{result.riskBand.meaning}</p>
                </div>
              </div>

              <ScoreScale result={result} marks={scaleMarks} />

              <div className="flag-region" role="status" data-testid="flag">
                {result.highRisk ? (
                  <div className="flag">
                    <FlagIcon />
                    <div>
                      <p className="flag__title">Flagged for human review</p>
                      <ul className="flag__reasons">
                        {result.highRiskReasons.map((r) => (
                          <li key={r.type === 'trigger_rule' ? r.ruleId : 'threshold'}>
                            {reasonText(
                              r,
                              r.type === 'trigger_rule' ? nameOf(r.ruleId) : undefined,
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : (
                  <p className="flag-none">
                    <span aria-hidden="true">○ </span>Not flagged for human review. Standard review
                    applies.
                  </p>
                )}
              </div>

              <p className="result__meta" data-testid="result-meta">
                <span>Rule-set {result.ruleSetVersion}</span>
                <span aria-hidden="true"> / </span>
                <span>Evaluated {formatTimestamp(result.evaluatedAt)}</span>
                <span aria-hidden="true"> / </span>
                <span title={result.evaluationId}>
                  ID {shortId(result.evaluationId)}
                  <span aria-hidden="true">…</span>
                </span>
              </p>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
