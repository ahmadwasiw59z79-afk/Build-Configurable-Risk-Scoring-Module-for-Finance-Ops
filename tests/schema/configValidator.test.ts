import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import expectedCodes from '../../fixtures/invalid-configs/expected-codes.json';
import { applicantSchema } from '../../src/validation/applicantSchema';
import {
  compareSemver,
  validateRuleSet,
  validateRuleSetFile,
  versionFromFileName,
  type ConfigIssueCode,
} from '../../src/validation/configValidator';
import { cloneBase } from '../helpers';

const dir = 'fixtures/invalid-configs';
const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
const codesOf = (raw: unknown) => {
  const r = validateRuleSet(raw, applicantSchema);
  return r.ok ? [] : r.issues.map((i) => i.code);
};
function mutate(fn: (c: Record<string, any>) => void) {
  const c = cloneBase();
  fn(c);
  return c;
}

describe('real rule sets pass', () => {
  it.each(['ruleset-1.0.0.json', 'ruleset-1.1.0.json'])('%s', (file) => {
    const r = validateRuleSetFile(file, read(`config/rulesets/${file}`), applicantSchema);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(Object.isFrozen(r.ruleSet)).toBe(true);
      expect(Object.isFrozen(r.ruleSet.rules[0])).toBe(true);
    }
  });
});

describe('every invalid-config fixture fails closed with its expected code', () => {
  const files = readdirSync(dir).filter((f) => f !== 'expected-codes.json');
  it('has a manifest entry for every file', () => {
    expect(files.sort()).toEqual(Object.keys(expectedCodes).sort());
    expect(files).toHaveLength(10);
  });
  it.each(Object.entries(expectedCodes))('%s → %s', (file, code) => {
    const r = validateRuleSetFile(file, read(join(dir, file)), applicantSchema);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.issues.map((i) => i.code)).toContain(code);
      for (const issue of r.issues) {
        expect(issue.path).toMatch(/^\//);
        expect(issue.message.length).toBeGreaterThan(10);
      }
    }
  });
});

describe('semantic codes', () => {
  const cases: [ConfigIssueCode, (c: Record<string, any>) => void][] = [
    ['MISSING_VERSION', (c) => delete c.schemaVersion],
    ['INVALID_VERSION_FORMAT', (c) => (c.ruleSetVersion = 'v1')],
    ['UNSUPPORTED_SCHEMA_VERSION', (c) => (c.schemaVersion = '2.0')],
    ['INPUT_SCHEMA_MISMATCH', (c) => (c.inputSchemaVersion = '9.9')],
    ['STRUCTURE_INVALID', (c) => (c.extraKey = true)],
    ['STRUCTURE_INVALID', (c) => (c.rules[0].weight = '20')],
    ['STRUCTURE_INVALID', (c) => delete c.rules[0].explanation],
    ['DUPLICATE_RULE_ID', (c) => (c.rules[2].id = c.rules[0].id)],
    ['UNKNOWN_FIELD', (c) => (c.rules[0].field = 'applicantName')],
    ['UNKNOWN_OPERATOR', (c) => (c.rules[0].operator = 'regex')],
    ['OPERATOR_FIELD_TYPE_MISMATCH', (c) => (c.rules[0].field = 'employmentType')],
    ['OPERATOR_FIELD_TYPE_MISMATCH', (c) => Object.assign(c.rules[6], { field: 'annualIncome' })],
    ['OPERATOR_FIELD_TYPE_MISMATCH', (c) => Object.assign(c.rules[1], { field: 'employmentType' })],
    [
      'OPERATOR_FIELD_TYPE_MISMATCH',
      (c) => Object.assign(c.rules[6], { operator: 'eq', value: 1 }),
    ],
    [
      'OPERATOR_FIELD_TYPE_MISMATCH',
      (c) => Object.assign(c.rules[0], { operator: 'eq', value: 'high' }),
    ],
    ['INVALID_RULE_VALUE', (c) => (c.rules[0].value = ['40'])],
    ['INVALID_RULE_VALUE', (c) => (c.rules[1].value = 30)],
    ['INVALID_RULE_VALUE', (c) => (c.rules[6].value = [])],
    ['INVALID_RULE_VALUE', (c) => (c.rules[6].value = 'unemployed')],
    ['VALUE_OUT_OF_FIELD_RANGE', (c) => (c.rules[0].value = 140)],
    ['VALUE_OUT_OF_FIELD_RANGE', (c) => (c.rules[1].value = { min: 30, max: 140 })],
    ['VALUE_OUT_OF_FIELD_RANGE', (c) => Object.assign(c.rules[0], { operator: 'eq', value: -1 })],
    ['INVALID_BETWEEN_BOUNDS', (c) => (c.rules[1].value = { min: 30, max: 30 })],
    ['INVALID_ENUM_VALUE', (c) => (c.rules[6].value = ['jobless'])],
    ['INVALID_ENUM_VALUE', (c) => Object.assign(c.rules[6], { operator: 'eq', value: 'jobless' })],
    ['INVALID_WEIGHT', (c) => (c.rules[0].weight = -1)],
    ['INVALID_WEIGHT', (c) => (c.rules[0].weight = 0.5)],
    ['WEIGHT_SUM_EXCEEDS_RANGE', (c) => (c.rules[8].weight = 6)],
    ['EMPTY_EXPLANATION', (c) => (c.rules[0].explanation = '   ')],
    ['EMPTY_RULE_NAME', (c) => (c.rules[0].name = '')],
    ['INVALID_SCORE_RANGE', (c) => (c.score.min = 100)],
    ['BANDS_NOT_ASCENDING', (c) => (c.riskBands[2].min = 30)],
    ['FIRST_BAND_NOT_AT_MIN', (c) => (c.riskBands[0].min = 5)],
    ['BAND_OUT_OF_RANGE', (c) => (c.riskBands[2].min = 101)],
    ['DUPLICATE_BAND_ID', (c) => (c.riskBands[1].id = 'low')],
    ['HIGH_RISK_THRESHOLD_OUT_OF_RANGE', (c) => (c.highRisk.scoreAtOrAbove = 101)],
    ['HIGH_RISK_TRIGGER_UNKNOWN_RULE', (c) => (c.highRisk.triggerRuleIds = ['R-NOPE'])],
    ['HIGH_RISK_TRIGGER_DISABLED_RULE', (c) => (c.rules[4].enabled = false)],
  ];
  it.each(cases)('%s', (code, fn) => {
    expect(codesOf(mutate(fn))).toContain(code);
  });

  it('disabled rules do not count toward the weight sum', () => {
    const c = mutate((x) => {
      x.rules[0].weight = 30;
      x.rules[7].enabled = false;
    });
    expect(codesOf(c)).toEqual([]);
  });

  it('rejects non-finite weights handed in programmatically', () => {
    // JSON cannot carry Infinity; the structural layer rejects it before the semantic check.
    expect(
      codesOf(mutate((c) => (c.rules[0].weight = Number.POSITIVE_INFINITY))).length,
    ).toBeGreaterThan(0);
    expect(codesOf(mutate((c) => (c.rules[0].weight = Number.NaN))).length).toBeGreaterThan(0);
  });

  it('rejects things that are not rule sets at all', () => {
    for (const raw of [null, 42, 'ruleset', [], {}]) {
      expect(validateRuleSet(raw, applicantSchema).ok).toBe(false);
    }
  });

  it('attaches the rule id to rule-level issues', () => {
    const r = validateRuleSet(
      mutate((c) => (c.rules[3].operator = 'nearly')),
      applicantSchema,
    );
    expect(r.ok).toBe(false);
    if (!r.ok)
      expect(r.issues[0]).toMatchObject({ ruleId: 'R-DELINQ-ANY', path: '/rules/3/operator' });
  });

  it('flags a file name that disagrees with the declared version', () => {
    const r = validateRuleSetFile('ruleset-1.2.0.json', cloneBase(), applicantSchema);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues[0]!.code).toBe('FILE_NAME_VERSION_MISMATCH');
    expect(validateRuleSetFile('custom.json', cloneBase(), applicantSchema).ok).toBe(true);
  });
});

describe('helpers', () => {
  it('compares semantic versions numerically', () => {
    expect(compareSemver('1.10.0', '1.9.0')).toBeGreaterThan(0);
    expect(compareSemver('1.0.0', '1.0.0')).toBe(0);
    expect(compareSemver('0.9.9', '1.0.0')).toBeLessThan(0);
    expect(versionFromFileName('ruleset-1.2.3.json')).toBe('1.2.3');
    expect(versionFromFileName('notes.json')).toBeNull();
  });
});

describe('npm run validate:config', () => {
  const run = (...args: string[]) =>
    spawnSync('npx', ['tsx', 'scripts/validate-config.ts', ...args], { encoding: 'utf8' });

  it('exits 0 for the shipped rule sets', () => {
    const r = run();
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/(\d+)\/\1 rule-set file\(s\) valid\./);
    expect(r.stdout).toContain('PASS config/rulesets/ruleset-1.0.0.json');
  });

  it('exits non-zero on a bad file and names the code', () => {
    const r = run(join(dir, 'unknown-operator.json'));
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('UNKNOWN_OPERATOR');
  });

  it('exits non-zero on malformed JSON', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'g495-'));
    const file = join(tmp, 'ruleset-9.9.9.json');
    writeFileSync(file, '{ not json');
    const r = run(file);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('JSON_PARSE_ERROR');
  });

  it('exits non-zero for a whole directory of invalid configs', () => {
    expect(() =>
      execFileSync('npx', ['tsx', 'scripts/validate-config.ts', dir], { stdio: 'pipe' }),
    ).toThrow();
  });
}, 60_000);
