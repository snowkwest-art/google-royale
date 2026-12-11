import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../../test/renderApp';

describe('tab keys (m15)', () => {
  const open = async () => {
    renderApp('/problems/w01-01/solve');
    await screen.findByRole('textbox', { name: 'Код решения' });
    const first = screen.getByRole('tab', { name: 'Условие' });
    first.focus();
    return first;
  };

  it('plain arrows still move between the tabs', async () => {
    const first = await open();
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'Подсказки' })).toHaveAttribute('aria-selected', 'true');
  });

  it.each(['altKey', 'metaKey', 'ctrlKey'] as const)('leaves %s+arrows to the browser (history, word jumps)', async (mod) => {
    const first = await open();
    const notPrevented = fireEvent.keyDown(first, { key: 'ArrowRight', [mod]: true });
    expect(notPrevented).toBe(true); // fireEvent returns false when preventDefault was called
    expect(first).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(first, { key: 'ArrowLeft', [mod]: true });
    expect(first).toHaveAttribute('aria-selected', 'true');
  });
});
