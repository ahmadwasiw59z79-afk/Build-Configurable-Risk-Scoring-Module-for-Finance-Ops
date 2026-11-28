/**
 * Domain types for the G495 risk scoring module.
 *
 * Everything here is decision support with illustrative values. There is no
 * outcome type for approving or declining anything, by design.
 */

// ---------------------------------------------------------------------------
// Applicant input schema
// ---------------------------------------------------------------------------

export type FieldType = 'number' | 'integer' | 'enum';

export interface EnumOption {
  readonly value: string;
  readonly label: string;
}

interface FieldDefBase {
  readonly id: string;
  readonly label: string;
  readonly required: boolean;
  readonly help: string;
}

export interface NumericFieldDef extends FieldDefBase {
  readonly type: 'number' | 'integer';
  readonly unit: string;
  readonly min: number;
  readonly max: number;
  readonly decimals: number;
}

export interface EnumFieldDef extends FieldDefBase {
  readonly type: 'enum';
  readonly unit: null;
  readonly options: readonly EnumOption[];
}

export type FieldDef = NumericFieldDef | EnumFieldDef;

export interface ApplicantSchema {
  readonly inputSchemaVersion: string;
  readonly status: string;
  readonly currency: string;
  readonly fields: readonly FieldDef[];
}

/** A parsed field value: numbers for numeric fields, option values for enums. */
export type FieldValue = number | string;

declare const validatedInputBrand: unique symbol;

/**
 * Applicant input that has passed `validateApplicantInput`. The brand makes it
 * impossible to hand unvalidated data to the scorer at compile time.
 * Absent optional fields are simply missing from `values`.
 */
export interface ValidatedApplicantInput {
  readonly inputSchemaVersion: string;
  readonly values: Readonly<Record<string, FieldValue>>;
  readonly [validatedInputBrand]: true;
}

/** Back-compat alias used in the build prompt's contract. */
export type ApplicantInput = ValidatedApplicantInput;

// ---------------------------------------------------------------------------
// Rule sets
// ---------------------------------------------------------------------------

export const OPERATORS = ['lt', 'lte', 'gt', 'gte', 'eq', 'between', 'in'] as const;
export type Operator = (typeof OPERATORS)[number];
export type NumericComparisonOperator = 'lt' | 'lte' | 'gt' | 'gte';

export interface BetweenValue {
  readonly min: number;
  readonly max: number;
}

interface RuleBase {
  readonly id: string;
  readonly name: string;
  readonly field: string;
  readonly weight: number;
  readonly explanation: string;
  readonly enabled: boolean;
}

export type Rule =
  | (RuleBase & { readonly operator: NumericComparisonOperator; readonly value: number })
  | (RuleBase & { readonly operator: 'eq'; readonly value: number | string })
  | (RuleBase & { readonly operator: 'between'; readonly value: BetweenValue })
  | (RuleBase & { readonly operator: 'in'; readonly value: readonly string[] });

export interface RiskBandDef {
  readonly id: string;
  readonly label: string;
  readonly min: number;
  readonly meaning: string;
}

export type ScoreDirection = 'higher_is_more_risk';
export type Aggregation = 'sum_of_matched_weights';

export interface RuleSet {
  readonly schemaVersion: string;
  readonly ruleSetVersion: string;
  readonly status: 'illustrative' | 'draft' | 'signed_off';
  readonly approvedBy: string | null;
  readonly approvedOn: string | null;
  readonly inputSchemaVersion: string;
  readonly description: string;
  readonly score: {
    readonly direction: ScoreDirection;
    readonly min: number;
    readonly max: number;
    readonly aggregation: Aggregation;
  };
  readonly riskBands: readonly RiskBandDef[];
  readonly highRisk: {
    readonly scoreAtOrAbove: number;
    readonly triggerRuleIds: readonly string[];
  };
  readonly missingData: { readonly optionalField: 'unavailable' };
  readonly rules: readonly Rule[];
}

declare const validatedRuleSetBrand: unique symbol;

/** A rule set that has passed structural and semantic validation. */
export type ValidatedRuleSet = RuleSet & {
  /** Field definitions resolved during validation, keyed by field id. */
  readonly fieldIndex: Readonly<Record<string, FieldDef>>;
  readonly [validatedRuleSetBrand]: true;
};

// ---------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------

export type ContributionStatus = 'matched' | 'not_matched' | 'unavailable';

/** One evaluated rule. Deliberately carries no raw applicant value. */
export interface Contribution {
  readonly ruleId: string;
  readonly ruleName: string;
  readonly field: string;
  readonly condition: string;
  readonly status: ContributionStatus;
  readonly weightConfigured: number;
  readonly weightApplied: number;
  readonly explanation: string;
}

export type HighRiskReason =
  | { readonly type: 'score_threshold'; readonly threshold: number }
  | { readonly type: 'trigger_rule'; readonly ruleId: string };

export interface ScoreResult {
  readonly evaluationId: string;
  readonly score: number;
  readonly scoreRange: { readonly min: number; readonly max: number };
  readonly direction: ScoreDirection;
  readonly riskBand: { readonly id: string; readonly label: string; readonly meaning: string };
  readonly highRisk: boolean;
  readonly highRiskReasons: readonly HighRiskReason[];
  readonly contributions: readonly Contribution[];
  readonly ruleSetVersion: string;
  readonly ruleSetStatus: RuleSet['status'];
  readonly inputSchemaVersion: string;
  /** ISO 8601, UTC. */
  readonly evaluatedAt: string;
}

export interface EvaluationContext {
  readonly evaluationId: string;
  readonly now: () => Date;
}

export class ScoringInvariantError extends Error {
  override readonly name = 'ScoringInvariantError';
  constructor(readonly code: 'SCORE_OUT_OF_RANGE' | 'NO_BAND' | 'INPUT_SCHEMA_MISMATCH') {
    super(`Scoring invariant failed: ${code}`);
  }
}
