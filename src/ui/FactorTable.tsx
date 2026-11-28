import { ScrollRegion } from './ScrollRegion';
import type { ScoreResult } from '../domain/types';
import { pad2, STATUS_TEXT } from './format';

interface Props {
  result: ScoreResult;
  stale: boolean;
}

/** One row per evaluated rule; contributions reconcile to the score. */
export function FactorTable({ result, stale }: Props) {
  const total = result.contributions.reduce((s, c) => s + c.weightApplied, 0);
  const reconciles = total === result.score;

  return (
    <section
      className="section section--factors"
      aria-labelledby="factors-heading"
      data-stale={stale ? 'true' : undefined}
    >
      <p className="eyebrow">04 / Factor detail</p>
      <h2 id="factors-heading" className="section__title">
        Make every factor visible.
      </h2>
      <ScrollRegion label={`Factor detail, rule set ${result.ruleSetVersion}`}>
        <table className="table table--factors" data-testid="factor-table">
          <caption className="sr-only">
            Factor contributions for rule set {result.ruleSetVersion}
          </caption>
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Status</th>
              <th scope="col">Rule</th>
              <th scope="col">Condition</th>
              <th scope="col" className="num">
                Weight
              </th>
              <th scope="col" className="num">
                Contribution
              </th>
            </tr>
          </thead>
          <tbody>
            {result.contributions.map((c, i) => {
              const s = STATUS_TEXT[c.status];
              return (
                <tr key={c.ruleId} data-status={c.status} data-rule-id={c.ruleId}>
                  <td className="rownum">{pad2(i + 1)}</td>
                  <td className="status-cell">
                    <span className="status-icon" aria-hidden="true">
                      {s.icon}
                    </span>
                    {s.text}
                  </td>
                  <td>
                    <span className="cell-strong">{c.ruleName}</span>
                    <span className="cell-id">{c.ruleId}</span>
                    <span className="cell-expl">{c.explanation}</span>
                  </td>
                  <td>{c.condition}</td>
                  <td className="num">{c.weightConfigured}</td>
                  <td className="num contribution">
                    {c.weightApplied > 0 ? `+${c.weightApplied}` : '0'}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={2}>
                Total = score
              </th>
              <td colSpan={3}>
                {reconciles ? (
                  <span className="reconcile">
                    <span aria-hidden="true">✓ </span>Contributions reconcile to score
                  </span>
                ) : (
                  <span className="reconcile reconcile--bad">
                    <span aria-hidden="true">✗ </span>Contributions do not reconcile
                  </span>
                )}
              </td>
              <td className="num total" data-testid="factor-total">
                {total}
              </td>
            </tr>
          </tfoot>
        </table>
      </ScrollRegion>
    </section>
  );
}
