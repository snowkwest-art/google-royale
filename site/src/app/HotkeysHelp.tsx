import { useEffect, useEffectEvent, useRef } from 'react';

const KEYS: [string, string][] = [
  ['/', 'поиск по задачам'],
  ['j / k', 'следующая / предыдущая задача'],
  ['h', 'открыть следующую подсказку'],
  ['s', 'показать решение (с подтверждением)'],
  ['t', 'старт / пауза таймера'],
  ['?', 'эта справка'],
  ['Esc', 'закрыть справку'],
];

export function HotkeysHelp({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useEffectEvent(onClose);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div className="overlay" onClick={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="hotkeys-title"
        className="dialog"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="hotkeys-title">Горячие клавиши</h2>
        <dl className="hotkeys">
          {KEYS.map(([key, text]) => (
            <div key={key}>
              <dt><kbd>{key}</kbd></dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
        <button type="button" className="btn" onClick={onClose}>Закрыть</button>
      </div>
    </div>
  );
}
