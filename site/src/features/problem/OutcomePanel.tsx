import type { ProblemIndexItem } from '../../content/types';
import type { Status } from '../../domain/types';
import { suggestClean } from '../../domain/submitHint';
import { useProblemCode } from '../../progress/codeStore';
import { NOTE_MAX } from '../../progress/schema';
import { progressActions, useProblemProgress } from '../../progress/store';
import { useToday } from '../../ui/hooks';
import { OutcomeSegment } from '../../ui/OutcomeSegment';
import { submitLine } from './submitLine';

/** FR-012: every change of status is an attempt; undo protects from misclicks; BR-003 caps group problems. */
export function OutcomePanel({ item, variant = 'rail' }: { item: ProblemIndexItem; variant?: 'rail' | 'compact' }) {
  const pp = useProblemProgress(item.id);
  const today = useToday();
  const attempts = pp?.attempts ?? [];
  const status: Status = attempts[attempts.length - 1]?.outcome ?? 'todo';
  const groupCap = item.format === 'group';
  const revealedToday = pp?.reveal?.date === today && (pp.reveal.hints > 0 || pp.reveal.solution);
  const submit = useProblemCode(item.id)?.lastSubmit;
  const suggested = suggestClean({ submit, today, revealedToday: Boolean(revealedToday), format: item.format, status });

  return (
    <OutcomeSegment
      status={status}
      attempts={attempts}
      onOutcome={(o) => progressActions.setOutcome(item.id, o, item.format)}
      onUndo={() => progressActions.undoLastAttempt(item.id)}
      note={pp?.note ?? ''}
      noteMax={NOTE_MAX}
      onSaveNote={(text) => progressActions.setNote(item.id, text)}
      cappedClean={groupCap ? 'Групповую задачу нельзя отметить «чисто»' : null}
      suggestedClean={suggested ? 'Предложено по Submit: решите сами и отметьте' : null}
      compact={variant === 'compact'}
      notice={
        <>
          {submit && <p className="t-small submit-line">{submitLine(submit, today)}</p>}
          {suggested && <p className="t-small note-ok">Submit принят. Если решили сами, отметьте «Чисто».</p>}
          {groupCap && <p className="t-small meta">Групповая задача: статус не выше «с подсказкой».</p>}
          {revealedToday && !groupCap && (
            <p className="warn t-small">Сегодня открывались подсказки или решение — «чисто» здесь вряд ли честно.</p>
          )}
        </>
      }
    />
  );
}
