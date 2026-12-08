import { act, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { progressActions } from '../../progress/store';
import { renderApp } from '../../test/renderApp';

describe('RoadmapPage', () => {
  afterEach(() => vi.useRealTimers());

  it('shows 17 weeks in the strip and 4 phases', async () => {
    renderApp('/roadmap');
    const strip = await screen.findByRole('list', { name: 'Недели: доля задач с попыткой' });
    expect(within(strip).getAllByRole('link')).toHaveLength(17);
    expect(within(screen.getByRole('main')).getAllByRole('heading', { level: 2 })).toHaveLength(4);
  });

  it('marks the current week and links checkpoints', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2027-01-12T09:00:00Z'));
    renderApp('/roadmap');
    await screen.findByRole('heading', { name: 'Роадмап' });
    const current = document.querySelector('[aria-current="date"]');
    expect(current).toHaveTextContent('W2');
    expect(screen.getByRole('link', { name: 'КТ 1 — фундамент' })).toHaveAttribute('href', '/checkpoints/KT1');
  });

  it('counts attempts per week', async () => {
    renderApp('/roadmap');
    await screen.findByRole('heading', { name: 'Роадмап' });
    // The page sits under a lazy route: wait for the re-render instead of asserting synchronously
    // (the sync version failed once under a loaded `npm run check`).
    await act(async () => progressActions.setOutcome('w01-01', 'clean', 'solo'));
    expect(await screen.findByText('1/3 задач')).toBeInTheDocument();
  });
});
