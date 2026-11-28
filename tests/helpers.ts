import ruleset100 from '../config/rulesets/ruleset-1.0.0.json';
import ruleset110 from '../config/rulesets/ruleset-1.1.0.json';
import fixtureFile from '../fixtures/synthetic-profiles.json';
import type {
  EvaluationContext,
  HighRiskReason,
  RuleSet,
  ValidatedApplicantInput,
  ValidatedRuleSet,
} from '../src/domain/types';
import { applicantSchema } from '../src/validation/applicantSchema';
import { validateRuleSet } from '../src/validation/configValidator';
import { validateApplicantInput, type RawProfile } from '../src/validation/inputValidator';

export const FIXED_NOW = '2026-11-28T16:37:05.000Z';
export const FIXED_ID = '3f2a9c1e-7b4d-4e2a-9f10-6c5d8e7a1b20';

export function ctx(evaluationId = FIXED_ID, iso = FIXED_NOW): EvaluationContext {
  return { evaluationId, now: () => new Date(iso) };
}

export function mustRuleSet(raw: unknown): ValidatedRuleSet {
  const r = validateRuleSet(raw, applicantSchema);
  if (!r.ok) throw new Error(`Expected valid rule set: ${JSON.stringify(r.issues)}`);
  return r.ruleSet;
}

export function mustInput(raw: RawProfile): ValidatedApplicantInput {
  const r = validateApplicantInput(raw, applicantSchema);
  if (!r.ok) throw new Error(`Expected valid input: ${JSON.stringify(r.issues)}`);
  return r.input;
}

export const RS = {
  '1.0.0': mustRuleSet(ruleset100),
  '1.1.0': mustRuleSet(ruleset110),
} as const;
export type Version = keyof typeof RS;
export const VERSIONS = Object.keys(RS) as Version[];

export const rawRuleSet100 = ruleset100 as unknown as RuleSet;

/** A mutable deep copy of the 1.0.0 file for building invalid variants. */
export function cloneBase(): Record<string, any> {
  return structuredClone(ruleset100) as Record<string, any>;
}

export interface ExpectedScored {
  score: number;
  riskBand: string;
  highRisk: boolean;
  highRiskReasons: HighRiskReason[];
  matched: string[];
  unavailable: string[];
}
export interface ExpectedBlocked {
  blocked: true;
  issues: { field: string; code: string }[];
}
export interface Fixture {
  id: string;
  label: string;
  purpose: string;
  profile: RawProfile;
  expected: Record<Version, ExpectedScored | ExpectedBlocked>;
}
export const FIXTURES = (fixtureFile as unknown as { profiles: Fixture[] }).profiles;
export const fixture = (id: string): Fixture => {
  const f = FIXTURES.find((x) => x.id === id);
  if (!f) throw new Error(id);
  return f;
};

export const DEFAULT_PROFILE = {
  annualIncome: 900000,
  debtToIncomeRatio: 25,
  creditUtilization: 45,
  monthsAtCurrentEmployer: 36,
  delinquenciesLast24Months: 0,
  employmentType: 'salaried',
  creditHistoryMonths: 84,
} as const;

/**
 * A rule set of `n` always-matching weight-1 rules on annualIncome (>= 0),
 * with the first `enabled` switched on. Score therefore equals `enabled`.
 */
export function unitWeightRuleSet(enabled: number, total = 100): ValidatedRuleSet {
  const base = cloneBase();
  base.ruleSetVersion = '9.9.9';
  base.highRisk = { scoreAtOrAbove: 70, triggerRuleIds: [] };
  base.rules = Array.from({ length: total }, (_, i) => ({
    id: `R-UNIT-${String(i + 1).padStart(3, '0')}`,
    name: `Unit rule ${i + 1}`,
    field: 'annualIncome',
    operator: 'gte',
    value: 0,
    weight: 1,
    explanation: 'Always matches. Test rule.',
    enabled: i < enabled,
  }));
  return mustRuleSet(base);
}
