import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CODE_KEY } from '../../../progress/codeStore';
import { typeInEditor } from '../../../test/editor';
import { renderApp } from '../../../test/renderApp';

const open = async () => {
  const r = renderApp('/problems/w01-01/solve');
  await screen.findByRole('textbox', { name: 'Код решения' });
  return r;
};

describe('«Закрыть редактор»', () => {
  it('is a button in the toolbar that returns to the reading page', async () => {
    const { router } = await open();
    const bar = screen.getByRole('toolbar', { name: 'Инструменты редактора' });
    const close = screen.getByRole('button', { name: 'Закрыть редактор' });
    expect(bar).toContainElement(close);
    expect(close.querySelector('svg')).not.toBeNull();
    expect(close).toHaveAttribute('aria-label', 'Закрыть редактор');
    expect(close).toHaveAttribute('title', 'Закрыть редактор');
    expect(close).toHaveTextContent(/^$/); // icon only
    await userEvent.click(close);
    await waitFor(() => expect(router.state.location.pathname).toBe('/problems/w01-01'));
  });

  it('saves the draft before leaving, without waiting for the debounce', async () => {
    const { router } = await open();
    typeInEditor('export const justTyped = 1;');
    expect(localStorage.getItem(CODE_KEY)).toBeNull(); // the write is debounced
    await userEvent.click(screen.getByRole('button', { name: 'Закрыть редактор' }));
    expect(localStorage.getItem(CODE_KEY)).toContain('justTyped');
    await waitFor(() => expect(router.state.location.pathname).toBe('/problems/w01-01'));
  });

  it('closes with the e key outside the editor (the reverse of e on the reading page), and not while typing', async () => {
    const { router } = await open();
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Код решения' }), { key: 'e' });
    expect(router.state.location.pathname).toBe('/problems/w01-01/solve');
    fireEvent.keyDown(window, { key: 'e' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/problems/w01-01'));
  });
});

describe('the toolbar layout', () => {
  it('keeps the function name in row 1, the timer and the attempt together in row 2, and the hint in the bottom bar', async () => {
    await open();
    const bar = screen.getByRole('toolbar', { name: 'Инструменты редактора' });
    const rows = bar.querySelectorAll('.ed__bar-row');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('pairWithTargetSum');
    expect(rows[0]).toContainElement(screen.getByRole('button', { name: 'Сбросить к стартовому коду' }));
    expect(rows[0]).toContainElement(screen.getByRole('button', { name: 'Закрыть редактор' }));
    expect(rows[1]).toContainElement(screen.getByRole('timer'));
    expect(rows[1]).toContainElement(screen.getByRole('group', { name: 'Исход попытки' }));
    expect(bar).not.toHaveTextContent('Esc');
    const hint = screen.getByText('Esc — выйти из редактора · Tab — отступ');
    expect(hint.closest('.ed__run')).not.toBeNull();
  });
});
