import { forwardRef } from 'react';
import type { ApplicantSchema } from '../domain/types';
import type { FieldIssue } from '../validation/inputValidator';
import { fieldDomId } from './ProfileForm';

interface Props {
  schema: ApplicantSchema;
  issues: readonly FieldIssue[];
}

/** Error summary at the top of the form. Each entry links to its field. */
export const ErrorSummary = forwardRef<HTMLDivElement, Props>(function ErrorSummary(
  { schema, issues },
  ref,
) {
  if (issues.length === 0) return null;
  const label = (fieldId: string) =>
    schema.fields.find((f) => f.id === fieldId)?.label ?? 'Loaded profile';
  const n = issues.length;

  return (
    <div className="error-summary" ref={ref} tabIndex={-1} aria-labelledby="error-summary-title">
      <p className="eyebrow eyebrow--plain">Cannot evaluate yet</p>
      <h2 id="error-summary-title" className="error-summary__title">
        {n === 1 ? 'Correct 1 field to continue' : `Correct ${n} fields to continue`}
      </h2>
      <p className="error-summary__body">No score is calculated until every field is valid.</p>
      <ol className="error-summary__list">
        {issues.map((issue) => {
          const known = schema.fields.some((f) => f.id === issue.field);
          return (
            <li key={`${issue.field}-${issue.code}`}>
              {known ? (
                <a
                  href={`#${fieldDomId(issue.field)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(fieldDomId(issue.field))?.focus();
                  }}
                >
                  <strong>{label(issue.field)}:</strong> {issue.message}
                </a>
              ) : (
                <span>
                  <strong>{label(issue.field)}:</strong> {issue.message}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
});
