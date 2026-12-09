import { Link } from 'react-router';
import type { ProblemIndexItem } from '../content/types';
import type { Status } from '../domain/types';
import { DifficultyBadge, FormatBadge, StatusDot } from './Badges';

/**
 * One problem in a list (Today, Week, Pattern): status, mono id, our title over the original,
 * then fixed columns for format, timer and difficulty. Every problem has a page, with or without a card.
 */
export function ProblemRow({ item, status, today = false }: { item: ProblemIndexItem; status: Status; today?: boolean }) {
  return (
    <div className={today ? 'prow is-today' : 'prow'}>
      <StatusDot status={status} />
      <span className="prow__id">{item.id}</span>
      <span className="prow__main">
        <Link to={`/problems/${item.id}`} className="prow__title">{item.title ?? item.source.title}</Link>
        <span className="prow__src">
          {item.source.title}
          {!item.hasCard && <span className="tag">карточка готовится</span>}
        </span>
      </span>
      <span className="prow__fmt">{item.format && <FormatBadge format={item.format} />}</span>
      <span className="prow__min">{item.timer_minutes ? `${item.timer_minutes} мин` : ''}</span>
      <DifficultyBadge difficulty={item.source.difficulty} />
    </div>
  );
}
