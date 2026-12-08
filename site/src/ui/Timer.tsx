import { useEffect, useState } from 'react';
import { useHotkey } from './hooks';

const mmss = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

/** Countdown (FR-011). Counts from Date.now(), not from ticks, so a background tab does not drift. */
export function Timer({ minutes, hotkey = false }: { minutes: number; hotkey?: boolean }) {
  const total = minutes * 60_000;
  const [endsAt, setEndsAt] = useState<number | null>(null); // running when not null
  const [left, setLeft] = useState(total);

  useEffect(() => {
    if (endsAt === null) return;
    const id = window.setInterval(() => {
      const ms = Math.max(0, endsAt - Date.now());
      setLeft(ms);
      if (ms === 0) setEndsAt(null);
    }, 250);
    return () => window.clearInterval(id);
  }, [endsAt]);

  const running = endsAt !== null;
  const toggle = () => {
    if (endsAt !== null) {
      setLeft(Math.max(0, endsAt - Date.now()));
      setEndsAt(null);
    } else if (left > 0) {
      setEndsAt(Date.now() + left);
    }
  };
  const reset = () => {
    setEndsAt(null);
    setLeft(total);
  };
  useHotkey('t', toggle, hotkey);

  const done = left === 0;
  return (
    <div className={`timer${done ? ' timer--done' : ''}`}>
      <span className="timer__time" role="timer" aria-label="Осталось времени">{mmss(left)}</span>
      <button type="button" className="btn btn--small" onClick={toggle} disabled={done}>
        {running ? 'Пауза' : 'Старт'}
      </button>
      <button type="button" className="btn btn--small" onClick={reset}>Сбросить</button>
      {/* Always rendered: a live region inserted together with its text is often not announced. */}
      <span role="status">{done ? 'Время вышло' : ''}</span>
    </div>
  );
}
