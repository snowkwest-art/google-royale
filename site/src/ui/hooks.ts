import { useEffect, useEffectEvent, useLayoutEffect, useState } from 'react';
import type { ISODate } from '../content/types';
import { todayISO } from '../domain/calendar';

export const isTypingTarget = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

/** Single-key shortcut (FR-015). Ignored while typing and with Ctrl/Meta/Alt. */
export function useHotkey(key: string, handler: (e: KeyboardEvent) => void, enabled = true) {
  const onKey = useEffectEvent((e: KeyboardEvent) => handler(e));
  // Layout effect, not a passive one: the listener must swap in the same commit that shows the new page.
  // Passive effects may run well after paint (seen in WebKit), and meanwhile the previous page's listener
  // would still answer: "k" on w01-02 navigated from w01-01 to w00-02.
  useLayoutEffect(() => {
    if (!enabled) return;
    const listener = (e: KeyboardEvent) => {
      if (e.key !== key || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (isTypingTarget(e.target)) return;
      // A modal dialog makes the page inert, but keydown still reaches window: page shortcuts must stay quiet.
      if (document.querySelector('dialog[open]')) return;
      e.preventDefault();
      onKey(e);
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [key, enabled]);
}

/** Today in Warsaw; re-checked every minute and when the tab becomes visible (a tab left open overnight). */
export function useToday(): ISODate {
  const [today, setToday] = useState(() => todayISO());
  useEffect(() => {
    const tick = () => setToday(todayISO());
    const id = window.setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return today;
}

export function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
