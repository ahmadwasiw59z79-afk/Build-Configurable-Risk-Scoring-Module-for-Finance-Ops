import { evaluateSample, expect, expectAccessible, loadSample, test } from './fixtures';

test('11a · axe: no serious or critical violations in each state', async ({ page }) => {
  await page.goto('/');
  await expectAccessible(page, 'empty');
  await loadSample(page, 'FX-01');
  await expectAccessible(page, 'editing');
  await page.getByRole('button', { name: 'Evaluate', exact: true }).click();
  await expect(page.getByTestId('score')).toBeVisible();
  await expectAccessible(page, 'complete');
  await page.getByLabel('Annual income').fill('1');
  await expectAccessible(page, 'editing (stale)');
  await loadSample(page, 'FX-08');
  await expect(page.getByRole('heading', { name: /Correct 3 fields/ })).toBeVisible();
  await expectAccessible(page, 'invalid');
  await evaluateSample(page, 'FX-04');
  await expectAccessible(page, 'complete with flag');
  await page.getByRole('button', { name: 'Clear' }).click();
  await expectAccessible(page, 'confirm clear');
});

test('11b · axe: config error and export error states', async ({ page }) => {
  await page.addInitScript(() => {
    URL.createObjectURL = () => {
      throw new Error('blocked');
    };
  });
  await page.goto('/');
  await evaluateSample(page, 'FX-05');
  await page.getByRole('button', { name: 'Export CSV' }).click();
  await expect(page.getByText(/Export failed/)).toBeVisible();
  await expectAccessible(page, 'exportError');
  await page.goto('/?demo=config-error');
  await expect(page.getByText('UNKNOWN_OPERATOR')).toBeVisible();
  await expectAccessible(page, 'configError');
});

test('11c · narrow viewport stacks to one column and stays accessible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await evaluateSample(page, 'FX-04');
  const form = (await page.getByRole('form', { name: 'Applicant profile' }).boundingBox())!;
  const result = (await page.getByTestId('result').boundingBox())!;
  expect(result.y).toBeGreaterThan(form.y + form.height - 1);
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(390);
  await expectAccessible(page, 'mobile complete');
});

test('11d · keyboard-only journey: load sample → evaluate → export', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName !== 'chromium',
    'Native <select> keyboard behaviour differs in WebKit; covered in Chromium.',
  );
  await page.goto('/');
  const focused = () =>
    page.evaluate(() => document.activeElement?.textContent?.trim() ?? document.activeElement?.id);
  const tabTo = async (predicate: () => Promise<boolean>, max = 80) => {
    for (let i = 0; i < max; i += 1) {
      await page.keyboard.press('Tab');
      if (await predicate()) return;
    }
    throw new Error('focus target not reached');
  };

  await tabTo(() =>
    page.getByLabel('Load synthetic sample').evaluate((el) => el === document.activeElement),
  );
  // Type-ahead picks the first sample (FX-01). ArrowDown would also work on Linux, but on
  // macOS it opens the native menu instead of changing the value.
  await page.keyboard.press('F');
  await expect(page.getByLabel('Load synthetic sample')).toHaveValue('FX-01');
  await page.keyboard.press('Tab');
  expect(await focused()).toBe('Load sample');
  // The focus ring uses the rust accent.
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineColor);
  expect(outline).toBe('rgb(178, 76, 50)');
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Annual income')).toHaveValue('900000');

  // Enter inside a field submits the form, which evaluates.
  await page.getByLabel('Annual income').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('score')).toHaveText('10');

  await tabTo(async () => (await focused()) === 'Export JSON');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.keyboard.press('Enter'),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.json$/);
});

test('statuses and the flag never depend on colour alone', async ({ page }) => {
  await page.goto('/');
  await evaluateSample(page, 'FX-06');
  const statuses = await page.getByTestId('factor-table').locator('.status-cell').allInnerTexts();
  for (const s of statuses) expect(s).toMatch(/Matched|Not matched|Data not provided/);
  expect(statuses.some((s) => s.includes('Data not provided'))).toBe(true);
  await evaluateSample(page, 'FX-04');
  await expect(page.getByTestId('flag')).toContainText('Flagged for human review');
  await expect(page.getByTestId('flag').locator('svg')).toHaveCount(1);
});

test('reduced motion is respected', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const duration = await page
    .getByRole('button', { name: 'Load sample' })
    .evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(parseFloat(duration)).toBeLessThan(0.01);
});
