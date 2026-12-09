import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { hasTheory, roadmap } from '../../content';
import { renderApp } from '../../test/renderApp';

describe('PatternsPage', () => {
  it('draws 17 nodes, marks missing conspectuses and navigates on click', async () => {
    const { router } = renderApp('/patterns');
    await screen.findByRole('heading', { name: 'Карта паттернов' });
    const nodes = screen.getAllByRole('link').filter((el) => el.closest('svg'));
    expect(nodes).toHaveLength(17);
    // Real links, so Ctrl-click and "open in new tab" work.
    expect(screen.getByRole('link', { name: 'Хэш-таблицы' })).toHaveAttribute('href', '/patterns/hash-map');
    // Conspectuses arrive week by week (TASK-004): take a node that has none yet, if any is left.
    const pending = roadmap.patterns.find((p) => p.kind === 'pattern' && !hasTheory(p.id));
    if (pending) expect(screen.getByRole('link', { name: `${pending.title} (конспект готовится)` })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Скользящее окно' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Хэш-таблицы' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/patterns/hash-map')); // lazy page loads first
  });
});

describe('PatternPage', () => {
  it('shows the conspectus with toc, prerequisites, unlocks and problems', async () => {
    renderApp('/patterns/hash-map');
    expect(await screen.findByRole('heading', { level: 1, name: 'Хэш-таблицы' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Как узнать по условию' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Как узнать по условию' })).toBeInTheDocument(); // toc entry
    expect(screen.getByRole('link', { name: 'Скользящее окно' })).toHaveAttribute('href', '/patterns/sliding-window');
    expect(screen.getByRole('heading', { name: /^Все задачи с паттерном/ })).toBeInTheDocument();
  });

  it('shows a placeholder when there is no conspectus yet', async () => {
    renderApp('/patterns/dp');
    expect(await screen.findByRole('heading', { name: 'Конспект готовится' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Ступени по желанию' })).not.toBeInTheDocument();
  });

  it('lists the optional ladder by level, all open, apart from the plan problems', async () => {
    renderApp('/patterns/hash-map');
    const ladder = await screen.findByRole('region', { name: 'Ступени по желанию' });
    expect(within(ladder).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(
      ['Разогрев · 0/3', 'Лёгкие · 0/4', 'Вход в medium · 0/3'],
    );
    expect(within(ladder).getByRole('link', { name: 'First Lonely Letter' })).toHaveAttribute('href', '/problems/hash-map-l1-1');
    const plan = screen.getByRole('region', { name: /^Все задачи с паттерном/ });
    expect(within(plan).queryByRole('link', { name: 'First Lonely Letter' })).not.toBeInTheDocument();
    // The conspectus points at the same steps in the problem list.
    expect(screen.getByRole('link', { name: 'разогрев, лёгкие и вход в medium' })).toHaveAttribute(
      'href', '#/problems?scope=ladder&pattern=hash-map',
    );
  });

  it('says so for an unknown pattern', async () => {
    renderApp('/patterns/nope');
    expect(await screen.findByRole('heading', { name: 'Паттерн не найден' })).toBeInTheDocument();
  });
});
