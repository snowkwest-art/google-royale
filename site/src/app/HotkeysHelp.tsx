import { useEffect, useRef } from 'react';

const KEYS: [string, string][] = [
  ['g t · g r', 'Сегодня · Роадмап'],
  ['g p · g m', 'Задачи · Паттерны'],
  ['g s · g k', 'System design: задачи · теория'],
  ['g b', 'База'],
  ['Enter', 'на «Сегодня»: открыть задачу дня'],
  ['/', 'поиск по задачам'],
  ['j / k', 'следующая / предыдущая задача'],
  ['h', 'открыть следующую подсказку'],
  ['s', 'показать решение (с подтверждением на странице)'],
  ['e', 'решать задачу в редакторе (если у карточки есть тесты); в режиме решения закрыть редактор'],
  ["Ctrl/⌘ + '", 'в режиме решения: Run'],
  ['Ctrl/⌘ + Enter', 'в режиме решения: Submit'],
  ['t', 'старт / пауза таймера'],
  ['?', 'эта справка'],
  ['Esc', 'закрыть справку; в редакторе выйти из него (Tab ставит отступ)'],
];

/**
 * Native modal <dialog>: the page behind is inert, focus stays inside, Esc closes it natively.
 * Page hotkeys check for an open dialog themselves (ui/hooks.ts): inertness does not stop keydown on window.
 */
export function HotkeysHelp({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // No close() in the cleanup: its "close" event is async and would hide the dialog after StrictMode's re-run.
    // Unmounting removes the element, which ends the modal state anyway.
    if (!dialog.open) dialog.showModal();
    return () => opener?.focus();
  }, []);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="hotkeys-title"
      onClose={onClose}
      // The dialog itself has no padding, so a click whose target is the dialog landed on the backdrop.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dialog__body">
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
    </dialog>
  );
}
