import Ajv2020 from 'ajv/dist/2020.js';
import standaloneCode from 'ajv/dist/standalone/index.js';

export const GENERATED_HEADER =
  '// GENERATED FILE. Do not edit. Run `npm run generate:validator` after changing config/ruleset.schema.json.\n' +
  '/* eslint-disable */\n// @ts-nocheck\n';

export function buildStandaloneSource(schema: object): string {
  const ajv = new Ajv2020({
    allErrors: true,
    strict: true,
    code: { source: true, esm: true, lines: true },
  });
  const validate = ajv.compile(schema);
  return GENERATED_HEADER + standaloneCode(ajv, validate);
}
