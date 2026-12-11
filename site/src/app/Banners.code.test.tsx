import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { codeActions } from '../progress/codeStore';
import { Banners } from './Banners';

afterEach(() => vi.restoreAllMocks());

describe('Banners: code storage', () => {
  it('stays quiet while code saves fine', () => {
    render(<Banners />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('warns when the code cannot be written', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });
    render(<Banners />);
    act(() => codeActions.recordSubmit('w01-01', { at: 'x', date: '2027-01-04', passed: 1, total: 2, verdict: 'wrong' }, null));
    expect(screen.getByRole('alert')).toHaveTextContent('Код не сохранится');
  });
});
