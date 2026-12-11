import { describe, expect, it, vi } from 'vitest';
import { browserStorage, onStorageKey, readCorrupt, readRaw, setAsideCorrupt, tryWrite, type KeyValueStorage } from './storage';

class MemoryStorage implements KeyValueStorage {
  data = new Map<string, string>();
  failWrites = false;
  failReads = false;
  getItem(k: string) {
    if (this.failReads) throw new DOMException('denied', 'SecurityError');
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (this.failWrites) throw new DOMException('quota', 'QuotaExceededError');
    this.data.set(k, v);
  }
  removeItem(k: string) { this.data.delete(k); }
}

describe('readRaw', () => {
  it('tells missing, found and unavailable apart', () => {
    const s = new MemoryStorage();
    expect(readRaw(s, 'k')).toEqual({ kind: 'missing' });
    s.setItem('k', 'v');
    expect(readRaw(s, 'k')).toEqual({ kind: 'found', raw: 'v' });
    expect(readRaw(null, 'k')).toEqual({ kind: 'unavailable' });
    s.failReads = true;
    expect(readRaw(s, 'k')).toEqual({ kind: 'unavailable' });
  });
});

describe('tryWrite', () => {
  it('reports whether the value was saved', () => {
    const s = new MemoryStorage();
    expect(tryWrite(s, 'k', 'v')).toBe(true);
    s.failWrites = true;
    expect(tryWrite(s, 'k', 'w')).toBe(false);
    expect(s.data.get('k')).toBe('v');
  });
});

describe('setAsideCorrupt', () => {
  it('copies broken data to <key>.corrupt-<ts> and returns that key', () => {
    const s = new MemoryStorage();
    const key = setAsideCorrupt(s, 'gprep.x', '{oops', new Date('2027-01-04T09:00:00.000Z'));
    expect(key).toBe('gprep.x.corrupt-1799053200000');
    expect(readCorrupt(s, key)).toBe('{oops');
  });

  it('still returns the key when the copy cannot be written', () => {
    const s = new MemoryStorage();
    s.failWrites = true;
    expect(setAsideCorrupt(s, 'gprep.x', 'raw', new Date(5))).toBe('gprep.x.corrupt-5');
    expect(readCorrupt(s, 'gprep.x.corrupt-5')).toBeNull();
  });
});

describe('browserStorage', () => {
  it('returns a working localStorage in the browser', () => {
    const s = browserStorage();
    expect(s).not.toBeNull();
    s!.setItem('probe-test', '1');
    expect(s!.getItem('probe-test')).toBe('1');
    s!.removeItem('probe-test');
  });
});

describe('onStorageKey', () => {
  it('calls the handler only for its own key', () => {
    const handler = vi.fn();
    onStorageKey('gprep.mine', handler);
    window.dispatchEvent(new StorageEvent('storage', { key: 'gprep.other' }));
    expect(handler).not.toHaveBeenCalled();
    window.dispatchEvent(new StorageEvent('storage', { key: 'gprep.mine' }));
    expect(handler).toHaveBeenCalledTimes(1);
  });
});
