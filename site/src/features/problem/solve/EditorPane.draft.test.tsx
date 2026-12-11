import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cardLoaders } from '../../../content/loaders';
import { starterHash } from '../../../domain/starterHash';
import { DRAFT_MAX } from '../../../progress/codeSchema';
import { codeStore } from '../../../progress/codeStore';
import type { ProblemCode } from '../../../progress/codeSchema';
import { editorText, typeInEditor } from '../../../test/editor';
import { renderApp } from '../../../test/renderApp';

let starter = '';
let hash = '';
beforeEach(async () => {
  starter = (await cardLoaders.get('w01-01')!()).starter!;
  hash = starterHash(starter);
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

describe('reset to the starter code', () => {
  it('is disabled while there is no draft', async () => {
    await open();
    expect(within(toolbar()).getByRole('button', { name: 'Сбросить к стартовому коду' })).toBeDisabled();
  });

  it('asks, drops only the draft, keeps the solutions and own cases, and can be undone', async () => {
    seed({
      solutions: [{ id: 's1', code: 'old accepted', at: '2027-01-04T09:00:00.000Z', starterHash: hash }],
      custom: [{ name: 'Мой 1', args: [[1], 1] }],
    });
    await open();
    expect(editorText()).toBe('export const mine = 1;');
    await userEvent.click(within(toolbar()).getByRole('button', { name: 'Сбросить к стартовому коду' }));
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('Сохранённые решения не изменятся'));
    expect(editorText()).toBe(starter);
    const rec = codeStore.getState().code.problems['w01-01'];
    expect(rec.draft).toBeNull();
    expect(rec.solutions.map((s) => s.code)).toEqual(['old accepted']);
    expect(rec.custom).toHaveLength(1);

    await userEvent.click(screen.getByRole('button', { name: 'Вернуть' }));
    expect(editorText()).toBe('export const mine = 1;');
    expect(codeStore.getState().code.problems['w01-01'].draft).toBe('export const mine = 1;');
  });

  it('does nothing when the confirmation is declined', async () => {
    seed({});
    vi.mocked(window.confirm).mockReturnValueOnce(false);
    await open();
    await userEvent.click(within(toolbar()).getByRole('button', { name: 'Сбросить к стартовому коду' }));
    expect(editorText()).toBe('export const mine = 1;');
  });
});

describe('the starter code changed after the draft was saved', () => {
  it('shows no notice when the hashes match', async () => {
    seed({});
    await open();
    expect(screen.queryByRole('status', { name: 'Стартовый код обновился' })).not.toBeInTheDocument();
  });

  it('keeps the draft untouched and shows a notice; "Скрыть" remembers the new hash', async () => {
    seed({ starterHash: 'old-hash' });
    await open();
    expect(editorText()).toBe('export const mine = 1;');
    const notice = await screen.findByRole('status', { name: 'Стартовый код обновился' });
    expect(notice).toHaveTextContent('Сигнатура или имя функции могли измениться');

    await userEvent.click(within(notice).getByRole('button', { name: 'Показать новый стартовый код' }));
    expect(within(notice).getByText(/export function pairWithTargetSum/)).toBeInTheDocument();

    await userEvent.click(within(notice).getByRole('button', { name: 'Скрыть' }));
    expect(screen.queryByRole('status', { name: 'Стартовый код обновился' })).not.toBeInTheDocument();
    expect(codeStore.getState().code.problems['w01-01']).toMatchObject({ starterHash: hash, draft: 'export const mine = 1;' });
  });

  it('can reset from the notice', async () => {
    seed({ starterHash: 'old-hash' });
    await open();
    const notice = await screen.findByRole('status', { name: 'Стартовый код обновился' });
    await userEvent.click(within(notice).getByRole('button', { name: 'Сбросить к стартовому коду' }));
    await waitFor(() => expect(editorText()).toBe(starter));
  });
});

describe('the toolbar', () => {
  it('has the outcome buttons and the timer next to the editor', async () => {
    await open();
    expect(within(toolbar()).getByRole('group', { name: 'Исход попытки' })).toBeInTheDocument();
    expect(within(toolbar()).getByRole('button', { name: /^Старт/ })).toBeInTheDocument();
  });
});

describe('the size limit', () => {
  it('tells the person that a draft over the limit is not saved, and does not write it', async () => {
    await open();
    typeInEditor('x'.repeat(DRAFT_MAX + 1));
    expect(await screen.findByRole('status', { name: 'Черновик слишком большой' })).toBeInTheDocument();
    codeStore.flush();
    expect(localStorage.getItem('gprep.code') ?? '').not.toContain('xxxxxxxxxx');
    typeInEditor('short');
    await waitFor(() => expect(screen.queryByRole('status', { name: 'Черновик слишком большой' })).not.toBeInTheDocument());
  });
});
