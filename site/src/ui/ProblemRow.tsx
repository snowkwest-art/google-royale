import { Link } from 'react-router';
import type { ProblemIndexItem } from '../content/types';
import type { Status } from '../domain/types';
import { FormatBadge, StatusDot } from './Badges';

/** One problem in a list (Today, Week). Every problem has a page, with or without a card. */
export function ProblemRow({ item, status }: { item: ProblemIndexItem; status: Status }) {
  return (
    <div className="problem-row">
      <StatusDot status={status} />
      <span className="mono muted">{item.id}</span>
      <Link to={`/problems/${item.id}`}>{item.title ?? item.source.title}</Link>
      <span className="muted">
        {item.source.title} · {item.source.difficulty}
      </span>
      {item.format && <FormatBadge format={item.format} />}
      {item.timer_minutes && <span className="muted">{item.timer_minutes} мин</span>}
      {!item.hasCard && <span className="tag">карточка готовится</span>}
    </div>
  );
}
