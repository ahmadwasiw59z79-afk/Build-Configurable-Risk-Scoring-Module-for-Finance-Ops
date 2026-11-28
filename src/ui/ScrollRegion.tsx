import type { ReactNode } from 'react';

/**
 * Horizontally scrollable table wrapper. A scroll container must be reachable
 * by keyboard (WCAG 2.1.1), so it is a labelled, focusable region.
 */
export function ScrollRegion({ label, children }: { label: string; children: ReactNode }) {
  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- focusable scroll region (axe: scrollable-region-focusable)
    <div className="table-scroll" role="region" aria-label={label} tabIndex={0}>
      {children}
    </div>
  );
}
