import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../test/renderApp';

const bodyRows = () => screen.getAllByRole('row').slice(1); // minus the header row
const group = (legend: string) => screen.getByRole('group', { name: legend });

describe('ProblemsPage', () => {
  it('lists all 167 problems: plan, pool and ladder', async () => {
    renderApp('/problems');
    expect(await screen.findByText('Показано 167 из 167')).toBeInTheDocument();
    expect(bodyRows()).toHaveLength(167);
  });

  it('filters by week chip and keeps the filter in the URL', async () => {
    const { router } = renderApp('/problems');
    await screen.findByText('Показано 167 из 167');
    await userEvent.click(within(group('Неделя')).getByRole('button', { name: 'W1' }));
    expect(bodyRows()).toHaveLength(3);
    expect(router.state.location.search).toBe('?week=W1');
  });

  it('restores filters from the URL and searches the original title', async () => {
    renderApp('/problems?q=two%20sum&scope=plan'); // the ladder has Two Sum II too
    expect(await screen.findByText('Показано 1 из 167')).toBeInTheDocument();
    expect(within(screen.getByRole('table')).getByRole('link', { name: 'Pair With Target Sum' })).toBeInTheDocument();
  });

  it('shows an empty state with a reset button', async () => {
    renderApp('/problems?week=W15'); // resolve-only week: no problems
    expect(await screen.findByText('Ничего не найдено.')).toBeInTheDocument();
    const [, emptyStateReset] = screen.getAllByRole('button', { name: 'Сбросить фильтры' });
    await userEvent.click(emptyStateReset);
    expect(await screen.findByText('Показано 167 из 167')).toBeInTheDocument();
  });

  it('shows one pattern ladder: level instead of week, own drills without a link', async () => {
    renderApp('/problems?scope=ladder&pattern=hash-map');
    expect(await screen.findByText('Показано 10 из 167')).toBeInTheDocument();
    const [first] = bodyRows();
    expect(within(first).getByRole('link', { name: 'Most Frequent Word' })).toHaveAttribute('href', '/problems/hash-map-l0-1');
    expect(within(first).getByText('Most Frequent Word · своя задача')).toBeInTheDocument();
    expect(within(first).getByText('ступени · Разогрев')).toBeInTheDocument();
    expect(within(group('План / пул / ступени')).getByRole('button', { name: 'ступени' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('marks problems without a card', async () => {
    renderApp('/problems?card=0&week=W5');
    expect(await screen.findByText('Показано 5 из 167')).toBeInTheDocument();
    expect(screen.getAllByText('карточка готовится')).toHaveLength(5);
  });
});
