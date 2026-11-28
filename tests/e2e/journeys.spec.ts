import { readFileSync } from 'node:fs';
import { evaluateSample, expect, loadSample, PROFILE_VALUES, test } from './fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('1 · normal journey: FX-01 → 10 / Low / no flag → JSON export', async ({ page }) => {
  await evaluateSample(page, 'FX-01');
  await expect(page.getByTestId('score')).toHaveText('10');
  await expect(page.getByTestId('band')).toHaveText('Low review priority');
  await expect(page.getByTestId('flag')).toContainText('Not flagged for human review');
  await expect(page.getByTestId('result-meta')).toContainText('Rule-set 1.0.0');

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export JSON' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^risk-review_1\.0\.0_\d{8}T\d{6}Z\.json$/);
  const text = readFileSync((await download.path())!, 'utf8');
  const doc = JSON.parse(text);
  expect(Object.keys(doc)).toEqual([
    'exportSchemaVersion',
    'notice',
    'evaluationId',
    'evaluatedAt',
    'ruleSetVersion',
    'ruleSetStatus',
    'inputSchemaVersion',
    'score',
    'scoreRange',
    'direction',
    'riskBand',
    'highRisk',
    'highRiskReasons',
    'contributions',
  ]);
  expect(doc.ruleSetVersion).toBe('1.0.0');
  expect(doc.score).toBe(10);
  expect(new Date(doc.evaluatedAt).toISOString()).toBe(doc.evaluatedAt);
  expect(await page.getByTestId('result').getAttribute('data-evaluation-id')).toBe(
    doc.evaluationId,
  );
  for (const v of PROFILE_VALUES) expect(text).not.toContain(v);
});

test('2 · edge thresholds: FX-02a / 02b / 02c / FX-03', async ({ page }) => {
  const cases = [
    ['FX-02a', '10', 'Low review priority'],
    ['FX-02b', '35', 'Moderate review priority'],
    ['FX-02c', '35', 'Moderate review priority'],
    ['FX-03', '30', 'Moderate review priority'],
  ] as const;
  for (const [id, score, band] of cases) {
    await evaluateSample(page, id);
    await expect(page.getByTestId('score')).toHaveText(score);
    await expect(page.getByTestId('band')).toHaveText(band);
  }
  // FX-03 at the band edge: R-DTI-MOD is not matched at exactly 40 (max-exclusive).
  await expect(page.locator('[data-rule-id="R-DTI-MOD"]')).toHaveAttribute(
    'data-status',
    'not_matched',
  );
  await expect(page.locator('[data-rule-id="R-DTI-HIGH"]')).toHaveAttribute(
    'data-status',
    'matched',
  );
});

test('3 · invalid: FX-08 → summary, focus on first invalid field, Evaluate and Export disabled', async ({
  page,
}) => {
  await loadSample(page, 'FX-08');
  await expect(page.getByRole('heading', { name: 'Correct 3 fields to continue' })).toBeVisible();
  await expect(page.getByLabel('Debt-to-income ratio')).toBeFocused();
  await expect(page.getByLabel('Debt-to-income ratio')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByLabel('Time at current employer')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByLabel('Employment type')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByRole('button', { name: 'Evaluate', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Export JSON' })).toBeDisabled();
  await expect(page.getByTestId('score')).toHaveCount(0);
  // Values are kept so the reviewer can correct them.
  await expect(page.getByLabel('Debt-to-income ratio')).toHaveValue('140');
  // The summary links to each field.
  await page.getByRole('link', { name: /Time at current employer/ }).click();
  await expect(page.getByLabel('Time at current employer')).toBeFocused();
});

test('4 · empty: fresh load shows no score and Evaluate is disabled', async ({ page }) => {
  await expect(page.getByTestId('score')).toHaveCount(0);
  await expect(page.getByText(/No score yet/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Evaluate', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
});

test('5 · high-risk: FX-04 and FX-05 show the flag and reasons next to the score', async ({
  page,
}) => {
  await evaluateSample(page, 'FX-04');
  await expect(page.getByTestId('score')).toHaveText('65');
  const flag = page.getByTestId('flag');
  await expect(flag).toContainText('Flagged for human review');
  await expect(flag).toContainText('Rule R-DELINQ-SEVERE matched');
  await expect(flag).not.toContainText('Score ≥ 70');

  await evaluateSample(page, 'FX-05');
  await expect(page.getByTestId('score')).toHaveText('80');
  await expect(flag).toContainText('Flagged for human review');
  await expect(flag).toContainText('Score ≥ 70');
  await expect(flag).not.toContainText('R-DELINQ-SEVERE');

  // The flag sits directly under the score inside the result panel (measured in one frame).
  const gap = await page.evaluate(() => {
    const score = document.querySelector('[data-testid="score"]')!.getBoundingClientRect();
    const flagEl = document.querySelector('[data-testid="flag"]')!;
    const f = flagEl.getBoundingClientRect();
    return { below: f.top - score.bottom, inPanel: !!flagEl.closest('.result') };
  });
  expect(gap.inPanel).toBe(true);
  expect(gap.below).toBeGreaterThan(0);
  expect(gap.below).toBeLessThan(160);
});

test('6 · stale: editing after evaluation shows STALE and disables Export', async ({ page }) => {
  await evaluateSample(page, 'FX-01');
  await expect(page.getByRole('button', { name: 'Export JSON' })).toBeEnabled();
  await page.getByLabel('Credit utilization').fill('80');
  await expect(
    page.getByText('Inputs changed since this evaluation. Re-evaluate to update.'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Export JSON' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
  await page.getByRole('button', { name: 'Evaluate', exact: true }).click();
  await expect(page.getByTestId('score')).toHaveText('25');
  await expect(page.getByRole('button', { name: 'Export JSON' })).toBeEnabled();
});

test('7 · version change: FX-07 20 Low (1.0.0) → 1.1.0 → stale → 35 Moderate', async ({ page }) => {
  await evaluateSample(page, 'FX-07');
  await expect(page.getByTestId('score')).toHaveText('20');
  await expect(page.getByTestId('band')).toHaveText('Low review priority');
  await page.getByLabel('Rule-set version').selectOption({ label: '1.1.0' });
  await expect(page.getByText(/Inputs changed since this evaluation/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Export JSON' })).toBeDisabled();
  await page.getByRole('button', { name: 'Evaluate', exact: true }).click();
  await expect(page.getByTestId('score')).toHaveText('35');
  await expect(page.getByTestId('band')).toHaveText('Moderate review priority');
  await expect(page.getByTestId('result-meta')).toContainText('Rule-set 1.1.0');
  await expect(page.getByTestId('footer-version')).toHaveText(/Rule-set 1\.1\.0/i);
});

test('8 · config error: ?demo=config-error shows the diagnostic and no result', async ({
  page,
}) => {
  await page.goto('/?demo=config-error');
  await expect(page.getByRole('heading', { name: 'No score is shown.' })).toBeVisible();
  await expect(page.getByText('UNKNOWN_OPERATOR')).toBeVisible();
  await expect(page.getByText('fixtures/invalid-configs/unknown-operator.json')).toBeVisible();
  await expect(page.getByText(/\/rules\/0\/operator · R-DTI-HIGH/)).toBeVisible();
  await loadSample(page, 'FX-01');
  await expect(page.getByRole('button', { name: 'Evaluate', exact: true })).toBeDisabled();
  await expect(page.getByTestId('score')).toHaveCount(0);
  // Another invalid file shows its own code; nothing falls back.
  await page
    .getByLabel('Rule-set version')
    .selectOption({ label: 'Invalid demo: weight-sum-exceeds' });
  await expect(page.getByText('WEIGHT_SUM_EXCEEDS_RANGE')).toBeVisible();
  await expect(page.getByTestId('score')).toHaveCount(0);
});

test('9 · export failure: banner, same evaluationId and score, retry works', async ({ page }) => {
  await page.addInitScript(() => {
    const original = URL.createObjectURL.bind(URL);
    (window as unknown as { __failExport: boolean }).__failExport = true;
    URL.createObjectURL = (obj: Blob | MediaSource) => {
      if ((window as unknown as { __failExport: boolean }).__failExport) throw new Error('blocked');
      return original(obj);
    };
  });
  await page.goto('/');
  await evaluateSample(page, 'FX-04');
  const id = await page.getByTestId('result').getAttribute('data-evaluation-id');
  await page.getByRole('button', { name: 'Export JSON' }).click();
  await expect(
    page.getByText('Export failed — your evaluation is unchanged. Try again.'),
  ).toBeVisible();
  await expect(page.getByTestId('result')).toHaveAttribute('data-evaluation-id', id!);
  await expect(page.getByTestId('score')).toHaveText('65');

  await page.evaluate(
    () => ((window as unknown as { __failExport: boolean }).__failExport = false),
  );
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Retry export' }).click(),
  ]);
  const doc = JSON.parse(readFileSync((await download.path())!, 'utf8'));
  expect(doc.evaluationId).toBe(id);
  await expect(page.getByText(/Export failed/)).toHaveCount(0);
});

test('10 · CSV export: header, one row per contribution, no applicant values', async ({ page }) => {
  await evaluateSample(page, 'FX-05');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export CSV' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.csv$/);
  const text = readFileSync((await download.path())!, 'utf8');
  const lines = text.trimEnd().split('\r\n');
  expect(lines[0]).toBe(
    'evaluationId,evaluatedAt,ruleSetVersion,ruleSetStatus,score,scoreMin,scoreMax,riskBand,highRisk,highRiskReasons,ruleId,ruleName,condition,status,weightApplied,explanation',
  );
  const rows = await page.getByTestId('factor-table').locator('tbody tr').count();
  expect(lines).toHaveLength(1 + rows);
  expect(rows).toBe(9);
  for (const v of PROFILE_VALUES) expect(text).not.toContain(v);
  expect(text).toContain('score_threshold:70');
});
