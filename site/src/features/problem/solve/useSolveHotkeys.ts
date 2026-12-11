import { useEffect, useEffectEvent } from 'react';

/**
 * Ctrl/Cmd + ' runs, Ctrl/Cmd + Enter submits. A page-level listener: useHotkey ignores Ctrl/Meta and
 * typing targets by design, and these two must also work from inside the editor.
 */
export function useSolveHotkeys({ onRun, onSubmit }: { onRun(): void; onSubmit(): void }) {
  const run = useEffectEvent(onRun);
  const submit = useEffectEvent(onSubmit);
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || document.querySelector('dialog[open]')) return;
      if (e.key === "'") {
        e.preventDefault();
        run();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        submit();
      }
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);
}
