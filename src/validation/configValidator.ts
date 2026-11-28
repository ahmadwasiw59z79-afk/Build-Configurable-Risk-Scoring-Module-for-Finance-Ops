import {
  OPERATORS,
  type ApplicantSchema,
  type FieldDef,
  type Operator,
  type RuleSet,
  type ValidatedRuleSet,
} from '../domain/types';
import { validate as validateStructure } from './generated/rulesetStructural.js';

/**
 * Two-layer, fail-closed rule-set validation (FR-05).
 *   1. Structural: the precompiled JSON Schema (config/ruleset.schema.json).
 *   2. Semantic: cross-references, ranges, ordering and sums.
 * Diagnostics describe configuration only. They never contain applicant data.
 */

export const SUPPORTED_SCHEMA_VERSIONS: readonly string[] = ['1.0'];

export type ConfigIssueCode =
  | 'STRUCTURE_INVALID'
  | 'INVALID_VERSION_FORMAT'
  | 'MISSING_VERSION'
  | 'UNSUPPORTED_SCHEMA_VERSION'
  | 'INPUT_SCHEMA_MISMATCH'
  | 'DUPLICATE_RULE_ID'
  | 'UNKNOWN_FIELD'
  | 'UNKNOWN_OPERATOR'
  | 'OPERATOR_FIELD_TYPE_MISMATCH'
  | 'INVALID_RULE_VALUE'
  | 'VALUE_OUT_OF_FIELD_RANGE'
  | 'INVALID_BETWEEN_BOUNDS'
  | 'INVALID_ENUM_VALUE'
  | 'INVALID_WEIGHT'
  | 'WEIGHT_SUM_EXCEEDS_RANGE'
  | 'EMPTY_EXPLANATION'
  | 'EMPTY_RULE_NAME'
  | 'INVALID_SCORE_RANGE'
  | 'BANDS_NOT_ASCENDING'
  | 'FIRST_BAND_NOT_AT_MIN'
  | 'BAND_OUT_OF_RANGE'
  | 'DUPLICATE_BAND_ID'
  | 'HIGH_RISK_THRESHOLD_OUT_OF_RANGE'
  | 'HIGH_RISK_TRIGGER_UNKNOWN_RULE'
  | 'HIGH_RISK_TRIGGER_DISABLED_RULE'
  | 'FILE_NAME_VERSION_MISMATCH'
  /** Raised by the app, not the validator: the configured default version is missing. */
  | 'DEFAULT_VERSION_NOT_FOUND'
  /** Raised by the app, not the validator: the scorer's invariant check failed. */
  | 'SCORING_INVARIANT';

export interface ConfigIssue {
  readonly code: ConfigIssueCode;
  readonly path: string;
  readonly ruleId?: string;
  readonly message: string;
}

export type ConfigValidationResult =
  | { readonly ok: true; readonly ruleSet: ValidatedRuleSet }
  | { readonly ok: false; readonly issues: readonly ConfigIssue[] };

const VERSION_KEYS = new Set(['ruleSetVersion', 'schemaVersion']);

function structuralIssues(raw: unknown): ConfigIssue[] {
  if (validateStructure(raw)) return [];
  const issues: ConfigIssue[] = [];
  for (const err of validateStructure.errors ?? []) {
    const missing =
      typeof err.params.missingProperty === 'string' ? err.params.missingProperty : '';
    if (err.keyword === 'required' && err.instancePath === '' && VERSION_KEYS.has(missing)) {
      issues.push({
        code: 'MISSING_VERSION',
        path: `/${missing}`,
        message: `The rule set has no "${missing}". Every rule set must declare its version.`,
      });
    } else if (err.keyword === 'pattern' && err.instancePath === '/ruleSetVersion') {
      issues.push({
        code: 'INVALID_VERSION_FORMAT',
        path: '/ruleSetVersion',
        message: 'ruleSetVersion must be a semantic version such as 1.2.0.',
      });
    } else {
      issues.push({
        code: 'STRUCTURE_INVALID',
        path: err.instancePath + (missing ? `/${missing}` : ''),
        message: `Structure check failed: ${err.message ?? err.keyword}.`,
      });
    }
  }
  return issues;
}

function isOperator(op: string): op is Operator {
  return (OPERATORS as readonly string[]).includes(op);
}

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

interface RawRule {
  id: string;
  name: string;
  field: string;
  operator: string;
  value: unknown;
  weight: number;
  explanation: string;
  enabled: boolean;
}

function checkRuleValue(rule: RawRule, op: Operator, field: FieldDef, path: string): ConfigIssue[] {
  const at = (code: ConfigIssueCode, message: string, sub = '/value'): ConfigIssue => ({
    code,
    path: path + sub,
    ruleId: rule.id,
    message,
  });
  const inRange = (v: number) => field.type !== 'enum' && v >= field.min && v <= field.max;
  const rangeText = field.type === 'enum' ? '' : `${field.min} to ${field.max}`;
  const v = rule.value;

  switch (op) {
    case 'lt':
    case 'lte':
    case 'gt':
    case 'gte':
      if (field.type === 'enum') {
        return [
          at(
            'OPERATOR_FIELD_TYPE_MISMATCH',
            `Operator "${op}" needs a numeric field; "${field.id}" is an option list.`,
            '/operator',
          ),
        ];
      }
      if (!isNumber(v))
        return [at('INVALID_RULE_VALUE', `Operator "${op}" needs a single number.`)];
      return inRange(v)
        ? []
        : [at('VALUE_OUT_OF_FIELD_RANGE', `Threshold is outside the field range (${rangeText}).`)];

    case 'eq':
      if (field.type === 'enum') {
        if (typeof v !== 'string') {
          return [
            at(
              'OPERATOR_FIELD_TYPE_MISMATCH',
              `"eq" on option field "${field.id}" needs an option value.`,
            ),
          ];
        }
        return field.options.some((o) => o.value === v)
          ? []
          : [at('INVALID_ENUM_VALUE', `"${v}" is not an option of "${field.id}".`)];
      }
      if (!isNumber(v)) {
        return [
          at('OPERATOR_FIELD_TYPE_MISMATCH', `"eq" on numeric field "${field.id}" needs a number.`),
        ];
      }
      return inRange(v)
        ? []
        : [at('VALUE_OUT_OF_FIELD_RANGE', `Value is outside the field range (${rangeText}).`)];

    case 'between': {
      if (field.type === 'enum') {
        return [
          at(
            'OPERATOR_FIELD_TYPE_MISMATCH',
            `"between" needs a numeric field; "${field.id}" is an option list.`,
            '/operator',
          ),
        ];
      }
      const b = v as { min?: unknown; max?: unknown } | null;
      if (
        typeof b !== 'object' ||
        b === null ||
        Array.isArray(b) ||
        !isNumber(b.min) ||
        !isNumber(b.max)
      ) {
        return [at('INVALID_RULE_VALUE', '"between" needs { "min": number, "max": number }.')];
      }
      if (b.min >= b.max) {
        return [
          at(
            'INVALID_BETWEEN_BOUNDS',
            `"between" needs min < max (got min ${b.min}, max ${b.max}).`,
          ),
        ];
      }
      return inRange(b.min) && inRange(b.max)
        ? []
        : [at('VALUE_OUT_OF_FIELD_RANGE', `Bounds are outside the field range (${rangeText}).`)];
    }

    case 'in': {
      if (field.type !== 'enum') {
        return [
          at(
            'OPERATOR_FIELD_TYPE_MISMATCH',
            `"in" needs an option field; "${field.id}" is numeric.`,
            '/operator',
          ),
        ];
      }
      if (!Array.isArray(v) || v.length === 0) {
        return [at('INVALID_RULE_VALUE', '"in" needs a non-empty list of option values.')];
      }
      const bad = v.filter((x) => !field.options.some((o) => o.value === x));
      return bad.length === 0
        ? []
        : [
            at(
              'INVALID_ENUM_VALUE',
              `Not options of "${field.id}": ${bad.map((x) => `"${String(x)}"`).join(', ')}.`,
            ),
          ];
    }
  }
}

function semanticIssues(rs: RuleSet, schema: ApplicantSchema): ConfigIssue[] {
  const issues: ConfigIssue[] = [];
  const push = (issue: ConfigIssue) => issues.push(issue);

  if (!SUPPORTED_SCHEMA_VERSIONS.includes(rs.schemaVersion)) {
    push({
      code: 'UNSUPPORTED_SCHEMA_VERSION',
      path: '/schemaVersion',
      message: `Rule-set schema "${rs.schemaVersion}" is not supported (supported: ${SUPPORTED_SCHEMA_VERSIONS.join(', ')}).`,
    });
  }
  if (rs.inputSchemaVersion !== schema.inputSchemaVersion) {
    push({
      code: 'INPUT_SCHEMA_MISMATCH',
      path: '/inputSchemaVersion',
      message: `Rule set targets input schema "${rs.inputSchemaVersion}", but the app uses "${schema.inputSchemaVersion}".`,
    });
  }

  // Score range ---------------------------------------------------------
  const { min, max } = rs.score;
  const rangeOk = min < max;
  if (!rangeOk) {
    push({
      code: 'INVALID_SCORE_RANGE',
      path: '/score',
      message: `Score min (${min}) must be below max (${max}).`,
    });
  }

  // Bands ----------------------------------------------------------------
  const bandIds = new Set<string>();
  rs.riskBands.forEach((band, i) => {
    const path = `/riskBands/${i}`;
    if (bandIds.has(band.id)) {
      push({
        code: 'DUPLICATE_BAND_ID',
        path: `${path}/id`,
        message: `Band id "${band.id}" is used more than once.`,
      });
    }
    bandIds.add(band.id);
    if (rangeOk && (band.min < min || band.min > max)) {
      push({
        code: 'BAND_OUT_OF_RANGE',
        path: `${path}/min`,
        message: `Band "${band.id}" starts outside the score range ${min}–${max}.`,
      });
    }
    const prev = rs.riskBands[i - 1];
    if (prev && band.min <= prev.min) {
      push({
        code: 'BANDS_NOT_ASCENDING',
        path: `${path}/min`,
        message: `Band "${band.id}" (min ${band.min}) must start above band "${prev.id}" (min ${prev.min}).`,
      });
    }
  });
  const first = rs.riskBands[0];
  if (first && first.min !== min) {
    push({
      code: 'FIRST_BAND_NOT_AT_MIN',
      path: '/riskBands/0/min',
      message: `The first band must start at the score minimum (${min}).`,
    });
  }

  // Rules ----------------------------------------------------------------
  const fieldById = new Map(schema.fields.map((f) => [f.id, f]));
  const ruleIds = new Map<string, number>();
  let enabledWeightSum = 0;

  (rs.rules as unknown as RawRule[]).forEach((rule, i) => {
    const path = `/rules/${i}`;
    const at = (code: ConfigIssueCode, sub: string, message: string): ConfigIssue => ({
      code,
      path: path + sub,
      ruleId: rule.id,
      message,
    });

    if (ruleIds.has(rule.id)) {
      push(
        at(
          'DUPLICATE_RULE_ID',
          '/id',
          `Rule id "${rule.id}" is used more than once (first at /rules/${ruleIds.get(rule.id)}).`,
        ),
      );
    } else {
      ruleIds.set(rule.id, i);
    }
    if (rule.name.trim() === '') push(at('EMPTY_RULE_NAME', '/name', 'Every rule needs a name.'));
    if (rule.explanation.trim() === '') {
      push(
        at('EMPTY_EXPLANATION', '/explanation', 'Every rule needs a plain-language explanation.'),
      );
    }

    const weightOk =
      Number.isFinite(rule.weight) && Number.isInteger(rule.weight) && rule.weight >= 0;
    if (!weightOk) {
      push(
        at('INVALID_WEIGHT', '/weight', 'Weight must be a non-negative whole number of points.'),
      );
    } else if (rule.enabled) {
      enabledWeightSum += rule.weight;
    }

    const field = fieldById.get(rule.field);
    if (!field) {
      push(
        at(
          'UNKNOWN_FIELD',
          '/field',
          `Field "${rule.field}" is not in input schema ${schema.inputSchemaVersion}.`,
        ),
      );
    }
    if (!isOperator(rule.operator)) {
      push(
        at(
          'UNKNOWN_OPERATOR',
          '/operator',
          `Operator "${rule.operator}" is not allowed (allowed: ${OPERATORS.join(', ')}).`,
        ),
      );
    } else if (field) {
      checkRuleValue(rule, rule.operator, field, path).forEach(push);
    }
  });

  if (rangeOk && enabledWeightSum > max - min) {
    push({
      code: 'WEIGHT_SUM_EXCEEDS_RANGE',
      path: '/rules',
      message: `Enabled weights sum to ${enabledWeightSum}, above the score range of ${max - min}. Lower weights or disable rules.`,
    });
  }

  // High-risk flag -------------------------------------------------------
  const threshold = rs.highRisk.scoreAtOrAbove;
  if (rangeOk && (threshold < min || threshold > max)) {
    push({
      code: 'HIGH_RISK_THRESHOLD_OUT_OF_RANGE',
      path: '/highRisk/scoreAtOrAbove',
      message: `High-risk threshold ${threshold} is outside the score range ${min}–${max}.`,
    });
  }
  rs.highRisk.triggerRuleIds.forEach((id, i) => {
    const path = `/highRisk/triggerRuleIds/${i}`;
    const idx = ruleIds.get(id);
    const rule = idx === undefined ? undefined : rs.rules[idx];
    if (!rule) {
      push({
        code: 'HIGH_RISK_TRIGGER_UNKNOWN_RULE',
        path,
        ruleId: id,
        message: `Trigger rule "${id}" does not exist in this rule set.`,
      });
    } else if (!rule.enabled) {
      push({
        code: 'HIGH_RISK_TRIGGER_DISABLED_RULE',
        path,
        ruleId: id,
        message: `Trigger rule "${id}" is disabled, so it could never raise the flag.`,
      });
    }
  });

  return issues;
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.values(value as Record<string, unknown>).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

export function validateRuleSet(raw: unknown, schema: ApplicantSchema): ConfigValidationResult {
  const structural = structuralIssues(raw);
  if (structural.length > 0) return { ok: false, issues: structural };

  const rs = raw as RuleSet;
  const issues = semanticIssues(rs, schema);
  if (issues.length > 0) return { ok: false, issues };

  const fieldIndex: Record<string, FieldDef> = {};
  for (const f of schema.fields) fieldIndex[f.id] = f;
  const ruleSet = deepFreeze({ ...structuredClone(rs), fieldIndex: structuredClone(fieldIndex) });
  return { ok: true, ruleSet: ruleSet as unknown as ValidatedRuleSet };
}

const RELEASE_FILE = /^ruleset-(\d+\.\d+\.\d+)\.json$/;

/**
 * Validates a rule-set file. In addition to the content checks, a release file
 * named `ruleset-X.Y.Z.json` must declare `ruleSetVersion` X.Y.Z, so the
 * version selector can never show one version while scoring with another.
 */
export function validateRuleSetFile(
  fileName: string,
  raw: unknown,
  schema: ApplicantSchema,
): ConfigValidationResult {
  const result = validateRuleSet(raw, schema);
  const named = RELEASE_FILE.exec(fileName)?.[1];
  if (!result.ok || named === undefined || named === result.ruleSet.ruleSetVersion) return result;
  return {
    ok: false,
    issues: [
      {
        code: 'FILE_NAME_VERSION_MISMATCH',
        path: '/ruleSetVersion',
        message: `File ${fileName} declares ruleSetVersion ${result.ruleSet.ruleSetVersion}. Rename the file or fix the version.`,
      },
    ],
  };
}

/** Version from a release file name, or null. */
export function versionFromFileName(fileName: string): string | null {
  return RELEASE_FILE.exec(fileName)?.[1] ?? null;
}

/** Compare semantic versions (X.Y.Z). */
export function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i += 1) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}
