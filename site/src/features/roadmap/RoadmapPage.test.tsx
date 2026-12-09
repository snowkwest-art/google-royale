import { act, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { progressActions } from '../../progress/store';
import { renderApp } from '../../test/renderApp';

describe('RoadmapPage', () => {
  afterEach(() => vi.useRealTimers());

  it('shows 17 weeks on the route and 4 phases', async () => {
    renderApp('/roadmap');
    const strip = await screen.findByRole('list', { name: 'Маршрут: доля задач с попыткой по неделям' });
    expect(within(strip).getAllByRole('link')).toHaveLength(17);
    expect(within(screen.getByRole('main')).getAllByRole('heading', { level: 2 })).toHaveLength(4);
  });

  it('marks the current week and links checkpoints', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2027-01-12T09:00:00Z'));
    renderApp('/roadmap');
    await screen.findByRole('heading', { name: 'Роадмап' });
    const rows = within(screen.getByRole('main')).getAllByRole('listitem').filter((li) => li.getAttribute('aria-current') === 'date');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent('W2');
    expect(within(screen.getByRole('main')).getByRole('link', { name: /^W2 · .*: / })).toHaveAttribute('aria-current', 'date');
    expect(screen.getByRole('link', { name: 'КТ 1 — фундамент' })).toHaveAttribute('href', '/checkpoints/KT1');
  });

  it('counts attempts per week', async () => {
    renderApp('/roadmap');
    await screen.findByRole('heading', { name: 'Роадмап' });
    // The page sits under a lazy route: wait for the re-render instead of asserting synchronously
    // (the sync version failed once under a loaded `npm run check`).
    await act(async () => progressActions.setOutcome('w01-01', 'clean', 'solo'));
    expect(await screen.findByText('1 из 3')).toBeInTheDocument();
  });
});
