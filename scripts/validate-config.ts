/**
 * npm run validate:config [file-or-directory ...]
 *
 * Validates rule-set JSON files with the same validator the app uses.
 * Defaults to every file in config/rulesets/. Exits 1 if any file fails.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applicantSchema } from '../src/validation/applicantSchema';
import { validateRuleSetFile } from '../src/validation/configValidator';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const targets = args.length > 0 ? args.map((a) => resolve(a)) : [join(root, 'config/rulesets')];

function collect(target: string): string[] {
  if (statSync(target).isDirectory()) {
    return readdirSync(target)
      .filter((f) => f.endsWith('.json'))
      .sort()
      .map((f) => join(target, f));
  }
  return [target];
}

let failures = 0;
const files = targets.flatMap(collect);
if (files.length === 0) {
  console.error('No rule-set files found.');
  process.exit(1);
}

for (const file of files) {
  const name = relative(root, file) || basename(file);
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    failures += 1;
    console.error(`FAIL ${name}\n  JSON_PARSE_ERROR  The file is not valid JSON.`);
    continue;
  }
  const result = validateRuleSetFile(basename(file), raw, applicantSchema);
  if (result.ok) {
    const rs = result.ruleSet;
    const enabled = rs.rules.filter((r) => r.enabled);
    const sum = enabled.reduce((s, r) => s + r.weight, 0);
    console.log(
      `PASS ${name}  version ${rs.ruleSetVersion} (${rs.status}), ${enabled.length}/${rs.rules.length} rules enabled, weights ${sum}/${rs.score.max - rs.score.min}`,
    );
  } else {
    failures += 1;
    console.error(`FAIL ${name}`);
    for (const issue of result.issues) {
      const where = [issue.path, issue.ruleId].filter(Boolean).join('  ');
      console.error(`  ${issue.code}  ${where}\n    ${issue.message}`);
    }
  }
}

console.log(`\n${files.length - failures}/${files.length} rule-set file(s) valid.`);
process.exit(failures > 0 ? 1 : 0);
