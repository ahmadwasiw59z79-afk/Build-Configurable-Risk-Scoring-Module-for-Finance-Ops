import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildStandaloneSource } from '../../scripts/lib/standalone';

describe('precompiled structural validator', () => {
  it('matches config/ruleset.schema.json (run `npm run generate:validator` if this fails)', () => {
    const schema = JSON.parse(readFileSync('config/ruleset.schema.json', 'utf8'));
    const committed = readFileSync('src/validation/generated/rulesetStructural.js', 'utf8');
    expect(committed).toBe(buildStandaloneSource(schema));
  });

  it('contains no runtime code generation', () => {
    const committed = readFileSync('src/validation/generated/rulesetStructural.js', 'utf8');
    expect(committed).not.toMatch(/new Function|eval\(/);
  });
});
