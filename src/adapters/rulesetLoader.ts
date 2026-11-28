import { applicantSchema } from '../validation/applicantSchema';
import {
  compareSemver,
  validateRuleSetFile,
  versionFromFileName,
  type ConfigValidationResult,
} from '../validation/configValidator';

/**
 * Discovers rule-set files at build time. Any `config/rulesets/ruleset-X.Y.Z.json`
 * appears in the version selector with no code change (see docs/TUNING.md).
 * Every file is validated when it is loaded and again when it is selected;
 * an invalid file is shown as a configuration error, never skipped silently.
 */

export type RuleSetSourceKind = 'release' | 'invalid-demo';

export interface RuleSetSource {
  /** Stable key, e.g. "release:1.0.0" or "invalid-demo:unknown-operator". */
  readonly key: string;
  readonly kind: RuleSetSourceKind;
  /** Repository-relative path, shown in diagnostics. */
  readonly path: string;
  readonly fileName: string;
  /** Selector label. */
  readonly label: string;
  readonly load: () => Promise<unknown>;
}

export interface LoadedRuleSet {
  readonly source: RuleSetSource;
  readonly result: ConfigValidationResult;
}

const releaseModules = import.meta.glob<unknown>('/config/rulesets/ruleset-*.json', {
  eager: true,
  import: 'default',
});

const demoModules = import.meta.glob<unknown>(
  ['/fixtures/invalid-configs/*.json', '!/fixtures/invalid-configs/expected-codes.json'],
  { import: 'default' },
);

const baseName = (p: string) => p.slice(p.lastIndexOf('/') + 1);

export function releaseSources(): RuleSetSource[] {
  return Object.entries(releaseModules)
    .map(([path, mod]): RuleSetSource => {
      const fileName = baseName(path);
      const version = versionFromFileName(fileName) ?? fileName;
      return {
        key: `release:${version}`,
        kind: 'release',
        path: path.slice(1),
        fileName,
        label: version,
        load: () => Promise.resolve(mod),
      };
    })
    .sort((a, b) => compareSemver(b.label, a.label));
}

export function invalidDemoSources(): RuleSetSource[] {
  return Object.entries(demoModules)
    .map(([path, load]): RuleSetSource => {
      const fileName = baseName(path);
      const name = fileName.replace(/\.json$/, '');
      return {
        key: `invalid-demo:${name}`,
        kind: 'invalid-demo',
        path: path.slice(1),
        fileName,
        label: `Invalid demo: ${name}`,
        load,
      };
    })
    .sort((a, b) => a.key.localeCompare(b.key));
}

/** Release files are bundled eagerly, so they can be validated synchronously at startup. */
export function validateReleaseNow(source: RuleSetSource): LoadedRuleSet {
  const raw = releaseModules[`/${source.path}`];
  return { source, result: validateRuleSetFile(source.fileName, raw, applicantSchema) };
}

export async function loadRuleSet(source: RuleSetSource): Promise<LoadedRuleSet> {
  const raw = await source.load();
  return { source, result: validateRuleSetFile(source.fileName, raw, applicantSchema) };
}
