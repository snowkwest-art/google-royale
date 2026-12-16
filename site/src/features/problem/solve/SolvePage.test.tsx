import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router';
import { problems } from '../../../content';
import { cardLoaders } from '../../../content/loaders';
import { codeStore } from '../../../progress/codeStore';
import { settingsStore } from '../../../progress/settings';
import { StatementPane } from './StatementPane';
import { renderApp } from '../../../test/renderApp';
import { editorText, typeInEditor } from '../../../test/editor';

// Every card has tests now (TASK-008): the "no tests" cases switch one index item off. This puts the whole
// index back after every test, so a failing test cannot leak the switch into the next one.
const hadTests = new Map(problems.map((p) => [p.id, p.hasTests]));
afterEach(() => { for (const p of problems) p.hasTests = hadTests.get(p.id) ?? p.hasTests; });

const open = async (path: string) => {
  const result = renderApp(path);
  await screen.findByRole('heading', { level: 1, name: 'Pair With Target Sum' });
  await screen.findByRole('textbox', { name: 'Код решения' });
  return result;
};

describe('SolvePage: layout', () => {
  it('has the statement on the left and the editor with the starter code on the right', async () => {
    await open('/problems/w01-01/solve');
    expect(screen.getByRole('region', { name: 'Условие' })).toHaveTextContent('hiking app');
    expect(editorText()).toContain('export function pairWithTargetSum');
    expect(editorText()).toContain('// your code here');
  });

  it('is full width: the sidebar collapses for the page without touching the saved setting', async () => {
    await open('/problems/w01-01/solve');
    expect(document.querySelector('.shell')).toHaveClass('shell--collapsed');
    expect(document.querySelector('main')).toHaveClass('main--full');
    expect(settingsStore.getState().sidebarCollapsed).toBe(false);
  });

  it('moves the split from the keyboard and saves it in the settings', async () => {
    await open('/problems/w01-01/solve');
    const bar = screen.getByRole('separator', { name: 'Ширина условия' });
    fireEvent.keyDown(bar, { key: 'ArrowRight' });
    expect(settingsStore.getState().solveSplit[0]).toBeCloseTo(0.44);
    fireEvent.doubleClick(bar);
    expect(settingsStore.getState().solveSplit[0]).toBe(0.42);
  });

  it('walks to the next problem that has tests with j', async () => {
    const { router } = await open('/problems/w01-01/solve');
    fireEvent.keyDown(window, { key: 'j' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/problems/w01-02/solve'));
  });
});

describe('SolvePage: statement tabs', () => {
  it('opens hints one by one and keeps the solution hidden until asked', async () => {
    await open('/problems/w01-01/solve');
    await userEvent.click(screen.getByRole('tab', { name: 'Подсказки' }));
    await userEvent.click(screen.getByRole('button', { name: 'Открыть подсказку 1 из 3' }));
    expect(screen.getByText('Подсказка 1 · направление')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Разбор' }));
    expect(screen.queryByText(/Полный перебор/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Показать решение' }));
    expect(screen.getByText(/Полный перебор/)).toBeInTheDocument();
  });
});

describe('SolvePage: starter code and the user code (D5)', () => {
  it('writes nothing until the first edit', async () => {
    await open('/problems/w01-01/solve');
    expect(codeStore.getState().code.problems['w01-01']).toBeUndefined();
  });

  it('stores the first edit with the hash of the starter and never changes the starter', async () => {
    await open('/problems/w01-01/solve');
    typeInEditor('export function pairWithTargetSum() { return [0, 1]; }');
    const rec = codeStore.getState().code.problems['w01-01'];
    expect(rec.draft).toBe('export function pairWithTargetSum() { return [0, 1]; }');
    expect(rec.starterHash).toMatch(/^[0-9a-f]{8}$/);
    codeStore.flush();
    expect(localStorage.getItem('gprep.code')).toContain('return [0, 1]');
  });

  it('opens the saved draft instead of the starter', async () => {
    codeStore.update((c) => ({ ...c, problems: { 'w01-01': { draft: 'export const mine = 1;', draftAt: 'x', starterHash: 'whatever', solutions: [], custom: [] } } }));
    await open('/problems/w01-01/solve');
    expect(editorText()).toBe('export const mine = 1;');
  });
});

describe('SolvePage: routes', () => {
  it('sends a problem without tests back to the reading page', async () => {
    const noTests = problems.find((p) => p.hasCard && p.hasTests && p.kind === 'ladder')!;
    noTests.hasTests = false; // restored by afterEach
    const { router } = renderApp(`/problems/${noTests.id}/solve`);
    await waitFor(() => expect(router.state.location.pathname).toBe(`/problems/${noTests.id}`));
  });

  it('says so for an unknown id', async () => {
    renderApp('/problems/nope-99/solve');
    expect(await screen.findByRole('heading', { name: 'Задача не найдена' })).toBeInTheDocument();
  });
});

describe('SolvePage: the statement tabs follow the WAI-ARIA tabs pattern', () => {
  it('has one tab stop and moves with the arrows, Home and End', async () => {
    await open('/problems/w01-01/solve');
    const list = screen.getByRole('tablist', { name: 'Разделы условия' });
    const tabs = within(list).getAllByRole('tab');
    expect(tabs.map((t) => t.getAttribute('tabindex'))).toEqual(['0', '-1', '-1', '-1', '-1']);
    tabs[0].focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(tabs[1]).toHaveFocus();
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{End}');
    expect(tabs[4]).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(tabs[0]).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(tabs[4]).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(document.getElementById('stmt-panel')).toHaveAttribute('aria-labelledby', tabs[0].id);
  });
});

describe('SolvePage: the Follow-ups tab', () => {
  const labels = () => within(screen.getByRole('tablist', { name: 'Разделы условия' })).getAllByRole('tab').map((t) => t.textContent);

  it('sits between Разбор and Решения (n), and the arrow keys follow that order', async () => {
    await open('/problems/w01-01/solve');
    expect(labels()).toEqual(['Условие', 'Подсказки', 'Разбор', 'Follow-ups', 'Решения (0)']);
    const tabs = within(screen.getByRole('tablist', { name: 'Разделы условия' })).getAllByRole('tab');
    await userEvent.click(tabs[2]);
    await userEvent.keyboard('{ArrowRight}');
    expect(tabs[3]).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(tabs[4]).toHaveFocus();
  });

  it('shows the same follow-ups and checklist as the reading page, open, with no gating or reveal tracking', async () => {
    const card = await cardLoaders.get('w01-01')!();
    expect(card.followUps.length).toBeGreaterThan(0);
    expect(card.checklist).not.toBeNull();
    await open('/problems/w01-01/solve');
    await userEvent.click(screen.getByRole('tab', { name: 'Follow-ups' }));
    const panel = document.getElementById('stmt-panel')!;
    for (const f of card.followUps) expect(within(panel).getByText(f.question)).toBeInTheDocument();
    expect(within(panel).getByRole('heading', { name: 'Чек-лист перерешивания' })).toBeInTheDocument();
    expect(panel.textContent).toContain(card.checklist!.replace(/<[^>]*>/g, '').trim().slice(0, 20));
    expect(within(panel).queryByRole('button', { name: /Показать решение/ })).not.toBeInTheDocument();
    expect(localStorage.getItem('gprep.progress') ?? '').not.toContain('"solution":true');
  });

  it('is absent when the card has neither (a ladder step)', async () => {
    const card = await cardLoaders.get('w01-01')!();
    const item = problems.find((p) => p.id === 'w01-01')!;
    render(
      <MemoryRouter>
        <StatementPane item={item} card={{ ...card, followUps: [], checklist: null }} onOpenSolution={() => {}} onDeleteSolution={() => false} />
      </MemoryRouter>,
    );
    expect(labels()).toEqual(['Условие', 'Подсказки', 'Разбор', 'Решения (0)']);
  });
});
