import { evaluateSample, expect, expectAccessible, test } from './fixtures';

test('12 · FR-13 compare: FX-07 under 1.0.0 vs 1.1.0 shows a per-rule diff', async ({ page }) => {
  await page.goto('/');
  await evaluateSample(page, 'FX-07');
  await page.getByLabel('Compare 1.0.0 with').selectOption({ label: '1.1.0' });
  await page.getByRole('button', { name: 'Compare', exact: true }).click();
  await expect(page.getByTestId('compare-summary')).toContainText('Score +15');
  await expect(
    page.locator('[data-testid="comparison"] [data-rule-id="R-UTIL-HIGH"]'),
  ).toHaveAttribute('data-change', 'outcome_changed');
  await expect(page.getByTestId('score')).toHaveText('20');
  await expectAccessible(page, 'comparison');
});
