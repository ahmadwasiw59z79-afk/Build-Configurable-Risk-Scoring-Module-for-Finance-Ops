// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../../src/ui/App';
import { FIXED_ID, FIXED_NOW } from '../helpers';

afterEach(cleanup);

async function evaluateSample(user: ReturnType<typeof userEvent.setup>, id: string) {
  await user.selectOptions(screen.getByLabelText('Load synthetic sample'), id);
  await user.click(screen.getByRole('button', { name: 'Load sample' }));
  await user.click(screen.getByRole('button', { name: 'Evaluate' }));
  await screen.findByTestId('score');
}

describe('FR-13 compare versions (integration)', () => {
  it('is hidden until there is a current result, and hides again when stale', async () => {
    const user = userEvent.setup();
    render(
      <App
        clock={{ now: () => new Date(FIXED_NOW) }}
        newId={() => FIXED_ID}
        downloader={() => {}}
      />,
    );
    expect(screen.queryByRole('heading', { name: 'Same profile, another rule set' })).toBeNull();
    await evaluateSample(user, 'FX-07');
    expect(
      screen.getByRole('heading', { name: 'Same profile, another rule set' }),
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText('Annual income'), '1');
    expect(screen.queryByRole('heading', { name: 'Same profile, another rule set' })).toBeNull();
  });

  it('shows FX-07 under 1.0.0 vs 1.1.0 with a per-rule diff, without changing the result', async () => {
    const user = userEvent.setup();
    render(
      <App
        clock={{ now: () => new Date(FIXED_NOW) }}
        newId={() => FIXED_ID}
        downloader={() => {}}
      />,
    );
    await evaluateSample(user, 'FX-07');
    await user.selectOptions(screen.getByLabelText('Compare 1.0.0 with'), 'release:1.1.0');
    await user.click(screen.getByRole('button', { name: 'Compare' }));
    const summary = await screen.findByTestId('compare-summary');
    expect(summary).toHaveTextContent('1.0.0: 20 · Low review priority');
    expect(summary).toHaveTextContent('1.1.0: 35 · Moderate review priority');
    expect(summary).toHaveTextContent('Score +15');
    const table = within(screen.getByTestId('comparison'));
    const row = screen.getByTestId('comparison').querySelector('[data-rule-id="R-UTIL-HIGH"]')!;
    expect(row).toHaveAttribute('data-change', 'outcome_changed');
    expect(row).toHaveTextContent('Outcome changed');
    expect(table.getAllByText('Outcome changed')).toHaveLength(1);
    // The scored result itself is untouched.
    expect(screen.getByTestId('score')).toHaveTextContent('20');
    expect(screen.getByTestId('result-meta')).toHaveTextContent('Rule-set 1.0.0');
  });
});
