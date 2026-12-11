import { useEffect, useRef, type ReactNode } from 'react';
import type { ProblemCard } from '../../content/types';
import { Html } from '../../ui/Html';
import { Icon } from '../../ui/Icon';

/** BR-004: hints open strictly one by one. `opened` comes from progress, so it survives a reload. */
export function HintsStepper({ hints, opened, onOpenNext }: {
  hints: ProblemCard['hints']; opened: number; onOpenNext: () => void;
}) {
  return (
    <div className="hints">
      <p className="pips pips--hints" aria-hidden="true">
        {hints.map((h, n) => <i key={h.label} className={n < opened ? 'is-on' : undefined} />)}
      </p>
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

/**
 * The solution is hidden until an explicit action (FR-010). A click on the button opens it at once;
 * the `s` key only asks (`asking`), inline instead of window.confirm (TASK-002, E-05).
 */
export function SolutionSpoiler({ opened, onOpen, asking = false, onCancel, children }: {
  opened: boolean; onOpen: () => void; asking?: boolean; onCancel?: () => void; children: ReactNode;
}) {
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (asking && !opened) confirmRef.current?.focus();
  }, [asking, opened]);
  if (!opened) {
    return (
      <div className={`lock${asking ? ' is-asking' : ''}`}>
        <span className="lock__icon" aria-hidden="true">
          <Icon name="lock" />
        </span>
        {asking ? (
          <div className="lock__body" role="group" aria-label="Показать решение?">
            <p className="lock__text">Показать решение? Лучше сначала закончить свою попытку.</p>
            <div className="lock__actions">
              <button ref={confirmRef} type="button" className="btn btn--primary" onClick={onOpen}>Да, показать</button>
              <button type="button" className="btn btn--ghost" onClick={onCancel}>Отмена</button>
            </div>
          </div>
        ) : (
          <div className="lock__body">
            <p className="lock__text">Решение скрыто. Откройте его после своей попытки.</p>
            <div className="lock__actions">
              <button type="button" className="btn" onClick={onOpen}>Показать решение</button>
            </div>
          </div>
        )}
      </div>
    );
  }
  return <div className="solution">{children}</div>;
}

/** The opened solution: approach, why it works, complexity, common mistakes. */
export function SolutionContent({ card }: { card: ProblemCard }) {
  return (
    <>
      <Html html={card.html.solution} />
      <h3>Почему работает</h3>
      <Html html={card.html.whyItWorks} />
      <h3>Сложность</h3>
      <Html html={card.html.complexity} />
      <h3>Частые ошибки</h3>
      <Html html={card.html.commonMistakes} />
    </>
  );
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
