/**
 * Captures README screenshots from the production build.
 * Usage: npm run build && (npm run preview &) && npx tsx scripts/screenshots.ts
 */
import { chromium } from '@playwright/test';

const BASE = process.env.BASE_URL ?? 'http://localhost:4173';
const OUT = 'docs/screenshots';

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1360, height: 900 },
  deviceScaleFactor: 1,
});

async function load(id: string, evaluate = true) {
  await page.getByLabel('Load synthetic sample').selectOption(id);
  await page.getByRole('button', { name: 'Load sample' }).click();
  if (evaluate) {
    await page.getByRole('button', { name: 'Evaluate', exact: true }).click();
    await page.getByTestId('score').waitFor();
  }
}

await page.goto(BASE);
await page.screenshot({ path: `${OUT}/empty.png`, fullPage: true });
await load('FX-04');
await page.mouse.move(0, 0);
await page.screenshot({ path: `${OUT}/flagged-fx04.png`, fullPage: true });
await page.getByTestId('result').screenshot({ path: `${OUT}/result-panel.png` });
await load('FX-07');
await page.getByLabel('Compare 1.0.0 with').selectOption({ label: '1.1.0' });
await page.getByRole('button', { name: 'Compare', exact: true }).click();
await page.getByTestId('comparison').waitFor();
await page.locator('.section--compare').screenshot({ path: `${OUT}/compare-fx07.png` });
await load('FX-04');
await page.getByLabel('Credit utilization').fill('70');
await page.screenshot({ path: `${OUT}/stale.png`, fullPage: true });
await load('FX-08', false);
await page.screenshot({ path: `${OUT}/invalid-fx08.png`, fullPage: true });
await page.goto(`${BASE}/?demo=config-error`);
await page.getByText('UNKNOWN_OPERATOR').waitFor();
await page.screenshot({ path: `${OUT}/config-error.png`, fullPage: true });
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(BASE);
await load('FX-05');
await page.screenshot({ path: `${OUT}/mobile-fx05.png`, fullPage: true });
await browser.close();
console.log(`Screenshots written to ${OUT}/`);
