import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../test/renderApp';

describe('PatternsPage', () => {
  it('draws 17 nodes, marks missing conspectuses and navigates on click', async () => {
    const { router } = renderApp('/patterns');
    await screen.findByRole('heading', { name: 'Карта паттернов' });
    const nodes = screen.getAllByRole('link').filter((el) => el.closest('svg'));
    expect(nodes).toHaveLength(17);
    // Real links, so Ctrl-click and "open in new tab" work.
    expect(screen.getByRole('link', { name: 'Хэш-таблицы' })).toHaveAttribute('href', '/patterns/hash-map');
    expect(screen.getByRole('link', { name: 'Скользящее окно (конспект готовится)' })).toBeInTheDocument();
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
  });

  it('says so for an unknown pattern', async () => {
    renderApp('/patterns/nope');
    expect(await screen.findByRole('heading', { name: 'Паттерн не найден' })).toBeInTheDocument();
  });
});
