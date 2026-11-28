import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

/**
 * Every E2E test runs with a privacy monitor: all console messages and network
 * requests are captured, and the test fails if any contains a synthetic
 * profile value, or if any request leaves localhost.
 */
interface FixtureFile {
  profiles: { profile: Record<string, unknown> }[];
}
const fixtureFile = JSON.parse(
  readFileSync('fixtures/synthetic-profiles.json', 'utf8'),
) as FixtureFile;

/** Distinctive profile values that would reveal applicant data if they leaked. */
export const PROFILE_VALUES: string[] = [
  ...new Set(
    fixtureFile.profiles
      .flatMap((p) => Object.values(p.profile))
      .map(String)
      .filter((v) => v.length >= 4 && v !== 'salaried'),
  ),
];

export const test = base.extend<{ privacy: { console: string[]; requests: string[] } }>({
  privacy: [
    async ({ page }, use) => {
      const consoleMessages: string[] = [];
      const requests: string[] = [];
      page.on('console', (m) => consoleMessages.push(m.text()));
      page.on('pageerror', (e) => consoleMessages.push(`pageerror ${e.message}`));
      page.on('request', (r) => requests.push(`${r.method()} ${r.url()} ${r.postData() ?? ''}`));
      const monitor = { console: consoleMessages, requests };
      await use(monitor);

      for (const req of requests) {
        const url = new URL(req.split(' ')[1]!);
        expect(['localhost', '127.0.0.1'], `request left localhost: ${url.origin}`).toContain(
          url.hostname,
        );
        expect(
          url.search === '' || url.search === '?demo=config-error',
          `query string: ${url.search}`,
        ).toBe(true);
      }
      const haystack = [...consoleMessages, ...requests].join('\n');
      for (const value of PROFILE_VALUES) {
        expect(haystack, `applicant value ${value} leaked to console or network`).not.toContain(
          value,
        );
      }
      expect(consoleMessages.filter((m) => m.startsWith('pageerror'))).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export async function loadSample(page: Page, id: string) {
  await page.getByLabel('Load synthetic sample').selectOption(id);
  await page.getByRole('button', { name: 'Load sample' }).click();
}

export async function evaluateSample(page: Page, id: string) {
  await loadSample(page, id);
  await page.getByRole('button', { name: 'Evaluate', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
}

/** Axe scan: zero serious or critical violations (WCAG 2.0–2.2 A/AA). */
export async function expectAccessible(page: Page, state: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const blocking = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(
    blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    `axe violations in state "${state}"`,
  ).toEqual([]);
}
