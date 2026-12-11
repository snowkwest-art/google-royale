// gprep.code (TASK-005, ADR-012): the user's code. Same model as store.ts: getState/subscribe + useSyncExternalStore,
// immutable snapshots, a guard, in-memory data when storage is unavailable. Writes are debounced: typing is frequent.
import { useSyncExternalStore } from 'react';
import type { CustomCase } from '../domain/customCases';
import * as a from './codeActions';
import { emptyCode, persistable, recoverCodeV1, type CodeV1, type LastSubmit, type ProblemCode, type Solution } from './codeSchema';
import { browserStorage, onStorageKey, readCorrupt, readRaw, setAsideCorrupt, tryWrite, type Health, type KeyValueStorage } from './storage';

export const CODE_KEY = 'gprep.code';
export const SAVE_DELAY_MS = 500;

/** `dropped`: how many stored records failed the guard and were left out (the raw data is set aside). */
export interface CodeState { code: CodeV1; health: Health; corruptKey: string | null; dropped: number }

export function createCodeStore(storage: KeyValueStorage | null, now: () => Date = () => new Date()) {
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let dirty = false;

  function load(): CodeState {
    const fresh = (health: Health, corruptKey: string | null = null): CodeState => ({ code: emptyCode(now()), health, corruptKey, dropped: 0 });
    const read = readRaw(storage, CODE_KEY);
    if (read.kind === 'unavailable') return fresh('memory');
    if (read.kind === 'missing') return fresh('ok');
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(read.raw);
    } catch {
      // handled below like any invalid data
    }
    const recovered = recoverCodeV1(parsed);
    if (recovered && recovered.dropped === 0) return { code: recovered.code, health: 'ok', corruptKey: null, dropped: 0 };
    if (recovered) {
      return { code: recovered.code, health: 'recovered', corruptKey: setAsideCorrupt(storage, CODE_KEY, read.raw, now()), dropped: recovered.dropped };
    }
    return fresh('recovered', setAsideCorrupt(storage, CODE_KEY, read.raw, now()));
  }

  let state = load();
  const emit = () => listeners.forEach((l) => l());

  /** Write the snapshot now. */
  function flush() {
    clearTimeout(timer);
    timer = undefined;
    if (!dirty) return;
    dirty = false;
    if (!storage) return;
    const saved = tryWrite(storage, CODE_KEY, JSON.stringify(persistable(state.code)));
    const health: Health = saved ? (state.health === 'memory' ? 'ok' : state.health) : 'memory';
    if (health !== state.health) {
      state = { ...state, health };
      emit();
    }
  }

  function commit(code: CodeV1, immediate: boolean) {
    state = { ...state, code };
    dirty = true;
    emit();
    clearTimeout(timer);
    if (immediate) flush();
    else timer = setTimeout(flush, SAVE_DELAY_MS);
  }

  return {
    getState: (): CodeState => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    update(fn: (c: CodeV1) => CodeV1, { immediate = false }: { immediate?: boolean } = {}) {
      const next = fn(state.code);
      if (next !== state.code) commit(next, immediate);
    },
    replace(code: CodeV1) {
      commit(code, true);
    },
    flush,
    /** Another tab wrote the key. Own unsaved edits win; so does memory when writes fail. */
    reloadFromStorage() {
      if (dirty || state.health === 'memory') return;
      state = load();
      emit();
    },
    dismissRecovered() {
      if (state.health !== 'recovered') return;
      state = { ...state, health: 'ok', dropped: 0 };
      emit();
    },
    corruptRaw: (): string | null => (state.corruptKey ? readCorrupt(storage, state.corruptKey) : null),
  };
}

export type CodeStore = ReturnType<typeof createCodeStore>;

export const codeStore = createCodeStore(typeof window === 'undefined' ? null : browserStorage());

if (typeof window !== 'undefined') {
  onStorageKey(CODE_KEY, () => codeStore.reloadFromStorage());
  window.addEventListener('pagehide', () => codeStore.flush());
}

// ---------- hooks ----------

export const useCodeState = (): CodeState => useSyncExternalStore(codeStore.subscribe, codeStore.getState);

export function useProblemCode(id: string): ProblemCode | null {
  return useSyncExternalStore(codeStore.subscribe, () => codeStore.getState().code.problems[id] ?? null);
}

const NO_SOLUTIONS: readonly Solution[] = [];

/** Only the solutions: a keystroke rewrites the record but keeps this array, so subscribers do not re-render. */
export function useSolutions(id: string): readonly Solution[] {
  return useSyncExternalStore(codeStore.subscribe, () => codeStore.getState().code.problems[id]?.solutions ?? NO_SOLUTIONS);
}

// ---------- actions bound to the app clock ----------

const newSolutionId = (): string =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export const codeActions = {
  setDraft: (id: string, text: string, starterHash: string, starter?: string) =>
    codeStore.update((c) => a.setDraft(c, id, text, starterHash, new Date(), starter)),
  clearDraft: (id: string) => codeStore.update((c) => a.clearDraft(c, id, new Date()), { immediate: true }),
  restoreDraft: (id: string, prev: { draft: string; starterHash: string }) =>
    codeStore.update((c) => a.restoreDraft(c, id, prev, new Date()), { immediate: true }),
  acknowledgeStarter: (id: string, starterHash: string) =>
    codeStore.update((c) => a.acknowledgeStarter(c, id, starterHash, new Date()), { immediate: true }),
  setCustom: (id: string, cases: CustomCase[], starterHash: string) =>
    codeStore.update((c) => a.setCustom(c, id, cases, starterHash, new Date())),
  /** Returns what the accepted code did to the solution list (null when there was nothing to add). */
  recordSubmit: (id: string, submit: LastSubmit, solution: Omit<Solution, 'id'> | null): a.SolutionOutcome | null => {
    const outcome = solution ? a.classifySolution(codeStore.getState().code.problems[id]?.solutions ?? [], solution.code) : null;
    codeStore.update((c) => a.recordSubmit(c, id, submit, solution, newSolutionId(), new Date()), { immediate: true });
    return outcome;
  },
  deleteSolution: (id: string, solutionId: string) =>
    codeStore.update((c) => a.deleteSolution(c, id, solutionId, new Date()), { immediate: true }),
  applySolution: (id: string, solutionId: string) =>
    codeStore.update((c) => a.applySolution(c, id, solutionId, new Date()), { immediate: true }),
  replace: (code: CodeV1) => codeStore.replace(code),
};
