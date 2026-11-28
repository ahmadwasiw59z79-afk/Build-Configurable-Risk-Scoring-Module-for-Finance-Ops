// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../../src/ui/App';
import { FIXED_ID, FIXED_NOW } from '../helpers';

afterEach(cleanup);

function setup() {
  const user = userEvent.setup();
  render(
    <App clock={{ now: () => new Date(FIXED_NOW) }} newId={() => FIXED_ID} downloader={() => {}} />,
  );
  return user;
}

async function evaluateSample(user: ReturnType<typeof userEvent.setup>, id: string) {
  await user.selectOptions(screen.getByLabelText('Load synthetic sample'), id);
  await user.click(screen.getByRole('button', { name: 'Load sample' }));
  await user.click(screen.getByRole('button', { name: 'Evaluate' }));
  await screen.findByTestId('score');
}

const segWidths = (scale: HTMLElement) =>
  Array.from(scale.querySelectorAll<HTMLElement>('.scale__seg')).map((s) =>
    parseFloat(s.style.width),
  );

describe('score composition scale', () => {
  it('draws one segment per matched factor, summing to the score (FX-04 = 65)', async () => {
    const user = setup();
    await evaluateSample(user, 'FX-04');
    const scale = screen.getByTestId('score-scale');
    const widths = segWidths(scale);
    // R-DTI-HIGH 20, R-UTIL-HIGH 15, R-DELINQ-ANY 10, R-DELINQ-SEVERE 10, R-TENURE-SHORT 10
    expect(widths).toEqual([20, 15, 10, 10, 10]);
    expect(widths.reduce((a, b) => a + b, 0)).toBe(65);
  });

  it('marks band edges and the flag threshold from the rule set, highlighting the active band', async () => {
    const user = setup();
    await evaluateSample(user, 'FX-03');
    const scale = screen.getByTestId('score-scale');
    expect(scale).toHaveAttribute('aria-hidden', 'true');
    expect(within(scale).getByText('Flag ≥ 70')).toBeInTheDocument();
    const active = scale.querySelector('.scale__tick--active');
    expect(active).toHaveTextContent('30');
    expect(active).toHaveTextContent('Moderate');
  });

  it('drops the marks when the active version no longer matches the result', async () => {
    const user = setup();
    await evaluateSample(user, 'FX-07');
    await user.selectOptions(screen.getByLabelText('Rule-set version'), 'release:1.1.0');
    const scale = screen.getByTestId('score-scale');
    expect(within(scale).queryByText('Flag ≥ 70')).toBeNull();
    expect(scale.querySelector('.scale__tick--active')).toBeNull();
    // The result's own composition is still shown (stale): FX-07 under 1.0.0 = 20.
    expect(segWidths(scale)).toEqual([20]);
  });

  it('shows an empty track for a score of 0', async () => {
    const user = setup();
    await user.selectOptions(screen.getByLabelText('Load synthetic sample'), 'FX-01');
    await user.click(screen.getByRole('button', { name: 'Load sample' }));
    await user.clear(screen.getByLabelText('Debt-to-income ratio'));
    await user.type(screen.getByLabelText('Debt-to-income ratio'), '10');
    await user.click(screen.getByRole('button', { name: 'Evaluate' }));
    expect(await screen.findByTestId('score')).toHaveTextContent('0');
    expect(segWidths(screen.getByTestId('score-scale'))).toEqual([]);
  });
});
