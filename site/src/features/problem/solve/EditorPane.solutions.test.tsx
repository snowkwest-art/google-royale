import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cardLoaders } from '../../../content/loaders';
import { starterHash } from '../../../domain/starterHash';
import type { ProblemCode, Solution } from '../../../progress/codeSchema';
import { codeStore } from '../../../progress/codeStore';
import { editorText, typeInEditor } from '../../../test/editor';
import { renderApp } from '../../../test/renderApp';
import { startRun } from './runner/client';
import type { RunReport } from './runner/protocol';

vi.mock('./runner/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./runner/client')>()),
  startRun: vi.fn(),
}));
const acceptedReport: RunReport = {
  status: 'done', mode: 'submit', verdict: 'accepted', loadError: null,
  planned: [{ name: 'c1', source: 'card', perf: false, timeLimitMs: null }],
  entries: [{ name: 'c1', source: 'card', perf: false, ok: true, ms: 1, logs: [], logsTruncated: false }],
  passed: 1, total: 1, ms: 12, at: '2027-01-04T09:00:00.000Z',
};

let hash = '';
let OLD: Solution;
let NEW: Solution;
const sol = (id: string, code: string, at: string, starter?: string): Solution => ({ id, code, at, starterHash: starter ?? hash });
beforeEach(async () => {
  hash = starterHash((await cardLoaders.get('w01-01')!()).starter!);
  OLD = sol('old', 'export const first = 1;\nexport const more = 2;', '2027-01-04T09:00:00.000Z');
  NEW = sol('new', 'export const second = 2;', '2027-01-05T11:30:00.000Z');
});

const seed = (patch: Partial<ProblemCode>) =>
  codeStore.update((c) => ({
    ...c,
    problems: { 'w01-01': { draft: 'export const mine = 1;', draftAt: 'x', starterHash: hash, solutions: [], custom: [], ...patch } },
  }));
const open = async () => {
  renderApp('/problems/w01-01/solve');
  await screen.findByRole('textbox', { name: 'Код решения' });
};
const toolbar = () => screen.getByRole('toolbar', { name: 'Инструменты редактора' });
const tab = (n: number) => screen.getByRole('tab', { name: `Решения (${n})` });
const solutions = () => codeStore.getState().code.problems['w01-01']?.solutions ?? [];
const openHistory = async (n: number) => userEvent.click(tab(n));
const select = async (name: RegExp) => userEvent.click(screen.getByRole('button', { name }));
const viewer = () => screen.getByRole('region', { name: 'Выбранное решение' });

describe('the «Решения (n)» history', () => {
  it('is the fifth tab of the left pane, after Follow-ups,, always shown, with an empty state; the toolbar has no popover', async () => {
    seed({});
    await open();
    expect(within(screen.getByRole('tablist', { name: 'Разделы условия' })).getAllByRole('tab').map((t) => t.textContent)).toEqual(['Условие', 'Подсказки', 'Разбор', 'Follow-ups', 'Решения (0)']);
    await openHistory(0);
    expect(screen.getByText(/Пока нет принятых решений\. Решение сохраняется здесь после Submit со статусом «Принято»\./)).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Сохранённые решения' })).not.toBeInTheDocument();
    expect(within(toolbar()).queryByText(/Решения/)).not.toBeInTheDocument();
    expect(screen.queryByText('Прошлое решение')).not.toBeInTheDocument();
  });

  it('lists the solutions newest first, with date, time, line count and a preview', async () => {
    seed({ solutions: [OLD, NEW] });
    await open();
    await openHistory(2);
    const items = within(screen.getByRole('list', { name: 'Сохранённые решения' })).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('05.01, 12:30');
    expect(items[0]).toHaveTextContent('1 стр.');
    expect(items[0]).toHaveTextContent('export const second = 2;');
    expect(items[1]).toHaveTextContent('04.01, 10:00');
    expect(items[1]).toHaveTextContent('2 стр.');
  });

  it('shows the chosen solution read-only and never touches the draft', async () => {
    seed({ solutions: [OLD, NEW] });
    await open();
    await openHistory(2);
    await select(/05\.01/);
    expect(viewer().querySelector('pre')).toHaveTextContent('export const second = 2;');
    expect(within(viewer()).queryByRole('textbox')).not.toBeInTheDocument();
    expect(editorText()).toBe('export const mine = 1;');
    expect(codeStore.getState().code.problems['w01-01'].draft).toBe('export const mine = 1;');
    expect(window.confirm).not.toHaveBeenCalled();
  });

  it('marks only a solution written for an older starter', async () => {
    seed({ solutions: [sol('stale', 'export const stale = 1;', '2027-01-03T09:00:00.000Z', 'older'), NEW] });
    await open();
    await openHistory(2);
    await select(/03\.01/);
    expect(within(viewer()).getByText(/написано под прежнюю версию стартового кода/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '← Все решения' }));
    await select(/05\.01/);
    expect(within(viewer()).queryByText(/написано под прежнюю версию стартового кода/)).not.toBeInTheDocument();
  });

  it('copies the code of the chosen solution', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    seed({ solutions: [NEW] });
    await open();
    await openHistory(1);
    await select(/05\.01/);
    await userEvent.click(within(viewer()).getByRole('button', { name: 'Скопировать' }));
    expect(writeText).toHaveBeenCalledWith('export const second = 2;');
  });
});

describe('the list and the detail view', () => {
  it('previews the first meaningful line: no comments, no blanks, no export header', async () => {
    const code = '/**\n * Pair.\n */\nexport function pair(nums: number[]): number[] {\n  const indexOf = new Map(); // value -> index\n  return [];\n}';
    seed({ solutions: [sol('p', code, '2027-01-05T11:30:00.000Z')] });
    await open();
    await openHistory(1);
    const row = within(screen.getByRole('list', { name: 'Сохранённые решения' })).getByRole('listitem');
    expect(row).toHaveTextContent('const indexOf = new Map(); // value -> index');
    expect(row).not.toHaveTextContent('/**');
    expect(row).toHaveTextContent('7 стр.');
  });

  it('goes back to the list with «← Все решения»', async () => {
    seed({ solutions: [OLD, NEW] });
    await open();
    await openHistory(2);
    await select(/05\.01/);
    expect(screen.queryByRole('list', { name: 'Сохранённые решения' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '← Все решения' }));
    expect(screen.getByRole('list', { name: 'Сохранённые решения' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Выбранное решение' })).not.toBeInTheDocument();
  });

  it('keeps all three buttons in the detail view', async () => {
    seed({ solutions: [NEW] });
    await open();
    await openHistory(1);
    await select(/05\.01/);
    for (const name of ['Открыть в редакторе', 'Скопировать', 'Удалить']) {
      expect(within(viewer()).getByRole('button', { name })).toBeInTheDocument();
    }
  });
});

describe('«Открыть в редакторе»', () => {
  it('asks first, then replaces the draft, keeps every solution, and can be undone', async () => {
    seed({ solutions: [OLD, NEW] });
    await open();
    await openHistory(2);
    await select(/05\.01/);
    await userEvent.click(within(viewer()).getByRole('button', { name: 'Открыть в редакторе' }));
    expect(window.confirm).toHaveBeenCalledWith('Текущий черновик будет заменён этим решением. Сохранённые решения не изменятся.');
    expect(editorText()).toBe('export const second = 2;');
    expect(screen.getByRole('textbox', { name: 'Код решения' })).toHaveFocus();
    expect(codeStore.getState().code.problems['w01-01'].draft).toBe('export const second = 2;');
    expect(solutions()).toEqual([OLD, NEW]);

    await userEvent.click(screen.getByRole('button', { name: 'Вернуть' }));
    expect(editorText()).toBe('export const mine = 1;');
    expect(solutions()).toEqual([OLD, NEW]);
  });

  it('does nothing when the confirmation is declined', async () => {
    seed({ solutions: [NEW] });
    vi.mocked(window.confirm).mockReturnValueOnce(false);
    await open();
    await openHistory(1);
    await select(/05\.01/);
    await userEvent.click(within(viewer()).getByRole('button', { name: 'Открыть в редакторе' }));
    expect(editorText()).toBe('export const mine = 1;');
    expect(screen.queryByRole('button', { name: 'Вернуть' })).not.toBeInTheDocument();
  });

  it('skips the confirmation when there is no draft, and undo brings the starter back', async () => {
    const starter = (await cardLoaders.get('w01-01')!()).starter!;
    seed({ draft: null, solutions: [NEW] });
    await open();
    await openHistory(1);
    await select(/05\.01/);
    await userEvent.click(within(viewer()).getByRole('button', { name: 'Открыть в редакторе' }));
    expect(window.confirm).not.toHaveBeenCalled();
    expect(editorText()).toBe('export const second = 2;');
    await userEvent.click(screen.getByRole('button', { name: 'Вернуть' }));
    expect(editorText()).toBe(starter);
    expect(codeStore.getState().code.problems['w01-01'].draft).toBeNull();
  });

  it('skips the confirmation when the draft already equals the solution (EOL aside)', async () => {
    seed({ draft: OLD.code.replace(/\n/g, '\r\n'), solutions: [OLD] });
    await open();
    await openHistory(1);
    await select(/04\.01/);
    await userEvent.click(within(viewer()).getByRole('button', { name: 'Открыть в редакторе' }));
    expect(window.confirm).not.toHaveBeenCalled();
    expect(editorText()).toBe(OLD.code);
  });

  it('after opening, the edited code is just the draft: the list does not grow by typing, the date stays', async () => {
    seed({ solutions: [NEW] });
    await open();
    await openHistory(1);
    await select(/05\.01/);
    await userEvent.click(within(viewer()).getByRole('button', { name: 'Открыть в редакторе' }));
    typeInEditor('export const second = 2; // edited');
    expect(solutions()).toEqual([NEW]);
    expect(solutions()[0].at).toBe('2027-01-05T11:30:00.000Z');
    expect(tab(1)).toBeInTheDocument();
  });
});

describe('«Удалить»', () => {
  it('asks, then removes only that solution and leaves the draft', async () => {
    seed({ solutions: [OLD, NEW] });
    await open();
    await openHistory(2);
    await select(/05\.01/);
    await userEvent.click(within(viewer()).getByRole('button', { name: 'Удалить' }));
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('Удалить это решение'));
    expect(solutions()).toEqual([OLD]);
    expect(tab(1)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Выбранное решение' })).not.toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Сохранённые решения' })).toBeInTheDocument();
    expect(editorText()).toBe('export const mine = 1;');
  });

  it('keeps the solution when declined', async () => {
    seed({ solutions: [NEW] });
    vi.mocked(window.confirm).mockReturnValueOnce(false);
    await open();
    await openHistory(1);
    await select(/05\.01/);
    await userEvent.click(within(viewer()).getByRole('button', { name: 'Удалить' }));
    expect(solutions()).toEqual([NEW]);
  });
});

describe('«Сбросить к стартовому коду»', () => {
  it('names the solutions in its dialog and does not touch them', async () => {
    seed({ solutions: [OLD, NEW] });
    await open();
    await userEvent.click(within(toolbar()).getByRole('button', { name: 'Сбросить к стартовому коду' }));
    expect(window.confirm).toHaveBeenCalledWith('Заменить ваш код стартовым? Сохранённые решения не изменятся.');
    expect(solutions()).toEqual([OLD, NEW]);
    expect(codeStore.getState().code.problems['w01-01'].draft).toBeNull();
  });

});

describe('focus after leaving a solution (m16)', () => {
  it('«← Все решения» returns focus to the row that was open', async () => {
    seed({ solutions: [OLD, NEW] });
    await open();
    await openHistory(2);
    await select(/04\.01/);
    await userEvent.click(screen.getByRole('button', { name: '← Все решения' }));
    expect(screen.getByRole('button', { name: /04\.01/ })).toHaveFocus();
  });

  it('«Удалить» moves focus to the row that takes its place, or the previous one at the end', async () => {
    seed({ solutions: [OLD, NEW] }); // listed: NEW, OLD
    await open();
    await openHistory(2);
    await select(/05\.01/); // the first row
    await userEvent.click(within(viewer()).getByRole('button', { name: 'Удалить' }));
    expect(screen.getByRole('button', { name: /04\.01/ })).toHaveFocus();
  });

  it('«Удалить» on the last row focuses the previous one', async () => {
    seed({ solutions: [OLD, NEW] });
    await open();
    await openHistory(2);
    await select(/04\.01/); // the second (last) row
    await userEvent.click(within(viewer()).getByRole('button', { name: 'Удалить' }));
    expect(screen.getByRole('button', { name: /05\.01/ })).toHaveFocus();
  });

  it('«Удалить» on the only solution focuses the tab, not the page body', async () => {
    seed({ solutions: [NEW] });
    await open();
    await openHistory(1);
    await select(/05\.01/);
    await userEvent.click(within(viewer()).getByRole('button', { name: 'Удалить' }));
    expect(screen.getByText(/Пока нет принятых решений/)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Решения (0)' })).toHaveFocus();
  });
});

describe('opening a solution over an accepted but unsaved draft (m19)', () => {
  it('says so in the confirmation when the list is full, and keeps undo', async () => {
    const full = Array.from({ length: 20 }, (_, i) => sol(`s${i}`, `old ${i}`, '2027-01-04T09:00:00.000Z'));
    seed({ draft: null, solutions: full });
    await open();
    vi.mocked(startRun).mockReturnValue({ result: Promise.resolve(acceptedReport), cancel: vi.fn() });
    typeInEditor('my accepted code');
    await userEvent.click(screen.getByRole('button', { name: /^Submit/ }));
    await screen.findByText(/Принято, но не сохранено/);
    await openHistory(20);
    await userEvent.click(screen.getAllByRole('button', { name: /стр\./ })[0]);
    await userEvent.click(within(viewer()).getByRole('button', { name: 'Открыть в редакторе' }));
    const message = vi.mocked(window.confirm).mock.calls.at(-1)?.[0] ?? '';
    expect(message).toContain('Этот черновик принят, но не сохранён в списке решений (лимит 20) — он будет заменён');
    expect(editorText()).not.toBe('my accepted code');
    await userEvent.click(screen.getByRole('button', { name: 'Вернуть' }));
    expect(editorText()).toBe('my accepted code');
  });

  it('keeps the usual wording for an ordinary draft', async () => {
    seed({ solutions: [NEW] });
    await open();
    await openHistory(1);
    await select(/05\.01/);
    await userEvent.click(within(viewer()).getByRole('button', { name: 'Открыть в редакторе' }));
    expect(vi.mocked(window.confirm).mock.calls.at(-1)?.[0]).not.toContain('принят');
  });
});
