import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { problems } from '../../content';
import { todayISO } from '../../domain/calendar';
import { codeActions } from '../../progress/codeStore';
import { progressActions, STORAGE_KEY, progressStore } from '../../progress/store';
import { renderApp } from '../../test/renderApp';

// Every card has tests now (TASK-008): the "no tests" cases switch one index item off. This puts the whole
// index back after every test, so a failing test cannot leak the switch into the next one.
const hadTests = new Map(problems.map((p) => [p.id, p.hasTests]));
afterEach(() => { for (const p of problems) p.hasTests = hadTests.get(p.id) ?? p.hasTests; });

const open = async (path: string, title: string) => {
  const result = renderApp(path);
  await screen.findByRole('heading', { level: 1, name: title });
  return result;
};
const outcome = () => screen.getByRole('region', { name: 'Попытка' });
// Async act: the next page suspends on a card chunk nobody has loaded yet; a sync act would not wait for it.
const skip = () => act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Пропустить' })); });

describe('ProblemPage: card', () => {
  it('renders the statement and the signature', async () => {
    await open('/problems/w01-01', 'Pair With Target Sum');
    expect(screen.getByText(/pairWithTargetSum\(nums: number\[\], target: number\)/)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Условие' })).toHaveTextContent('hiking app');
    expect(screen.getByRole('navigation', { name: 'Оглавление' })).toBeInTheDocument();
  });

  it('opens hints one by one and remembers them', async () => {
    await open('/problems/w01-01', 'Pair With Target Sum');
    const hints = screen.getByRole('region', { name: 'Подсказки' });
    expect(within(hints).queryByText('Подсказка 1 · направление')).not.toBeInTheDocument();
    await userEvent.click(within(hints).getByRole('button', { name: 'Открыть подсказку 1 из 3' }));
    expect(within(hints).getByText('Подсказка 1 · направление')).toBeInTheDocument();
    expect(within(hints).getByRole('button', { name: 'Открыть подсказку 2 из 3' })).toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY)).toContain('"hints":1');
  });

  it('hides the solution until asked', async () => {
    await open('/problems/w01-01', 'Pair With Target Sum');
    const solution = screen.getByRole('region', { name: 'Решение' });
    expect(within(solution).queryByText(/Полный перебор/)).not.toBeInTheDocument();
    await userEvent.click(within(solution).getByRole('button', { name: 'Показать решение' }));
    expect(within(solution).getByText(/Полный перебор/)).toBeInTheDocument();
  });

  it('asks inline before showing the solution with s, and «Отмена» keeps it hidden', async () => {
    await open('/problems/w01-01', 'Pair With Target Sum');
    const solution = screen.getByRole('region', { name: 'Решение' });
    fireEvent.keyDown(window, { key: 's' });
    const ask = within(solution).getByRole('group', { name: 'Показать решение?' });
    expect(within(ask).getByRole('button', { name: 'Да, показать' })).toHaveFocus();
    await userEvent.click(within(ask).getByRole('button', { name: 'Отмена' }));
    expect(within(solution).queryByText(/Полный перебор/)).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 's' });
    await userEvent.click(within(solution).getByRole('button', { name: 'Да, показать' }));
    expect(within(solution).getByText(/Полный перебор/)).toBeInTheDocument();
  });

  it('hides hints and solution again from the hints header', async () => {
    await open('/problems/w01-01', 'Pair With Target Sum');
    const hints = screen.getByRole('region', { name: 'Подсказки' });
    await userEvent.click(within(hints).getByRole('button', { name: 'Открыть подсказку 1 из 3' }));
    await userEvent.click(within(hints).getByRole('button', { name: 'Скрыть снова' }));
    expect(within(hints).queryByText('Подсказка 1 · направление')).not.toBeInTheDocument();
    expect(within(hints).getByRole('button', { name: 'Открыть подсказку 1 из 3' })).toBeInTheDocument();
  });

  it('names the neighbours with id, title and key', async () => {
    await open('/problems/w01-01', 'Pair With Target Sum');
    const links = within(screen.getByRole('navigation', { name: 'Соседние страницы' })).getAllByRole('link');
    const next = links.find((a) => a.getAttribute('rel') === 'next')!;
    expect(next).toHaveAttribute('aria-keyshortcuts', 'j');
    expect(next).toHaveTextContent('w01-02Tile Rearrangement Check');
  });

  it('renders a class problem', async () => {
    await open('/problems/w02-04', 'Level Ledger');
    expect(document.querySelector('.signature')).toHaveTextContent('new LevelLedger(changes: number[])');
  });
});

describe('ProblemPage: attempts', () => {
  it('records an outcome, shows history and undoes it', async () => {
    await open('/problems/w01-01', 'Pair With Target Sum');
    await userEvent.click(within(outcome()).getByRole('button', { name: 'С подсказкой' }));
    expect(within(outcome()).getByText('с подсказкой', { selector: '.badge' })).toBeInTheDocument();
    expect(within(outcome()).getAllByRole('listitem')).toHaveLength(1);
    await userEvent.click(within(outcome()).getByRole('button', { name: 'Отменить последнюю отметку' }));
    expect(within(outcome()).getByText('не начата', { selector: '.badge' })).toBeInTheDocument();
  });

  it('does not allow "clean" for a group problem (BR-003)', async () => {
    await open('/problems/w01-02', 'Tile Rearrangement Check');
    expect(within(outcome()).getByRole('button', { name: 'Чисто' })).toBeDisabled();
    expect(within(outcome()).getByText('Групповая задача: статус не выше «с подсказкой».')).toBeInTheDocument();
  });

  it('warns about "clean" after opening a hint today', async () => {
    await open('/problems/w01-01', 'Pair With Target Sum');
    await userEvent.click(screen.getByRole('button', { name: 'Открыть подсказку 1 из 3' }));
    expect(within(outcome()).getByText(/«чисто» здесь вряд ли честно/)).toBeInTheDocument();
  });
});

describe('ProblemPage: note', () => {
  const stored = () => localStorage.getItem(STORAGE_KEY) ?? '';
  const type = (text: string) => fireEvent.change(within(outcome()).getByRole('textbox', { name: 'Заметка' }), { target: { value: text } });

  it('saves a pause after typing, without leaving the field', async () => {
    await open('/problems/w01-01', 'Pair With Target Sum');
    type('two pointers from both ends');
    expect(stored()).not.toContain('two pointers');
    await waitFor(() => expect(stored()).toContain('"note":"two pointers from both ends"'));
  });

  it('saves at once when the page is hidden (reload, tab closed)', async () => {
    await open('/problems/w01-01', 'Pair With Target Sum');
    type('remember the sorted input');
    fireEvent(window, new Event('pagehide'));
    expect(stored()).toContain('"note":"remember the sorted input"');
  });

  it('saves at once when leaving the problem', async () => {
    const { router } = await open('/problems/w01-01', 'Pair With Target Sum');
    type('check duplicates');
    await act(() => router.navigate('/roadmap'));
    expect(stored()).toContain('"note":"check duplicates"');
  });
});

describe('ProblemPage: ladder step', () => {
  it('is a lighter card: no follow-ups or re-solve checklist, but the same outcomes', async () => {
    await open('/problems/hash-map-l1-4', 'Pattern of Words');
    const crumbs = screen.getByRole('navigation', { name: 'Путь' });
    expect(within(crumbs).getByRole('link', { name: 'Хэш-таблицы' })).toHaveAttribute('href', '/patterns/hash-map');
    expect(screen.getByText('ступени · Лёгкие')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Подсказки' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Стартовый код' })).toBeInTheDocument(); // a ladder step with tests has a starter
    for (const name of ['Follow-ups', 'Чек-лист перерешивания']) {
      expect(screen.queryByRole('region', { name })).not.toBeInTheDocument();
    }
    expect(within(outcome()).getByRole('button', { name: 'Чисто' })).toBeEnabled();
    await userEvent.click(within(outcome()).getByRole('button', { name: 'Чисто' }));
    expect(within(outcome()).getByText('чисто', { selector: '.badge' })).toBeInTheDocument();
  });

  it('skips to the next step without marking the skipped one', async () => {
    await open('/problems/hash-map-l1-4', 'Pattern of Words');
    await skip();
    expect(await screen.findByRole('heading', { level: 1, name: 'Rearrangement Groups' })).toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY) ?? '').not.toContain('hash-map-l1-4');
  });

  it('skips from the last step back to the pattern', async () => {
    await open('/problems/hash-map-l2-3', 'Lucky Draw');
    await skip();
    expect(await screen.findByRole('heading', { level: 1, name: 'Хэш-таблицы' })).toBeInTheDocument();
  });

  it('shows our own drill without an external link', async () => {
    await open('/problems/big-o-l0-1', 'Min, Max and Sum');
    expect(screen.getByText('Min, Max and Sum · своя задача')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Min, Max and Sum/ })).not.toBeInTheDocument();
  });

  it('has no skip button on a plan problem', async () => {
    await open('/problems/w01-01', 'Pair With Target Sum');
    expect(screen.queryByRole('button', { name: 'Пропустить' })).not.toBeInTheDocument();
  });
});

describe('ProblemPage: other states', () => {
  it('shows a placeholder for a problem without a card, and still allows a status', async () => {
    await open('/problems/w11-01', 'LRU Cache'); // phase 3 cards are not written yet
    expect(screen.getByRole('heading', { name: 'Карточка готовится' })).toBeInTheDocument();
    expect(within(outcome()).getByRole('button', { name: 'Не решил' })).toBeEnabled();
  });

  it('says so for an unknown id', async () => {
    renderApp('/problems/zzz');
    expect(await screen.findByRole('heading', { name: 'Задача не найдена' })).toBeInTheDocument();
  });

  it('goes to the next problem with j', async () => {
    await open('/problems/w01-01', 'Pair With Target Sum');
    fireEvent.keyDown(window, { key: 'j' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Tile Rearrangement Check' })).toBeInTheDocument();
  });
});

describe('ProblemPage: solve mode entry (TASK-005)', () => {
  it('offers «Решать здесь» and the e key only when the card has tests', async () => {
    const { router } = await open('/problems/w01-01', 'Pair With Target Sum');
    expect(screen.getByRole('link', { name: 'Решать здесь' })).toHaveAttribute('href', '/problems/w01-01/solve');
    fireEvent.keyDown(window, { key: 'e' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/problems/w01-01/solve'));
  });

  it('has neither for a card without tests', async () => {
    const noTests = problems.find((p) => p.hasCard && p.hasTests && p.kind === 'ladder')!;
    noTests.hasTests = false; // restored by afterEach
    const { router } = renderApp(`/problems/${noTests.id}`);
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('link', { name: 'Решать здесь' })).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'e' });
    expect(router.state.location.pathname).toBe(`/problems/${noTests.id}`);
  });
});

describe('ProblemPage: last Submit (D1)', () => {
  const submit = (verdict: 'accepted' | 'wrong', passed = 10) =>
    codeActions.recordSubmit('w01-01', { at: 'x', date: todayISO(), passed, total: 10, verdict }, null);

  it('shows the line and suggests «Чисто» without setting anything', async () => {
    submit('accepted');
    await open('/problems/w01-01', 'Pair With Target Sum');
    expect(outcome()).toHaveTextContent('Submit сегодня: 10/10 ✓');
    expect(within(outcome()).getByRole('button', { name: 'Чисто' })).toHaveClass('is-suggested');
    expect(progressStore.getState().progress.problems['w01-01']).toBeUndefined();
  });

  it('shows a failed Submit without a suggestion', async () => {
    submit('wrong', 8);
    await open('/problems/w01-01', 'Pair With Target Sum');
    expect(outcome()).toHaveTextContent('Submit сегодня: 8/10, неверный ответ');
    expect(within(outcome()).getByRole('button', { name: 'Чисто' })).not.toHaveClass('is-suggested');
  });

  it('does not suggest after a hint was opened today', async () => {
    submit('accepted');
    progressActions.openNextHint('w01-01');
    await open('/problems/w01-01', 'Pair With Target Sum');
    expect(within(outcome()).getByRole('button', { name: 'Чисто' })).not.toHaveClass('is-suggested');
  });

  it('does not suggest for a group problem', async () => {
    const group = problems.find((p) => p.format === 'group' && p.hasTests)!;
    codeActions.recordSubmit(group.id, { at: 'x', date: todayISO(), passed: 5, total: 5, verdict: 'accepted' }, null);
    renderApp(`/problems/${group.id}`);
    await screen.findByRole('heading', { level: 1 });
    expect(within(outcome()).getByRole('button', { name: 'Чисто' })).not.toHaveClass('is-suggested');
  });

  it('does not suggest what is already marked clean', async () => {
    submit('accepted');
    progressActions.setOutcome('w01-01', 'clean', 'solo');
    await open('/problems/w01-01', 'Pair With Target Sum');
    expect(within(outcome()).getByRole('button', { name: 'Чисто' })).not.toHaveClass('is-suggested');
  });
});
