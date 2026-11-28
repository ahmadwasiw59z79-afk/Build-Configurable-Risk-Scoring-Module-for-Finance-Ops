interface Props {
  enabled: boolean;
  hint: string | null;
  failed: boolean;
  onExport: (kind: 'json' | 'csv') => void;
  onRetry: () => void;
}

export function ExportBar({ enabled, hint, failed, onExport, onRetry }: Props) {
  return (
    <section className="section section--export" aria-labelledby="export-heading">
      <p className="eyebrow">05 / Export</p>
      <h2 id="export-heading" className="section__title">
        Export summary
      </h2>
      <p className="section__lede">
        Exports contain the score, band, flag, rule-set version, timestamp and factor explanations.
        They contain no applicant values.
      </p>
      {failed ? (
        <div className="export-error" role="alert">
          <p>Export failed — your evaluation is unchanged. Try again.</p>
          <button type="button" className="btn btn--primary" onClick={onRetry}>
            Retry export
          </button>
        </div>
      ) : null}
      <div className="actions">
        <button
          type="button"
          className="btn btn--secondary"
          disabled={!enabled}
          onClick={() => onExport('json')}
        >
          Export JSON
        </button>
        <button
          type="button"
          className="btn btn--secondary"
          disabled={!enabled}
          onClick={() => onExport('csv')}
        >
          Export CSV
        </button>
        {hint ? <p className="actions__hint">{hint}</p> : null}
      </div>
    </section>
  );
}
