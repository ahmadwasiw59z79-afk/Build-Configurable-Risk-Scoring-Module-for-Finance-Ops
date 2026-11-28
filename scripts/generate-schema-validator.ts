/**
 * Precompiles config/ruleset.schema.json into a standalone ESM validator.
 *
 * Why: Ajv normally compiles schemas at runtime with `new Function`, which a
 * strict Content-Security-Policy (no 'unsafe-eval') forbids and which the
 * project bans. The generated module is plain code, committed to the repo,
 * and kept in sync by tests/schema/generatedValidator.test.ts.
 *
 * Usage: npm run generate:validator
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { buildStandaloneSource } from './lib/standalone';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const schema = JSON.parse(readFileSync(resolve(root, 'config/ruleset.schema.json'), 'utf8'));
const out = resolve(root, 'src/validation/generated/rulesetStructural.js');
writeFileSync(out, buildStandaloneSource(schema));
console.log(`Wrote ${out}`);
