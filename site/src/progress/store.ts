// The only module that touches localStorage (ADR-004). Own store: getState/subscribe + useSyncExternalStore.
import { useSyncExternalStore } from 'react';
import type { Format } from '../content/types';
import { todayISO } from '../domain/calendar';
import type { Outcome, Status } from '../domain/types';
import * as actions from './actions';
import { migrate } from './io';
import { emptyProgress, statusOf, type ProblemProgress, type ProgressV1 } from './schema';

export const STORAGE_KEY = 'gprep.progress';

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** ok; memory = nothing is saved (storage unavailable or full); recovered = stored data was broken and set aside. */
export type Health = 'ok' | 'memory' | 'recovered';

export interface StoreState { progress: ProgressV1; health: Health; corruptKey: string | null }

export function createProgressStore(storage: KeyValueStorage | null, now: () => Date = () => new Date()) {
  const listeners = new Set<() => void>();

  function load(): StoreState {
    const fresh = (health: Health, corruptKey: string | null = null): StoreState =>
      ({ progress: emptyProgress(now()), health, corruptKey });
    if (!storage) return fresh('memory');
    let raw: string | null;
    try {
      raw = storage.getItem(STORAGE_KEY);
    } catch {
      return fresh('memory');
    }
    if (raw === null) return fresh('ok');
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // broken JSON: handled below like any invalid data
    }
    const progress = migrate(parsed);
    if (progress) return { progress, health: 'ok', corruptKey: null };
    // Keep the raw data so the user can download it, then start clean (NFR-006).
    const corruptKey = `${STORAGE_KEY}.corrupt-${now().getTime()}`;
    try {
      storage.setItem(corruptKey, raw);
    } catch {
      // nothing more we can do
    }
    return fresh('recovered', corruptKey);
  }

  let state = load();
  const emit = () => listeners.forEach((l) => l());

  /** One action = one synchronous write of the whole snapshot (ADR-004). */
  function commit(progress: ProgressV1) {
    let health = state.health;
    if (storage) {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(progress));
        if (health === 'memory') health = 'ok'; // the quota freed up: everything in memory is saved now
      } catch {
        health = 'memory';
      }
    }
    state = { ...state, progress, health };
    emit();
  }

  return {
    getState: (): StoreState => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    update(fn: (p: ProgressV1) => ProgressV1) {
      const next = fn(state.progress);
      if (next !== state.progress) commit(next);
    },
    replace(progress: ProgressV1) {
      commit(progress);
    },
    /** Another tab wrote the key: re-read it. Last write wins. */
    reloadFromStorage() {
      // While our own writes fail, memory holds progress that storage does not: re-reading would drop it.
      if (state.health === 'memory') return;
      state = load();
      emit();
    },
    dismissRecovered() {
      if (state.health !== 'recovered') return;
      state = { ...state, health: 'ok' };
      emit();
    },
    corruptRaw(): string | null {
      return state.corruptKey && storage ? storage.getItem(state.corruptKey) : null;
    },
  };
}

export type ProgressStore = ReturnType<typeof createProgressStore>;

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

export const progressStore = createProgressStore(typeof window === 'undefined' ? null : browserStorage());

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) progressStore.reloadFromStorage();
  });
}

// ---------- hooks ----------

export const useStoreState = (): StoreState => useSyncExternalStore(progressStore.subscribe, progressStore.getState);
export const useProgress = (): ProgressV1 => useStoreState().progress;

export function useStatus(id: string): Status {
  return useSyncExternalStore(progressStore.subscribe, () => statusOf(progressStore.getState().progress, id));
}

export function useProblemProgress(id: string): ProblemProgress | null {
  return useSyncExternalStore(progressStore.subscribe, () => progressStore.getState().progress.problems[id] ?? null);
}

// ---------- actions bound to the app clock ----------

const clock = (): actions.Clock => ({ now: new Date(), today: todayISO() });

export const progressActions = {
  setOutcome: (id: string, outcome: Outcome, format: Format | null) =>
    progressStore.update((p) => actions.setOutcome(p, id, outcome, format, clock())),
  undoLastAttempt: (id: string) => progressStore.update((p) => actions.undoLastAttempt(p, id, clock())),
  openNextHint: (id: string) => progressStore.update((p) => actions.openNextHint(p, id, clock())),
  openSolution: (id: string) => progressStore.update((p) => actions.openSolution(p, id, clock())),
  resetReveal: (id: string) => progressStore.update((p) => actions.resetReveal(p, id, clock())),
  setNote: (id: string, text: string) => progressStore.update((p) => actions.setNote(p, id, text, clock())),
  toggleCriterion: (key: string) => progressStore.update((p) => actions.toggleCriterion(p, key, clock())),
  replace: (p: ProgressV1) => progressStore.replace(p),
  reset: () => progressStore.replace(emptyProgress()),
};
