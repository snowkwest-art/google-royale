import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { STORAGE_KEY } from '../../progress/store';
import { renderApp } from '../../test/renderApp';

const open = async (path: string, title: string) => {
  const result = renderApp(path);
  await screen.findByRole('heading', { level: 1, name: title });
  return result;
};
const outcome = () => screen.getByRole('region', { name: 'Попытка' });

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

describe('ProblemPage: other states', () => {
  it('shows a placeholder for a problem without a card, and still allows a status', async () => {
    await open('/problems/w05-01', 'Contains Duplicate II');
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
