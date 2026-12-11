import { useEffect, useEffectEvent, useLayoutEffect, useState } from 'react';
import type { ISODate } from '../content/types';
import { todayISO } from '../domain/calendar';

export const isTypingTarget = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

/** Nothing interactive has focus: the key belongs to the page, not to a link or button (Enter, Space). */
const isIdleTarget = (t: EventTarget | null): boolean =>
  t === document.body || t === document.documentElement || (t instanceof HTMLElement && t.id === 'main');

const SEQUENCE_MS = 1200;
/**
 * Shared with useGoKeys: while `g` waits for its second key, a single-key shortcut on a go key stays quiet
 * (g t ≠ timer, g s ≠ solution). Any other key after `g` still reaches the page: g j = j.
 */
const goSequence = { armedUntil: 0, keys: new Set<string>() };

/**
 * Single-key shortcut (FR-015). Ignored while typing and with Ctrl/Meta/Alt.
 * `idleOnly` keeps keys like Enter for focused controls: the shortcut fires only when nothing is focused.
 */
export function useHotkey(key: string, handler: (e: KeyboardEvent) => void, enabled = true, idleOnly = false) {
  const onKey = useEffectEvent((e: KeyboardEvent) => handler(e));
  // Layout effect, not a passive one: the listener must swap in the same commit that shows the new page.
  // Passive effects may run well after paint (seen in WebKit), and meanwhile the previous page's listener
  // would still answer: "k" on w01-02 navigated from w01-01 to w00-02.
  useLayoutEffect(() => {
    if (!enabled) return;
    const listener = (e: KeyboardEvent) => {
      if (e.key !== key || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (isTypingTarget(e.target) || (idleOnly && !isIdleTarget(e.target))) return;
      if (Date.now() < goSequence.armedUntil && goSequence.keys.has(e.key)) return; // "g s" belongs to useGoKeys
      // A modal dialog makes the page inert, but keydown still reaches window: page shortcuts must stay quiet.
      if (document.querySelector('dialog[open]')) return;
      e.preventDefault();
      onKey(e);
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [key, enabled, idleOnly]);
}

/**
 * Two-key "go to" shortcuts (TASK-002): `g` then a letter within 1.2 s, e.g. g t → Today.
 * Same guards as useHotkey: not while typing, not with modifiers, not under a modal dialog.
 */
export function useGoKeys(targets: Record<string, () => void>) {
  const run = useEffectEvent((key: string) => {
    const go = targets[key];
    if (!go) return false;
    go();
    return true;
  });
  const keys = Object.keys(targets).join(' '); // a primitive: the effect reruns only when the set changes
  useLayoutEffect(() => {
    goSequence.keys = new Set(keys.split(' '));
  }, [keys]);
  useLayoutEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (isTypingTarget(e.target) || document.querySelector('dialog[open]')) return;
      if (Date.now() < goSequence.armedUntil) {
        goSequence.armedUntil = 0;
        if (run(e.key)) e.preventDefault();
        return;
      }
      if (e.key === 'g') goSequence.armedUntil = Date.now() + SEQUENCE_MS;
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);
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
