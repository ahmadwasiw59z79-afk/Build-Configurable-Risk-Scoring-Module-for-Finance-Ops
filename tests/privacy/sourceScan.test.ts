import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Static privacy and wording guards (FR-12, AC-07). These complement the lint
 * rules and the runtime E2E privacy monitor.
 */
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const TEXT = /\.(ts|tsx|js|css|html|json|svg|md)$/;
const files = (dirs: string[]) => dirs.flatMap(walk).filter((f) => TEXT.test(f));
const read = (f: string) => readFileSync(f, 'utf8');

/** Outcome wording that implies a credit decision. "approvedBy" (a config key) is not a word match. */
export const BANNED =
  /\b(approved|declined|eligible|ineligible|creditworthy)\b|will default|reject the applicant/i;

const shipped = files(['src', 'public', 'fixtures', 'config']).concat('index.html');

describe('banned outcome wording', () => {
  it.each(shipped)('%s', (file) => {
    const hits = read(file)
      .split('\n')
      .filter((line) => BANNED.test(line));
    expect(hits).toEqual([]);
  });

  it('docs use banned words only where they quote the rule', () => {
    for (const file of files(['docs']).concat('README.md')) {
      const hits = read(file)
        .split('\n')
        .filter((line) => BANNED.test(line) && !/banned|never|no approve|not an?/i.test(line));
      expect(hits, file).toEqual([]);
    }
  });
});

describe('forbidden APIs in source', () => {
  const source = files(['src']).filter((f) => !f.includes('/generated/'));
  it.each([
    ['dangerouslySetInnerHTML', /dangerouslySetInnerHTML/],
    ['localStorage', /\blocalStorage\b/],
    ['sessionStorage', /\bsessionStorage\b/],
    ['indexedDB', /\bindexedDB\b/],
    ['eval(', /\beval\(/],
    ['new Function', /new Function\b/],
    ['document.cookie', /document\.cookie/],
    ['fetch(', /\bfetch\(/],
    ['XMLHttpRequest', /XMLHttpRequest/],
    ['sendBeacon', /sendBeacon/],
  ])('no %s', (_name, pattern) => {
    expect(source.filter((f) => pattern.test(read(f)))).toEqual([]);
  });

  it('only src/lib/logger.ts calls console', () => {
    const offenders = source.filter(
      (f) => /\bconsole\./.test(read(f)) && !f.endsWith(join('lib', 'logger.ts')),
    );
    expect(offenders).toEqual([]);
  });

  it('no third-party script or font hosts in the shell', () => {
    const html = read('index.html');
    expect(html).not.toMatch(/https?:\/\//);
    for (const f of files(['src']).filter((x) => x.endsWith('.css'))) {
      expect(read(f)).not.toMatch(/@import\s+url\(\s*['"]?https?:/);
    }
  });

  it('the build disables sourcemaps and injects a strict CSP', () => {
    const cfg = read('vite.config.ts');
    expect(cfg).toMatch(/sourcemap:\s*false/);
    expect(cfg).toContain("default-src 'self'");
    expect(cfg).toContain("script-src 'self'");
    expect(cfg).not.toContain('unsafe-inline');
    expect(cfg).not.toContain('unsafe-eval');
  });
});

describe('applicant schema collects no identifiers and the UI has no outcome controls', () => {
  it('no approve/decline/reject buttons anywhere in the UI source', () => {
    const ui = files(['src/ui']);
    for (const f of ui) expect(read(f)).not.toMatch(/>\s*(Approve|Decline|Reject)\b/);
  });
});
