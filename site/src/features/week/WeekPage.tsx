import { Link, useParams } from 'react-router';
import { checkpointById, extrasSchedule, hasTheory, ladderLevelTitle, phaseTitle, planProblems, roadmap, weekById } from '../../content';
import type { ProblemIndexItem, Resource } from '../../content/types';
import { weekDays, type DayKey } from '../../domain/calendar';
import { extrasOfWeek, extrasOn, totalMinutes } from '../../domain/extras';
import { tally } from '../../domain/metrics';
import { problemsOfWeek } from '../../domain/selectors';
import { statusOf } from '../../progress/schema';
import { useProgress } from '../../progress/store';
import { ExternalLink, StatusDot } from '../../ui/Badges';
import { formatDay, formatMinutes, formatRange } from '../../ui/format';
import { useToday } from '../../ui/hooks';
import { DAY_LABEL, MODE_LABEL } from '../../ui/labels';
import { ContextBar, NotFound, SectionHeader } from '../../ui/Nav';
import { ProblemRow } from '../../ui/ProblemRow';
import type { Status } from '../../domain/types';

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

/** A titled list inside the «Учить» card or under «Справка»: no frame of its own (D-02). */
function Resources({ title, items, note }: { title: string; items: Resource[]; note?: string }) {
  if (!items.length) return null;
  return (
    <section className="ref">
      <h3 className="ref__title">{title}</h3>
      {note && <p className="ref__note">{note}</p>}
      <ul className="ref__list">{items.map((r) => <ResourceItem key={`${r.title}${r.timecode ?? ''}`} r={r} />)}</ul>
    </section>
  );
}

/** TASK-003: the day's ladder steps under its plan problems; always open, so no state. */
function DayExtras({ date, items, status, today }: { date: string; items: readonly ProblemIndexItem[]; status: (id: string) => Status; today: boolean }) {
  if (!items.length) return null;
  const id = `extras-${date}`;
  return (
    <section className="extras" aria-labelledby={id}>
      <h4 id={id} className="extras__head t-label">
        Дополнительно <span className="mono">· {items.length} · {formatMinutes(totalMinutes(items))}</span>
      </h4>
      {items.map((p) => (
        <ProblemRow key={p.id} item={p} status={status(p.id)} today={today} variant="extra" note={ladderLevelTitle(p.level ?? 0)} />
      ))}
    </section>
  );
}

/** FR-002: everything about one week. */
export default function WeekPage() {
  const { weekId = '' } = useParams();
  const progress = useProgress();
  const today = useToday();
  const week = weekById.get(weekId);
  if (!week) return <NotFound title="Неделя не найдена" />;

  const i = roadmap.weeks.indexOf(week);
  const prev = roadmap.weeks[i - 1];
  const next = roadmap.weeks[i + 1];
  const items = problemsOfWeek(planProblems, week.id);
  const status = (id: string) => statusOf(progress, id);
  const t = tally(items, status);
  const extras = extrasOfWeek(extrasSchedule, week);
  const te = tally(extras, status);
  const conspectuses = roadmap.patterns.filter((p) => p.week === week.id && hasTheory(p.id));
  const checkpoint = week.checkpoint ? checkpointById.get(week.checkpoint) : undefined;
  const hasStudy = week.theory.length > 0 || conspectuses.length > 0 || week.implement.length > 0;
  const hasRef = week.warmups.length > 0 || week.js_notes.length > 0 || week.group || checkpoint;

  return (
    <section className="page">
      <ContextBar
        crumbs={[
          { label: 'Роадмап', to: '/roadmap' },
          { label: `Фаза ${week.phase} · ${phaseTitle(week.phase)}`, to: '/roadmap' },
          { label: week.id, mono: true },
        ]}
        prev={prev ? { to: `/weeks/${prev.id}`, id: prev.id, title: prev.topic } : null}
        next={next ? { to: `/weeks/${next.id}`, id: next.id, title: next.topic } : null}
      />
      <header className="page__head">
        <h1 className="t-h1">{week.id} · {week.topic}</h1>
        <p className="meta-line mono">
          <span>{formatRange(week.start, week.end)}</span>
          <span>{MODE_LABEL[week.mode]}</span>
          <span>рабочих дней: {week.workdays.length}</span>
          {items.length > 0 && <span>с попыткой {t.done}/{t.total}</span>}
          {extras.length > 0 && <span className="meta" title="Дополнительные задачи: не входят в план, КТ и прогресс">доп. {te.done}/{te.total}</span>}
        </p>
      </header>
      <div className="split">
        <section aria-labelledby="week-days">
          <SectionHeader id="week-days">По дням</SectionHeader>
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
              {weekDays(roadmap, week).map((d) => {
                const isToday = d.date === today;
                return (
                  <li
                    key={d.date}
                    className={`day${d.holiday ? ' is-off' : ''}${isToday ? ' is-today' : ''}`}
                    aria-current={isToday ? 'date' : undefined}
                  >
                    <h3 className="day__head">
                      {formatDay(d.date)}{d.holiday && ' · праздник'}
                    </h3>
                    {isToday && <span className="mark day__today">сегодня</span>}
                    {items.filter((p) => p.date === d.date).map((p) => (
                      <ProblemRow key={p.id} item={p} status={status(p.id)} today={isToday} variant="main" />
                    ))}
                    <DayExtras date={d.date} items={extrasOn(extrasSchedule, d.date)} status={status} today={isToday} />
                  </li>
                );
              })}
            </ol>
          )}
          {week.resolve_hint.length > 0 && (
            <section className="ref" aria-labelledby="week-resolve">
              <h3 id="week-resolve" className="ref__title">Повтор по графику <span className="tag">из плана</span></h3>
              <ul className="ref__list ref__list--inline">
                {week.resolve_hint.map((id) => (
                  <li key={id}><StatusDot status={status(id)} /><Link to={`/problems/${id}`} className="mono">{id}</Link></li>
                ))}
              </ul>
            </section>
          )}
        </section>
        <aside className="stack">
          {hasStudy && (
            <section className="card" aria-labelledby="week-study">
              <h2 id="week-study" className="t-label card__title">Учить</h2>
              <Resources title="Теория" items={week.theory} />
              {conspectuses.length > 0 && (
                <section className="ref">
                  <h3 className="ref__title">Конспекты</h3>
                  <ul className="ref__list">{conspectuses.map((p) => <li key={p.id}><Link to={`/patterns/${p.id}`}>{p.title}</Link></li>)}</ul>
                </section>
              )}
              <Resources title="Реализация с нуля" items={week.implement} />
            </section>
          )}
          {hasRef && (
            <section aria-labelledby="week-ref">
              <SectionHeader id="week-ref">Справка</SectionHeader>
              <Resources title="Разминка" items={week.warmups} note="Не входит в счёт задач плана." />
              {week.js_notes.length > 0 && (
                <section className="ref">
                  <h3 className="ref__title">Важно для JS</h3>
                  <ul className="ref__list">{week.js_notes.map((n) => <li key={n}>{n}</li>)}</ul>
                </section>
              )}
              {week.group && (
                <section className="ref">
                  <h3 className="ref__title">Групповой созвон</h3>
                  <p>{week.group}</p>
                </section>
              )}
              {checkpoint && (
                <section className="ref">
                  <h3 className="ref__title">Контрольная точка</h3>
                  <Link to={`/checkpoints/${checkpoint.id}`}>{checkpoint.title}</Link>
                </section>
              )}
            </section>
          )}
        </aside>
      </div>
    </section>
  );
}
