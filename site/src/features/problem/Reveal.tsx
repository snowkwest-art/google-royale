import type { ReactNode } from 'react';
import type { ProblemCard } from '../../content/types';
import { Html } from '../../ui/Html';

/** BR-004: hints open strictly one by one. `opened` comes from progress, so it survives a reload. */
export function HintsStepper({ hints, opened, onOpenNext }: {
  hints: ProblemCard['hints']; opened: number; onOpenNext: () => void;
}) {
  return (
    <div className="hints">
      <ol>
        {hints.slice(0, opened).map((h) => (
          <li key={h.label} className="hint">
            <p className="hint__label">{h.label}</p>
            <Html html={h.html} />
          </li>
        ))}
      </ol>
      {opened < hints.length ? (
        <button type="button" className="btn" onClick={onOpenNext}>
          Открыть подсказку {opened + 1} из {hints.length}
        </button>
      ) : (
        <p className="muted">Все подсказки открыты.</p>
      )}
    </div>
  );
}

/** The solution is hidden until an explicit action (FR-010). */
export function SolutionSpoiler({ opened, onOpen, children }: { opened: boolean; onOpen: () => void; children: ReactNode }) {
  if (!opened) {
    return (
      <div className="spoiler">
        <p className="muted">Решение скрыто. Откройте его после своей попытки.</p>
        <button type="button" className="btn" onClick={onOpen}>Показать решение</button>
      </div>
    );
  }
  return <div className="solution">{children}</div>;
}

export function FollowUps({ items }: { items: ProblemCard['followUps'] }) {
  return (
    <div className="followups">
      {items.map((f) => (
        <details key={f.question} className="followup">
          <summary>{f.question}</summary>
          <Html html={f.html} />
        </details>
      ))}
    </div>
  );
}
