import { useEffect, useEffectEvent, useState } from 'react';
import type { ProblemIndexItem } from '../../content/types';
import type { Outcome, Status } from '../../domain/types';
import { NOTE_MAX } from '../../progress/schema';
import { progressActions, useProblemProgress } from '../../progress/store';
import { StatusBadge } from '../../ui/Badges';
import { formatStamp } from '../../ui/format';
import { useToday } from '../../ui/hooks';
import { OUTCOME_BUTTON, STATUS_LABEL } from '../../ui/labels';

const OUTCOMES: Outcome[] = ['clean', 'hint', 'unsolved'];
const NOTE_SAVE_DELAY_MS = 500;

/** FR-012: every change of status is an attempt; undo protects from misclicks; BR-003 caps group problems. */
export function OutcomePanel({ item }: { item: ProblemIndexItem }) {
  const pp = useProblemProgress(item.id);
  const today = useToday();
  const [note, setNote] = useState(pp?.note ?? '');
  const saveNote = useEffectEvent(() => progressActions.setNote(item.id, note));
  // Save a pause after typing...
  useEffect(() => {
    const timer = window.setTimeout(() => saveNote(), NOTE_SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [note]);
  // ...and at once when leaving: page hidden (reload, tab closed) or another problem / page opened.
  useEffect(() => {
    const onHide = () => saveNote();
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      saveNote();
    };
  }, []);
  const attempts = pp?.attempts ?? [];
  const status: Status = attempts[attempts.length - 1]?.outcome ?? 'todo';
  const groupCap = item.format === 'group';
  const revealedToday = pp?.reveal?.date === today && (pp.reveal.hints > 0 || pp.reveal.solution);

  return (
    <section className="panel outcome" aria-labelledby="outcome-title">
      <h2 id="outcome-title">Попытка</h2>
      <p>Статус: <StatusBadge status={status} /></p>
      <div className="outcome__buttons" role="group" aria-label="Исход попытки">
        {OUTCOMES.map((o) => {
          const capped = o === 'clean' && groupCap;
          return (
            <button
              key={o}
              type="button"
              className="btn"
              aria-pressed={status === o}
              disabled={capped}
              title={capped ? 'Групповую задачу нельзя отметить «чисто»' : undefined}
              onClick={() => progressActions.setOutcome(item.id, o, item.format)}
            >
              {OUTCOME_BUTTON[o]}
            </button>
          );
        })}
      </div>
      {groupCap && <p className="muted small">Групповая задача: статус не выше «с подсказкой».</p>}
      {revealedToday && !groupCap && (
        <p className="warn small">Сегодня открывались подсказки или решение — «чисто» здесь вряд ли честно.</p>
      )}
      {attempts.length > 0 && (
        <>
          <button type="button" className="btn btn--link" onClick={() => progressActions.undoLastAttempt(item.id)}>
            Отменить последнюю отметку
          </button>
          <h3>История</h3>
          <ol className="history">
            {attempts.slice(-5).reverse().map((a) => (
              <li key={a.at}>{formatStamp(a.at)} — {STATUS_LABEL[a.outcome]}</li>
            ))}
          </ol>
        </>
      )}
      <label className="note">
        <span>Заметка</span>
        <textarea
          rows={3}
          value={note}
          maxLength={NOTE_MAX}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => progressActions.setNote(item.id, note)}
        />
      </label>
    </section>
  );
}
