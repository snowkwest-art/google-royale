import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { emptyProgress } from './schema';
import { STORAGE_KEY, createProgressStore, progressActions, useStatus, type KeyValueStorage } from './store';

class MemoryStorage implements KeyValueStorage {
  data = new Map<string, string>();
  failWrites = false;
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) {
    if (this.failWrites) throw new DOMException('quota', 'QuotaExceededError');
    this.data.set(k, v);
  }
  removeItem(k: string) { this.data.delete(k); }
}

const NOW = new Date('2027-01-04T09:00:00.000Z');
const now = () => NOW;
const stored = { ...emptyProgress(NOW), criteria: { 'KT1.count': true } };

describe('createProgressStore: loading', () => {
  it('starts empty when nothing is stored', () => {
    const store = createProgressStore(new MemoryStorage(), now);
    expect(store.getState()).toEqual({ progress: emptyProgress(NOW), health: 'ok', corruptKey: null });
  });

  it('loads valid stored data', () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify(stored));
    expect(createProgressStore(storage, now).getState().progress).toEqual(stored);
  });

  it.each([
    ['broken JSON', '{oops'],
    ['a newer version', JSON.stringify({ ...stored, version: 7 })],
  ])('sets aside %s and starts clean', (_name, raw) => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, raw);
    const store = createProgressStore(storage, now);
    const key = `${STORAGE_KEY}.corrupt-${NOW.getTime()}`;
    expect(store.getState()).toEqual({ progress: emptyProgress(NOW), health: 'recovered', corruptKey: key });
    expect(store.corruptRaw()).toBe(raw);
    store.dismissRecovered();
    expect(store.getState().health).toBe('ok');
  });

  it('works in memory without storage', () => {
    expect(createProgressStore(null, now).getState().health).toBe('memory');
  });
});

describe('createProgressStore: updates', () => {
  it('persists the whole snapshot and notifies subscribers', () => {
    const storage = new MemoryStorage();
    const store = createProgressStore(storage, now);
    const listener = vi.fn();
    store.subscribe(listener);
    store.update((p) => ({ ...p, criteria: { x: true } }));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).criteria).toEqual({ x: true });
  });

  it('ignores an update that returns the same object', () => {
    const store = createProgressStore(new MemoryStorage(), now);
    const listener = vi.fn();
    store.subscribe(listener);
    store.update((p) => p);
    expect(listener).not.toHaveBeenCalled();
  });

  it('keeps working in memory when a write fails', () => {
    const storage = new MemoryStorage();
    const store = createProgressStore(storage, now);
    storage.failWrites = true;
    store.update((p) => ({ ...p, criteria: { x: true } }));
    expect(store.getState().health).toBe('memory');
    expect(store.getState().progress.criteria).toEqual({ x: true });
  });

  it('re-reads storage after another tab wrote it', () => {
    const storage = new MemoryStorage();
    const store = createProgressStore(storage, now);
    storage.setItem(STORAGE_KEY, JSON.stringify(stored));
    store.reloadFromStorage();
    expect(store.getState().progress).toEqual(stored);
  });

  it('returns to ok once a write succeeds again', () => {
    const storage = new MemoryStorage();
    const store = createProgressStore(storage, now);
    storage.failWrites = true;
    store.update((p) => ({ ...p, criteria: { x: true } }));
    storage.failWrites = false;
    store.update((p) => ({ ...p, criteria: { y: true } }));
    expect(store.getState().health).toBe('ok');
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).criteria).toEqual({ y: true });
  });

  it('keeps unsaved in-memory progress when another tab writes during a storage failure', () => {
    const storage = new MemoryStorage();
    const store = createProgressStore(storage, now);
    storage.failWrites = true;
    store.update((p) => ({ ...p, criteria: { mine: true } }));
    storage.data.set(STORAGE_KEY, JSON.stringify(stored)); // the other tab managed to write
    store.reloadFromStorage();
    expect(store.getState().progress.criteria).toEqual({ mine: true });
    expect(store.getState().health).toBe('memory');
  });
});

describe('hooks', () => {
  function Status({ id }: { id: string }) {
    return <span>{useStatus(id)}</span>;
  }

  it('re-renders when an action changes the status, and saves to localStorage', () => {
    render(<Status id="w01-01" />);
    expect(screen.getByText('todo')).toBeInTheDocument();
    act(() => progressActions.setOutcome('w01-01', 'hint', 'solo'));
    expect(screen.getByText('hint')).toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY)).toContain('"outcome":"hint"');
    act(() => progressActions.undoLastAttempt('w01-01'));
    expect(screen.getByText('todo')).toBeInTheDocument();
  });
});
