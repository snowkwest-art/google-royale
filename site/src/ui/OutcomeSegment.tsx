import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import type { Outcome, Status } from '../domain/types';
import { StatusBadge, StatusDot } from './Badges';
import { formatStamp } from './format';
import { OUTCOME_BUTTON, STATUS_LABEL } from './labels';

const OUTCOMES: Outcome[] = ['clean', 'hint', 'unsolved'];
const NOTE_SAVE_DELAY_MS = 500;

/**
 * The outcome block of the session rail: three tiles, undo, the last attempts and a note (FR-012).
 * Data comes through props: a problem and a system design card use it with their own words.
 */
export function OutcomeSegment({
  status, attempts, onOutcome, onUndo, note: savedNote, noteMax, onSaveNote,
  buttons = OUTCOME_BUTTON, labels = STATUS_LABEL, cappedClean = null, suggestedClean = null, notice, compact = false,
}: {
  status: Status;
  attempts: readonly { at: string; outcome: Outcome }[];
  onOutcome: (o: Outcome) => void;
  onUndo: () => void;
  note: string;
  noteMax: number; // progress/schema NOTE_MAX, passed in: ui/ does not import progress
  onSaveNote: (text: string) => void;
  buttons?: Record<Outcome, string>;
  labels?: Record<Status, string>;
  /** Why "clean" is off (BR-003 for group problems); null = allowed. */
  cappedClean?: string | null;
  /** Why "clean" is highlighted (an accepted Submit); null = not suggested. */
  suggestedClean?: string | null;
  notice?: ReactNode;
  /** Solve mode: undo, history and note fold into «История и заметка». */
  compact?: boolean;
}) {
  const [note, setNote] = useState(savedNote);
  const saveNote = useEffectEvent(() => onSaveNote(note));
  // Save a pause after typing...
  useEffect(() => {
    const timer = window.setTimeout(() => saveNote(), NOTE_SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [note]);
  // ...and at once when leaving: page hidden (reload, tab closed) or another page opened.
  useEffect(() => {
    const onHide = () => saveNote();
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      saveNote();
    };
  }, []);

  const more = (
    <>
      {attempts.length > 0 && (
        <>
          <button type="button" className="btn btn--link" onClick={onUndo}>
            Отменить последнюю отметку
          </button>
          <h3 className="t-label rail__sub">История</h3>
          <ol className="history">
            {attempts.slice(-5).reverse().map((a) => (
              <li key={a.at}><StatusDot status={a.outcome} decorative /><span className="mono">{formatStamp(a.at)}</span> {labels[a.outcome]}</li>
            ))}
          </ol>
        </>
      )}
      <label className="note">
        <span>Заметка</span>
        <textarea
          rows={3}
          value={note}
          maxLength={noteMax}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => onSaveNote(note)}
        />
      </label>
    </>
  );

  return (
    <section className={`rail__block outcome${compact ? ' outcome--compact' : ''}`} aria-labelledby="outcome-title">
      <div className="rail__head">
        <h2 id="outcome-title" className="t-label">Попытка</h2>
        <StatusBadge status={status} labels={labels} />
      </div>
      <div className="seg-out" role="group" aria-label="Исход попытки">
        {OUTCOMES.map((o) => {
          const capped = o === 'clean' && cappedClean !== null;
          const suggested = o === 'clean' && suggestedClean !== null;
          return (
            <button
              key={o}
              type="button"
              className={`seg-out__btn seg-out__btn--${o}${suggested ? ' is-suggested' : ''}`}
              aria-pressed={status === o}
              disabled={capped}
              title={capped ? cappedClean : suggested ? suggestedClean : undefined}
              onClick={() => onOutcome(o)}
            >
              <StatusDot status={o} decorative />
              {buttons[o]}
            </button>
          );
        })}
      </div>
      {notice}
      {compact ? <details className="outcome__more"><summary>История и заметка</summary><div className="outcome__pop">{more}</div></details> : more}
    </section>
  );
}
