import { useEffect, useEffectEvent, useState } from 'react';
import type { ProblemIndexItem } from '../../content/types';
import type { Outcome, Status } from '../../domain/types';
import { suggestClean } from '../../domain/submitHint';
import { useProblemCode } from '../../progress/codeStore';
import { NOTE_MAX } from '../../progress/schema';
import { progressActions, useProblemProgress } from '../../progress/store';
import { StatusBadge, StatusDot } from '../../ui/Badges';
import { formatStamp } from '../../ui/format';
import { useToday } from '../../ui/hooks';
import { OUTCOME_BUTTON, STATUS_LABEL } from '../../ui/labels';
import { submitLine } from './submitLine';

const OUTCOMES: Outcome[] = ['clean', 'hint', 'unsolved'];
const NOTE_SAVE_DELAY_MS = 500;

/** FR-012: every change of status is an attempt; undo protects from misclicks; BR-003 caps group problems. */
export function OutcomePanel({ item, variant = 'rail' }: { item: ProblemIndexItem; variant?: 'rail' | 'compact' }) {
  const compact = variant === 'compact';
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
  const submit = useProblemCode(item.id)?.lastSubmit;
  const suggested = suggestClean({ submit, today, revealedToday: Boolean(revealedToday), format: item.format, status });

  const more = (
    <>
      {attempts.length > 0 && (
        <>
          <button type="button" className="btn btn--link" onClick={() => progressActions.undoLastAttempt(item.id)}>
            Отменить последнюю отметку
          </button>
          <h3 className="t-label rail__sub">История</h3>
          <ol className="history">
            {attempts.slice(-5).reverse().map((a) => (
              <li key={a.at}><StatusDot status={a.outcome} decorative /><span className="mono">{formatStamp(a.at)}</span> {STATUS_LABEL[a.outcome]}</li>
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
    </>
  );

  return (
    <section className={`rail__block outcome${compact ? ' outcome--compact' : ''}`} aria-labelledby="outcome-title">
      <div className="rail__head">
        <h2 id="outcome-title" className="t-label">Попытка</h2>
        <StatusBadge status={status} />
      </div>
      <div className="seg-out" role="group" aria-label="Исход попытки">
        {OUTCOMES.map((o) => {
          const capped = o === 'clean' && groupCap;
          return (
            <button
              key={o}
              type="button"
              className={`seg-out__btn seg-out__btn--${o}${o === 'clean' && suggested ? ' is-suggested' : ''}`}
              aria-pressed={status === o}
              disabled={capped}
              title={capped ? 'Групповую задачу нельзя отметить «чисто»' : o === 'clean' && suggested ? 'Предложено по Submit: решите сами и отметьте' : undefined}
              onClick={() => progressActions.setOutcome(item.id, o, item.format)}
            >
              <StatusDot status={o} decorative />
              {OUTCOME_BUTTON[o]}
            </button>
          );
        })}
      </div>
      {submit && <p className="t-small submit-line">{submitLine(submit, today)}</p>}
      {suggested && <p className="t-small note-ok">Submit принят. Если решили сами, отметьте «Чисто».</p>}
      {groupCap && <p className="t-small meta">Групповая задача: статус не выше «с подсказкой».</p>}
      {revealedToday && !groupCap && (
        <p className="warn t-small">Сегодня открывались подсказки или решение — «чисто» здесь вряд ли честно.</p>
      )}
      {compact ? <details className="outcome__more"><summary>История и заметка</summary><div className="outcome__pop">{more}</div></details> : more}
    </section>
  );
}
