import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setDraft } from './codeActions';
import { DRAFT_MAX, emptyCode, type CodeV1 } from './codeSchema';
import { CODE_KEY, SAVE_DELAY_MS, createCodeStore, useProblemCode, codeActions } from './codeStore';
import type { KeyValueStorage } from './storage';

class MemoryStorage implements KeyValueStorage {
  data = new Map<string, string>();
  failWrites = false;
  writes = 0;
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) {
    if (this.failWrites) throw new DOMException('quota', 'QuotaExceededError');
    this.writes++;
    this.data.set(k, v);
  }
  removeItem(k: string) { this.data.delete(k); }
}

const NOW = new Date('2027-01-04T09:00:00.000Z');
const now = () => NOW;
const stored: CodeV1 = {
  version: 1, updatedAt: NOW.toISOString(),
  problems: { 'w01-01': { draft: 'mine', draftAt: NOW.toISOString(), starterHash: 'h', solutions: [], custom: [] } },
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('createCodeStore: loading', () => {
  it('starts empty when nothing is stored', () => {
    expect(createCodeStore(new MemoryStorage(), now).getState()).toEqual({ code: emptyCode(NOW), health: 'ok', corruptKey: null, dropped: 0 });
  });

  it('loads valid stored data', () => {
    const s = new MemoryStorage();
    s.setItem(CODE_KEY, JSON.stringify(stored));
    expect(createCodeStore(s, now).getState().code).toEqual(stored);
  });

  it.each([['broken JSON', '{oops'], ['a document of another version', JSON.stringify({ ...stored, version: 2 })]])(
    'sets aside %s and starts clean',
    (_name, raw) => {
      const s = new MemoryStorage();
      s.data.set(CODE_KEY, raw);
      const store = createCodeStore(s, now);
      const key = `${CODE_KEY}.corrupt-${NOW.getTime()}`;
      expect(store.getState()).toEqual({ code: emptyCode(NOW), health: 'recovered', corruptKey: key, dropped: 0 });
      expect(store.corruptRaw()).toBe(raw);
    },
  );

  it('drops only the bad entry, keeps the valid ones and sets the raw data aside', () => {
    const s = new MemoryStorage();
    const raw = JSON.stringify({ ...stored, problems: { ...stored.problems, bad: { draft: 5 } } });
    s.data.set(CODE_KEY, raw);
    const store = createCodeStore(s, now);
    expect(store.getState().code.problems).toEqual(stored.problems);
    expect(store.getState()).toMatchObject({ health: 'recovered', dropped: 1 });
    expect(store.corruptRaw()).toBe(raw);
  });

  it('drops only a bad solution, keeps the record and the good solutions, and sets the raw data aside (M2)', () => {
    const s = new MemoryStorage();
    const good = { id: 'g', code: 'ok', at: NOW.toISOString(), starterHash: 'h' };
    const rec = stored.problems['w01-01'];
    const raw = JSON.stringify({
      ...stored,
      problems: { 'w01-01': { ...rec, solutions: [good, { ...good, id: 'big', code: 'x'.repeat(DRAFT_MAX + 1) }, { id: 'junk' }] } },
    });
    s.data.set(CODE_KEY, raw);
    const store = createCodeStore(s, now);
    expect(store.getState().code.problems['w01-01']).toEqual({ ...rec, solutions: [good] });
    expect(store.getState()).toMatchObject({ health: 'recovered', dropped: 2 });
    expect(store.corruptRaw()).toBe(raw);
  });

  it('reads an old single `accepted` as one solution', () => {
    const s = new MemoryStorage();
    const { solutions: _s, ...old } = stored.problems['w01-01'];
    s.data.set(CODE_KEY, JSON.stringify({ ...stored, problems: { a: { ...old, accepted: { code: 'old', at: NOW.toISOString(), starterHash: 'h' } } } }));
    const store = createCodeStore(s, now);
    expect(store.getState().health).toBe('ok');
    expect(store.getState().code.problems.a.solutions).toMatchObject([{ code: 'old' }]);
  });

  it('works in memory without storage', () => {
    expect(createCodeStore(null, now).getState().health).toBe('memory');
  });
});

describe('createCodeStore: the write limit', () => {
  it('keeps an oversized draft in memory but never writes it; other entries are saved and still load', () => {
    const s = new MemoryStorage();
    const store = createCodeStore(s, now);
    const big = 'x'.repeat(DRAFT_MAX + 1);
    store.update((c) => setDraft(setDraft(c, 'w01-01', 'mine', 'h', NOW), 'w01-02', big, 'h', NOW));
    store.flush();
    expect(store.getState().code.problems['w01-02'].draft).toBe(big);
    const reloaded = createCodeStore(s, now).getState();
    expect(reloaded.health).toBe('ok');
    expect(Object.keys(reloaded.code.problems)).toEqual(['w01-01']);
  });
});

describe('createCodeStore: solutions and the write limit', () => {
  it('never writes an oversized solution, but writes the others', () => {
    const s = new MemoryStorage();
    const store = createCodeStore(s, now);
    const mk = (id: string, code: string) => ({ id, code, at: NOW.toISOString(), starterHash: 'h' });
    store.update((c) => ({ ...c, problems: { 'w01-01': { ...stored.problems['w01-01'], solutions: [mk('a', 'small'), mk('b', 'x'.repeat(DRAFT_MAX + 1))] } } }));
    store.flush();
    expect(store.getState().code.problems['w01-01'].solutions).toHaveLength(2);
    const reloaded = createCodeStore(s, now).getState();
    expect(reloaded.health).toBe('ok');
    expect(reloaded.code.problems['w01-01'].solutions.map((x) => x.id)).toEqual(['a']);
  });
});

describe('createCodeStore: saving', () => {
  it('updates in memory at once and writes after the debounce', () => {
    const s = new MemoryStorage();
    const store = createCodeStore(s, now);
    store.update((c) => ({ ...c, problems: stored.problems }));
    expect(store.getState().code.problems['w01-01'].draft).toBe('mine');
    expect(s.writes).toBe(0);
    vi.advanceTimersByTime(SAVE_DELAY_MS - 1);
    expect(s.writes).toBe(0);
    vi.advanceTimersByTime(1);
    expect(s.writes).toBe(1);
  });

  it('writes a burst of edits once', () => {
    const s = new MemoryStorage();
    const store = createCodeStore(s, now);
    for (let i = 0; i < 5; i++) store.update((c) => ({ ...c, updatedAt: String(i) }));
    vi.advanceTimersByTime(SAVE_DELAY_MS * 2);
    expect(s.writes).toBe(1);
    expect(JSON.parse(s.data.get(CODE_KEY)!).updatedAt).toBe('4');
  });

  it('flush() writes immediately (pagehide, leaving the page)', () => {
    const s = new MemoryStorage();
    const store = createCodeStore(s, now);
    store.update((c) => ({ ...c, updatedAt: 'x' }));
    store.flush();
    expect(s.writes).toBe(1);
    vi.advanceTimersByTime(SAVE_DELAY_MS * 2);
    expect(s.writes).toBe(1);
  });

  it('immediate updates skip the debounce', () => {
    const s = new MemoryStorage();
    const store = createCodeStore(s, now);
    store.update((c) => ({ ...c, updatedAt: 'y' }), { immediate: true });
    expect(s.writes).toBe(1);
  });

  it('keeps the data in memory when the quota is full, and recovers when it frees up', () => {
    const s = new MemoryStorage();
    s.failWrites = true;
    const store = createCodeStore(s, now);
    store.update((c) => ({ ...c, problems: stored.problems }), { immediate: true });
    expect(store.getState().health).toBe('memory');
    expect(store.getState().code.problems['w01-01']).toBeDefined();
    s.failWrites = false;
    store.update((c) => ({ ...c, updatedAt: 'z' }), { immediate: true });
    expect(store.getState().health).toBe('ok');
  });

  it('re-reads after another tab wrote, unless own edits are pending', () => {
    const s = new MemoryStorage();
    const store = createCodeStore(s, now);
    s.data.set(CODE_KEY, JSON.stringify(stored));
    store.reloadFromStorage();
    expect(store.getState().code).toEqual(stored);
    store.update((c) => ({ ...c, updatedAt: 'mine' }));
    s.data.set(CODE_KEY, JSON.stringify({ ...stored, updatedAt: 'theirs' }));
    store.reloadFromStorage();
    expect(store.getState().code.updatedAt).toBe('mine');
  });
});

describe('useProblemCode', () => {
  it('re-renders when the draft changes', () => {
    vi.useRealTimers();
    function Probe() {
      return <p>{useProblemCode('w01-01')?.draft ?? 'none'}</p>;
    }
    render(<Probe />);
    expect(screen.getByText('none')).toBeInTheDocument();
    act(() => codeActions.setDraft('w01-01', 'typed', 'h'));
    expect(screen.getByText('typed')).toBeInTheDocument();
  });
});
