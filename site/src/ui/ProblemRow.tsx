import { Link } from 'react-router';
import type { ProblemIndexItem } from '../content/types';
import type { Status } from '../domain/types';
import { DifficultyBadge, FormatBadge, StatusDot } from './Badges';

export const EXTRA_TITLE = 'Дополнительная: не входит в план, КТ и прогресс';

/**
 * One problem in a list (Today, Week, Pattern): status, mono id, our title over the original,
 * then fixed columns for format, timer and difficulty. Every problem has a page, with or without a card.
 * TASK-003: in the calendar a plan problem is `main` (ink bar on the left) and a ladder step is `extra`
 * (compact, muted, tagged "доп." with its level in `note`). Without `variant` the row is as before.
 */
export function ProblemRow({ item, status, today = false, variant, note }: {
  item: ProblemIndexItem;
  status: Status;
  today?: boolean;
  variant?: 'main' | 'extra';
  note?: string;
}) {
  const cls = ['prow', variant && `prow--${variant}`, today && 'is-today'].filter(Boolean).join(' ');
  return (
    <div className={cls}>
      <StatusDot status={status} />
      <span className="prow__id">{item.id}</span>
      <span className="prow__main">
        <Link to={`/problems/${item.id}`} className="prow__title">
          {variant === 'main' && <><span className="sr-only">Главная:</span>{' '}</>}
          {item.title ?? item.source.title}
        </Link>
        <span className="prow__src">
          {variant === 'extra' && <span className="tag" title={EXTRA_TITLE}>доп.</span>}
          {variant === 'extra' && note ? `${note} · ${item.source.title}` : item.source.title}
          {!item.hasCard && <span className="tag">карточка готовится</span>}
        </span>
      </span>
      <span className="prow__fmt">{item.format && <FormatBadge format={item.format} />}</span>
      <span className="prow__min">{item.timer_minutes ? `${item.timer_minutes} мин` : ''}</span>
      <DifficultyBadge difficulty={item.source.difficulty} />
    </div>
  );
}
