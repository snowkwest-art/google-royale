import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { codeStore } from '../../../progress/codeStore';
import { startRun } from './runner/client';
import type { RunReport } from './runner/protocol';
import { useRun } from './useRun';

vi.mock('./runner/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./runner/client')>()),
  startRun: vi.fn(),
}));

const done: RunReport = {
  status: 'done', mode: 'submit', verdict: 'accepted', loadError: null, planned: [], entries: [],
  passed: 1, total: 1, ms: 1, at: '2027-01-04T09:00:00.000Z',
};

beforeEach(() => vi.mocked(startRun).mockReset());

describe('useRun after the page is gone', () => {
  it('does not start a worker when the page was left while the tests were loading', async () => {
    const { result, unmount } = renderHook(() => useRun('w01-01', 'h', 'starter'));
    let pending!: Promise<void>;
    act(() => {
      pending = result.current.start('submit', 'code', []);
    });
    unmount();
    await pending;
    expect(startRun).not.toHaveBeenCalled();
  });

  it('does not record a Submit that finishes after the page was left', async () => {
    let finish!: (r: RunReport) => void;
    const cancel = vi.fn();
    vi.mocked(startRun).mockReturnValue({ result: new Promise((r) => { finish = r; }), cancel });
    const { result, unmount } = renderHook(() => useRun('w01-01', 'h', 'starter'));
    let pending!: Promise<void>;
    act(() => {
      pending = result.current.start('submit', 'code', []);
    });
    await vi.waitFor(() => expect(startRun).toHaveBeenCalled());
    unmount();
    expect(cancel).toHaveBeenCalled();
    finish(done);
    await pending;
    expect(codeStore.getState().code.problems['w01-01']?.lastSubmit).toBeUndefined();
  });
});
