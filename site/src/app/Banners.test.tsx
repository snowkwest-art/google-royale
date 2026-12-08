import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { progressActions } from '../progress/store';
import { Banners } from './Banners';

describe('Banners', () => {
  afterEach(() => vi.restoreAllMocks());

  it('shows nothing while storage works', () => {
    render(<Banners />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('warns when progress can no longer be saved, and clears once a save works again', () => {
    render(<Banners />);
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });
    act(() => progressActions.setOutcome('w01-01', 'hint', 'solo'));
    expect(screen.getByRole('alert')).toHaveTextContent('Отметки не сохранятся');
    setItem.mockRestore();
    act(() => progressActions.setOutcome('w01-01', 'unsolved', 'solo'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
