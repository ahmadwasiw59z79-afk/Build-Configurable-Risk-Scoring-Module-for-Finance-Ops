import type { ScoreResult } from '../domain/types';

export interface ScaleMarks {
  /** Band lower bounds and labels from the rule set that produced the result. */
  readonly bands: readonly { readonly id: string; readonly label: string; readonly min: number }[];
  /** The high-risk score threshold. */
  readonly threshold: number;
}

interface Props {
  result: ScoreResult;
  marks: ScaleMarks | null;
}

/** "Low review priority" → "Low" for the compact tick labels. */
const shortLabel = (label: string) => label.replace(/\s+review priority$/i, '');

/**
 * Score composition: each matched factor is a segment on the score axis, in
 * configuration order, so the reviewer sees what the number is made of. Band
 * edges and the flag threshold are marked. Purely visual: the same facts are
 * in the factor table and the band/flag text, so it is hidden from assistive
 * technology to avoid repeating them.
 */
export function ScoreScale({ result, marks }: Props) {
  const { min, max } = result.scoreRange;
  const span = max - min;
  if (span <= 0) return null;
  const pct = (v: number) => `${((v - min) / span) * 100}%`;
  const matched = result.contributions.filter((c) => c.weightApplied > 0);

  return (
    <div className="scale" aria-hidden="true" data-testid="score-scale">
      {marks ? (
        <div className="scale__above">
          <span className="scale__flag-label" style={{ left: pct(marks.threshold) }}>
            Flag ≥ {marks.threshold}
          </span>
        </div>
      ) : null}
      <div className="scale__track">
        {matched.map((c) => (
          <span
            key={c.ruleId}
            className="scale__seg"
            style={{ width: pct(min + c.weightApplied) }}
            title={`${c.ruleName} +${c.weightApplied}`}
          />
        ))}
        {marks ? (
          <span
            className="scale__threshold"
            style={{ left: pct(marks.threshold) }}
            title={`Flag threshold ${marks.threshold}`}
          />
        ) : null}
      </div>
      <div className="scale__ticks">
        {marks
          ? marks.bands.map((b) => (
              <span
                key={b.id}
                className={`scale__tick${b.id === result.riskBand.id ? ' scale__tick--active' : ''}`}
                style={{ left: pct(b.min) }}
              >
                <span className="scale__tick-num">{b.min}</span>
                <span className="scale__tick-label">{shortLabel(b.label)}</span>
              </span>
            ))
          : null}
        <span className="scale__tick scale__tick--end" style={{ left: '100%' }}>
          <span className="scale__tick-num">{max}</span>
        </span>
      </div>
    </div>
  );
}
