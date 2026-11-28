import type { RawProfile } from '../validation/inputValidator';

/**
 * The integration boundary for applicant data. The prototype ships only the
 * fixture adapter; a real API adapter would implement this interface.
 */
export interface SampleSummary {
  readonly id: string;
  readonly label: string;
  readonly purpose: string;
  readonly synthetic: true;
}

export interface ApplicantSource {
  listSamples(): readonly SampleSummary[];
  /** Returns the raw, unvalidated profile. Callers must validate it. */
  loadSample(id: string): Promise<RawProfile>;
}

export class NotConfiguredError extends Error {
  override readonly name = 'NotConfiguredError';
  constructor() {
    super('No applicant API is configured. This prototype uses synthetic fixtures only.');
  }
}

/**
 * Future work: an adapter for a real applicant API. Intentionally unimplemented.
 * It would need authentication, data-minimization review and a privacy
 * assessment before use. See docs/LIMITATIONS.md.
 */
export class ApiApplicantSource implements ApplicantSource {
  listSamples(): readonly SampleSummary[] {
    throw new NotConfiguredError();
  }
  loadSample(): Promise<RawProfile> {
    return Promise.reject(new NotConfiguredError());
  }
}
