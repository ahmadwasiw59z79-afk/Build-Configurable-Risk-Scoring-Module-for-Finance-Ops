// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ExportFile } from '../../src/export/download';
import { App } from '../../src/ui/App';
import { FIXED_ID, FIXED_NOW } from '../helpers';

afterEach(cleanup);

function setup(overrides: Partial<Parameters<typeof App>[0]> = {}) {
  const files: ExportFile[] = [];
  const downloader = vi.fn((f: ExportFile) => void files.push(f));
  const user = userEvent.setup();
  render(
    <App
      clock={{ now: () => new Date(FIXED_NOW) }}
      newId={() => FIXED_ID}
      downloader={downloader}
      {...overrides}
    />,
  );
  return { user, files, downloader };
}

async function loadSample(user: ReturnType<typeof userEvent.setup>, id: string) {
  await user.selectOptions(screen.getByLabelText('Load synthetic sample'), id);
  await user.click(screen.getByRole('button', { name: 'Load sample' }));
}

describe('review surface (integration)', () => {
  it('starts empty: no score, Evaluate and Export disabled', () => {
    setup();
    expect(screen.queryByTestId('score')).toBeNull();
    expect(screen.getByRole('button', { name: 'Evaluate' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Export JSON' })).toBeDisabled();
    expect(screen.getByText(/Complete all required fields to evaluate/)).toBeInTheDocument();
  });

  it('generates exactly one form control per schema field', () => {
    setup();
    for (const label of [
      'Annual income',
      'Debt-to-income ratio',
      'Credit utilization',
      'Time at current employer',
      'Delinquencies (last 24 months)',
      'Employment type',
      'Length of credit history',
    ]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
    const form = screen.getByRole('form', { name: 'Applicant profile' });
    expect(within(form).getAllByRole('textbox')).toHaveLength(6);
    expect(within(form).getAllByRole('combobox')).toHaveLength(1);
  });

  it('form → typed input → full result: version, time, band, flag, every contribution', async () => {
    const { user } = setup();
    await loadSample(user, 'FX-04');
    await user.click(screen.getByRole('button', { name: 'Evaluate' }));
    expect(await screen.findByTestId('score')).toHaveTextContent('65');
    expect(screen.getByTestId('band')).toHaveTextContent('Elevated review priority');
    const flag = screen.getByTestId('flag');
    expect(flag).toHaveTextContent('Flagged for human review');
    expect(flag).toHaveTextContent('Rule R-DELINQ-SEVERE matched');
    const meta = screen.getByTestId('result-meta');
    expect(meta).toHaveTextContent('Rule-set 1.0.0');
    expect(meta).toHaveTextContent('Evaluated 2026-11-28 16:37:05 UTC');
    expect(meta).toHaveTextContent('ID 3f2a9c1e');
    const rows = within(screen.getByTestId('factor-table')).getAllByRole('row');
    expect(rows).toHaveLength(1 + 9 + 1);
    expect(screen.getByTestId('factor-total')).toHaveTextContent('65');
    expect(screen.getByText('Contributions reconcile to score')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export JSON' })).toBeEnabled();
  });

  it('typing a value by hand scores the same as the sample', async () => {
    const { user } = setup();
    await loadSample(user, 'FX-01');
    await user.clear(screen.getByLabelText('Credit utilization'));
    await user.type(screen.getByLabelText('Credit utilization'), '75');
    await user.click(screen.getByRole('button', { name: 'Evaluate' }));
    expect(await screen.findByTestId('score')).toHaveTextContent('25');
  });

  it('shows "Data not provided" for a missing optional field', async () => {
    const { user } = setup();
    await loadSample(user, 'FX-06');
    await user.click(screen.getByRole('button', { name: 'Evaluate' }));
    await screen.findByTestId('score');
    const row = screen
      .getByTestId('factor-table')
      .querySelector('[data-rule-id="R-HISTORY-THIN"]')!;
    expect(row).toHaveTextContent('Data not provided');
  });

  it('an invalid sample is blocked with a summary and focus on the first invalid field', async () => {
    const { user } = setup();
    await loadSample(user, 'FX-08');
    expect(await screen.findByText('Correct 3 fields to continue')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Debt-to-income ratio')).toHaveFocus());
    expect(screen.getByLabelText('Debt-to-income ratio')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('button', { name: 'Evaluate' })).toBeDisabled();
    expect(screen.queryByTestId('score')).toBeNull();
  });

  it('typed format errors block scoring with a specific message', async () => {
    const { user } = setup();
    await loadSample(user, 'FX-01');
    const income = screen.getByLabelText('Annual income');
    await user.clear(income);
    await user.type(income, '9,00,000');
    await user.click(screen.getByRole('button', { name: 'Evaluate' }));
    expect(
      await screen.findAllByText('Enter digits only, without commas or currency symbols.'),
    ).not.toHaveLength(0);
    expect(screen.queryByTestId('score')).toBeNull();
    await waitFor(() => expect(income).toHaveFocus());
  });

  it('editing after evaluation marks the result stale and disables export', async () => {
    const { user } = setup();
    await loadSample(user, 'FX-01');
    await user.click(screen.getByRole('button', { name: 'Evaluate' }));
    await screen.findByTestId('score');
    await user.type(screen.getByLabelText('Annual income'), '1');
    expect(screen.getByText(/Inputs changed since this evaluation/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
  });

  it('a failed export leaves the result untouched and offers a retry', async () => {
    let fail = true;
    const { user } = setup({
      downloader: () => {
        if (fail) throw new Error('blocked');
      },
    });
    await loadSample(user, 'FX-05');
    await user.click(screen.getByRole('button', { name: 'Evaluate' }));
    await screen.findByTestId('score');
    await user.click(screen.getByRole('button', { name: 'Export JSON' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Export failed — your evaluation is unchanged.',
    );
    expect(screen.getByTestId('result')).toHaveAttribute('data-evaluation-id', FIXED_ID);
    expect(screen.getByTestId('score')).toHaveTextContent('80');
    fail = false;
    await user.click(screen.getByRole('button', { name: 'Retry export' }));
    expect(screen.queryByText(/Export failed/)).toBeNull();
  });

  it('exports allowlisted JSON and CSV', async () => {
    const { user, files } = setup();
    await loadSample(user, 'FX-04');
    await user.click(screen.getByRole('button', { name: 'Evaluate' }));
    await screen.findByTestId('score');
    await user.click(screen.getByRole('button', { name: 'Export JSON' }));
    await user.click(screen.getByRole('button', { name: 'Export CSV' }));
    expect(files.map((f) => f.name)).toEqual([
      'risk-review_1.0.0_20261128T163705Z.json',
      'risk-review_1.0.0_20261128T163705Z.csv',
    ]);
    const doc = JSON.parse(files[0]!.content);
    expect(doc.score).toBe(65);
    for (const v of ['600000', '"85"', 'creditHistoryMonths', 'debtToIncomeRatio']) {
      expect(files[0]!.content).not.toContain(v);
      expect(files[1]!.content).not.toContain(v);
    }
  });

  it('Clear asks for confirmation when a result exists', async () => {
    const { user } = setup();
    await loadSample(user, 'FX-01');
    await user.click(screen.getByRole('button', { name: 'Evaluate' }));
    await screen.findByTestId('score');
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await user.click(screen.getByRole('button', { name: 'Keep them' }));
    expect(screen.getByTestId('score')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Clear profile and result' })).toHaveFocus(),
    );
    await user.click(screen.getByRole('button', { name: 'Clear profile and result' }));
    expect(screen.queryByTestId('score')).toBeNull();
    expect(screen.getByLabelText('Annual income')).toHaveValue('');
  });

  it('switching rule-set version marks the result stale; re-evaluating uses the new version', async () => {
    const { user } = setup();
    await loadSample(user, 'FX-07');
    await user.click(screen.getByRole('button', { name: 'Evaluate' }));
    expect(await screen.findByTestId('score')).toHaveTextContent('20');
    await user.selectOptions(screen.getByLabelText('Rule-set version'), 'release:1.1.0');
    expect(screen.getByText(/Inputs changed since this evaluation/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Evaluate' }));
    await waitFor(() => expect(screen.getByTestId('score')).toHaveTextContent('35'));
    expect(screen.getByTestId('band')).toHaveTextContent('Moderate review priority');
    expect(screen.getByTestId('footer-version')).toHaveTextContent('Rule-set 1.1.0');
  });

  it('an invalid config fails closed: diagnostic, no result, no fallback', async () => {
    const { user } = setup({ showInvalidConfigs: true, startWithConfigError: true });
    expect(await screen.findByText('UNKNOWN_OPERATOR')).toBeInTheDocument();
    expect(screen.getByText(/\/rules\/0\/operator/)).toBeInTheDocument();
    await loadSample(user, 'FX-01');
    expect(screen.getByRole('button', { name: 'Evaluate' })).toBeDisabled();
    expect(screen.queryByTestId('score')).toBeNull();
    await user.selectOptions(screen.getByLabelText('Rule-set version'), 'release:1.0.0');
    await user.click(screen.getByRole('button', { name: 'Evaluate' }));
    expect(await screen.findByTestId('score')).toHaveTextContent('10');
  });

  it('a scoring invariant failure shows a safe error and no score', async () => {
    const { user } = setup({
      clock: {
        now: () => {
          throw new Error('clock failure');
        },
      },
    });
    await loadSample(user, 'FX-01');
    await user.click(screen.getByRole('button', { name: 'Evaluate' }));
    expect(await screen.findByText('SCORING_INVARIANT')).toBeInTheDocument();
    expect(screen.queryByTestId('score')).toBeNull();
  });

  it('never renders an approve or decline control', async () => {
    const { user } = setup();
    await loadSample(user, 'FX-05');
    await user.click(screen.getByRole('button', { name: 'Evaluate' }));
    await screen.findByTestId('score');
    const names = screen.getAllByRole('button').map((b) => b.textContent?.toLowerCase() ?? '');
    for (const n of names) expect(n).not.toMatch(/approve|decline|reject|eligib/);
  });
});
