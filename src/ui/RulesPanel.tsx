import { ScrollRegion } from './ScrollRegion';
import { useId } from 'react';
import type { RuleSetSource, LoadedRuleSet } from '../adapters/rulesetLoader';
import { describeCondition } from '../domain/operators';
import type { ValidatedRuleSet } from '../domain/types';
import { pad2 } from './format';

interface Props {
  releases: readonly RuleSetSource[];
  demos: readonly RuleSetSource[];
  selectedKey: string;
  loaded: LoadedRuleSet | null;
  onSelect: (key: string) => void;
}

function statusChip(loaded: LoadedRuleSet | null): string {
  if (!loaded) return 'VALIDATING…';
  if (!loaded.result.ok) return 'FAILED VALIDATION';
  const rs = loaded.result.ruleSet;
  if (rs.status === 'signed_off' && rs.approvedBy)
    return `SIGNED OFF · ${rs.approvedBy.toUpperCase()}`;
  return `${rs.status.toUpperCase()} · PENDING APPROVAL`;
}

function bandRanges(rs: ValidatedRuleSet) {
  return rs.riskBands.map((b, i) => {
    const next = rs.riskBands[i + 1];
    return { ...b, to: next ? next.min - 1 : rs.score.max };
  });
}

export function RulesPanel({ releases, demos, selectedKey, loaded, onSelect }: Props) {
  const selectId = useId();
  const rs = loaded?.result.ok ? loaded.result.ruleSet : null;

  return (
    <section className="section" aria-labelledby="rules-heading">
      <p className="eyebrow">02 / Scoring rules</p>
      <h2 id="rules-heading" className="section__title">
        Rule set
      </h2>

      <div className="version-row">
        <div className="version-row__select">
          <label className="field__label" htmlFor={selectId}>
            Rule-set version
          </label>
          <select
            id={selectId}
            className="control"
            value={selectedKey}
            onChange={(e) => onSelect(e.target.value)}
          >
            {releases.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
            {demos.length > 0 ? (
              <optgroup label="Invalid configs (demo only)">
                {demos.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </optgroup>
            ) : null}
          </select>
        </div>
        <span className="chip" data-testid="ruleset-status">
          {statusChip(loaded)}
        </span>
      </div>

      {rs ? (
        <>
          <p className="section__lede">{rs.description}</p>
          <ScrollRegion label={`Rules in rule set ${rs.ruleSetVersion}`}>
            <table className="table table--rules">
              <caption className="sr-only">Rules in rule set {rs.ruleSetVersion}</caption>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Rule</th>
                  <th scope="col">Condition</th>
                  <th scope="col" className="num">
                    Weight
                  </th>
                  <th scope="col">Enabled</th>
                </tr>
              </thead>
              <tbody>
                {rs.rules.map((rule, i) => {
                  const field = rs.fieldIndex[rule.field];
                  return (
                    <tr key={rule.id} data-disabled={rule.enabled ? undefined : 'true'}>
                      <td className="rownum">{pad2(i + 1)}</td>
                      <td>
                        <span className="cell-strong">{rule.name}</span>
                        <span className="cell-id">{rule.id}</span>
                      </td>
                      <td>
                        {field ? (
                          <>
                            <span className="cell-field">{field.label}</span>{' '}
                            {describeCondition(rule, field)}
                          </>
                        ) : null}
                      </td>
                      <td className="num">{rule.weight}</td>
                      <td>{rule.enabled ? 'Yes' : 'No — disabled'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </ScrollRegion>

          <div className="defs">
            <div>
              <h3 className="defs__title">Review-priority bands</h3>
              <dl className="defs__list">
                {bandRanges(rs).map((b) => (
                  <div key={b.id} className="defs__row">
                    <dt>
                      {b.label}
                      <span className="cell-id">
                        {b.min}–{b.to}
                      </span>
                    </dt>
                    <dd>{b.meaning}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div>
              <h3 className="defs__title">High-risk human-review flag</h3>
              <p className="defs__text">
                Raised when the score is <strong>{rs.highRisk.scoreAtOrAbove} or higher</strong>
                {rs.highRisk.triggerRuleIds.length > 0 ? (
                  <>
                    , or when any of these rules matches:{' '}
                    <strong>{rs.highRisk.triggerRuleIds.join(', ')}</strong>
                  </>
                ) : null}
                . The flag routes attention to a reviewer. It is separate from the band and decides
                nothing.
              </p>
            </div>
          </div>
        </>
      ) : loaded === null ? (
        <p className="section__lede">Loading and validating the rule set…</p>
      ) : (
        <p className="section__lede">
          This rule set did not pass validation, so its rules are not shown and nothing can be
          scored with it.
        </p>
      )}
    </section>
  );
}
