import { useCallback, useMemo, useRef, useState } from 'react';
import { normalizeEol } from '../../../domain/starterHash';
import { MAX_SOLUTIONS, type Solution } from '../../../progress/codeSchema';
import { codeActions, codeStore } from '../../../progress/codeStore';

interface Undo { draft: string | null; starterHash: string; message: string }

const focusEditor = () => document.querySelector<HTMLElement>('.ed .cm-content')?.focus();

const recordOf = (problemId: string) => codeStore.getState().code.problems[problemId] ?? null;

/**
 * The actions that replace the draft (reset, open a solution) and their one-step undo. Shared by the left pane
 * (the «Решения» tab) and the editor pane (toolbar, typing clears the undo).
 *
 * It does not subscribe to the record: the callbacks read the store when they run and keep their identity, so the
 * host does not re-render on every keystroke and the left pane (memoised) stays put while the user types.
 */
export function useDraftActions(problemId: string, hash: string) {
  const [undo, setUndo] = useState<Undo | null>(null);
  // The code of an accepted Submit that the full list refused to keep (set by the editor pane). A ref: no re-render.
  const unsaved = useRef<string | null>(null);
  const trackUnsaved = useCallback((code: string | null) => { unsaved.current = code; }, []);

  const reset = useCallback(() => {
    const record = recordOf(problemId);
    if (record?.draft == null) return;
    if (!window.confirm('Заменить ваш код стартовым? Сохранённые решения не изменятся.')) return;
    setUndo({ draft: record.draft, starterHash: record.starterHash, message: 'Код сброшен' });
    codeActions.clearDraft(problemId);
  }, [problemId]);
  const restore = useCallback(() => {
    if (!undo) return;
    if (undo.draft === null) codeActions.clearDraft(problemId);
    else codeActions.restoreDraft(problemId, { draft: undo.draft, starterHash: undo.starterHash });
    setUndo(null);
  }, [problemId, undo]);
  /** D6: the solution's code becomes the draft. A draft that is not empty and differs from it is lost, so ask. */
  const openSolution = useCallback((solution: Solution) => {
    const record = recordOf(problemId);
    const draft = record?.draft ?? null;
    const same = draft !== null && normalizeEol(draft) === normalizeEol(solution.code);
    // A full list drops an accepted Submit: its code then lives only in the draft, so say that before replacing it.
    const lost = draft !== null && unsaved.current !== null && normalizeEol(draft) === normalizeEol(unsaved.current)
      && (record?.solutions.length ?? 0) >= MAX_SOLUTIONS && !record?.solutions.some((s) => normalizeEol(s.code) === normalizeEol(draft));
    const warning = lost ? ` Этот черновик принят, но не сохранён в списке решений (лимит ${MAX_SOLUTIONS}) — он будет заменён.` : '';
    if (draft !== null && !same && !window.confirm(`Текущий черновик будет заменён этим решением.${warning} Сохранённые решения не изменятся.`)) return;
    setUndo({ draft, starterHash: record?.starterHash ?? hash, message: 'Решение открыто в редакторе' });
    codeActions.applySolution(problemId, solution.id);
    focusEditor();
  }, [problemId, hash]);
  /** Returns whether the solution was deleted. */
  const deleteSolution = useCallback((solution: Solution) => {
    if (!window.confirm('Удалить это решение? Вернуть его будет нельзя.')) return false;
    codeActions.deleteSolution(problemId, solution.id);
    return true;
  }, [problemId]);
  const clearUndo = useCallback(() => setUndo(null), []);

  return useMemo(
    () => ({ undo: undo?.message ?? null, clearUndo, trackUnsaved, reset, restore, openSolution, deleteSolution }),
    [undo, clearUndo, trackUnsaved, reset, restore, openSolution, deleteSolution],
  );
}

export type DraftActions = ReturnType<typeof useDraftActions>;
