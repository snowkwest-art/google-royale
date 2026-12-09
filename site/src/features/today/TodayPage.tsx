import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { extrasSchedule, ladderLevelTitle, ladderProblems, patternTitle, phaseTitle, planProblems, problemById, roadmap } from '../../content';
import type { ISODate, ProblemIndexItem, Week } from '../../content/types';
import { dayKey, daysBetween, isHoliday, nextWorkday, positionOf, weekDays, type Position } from '../../domain/calendar';
import { extrasOn } from '../../domain/extras';
import { countByStatus, tally } from '../../domain/metrics';
import { problemsOn, problemsOfWeek } from '../../domain/selectors';
import type { Status } from '../../domain/types';
import { statusOf } from '../../progress/schema';
import { useProgress } from '../../progress/store';
import { DifficultyBadge, FormatBadge, Kbd, PatternChip, SourceLink, StatusDot, StatusMeter } from '../../ui/Badges';
import { formatDay, formatRange, formatShort, plural } from '../../ui/format';
import { useHotkey, useToday } from '../../ui/hooks';
import { Icon } from '../../ui/Icon';
import { DAY_LABEL, STATUS_LABEL } from '../../ui/labels';
import { SectionHeader } from '../../ui/Nav';
import { ProblemRow } from '../../ui/ProblemRow';
import { Route } from '../../ui/Route';
import { dayLine, routeModel } from '../roadmap/routeModel';

type StatusFn = (id: string) => Status;

const longDay = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const formatLong = (iso: ISODate) => longDay.format(new Date(`${iso}T00:00:00Z`));

/** The first problem of the list that has no attempt yet: the one the primary button opens. */
const primaryOf = (items: ProblemIndexItem[], status: StatusFn) => items.find((p) => status(p.id) === 'todo') ?? null;

/** One problem of the day, set large: our title, the original, format, timer and the patterns (TASK-002, B-01). */
function HeroTask({ item, status, primary }: { item: ProblemIndexItem; status: Status; primary: boolean }) {
  return (
    <div className="hero__task">
      <div className="hero__body">
        <p className="hero__id"><StatusDot status={status} /><span className="t-id">{item.id}</span></p>
        <Link to={`/problems/${item.id}`} className="hero__title">{item.title ?? item.source.title}</Link>
        <p className="meta-line">
          <SourceLink source={item.source} />
          <DifficultyBadge difficulty={item.source.difficulty} />
          {item.format && <FormatBadge format={item.format} />}
          {item.timer_minutes && <span><Icon name="timer" /> {item.timer_minutes} мин</span>}
          {!item.hasCard && <span className="tag">карточка готовится</span>}
        </p>
        <p className="chips-inline">
          {item.patterns.map((p) => <PatternChip key={p} id={p} title={patternTitle(p)} />)}
        </p>
      </div>
      {primary ? (
        <Link to={`/problems/${item.id}`} className="btn btn--primary" aria-keyshortcuts="Enter">
          Открыть задачу <Kbd>Enter</Kbd>
        </Link>
      ) : (
        <span className="hero__status">{STATUS_LABEL[status]}</span>
      )}
    </div>
  );
}

function HeroList({ items, status, withPrimary = true }: { items: ProblemIndexItem[]; status: StatusFn; withPrimary?: boolean }) {
  const primary = withPrimary ? primaryOf(items, status) : null;
  return (
    <>
      {items.map((p) => <HeroTask key={p.id} item={p} status={status(p.id)} primary={p === primary} />)}
    </>
  );
}

function DayRule({ week, date }: { week: Week; date: ISODate }) {
  const key = dayKey(date);
  return <p className="lead">Только перерешивание. {key && week.day_rules ? week.day_rules[key] : 'Сегодня выходной.'}</p>;
}

/** FR-003: what to do today, by where today falls in the plan. Returns the content and the problem Enter opens. */
function todayTasks(pos: Position, today: ISODate, status: StatusFn): { node: ReactNode; primary: ProblemIndexItem | null } {
  switch (pos.kind) {
    case 'before': {
      const items = problemsOfWeek(planProblems, pos.week.id);
      return {
        primary: null,
        node: (
          <>
            <p className="lead">
              План начинается {formatDay(pos.week.start)}, через {pos.daysLeft} {plural(pos.daysLeft, 'день', 'дня', 'дней')}.
              Задачи первой недели:
            </p>
            {items.map((p) => <ProblemRow key={p.id} item={p} status={status(p.id)} />)}
          </>
        ),
      };
    }
    case 'break': {
      const items = problemsOn(planProblems, pos.next.workdays[0]);
      return {
        primary: null,
        node: (
          <>
            <p className="lead">Перерыв в плане. Дальше — {pos.next.id} «{pos.next.topic}», с {formatDay(pos.next.start)}.</p>
            <HeroList items={items} status={status} withPrimary={false} />
          </>
        ),
      };
    }
    case 'after':
      return {
        primary: null,
        node: (
          <p className="lead">
            План пройден. Для поддержания формы — <Link to="/problems?scope=pool-1,pool-2,pool-3">задачи из пула</Link>.
          </p>
        ),
      };
    case 'in': {
      if (pos.week.mode === 'resolve-only') return { primary: null, node: <DayRule week={pos.week} date={today} /> };
      const items = problemsOn(planProblems, today);
      if (items.length) return { primary: primaryOf(items, status), node: <HeroList items={items} status={status} /> };
      const next = nextWorkday(roadmap, today);
      const nextItems = next ? problemsOn(planProblems, next) : [];
      return {
        primary: null,
        node: (
          <>
            <p className="lead">Сегодня задач нет{isHoliday(roadmap, today) ? ' — праздник' : ''}.</p>
            {next && (
              <>
                <p className="muted">Ближайший рабочий день — {formatDay(next)}:</p>
                <HeroList items={nextItems} status={status} withPrimary={false} />
              </>
            )}
          </>
        ),
      };
    }
  }
}

/** Mon–Fri of the week: today framed and marked, holidays hatched, problem ids with their status (B-02). */
function WeekStrip({ week, status, today }: { week: Week; status: StatusFn; today: ISODate }) {
  return (
    <ol className="weekstrip">
      {weekDays(roadmap, week).map((d) => {
        const key = dayKey(d.date);
        const items = problemsOn(planProblems, d.date);
        const extras = extrasOn(extrasSchedule, d.date);
        const isToday = d.date === today;
        return (
          <li
            key={d.date}
            className={`wd${isToday ? ' is-today' : ''}${d.holiday ? ' is-off' : ''}`}
            aria-current={isToday ? 'date' : undefined}
          >
            <span className="wd__head">
              {isToday ? <span className="mark">сегодня</span> : <span>{key ? DAY_LABEL[key] : ''}</span>}
              <span>{formatShort(d.date)}</span>
            </span>
            {d.holiday ? (
              <span className="wd__note">праздник</span>
            ) : items.length || extras.length ? (
              <>
                {items.map((p) => (
                  <Link key={p.id} to={`/problems/${p.id}`} className="wd__item" title={p.title ?? p.source.title}>
                    <StatusDot status={status(p.id)} />{p.id}
                  </Link>
                ))}
                {extras.length > 0 && (
                  <Link to={`/weeks/${week.id}`} className="wd__extra" title="Дополнительные задачи дня: не входят в план">
                    +{extras.length} доп.
                  </Link>
                )}
              </>
            ) : (
              <span className="wd__note">без новых задач</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Optional ladder of the week's patterns: per-level pips and the next step to try (A-02); today's steps first (TASK-003). */
function LadderCard({ weekId, status, today }: { weekId: string; status: StatusFn; today: ISODate }) {
  const patterns = roadmap.patterns.filter((p) => p.week === weekId && ladderProblems.some((s) => s.patterns[0] === p.id));
  if (!patterns.length) return null;
  return (
    <section className="card" aria-labelledby="today-ladder">
      <div className="card__head">
        <h2 id="today-ladder" className="t-label">Ступени</h2>
        <span className="t-small meta">доп.</span>
      </div>
      {patterns.map((pattern) => {
        const steps = ladderProblems.filter((s) => s.patterns[0] === pattern.id);
        const todays = extrasOn(extrasSchedule, today).filter((s) => s.patterns[0] === pattern.id);
        const next = todays.find((s) => status(s.id) === 'todo') ?? steps.find((s) => status(s.id) === 'todo');
        return (
          <div key={pattern.id} className="ladder-mini">
            <Link to={`/patterns/${pattern.id}`} className="ladder-mini__title">{pattern.title}</Link>
            {roadmap.ladder_rules.levels.map((l) => {
              const level = steps.filter((s) => s.level === l.level);
              if (!level.length) return null;
              const t = tally(level, status);
              return (
                <div key={l.level} className="ladder-mini__row">
                  <span>{l.title}</span>
                  <span className="pips" role="img" aria-label={`${l.title}: ${t.done} из ${t.total}`}>
                    {level.map((s) => <i key={s.id} className={status(s.id) !== 'todo' ? 'is-on' : undefined} />)}
                  </span>
                </div>
              );
            })}
            {next ? (
              <p className="t-small">
                Следующая: <Link to={`/problems/${next.id}`}>{next.title ?? next.source.title}</Link>
                <span className="meta"> · {ladderLevelTitle(next.level ?? 0)}{next.timer_minutes ? ` · ${next.timer_minutes} мин` : ''}</span>
              </p>
            ) : (
              <p className="t-small meta">Все ступени пройдены.</p>
            )}
          </div>
        );
      })}
    </section>
  );
}

export default function TodayPage() {
  const today = useToday();
  const progress = useProgress();
  const navigate = useNavigate();
  const status: StatusFn = (id) => statusOf(progress, id);
  const pos = positionOf(roadmap, today);
  const week = pos.kind === 'in' ? pos.week : null;
  const nextCheckpoint = roadmap.checkpoints.find((c) => c.date !== null && c.date >= today);
  const counts = countByStatus(planProblems, status);
  const route = routeModel(today, status);
  const tasks = todayTasks(pos, today, status);
  const focusWeek = week ?? (pos.kind === 'break' ? pos.next : pos.kind === 'before' ? pos.week : null);

  useHotkey('Enter', () => tasks.primary && navigate(`/problems/${tasks.primary.id}`), tasks.primary !== null, true);

  const cpDays = nextCheckpoint?.date ? daysBetween(today, nextCheckpoint.date) : 0;
  return (
    <section className="page page--today">
      <header className="page__head">
        <p className="t-label eyebrow">
          {formatLong(today)} · {dayLine(today)}
          {week && ` · Фаза ${week.phase} «${phaseTitle(week.phase)}»`}
        </p>
        <h1 className="t-h1">
          {week ? <><span className="mark mark--draw">{week.id}</span> · {week.topic}</> : 'Сегодня'}
        </h1>
      </header>

      <Route stations={route.stations} phases={route.phases} pin={route.pin} />

      <div className="today">
        <div className="today__main">
          <section className="card hero" aria-labelledby="today-tasks">
            <div className="card__head"><h2 id="today-tasks" className="t-label">Задачи на сегодня</h2></div>
            {tasks.node}
          </section>

          {week && week.mode === 'new' && (
            <section aria-labelledby="today-week">
              <SectionHeader id="today-week" aside={<Link to={`/weeks/${week.id}`} className="t-small">Вся неделя {week.id} →</Link>}>
                Неделя {week.id} · {formatRange(week.start, week.end)}
              </SectionHeader>
              <WeekStrip week={week} status={status} today={today} />
            </section>
          )}

          {week && week.resolve_hint.length > 0 && (
            <section className="card" aria-labelledby="today-resolve">
              <div className="card__head">
                <h2 id="today-resolve" className="t-label">Повтор по графику</h2>
                <span className="t-small meta">из плана, для справки</span>
              </div>
              <ul className="list">
                {week.resolve_hint.map((id) => {
                  const p = problemById.get(id);
                  return (
                    <li key={id}>
                      <StatusDot status={status(id)} />
                      <span className="t-id">{id}</span>
                      <Link to={`/problems/${id}`} className="list__grow">{p?.title ?? p?.source.title ?? id}</Link>
                      <span className="t-small meta">{STATUS_LABEL[status(id)]}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        <div className="today__side">
          <section className="card" aria-labelledby="today-checkpoint">
            <h2 id="today-checkpoint" className="t-label card__title">Ближайшая КТ</h2>
            {nextCheckpoint?.date ? (
              <>
                <p className="countdown">
                  {nextCheckpoint.date === today ? (
                    <b className="mark">сегодня</b>
                  ) : (
                    <><b>{cpDays}</b><span className="muted">{plural(cpDays, 'день', 'дня', 'дней')} до КТ</span></>
                  )}
                </p>
                <p className="t-small">
                  <Link to={`/checkpoints/${nextCheckpoint.id}`}>{nextCheckpoint.title}</Link>
                  <span className="meta"> · {formatDay(nextCheckpoint.date)}{nextCheckpoint.week ? ` · ${nextCheckpoint.week}` : ''}</span>
                </p>
              </>
            ) : (
              <p className="muted">Все КТ с датой уже прошли.</p>
            )}
          </section>

          <section className="card" aria-labelledby="today-progress">
            <div className="card__head">
              <h2 id="today-progress" className="t-label">Прогресс плана</h2>
              <span className="mono t-small">{counts.clean + counts.hint + counts.unsolved} / {counts.total}</span>
            </div>
            <StatusMeter counts={counts} label="Прогресс плана" legend />
            <p className="t-small meta">задач плана с попыткой</p>
          </section>

          {focusWeek && <LadderCard weekId={focusWeek.id} status={status} today={today} />}
        </div>
      </div>
    </section>
  );
}
