import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ladderProblems } from '../../content';
import { renderApp } from '../../test/renderApp';

// Problem rows only: minus the header row and the ladder's group rows.
const bodyRows = () => screen.getAllByRole('row').filter((r) => within(r).queryAllByRole('cell').length > 0);
const sets = () => screen.getByRole('group', { name: 'Набор задач' });
const openMenu = (name: string) => userEvent.click(screen.getByRole('button', { name, expanded: false }));
// The ladder grows with every content package (TASK-004): never hard-code its size.
const LADDER = ladderProblems.length;

describe('ProblemsPage', () => {
  it('lists plan and pool by default (FR-007) and the ladder as its own set', async () => {
    renderApp('/problems');
    expect(await screen.findByText('Показано 85 из 85')).toBeInTheDocument();
    expect(bodyRows()).toHaveLength(85);
    expect(within(sets()).getByRole('button', { name: 'План и пул 85' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(within(sets()).getByRole('button', { name: `Ступени ${LADDER}` }));
    expect(await screen.findByText(`Показано ${LADDER} из ${LADDER}`)).toBeInTheDocument();
  });

  it('filters by week from a menu, keeps it in the URL and shows it as a removable chip', async () => {
    const { router } = renderApp('/problems');
    await screen.findByText('Показано 85 из 85');
    await openMenu('Неделя');
    await userEvent.click(screen.getByRole('checkbox', { name: 'W1' }));
    expect(bodyRows()).toHaveLength(3);
    expect(router.state.location.search).toBe('?week=W1');
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('checkbox', { name: 'W1' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Неделя/, expanded: false })).toHaveFocus();
    const chips = screen.getByRole('list', { name: 'Активные фильтры' });
    await userEvent.click(within(chips).getByRole('button', { name: 'Убрать фильтр W1' }));
    expect(await screen.findByText('Показано 85 из 85')).toBeInTheDocument();
  });

  it('closes a menu on a click outside', async () => {
    renderApp('/problems');
    await screen.findByText('Показано 85 из 85');
    await openMenu('Формат');
    expect(screen.getByRole('checkbox', { name: 'группа' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('heading', { level: 1, name: 'Задачи' }));
    expect(screen.queryByRole('checkbox', { name: 'группа' })).not.toBeInTheDocument();
  });

  it('restores filters from the URL and searches the original title', async () => {
    renderApp('/problems?q=two%20sum&scope=plan'); // the ladder has Two Sum II too
    expect(await screen.findByText('Показано 1 из 62')).toBeInTheDocument();
    expect(within(screen.getByRole('table')).getByRole('link', { name: 'Pair With Target Sum' })).toBeInTheDocument();
  });

  it('shows an empty state with a reset button', async () => {
    renderApp('/problems?week=W15'); // resolve-only week: no problems
    expect(await screen.findByText('Ничего не найдено.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }));
    expect(await screen.findByText('Показано 85 из 85')).toBeInTheDocument();
  });

  it('resets every filter but keeps the set', async () => {
    renderApp('/problems?scope=plan&week=W1');
    expect(await screen.findByText('Показано 3 из 62')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить всё' }));
    expect(await screen.findByText('Показано 62 из 62')).toBeInTheDocument();
  });

  it('shows one pattern ladder grouped by level: level instead of week, own drills without a link', async () => {
    renderApp('/problems?scope=ladder&pattern=hash-map');
    expect(await screen.findByText(`Показано 10 из ${LADDER}`)).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Хэш-таблицы · Разогрев' })).toBeInTheDocument();
    const [first] = bodyRows();
    expect(within(first).getByRole('link', { name: 'Most Frequent Word' })).toHaveAttribute('href', '/problems/hash-map-l0-1');
    expect(within(first).getByText('Most Frequent Word · своя задача')).toBeInTheDocument();
    expect(within(first).getByText('ступени · Разогрев')).toBeInTheDocument();
    expect(within(sets()).getByRole('button', { name: `Ступени ${LADDER}` })).toHaveAttribute('aria-pressed', 'true');
  });

  it('marks problems without a card', async () => {
    renderApp('/problems?card=0&week=W11'); // no plan cards there until after TASK-004
    expect(await screen.findByText('Показано 4 из 85')).toBeInTheDocument();
    expect(screen.getAllByText('карточка готовится')).toHaveLength(4);
  });
});
