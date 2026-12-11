// The only module that touches localStorage (ADR-004, refined by ADR-012). Stores get a KeyValueStorage from here
// and never see `window.localStorage` themselves.

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** ok; memory = nothing is saved (storage unavailable or full); recovered = stored data was broken and set aside. */
export type Health = 'ok' | 'memory' | 'recovered';

/** localStorage if it works (it may throw in private mode or when disabled), otherwise null. */
export function browserStorage(): KeyValueStorage | null {
  try {
    const s = window.localStorage;
    s.setItem('__gprep_probe__', '1');
    s.removeItem('__gprep_probe__');
    return s;
  } catch {
    return null;
  }
}

export type RawRead = { kind: 'unavailable' } | { kind: 'missing' } | { kind: 'found'; raw: string };

export function readRaw(storage: KeyValueStorage | null, key: string): RawRead {
  if (!storage) return { kind: 'unavailable' };
  try {
    const raw = storage.getItem(key);
    return raw === null ? { kind: 'missing' } : { kind: 'found', raw };
  } catch {
    return { kind: 'unavailable' };
  }
}

/** true = saved; false = the quota is full or the storage refused. */
export function tryWrite(storage: KeyValueStorage, key: string, value: string): boolean {
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** Keep the raw data so the user can download it, then the caller starts clean (NFR-006). Returns the copy's key. */
export function setAsideCorrupt(storage: KeyValueStorage | null, key: string, raw: string, now: Date): string {
  const corruptKey = `${key}.corrupt-${now.getTime()}`;
  if (storage) tryWrite(storage, corruptKey, raw);
  return corruptKey;
}

export function readCorrupt(storage: KeyValueStorage | null, corruptKey: string): string | null {
  const read = readRaw(storage, corruptKey);
  return read.kind === 'found' ? read.raw : null;
}

/** Another tab wrote `key`: call `handler` (the store re-reads; last write wins). */
export function onStorageKey(key: string, handler: () => void): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('storage', (e) => {
    if (e.key === key) handler();
  });
}
