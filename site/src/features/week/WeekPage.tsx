import { Link, useParams } from 'react-router';
import { checkpointById, hasTheory, phaseTitle, planProblems, roadmap, weekById } from '../../content';
import type { Resource } from '../../content/types';
import { weekDays, type DayKey } from '../../domain/calendar';
import { problemsOfWeek } from '../../domain/selectors';
import { statusOf } from '../../progress/schema';
import { useProgress } from '../../progress/store';
import { ExternalLink } from '../../ui/Badges';
import { formatDay, formatRange } from '../../ui/format';
import { DAY_LABEL, MODE_LABEL } from '../../ui/labels';
import { Breadcrumbs, NotFound, PrevNext } from '../../ui/Nav';
import { ProblemRow } from '../../ui/ProblemRow';

/** A resource without a real URL (null or the generic BFE page) is plain text, not a dead-looking link. */
const GENERIC_URLS = new Set(['https://bigfrontend.dev/problem']);

function ResourceItem({ r }: { r: Resource }) {
  const label = r.timecode ? `${r.title} — ${r.timecode}` : r.title;
  const extra = [r.minutes && `~${r.minutes} мин`, r.note].filter(Boolean).join('; ');
  return (
    <li>
      {r.url && !GENERIC_URLS.has(r.url) ? <ExternalLink href={r.url}>{label}</ExternalLink> : <span>{label}</span>}
      {extra && <span className="muted"> — {extra}</span>}
    </li>
  );
}

function Resources({ title, items, note }: { title: string; items: Resource[]; note?: string }) {
  if (!items.length) return null;
  return (
    <section className="panel">
      <h2>{title}</h2>
      {note && <p className="muted">{note}</p>}
      <ul>{items.map((r) => <ResourceItem key={`${r.title}${r.timecode ?? ''}`} r={r} />)}</ul>
    </section>
  );
}

/** FR-002: everything about one week. */
export default function WeekPage() {
  const { weekId = '' } = useParams();
  const progress = useProgress();
  const week = weekById.get(weekId);
  if (!week) return <NotFound title="Неделя не найдена" />;

  const i = roadmap.weeks.indexOf(week);
  const prev = roadmap.weeks[i - 1];
  const next = roadmap.weeks[i + 1];
  const items = problemsOfWeek(planProblems, week.id);
  const conspectuses = roadmap.patterns.filter((p) => p.week === week.id && hasTheory(p.id));
  const checkpoint = week.checkpoint ? checkpointById.get(week.checkpoint) : undefined;

  return (
    <section className="page">
      <Breadcrumbs items={[{ label: 'Роадмап', to: '/roadmap' }, { label: `Фаза ${week.phase} · ${phaseTitle(week.phase)}` }, { label: week.id }]} />
      <header className="page__head">
        <h1>{week.id} · {week.topic}</h1>
        <p className="muted">
          {formatRange(week.start, week.end)} · {MODE_LABEL[week.mode]} · рабочих дней: {week.workdays.length}
        </p>
        <PrevNext
          prev={prev ? { to: `/weeks/${prev.id}`, label: prev.id } : null}
          next={next ? { to: `/weeks/${next.id}`, label: next.id } : null}
        />
      </header>
      <div className="split">
        <section aria-labelledby="week-days">
          <h2 id="week-days">По дням</h2>
          {week.mode === 'resolve-only' && week.day_rules ? (
            <dl className="day-rules">
              {(Object.keys(DAY_LABEL) as DayKey[]).map((k) => (
                <div key={k}>
                  <dt>{DAY_LABEL[k]}</dt>
                  <dd>{week.day_rules![k]}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <ol className="days">
              {weekDays(roadmap, week).map((d) => (
                <li key={d.date} className={d.holiday ? 'day is-off' : 'day'}>
                  <h3>{formatDay(d.date)}{d.holiday && ' · праздник'}</h3>
                  {items.filter((p) => p.date === d.date).map((p) => (
                    <ProblemRow key={p.id} item={p} status={statusOf(progress, p.id)} />
                  ))}
                </li>
              ))}
            </ol>
          )}
          {week.resolve_hint.length > 0 && (
            <p className="muted">
              Повтор по графику (из плана): {week.resolve_hint.map((id, n) => (
                <span key={id}>{n > 0 && ', '}<Link to={`/problems/${id}`}>{id}</Link></span>
              ))}
            </p>
          )}
        </section>
        <aside className="stack">
          <Resources title="Теория" items={week.theory} />
          {conspectuses.length > 0 && (
            <section className="panel">
              <h2>Конспекты</h2>
              <ul>{conspectuses.map((p) => <li key={p.id}><Link to={`/patterns/${p.id}`}>{p.title}</Link></li>)}</ul>
            </section>
          )}
          <Resources title="Реализация с нуля" items={week.implement} />
          <Resources title="Разминка" items={week.warmups} note="Не входит в счёт задач плана." />
          {week.js_notes.length > 0 && (
            <section className="panel">
              <h2>Важно для JS</h2>
              <ul>{week.js_notes.map((n) => <li key={n}>{n}</li>)}</ul>
            </section>
          )}
          {week.group && (
            <section className="panel">
              <h2>Групповой созвон</h2>
              <p>{week.group}</p>
            </section>
          )}
          {checkpoint && (
            <section className="panel">
              <h2>Контрольная точка</h2>
              <Link to={`/checkpoints/${checkpoint.id}`}>{checkpoint.title}</Link>
            </section>
          )}
        </aside>
      </div>
    </section>
  );
}
