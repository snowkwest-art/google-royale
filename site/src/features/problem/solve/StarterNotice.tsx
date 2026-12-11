import { useState } from 'react';

/** Non-destructive: the draft stays as it is; the person decides what to do with the new starter (D5). */
export function StarterNotice({ starter, onReset, onHide }: { starter: string; onReset(): void; onHide(): void }) {
  const [shown, setShown] = useState(false);
  return (
    <div role="status" aria-label="Стартовый код обновился" className="ed__notice">
      <p>Стартовый код задачи обновился после того, как вы начали решать. Сигнатура или имя функции могли измениться.</p>
      <div className="ed__notice-actions">
        <button type="button" className="btn btn--small" onClick={() => setShown((s) => !s)}>Показать новый стартовый код</button>
        <button type="button" className="btn btn--small" onClick={onReset}>Сбросить к стартовому коду</button>
        <button type="button" className="btn btn--small btn--ghost" onClick={onHide}>Скрыть</button>
      </div>
      {shown && (
        <>
          <pre className="res__pre">{starter}</pre>
          <button type="button" className="btn btn--small" onClick={() => void navigator.clipboard?.writeText(starter)}>Скопировать</button>
        </>
      )}
    </div>
  );
}
