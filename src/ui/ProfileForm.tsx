import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import type { SampleSummary } from '../adapters/ApplicantSource';
import type { ApplicantSchema, FieldDef } from '../domain/types';
import type { FormValues } from '../state/reviewMachine';
import type { FieldIssue } from '../validation/inputValidator';
import { rangeText, unitLabel } from './format';

interface FieldProps {
  field: FieldDef;
  value: string;
  issue: FieldIssue | undefined;
  onChange: (value: string) => void;
}

export const fieldDomId = (fieldId: string) => `field-${fieldId}`;

function Field({ field, value, issue, onChange }: FieldProps) {
  const id = fieldDomId(field.id);
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const unitId = `${id}-unit`;
  const unit = unitLabel(field);
  const describedBy = [unit ? unitId : null, helpId, issue ? errorId : null]
    .filter(Boolean)
    .join(' ');
  const range = rangeText(field);

  return (
    <div className="field" data-invalid={issue ? 'true' : undefined} data-field={field.id}>
      <div className="field__head">
        <label className="field__label" htmlFor={id}>
          {field.label}
        </label>
        <span className={field.required ? 'field__req' : 'field__req field__req--optional'}>
          {field.required ? 'Required' : 'Optional'}
        </span>
      </div>

      {field.type === 'enum' ? (
        <select
          id={id}
          className="control"
          value={value}
          aria-invalid={issue ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">Select one…</option>
          {field.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : (
        <div className="control-wrap">
          <input
            id={id}
            className="control"
            type="text"
            inputMode={field.decimals > 0 ? 'decimal' : 'numeric'}
            autoComplete="off"
            spellCheck={false}
            value={value}
            aria-invalid={issue ? true : undefined}
            aria-describedby={describedBy}
            onChange={(e) => onChange(e.target.value)}
          />
          {unit ? (
            <span id={unitId} className="control-unit">
              {unit}
            </span>
          ) : null}
        </div>
      )}

      <p id={helpId} className="field__help">
        {field.help}
        {range ? <span className="field__range"> {range}</span> : null}
      </p>
      {issue ? (
        <p id={errorId} className="field__error">
          <span className="field__error-mark" aria-hidden="true">
            !
          </span>
          {issue.message}
        </p>
      ) : null}
    </div>
  );
}

interface ProfileFormProps {
  schema: ApplicantSchema;
  values: FormValues;
  issues: readonly FieldIssue[];
  samples: readonly SampleSummary[];
  canEvaluate: boolean;
  evaluating: boolean;
  evaluateHint: string | null;
  confirmingClear: boolean;
  onFieldChange: (field: string, value: string) => void;
  onLoadSample: (id: string) => void;
  onEvaluate: () => void;
  onClear: () => void;
  onClearConfirm: () => void;
  onClearCancel: () => void;
}

export function ProfileForm(props: ProfileFormProps) {
  const { schema, values, issues, samples } = props;
  const [sampleId, setSampleId] = useState('');
  const sampleSelectId = useId();
  const hintId = useId();
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (props.confirmingClear) confirmRef.current?.focus();
  }, [props.confirmingClear]);

  const issueFor = (fieldId: string) => issues.find((i) => i.field === fieldId);

  const submit = (e: FormEvent) => {
    // Never let the browser submit the form: values must not reach a URL.
    e.preventDefault();
    if (props.canEvaluate) props.onEvaluate();
  };

  return (
    <section className="section" aria-labelledby="profile-heading">
      <p className="eyebrow">01 / Application profile</p>
      <h2 id="profile-heading" className="section__title">
        Applicant profile
      </h2>

      <div className="sample-loader">
        <label className="field__label" htmlFor={sampleSelectId}>
          Load synthetic sample
        </label>
        <div className="sample-loader__row">
          <select
            id={sampleSelectId}
            className="control"
            value={sampleId}
            onChange={(e) => setSampleId(e.target.value)}
          >
            <option value="">Load synthetic sample…</option>
            {samples.map((s) => (
              <option key={s.id} value={s.id}>
                {`${s.id} · ${s.label} — SYNTHETIC`}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn--secondary"
            disabled={sampleId === ''}
            onClick={() => props.onLoadSample(sampleId)}
          >
            Load sample
          </button>
        </div>
        <p className="field__help">Samples are invented test profiles. They are not real people.</p>
      </div>

      <form className="profile-form" noValidate onSubmit={submit} aria-label="Applicant profile">
        {schema.fields.map((field) => (
          <Field
            key={field.id}
            field={field}
            value={values[field.id] ?? ''}
            issue={issueFor(field.id)}
            onChange={(v) => {
              if (sampleId !== '') setSampleId('');
              props.onFieldChange(field.id, v);
            }}
          />
        ))}

        <div className="actions">
          <button
            type="submit"
            className="btn btn--primary"
            disabled={!props.canEvaluate}
            aria-describedby={props.evaluateHint ? hintId : undefined}
          >
            {props.evaluating ? 'Evaluating…' : 'Evaluate'}
          </button>
          <button type="button" className="btn btn--ghost" onClick={props.onClear}>
            Clear
          </button>
          {props.evaluateHint ? (
            <p id={hintId} className="actions__hint">
              {props.evaluateHint}
            </p>
          ) : null}
        </div>

        {props.confirmingClear ? (
          <div className="confirm" role="alertdialog" aria-labelledby="confirm-clear-text">
            <p id="confirm-clear-text">Clear the profile and the current result?</p>
            <div className="confirm__actions">
              <button
                ref={confirmRef}
                type="button"
                className="btn btn--primary"
                onClick={props.onClearConfirm}
              >
                Clear profile and result
              </button>
              <button type="button" className="btn btn--ghost" onClick={props.onClearCancel}>
                Keep them
              </button>
            </div>
          </div>
        ) : null}
      </form>
    </section>
  );
}
