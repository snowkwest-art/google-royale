import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';

const STEP = 0.02;
const BAR_PX = 6;
const round2 = (n: number) => Math.round(n * 100) / 100;

export const clampRatio = (r: number, min: number, max: number) => Math.min(max, Math.max(min, r));

export interface SplitPaneProps {
  /** horizontal: panes side by side; vertical: stacked. */
  orientation: 'horizontal' | 'vertical';
  /** Share (0..1) of the FIRST pane. */
  ratio: number;
  min: number;
  max: number;
  /** Minimum size of the SECOND pane in px (horizontal only): the editor stays usable whatever the share says. */
  minSecondPx?: number;
  onRatio(ratio: number): void;
  onReset(): void;
  label: string;
  first: ReactNode;
  second: ReactNode;
}

/** Pointer events for the mouse; arrows, Home and End for the keyboard (WAI-ARIA window splitter). Double click resets. */
export function SplitPane({ orientation, ratio, min, max, minSecondPx, onRatio, onReset, label, first, second }: SplitPaneProps) {
  const ref = useRef<HTMLDivElement>(null);
  const horizontal = orientation === 'horizontal';
  const pxLimit = horizontal && minSecondPx ? minSecondPx : 0;

  /** The percent maximum, tightened so the second pane keeps minSecondPx at the current width. */
  const maxNow = useCallback(() => {
    const width = ref.current?.getBoundingClientRect().width ?? 0;
    if (!pxLimit || width <= 0) return max;
    return Math.max(min, Math.min(max, Math.floor((1 - (pxLimit + BAR_PX) / width) * 100) / 100));
  }, [pxLimit, min, max]);

  // The effective maximum depends on the width, so it is state: the aria values must stay true after a resize.
  const [limit, setLimit] = useState(max);
  useEffect(() => {
    const update = () => setLimit(maxNow());
    update();
    if (!pxLimit || typeof ResizeObserver === 'undefined' || !ref.current) return; // jsdom has none
    const observer = new ResizeObserver(update);
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [maxNow, pxLimit]);
  /** What the pane really shows: a stored share above the limit is drawn at the limit. */
  const shown = clampRatio(ratio, min, limit);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId) || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const r = horizontal ? (e.clientX - rect.left) / rect.width : (e.clientY - rect.top) / rect.height;
    if (Number.isFinite(r)) onRatio(clampRatio(r, min, maxNow()));
  };
  const onKey = (e: KeyboardEvent) => {
    const back = horizontal ? 'ArrowLeft' : 'ArrowUp';
    const forward = horizontal ? 'ArrowRight' : 'ArrowDown';
    const top = maxNow();
    // Steps start from the share the pane really has, so an arrow never does nothing or moves the wrong way.
    const from = clampRatio(ratio, min, top);
    if (e.key === back) onRatio(clampRatio(round2(from - STEP), min, top));
    else if (e.key === forward) onRatio(clampRatio(round2(from + STEP), min, top));
    else if (e.key === 'Home') onRatio(min);
    else if (e.key === 'End') onRatio(top);
    else return;
    e.preventDefault();
  };

  // A stored share or a narrower window must not squeeze the second pane: the grid enforces the pixel minimum too,
  // capped at the share the percent minimum leaves, so the two minimums never overflow the container.
  const secondMin = pxLimit ? `min(${pxLimit}px, ${Math.round((1 - min) * 100)}%)` : '0';
  const tracks = `minmax(0, ${shown}fr) ${BAR_PX}px minmax(${secondMin}, ${1 - shown}fr)`;
  return (
    <div ref={ref} className={`sp sp--${orientation}`} style={horizontal ? { gridTemplateColumns: tracks } : { gridTemplateRows: tracks }}>
      <div className="sp__pane">{first}</div>
      <div
        role="separator"
        aria-orientation={horizontal ? 'vertical' : 'horizontal'}
        aria-label={label}
        aria-valuenow={Math.round(shown * 100)}
        aria-valuemin={Math.round(min * 100)}
        aria-valuemax={Math.round(limit * 100)}
        tabIndex={0}
        className="sp__bar"
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={onMove}
        onPointerUp={(e) => e.currentTarget.releasePointerCapture(e.pointerId)}
        onDoubleClick={onReset}
        onKeyDown={onKey}
      />
      <div className="sp__pane">{second}</div>
    </div>
  );
}
