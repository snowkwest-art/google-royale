import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

/**
 * The solution is hidden until an explicit action (FR-010). A click on the button opens it at once;
 * the `s` key only asks (`asking`), inline instead of window.confirm (TASK-002, E-05).
 */
export function SolutionLock({ opened, onOpen, asking = false, onCancel, text = 'Решение скрыто. Откройте его после своей попытки.', children }: {
  opened: boolean; onOpen: () => void; asking?: boolean; onCancel?: () => void; text?: string; children: ReactNode;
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
            <p className="lock__text">{text}</p>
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
