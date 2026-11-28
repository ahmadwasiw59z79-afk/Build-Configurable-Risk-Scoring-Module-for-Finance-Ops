import fixtureFile from '../../fixtures/synthetic-profiles.json';
import type { RawProfile } from '../validation/inputValidator';
import type { ApplicantSource, SampleSummary } from './ApplicantSource';

interface FixtureProfile {
  readonly id: string;
  readonly label: string;
  readonly purpose: string;
  readonly profile: RawProfile;
}

const profiles = (fixtureFile as { profiles: readonly FixtureProfile[] }).profiles;

/** Serves the SYNTHETIC fixture profiles. No real applicant data exists in this app. */
export const fixtureAdapter: ApplicantSource = {
  listSamples(): readonly SampleSummary[] {
    return profiles.map((p) => ({ id: p.id, label: p.label, purpose: p.purpose, synthetic: true }));
  },
  loadSample(id: string): Promise<RawProfile> {
    const found = profiles.find((p) => p.id === id);
    if (!found) return Promise.reject(new Error('Unknown sample'));
    return Promise.resolve(structuredClone(found.profile));
  },
};
