import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { phaseTitle, planProblems, roadmap } from '../../content';
import type { ISODate, Week } from '../../content/types';
import { dayKey, daysBetween, isHoliday, nextWorkday, positionOf, weekDays, type Position } from '../../domain/calendar';
import { tally, tallyBy } from '../../domain/metrics';
import { problemsOn, problemsOfWeek } from '../../domain/selectors';
import type { Status } from '../../domain/types';
import { statusOf } from '../../progress/schema';
import { useProgress } from '../../progress/store';
import { StatusDot } from '../../ui/Badges';
import { formatDay, formatShort, plural } from '../../ui/format';
import { useToday } from '../../ui/hooks';
import { DAY_LABEL } from '../../ui/labels';
import { ProgressBar } from '../../ui/Nav';
import { ProblemRow } from '../../ui/ProblemRow';

type StatusFn = (id: string) => Status;

function Rows({ date, status }: { date: ISODate; status: StatusFn }) {
  return (
    <>
      {problemsOn(planProblems, date).map((p) => (
        <ProblemRow key={p.id} item={p} status={status(p.id)} />
      ))}
    </>
  );
}

function DayRule({ week, date }: { week: Week; date: ISODate }) {
  const key = dayKey(date);
  return <p>Только перерешивание. {key && week.day_rules ? week.day_rules[key] : 'Сегодня выходной.'}</p>;
}

/** FR-003: what to do today, by where today falls in the plan. */
function TodayTasks({ pos, today, status }: { pos: Position; today: ISODate; status: StatusFn }): ReactNode {
  switch (pos.kind) {
    case 'before':
      return (
        <>
          <p>
            План начинается {formatDay(pos.week.start)}, через {pos.daysLeft} {plural(pos.daysLeft, 'день', 'дня', 'дней')}.
            Задачи первой недели:
          </p>
          {problemsOfWeek(planProblems, pos.week.id).map((p) => (
            <ProblemRow key={p.id} item={p} status={status(p.id)} />
          ))}
        </>
      );
    case 'break':
      return (
        <>
          <p>
            Перерыв в плане. Дальше — {pos.next.id} «{pos.next.topic}», с {formatDay(pos.next.start)}.
          </p>
          <Rows date={pos.next.workdays[0]} status={status} />
        </>
      );
    case 'after':
      return (
        <p>
          План пройден. Для поддержания формы — <Link to="/problems?scope=pool-1,pool-2,pool-3">задачи из пула</Link>.
        </p>
      );
    case 'in': {
      if (pos.week.mode === 'resolve-only') return <DayRule week={pos.week} date={today} />;
      if (problemsOn(planProblems, today).length) return <Rows date={today} status={status} />;
      const next = nextWorkday(roadmap, today);
      return (
        <>
          <p>Сегодня задач нет{isHoliday(roadmap, today) ? ' — праздник' : ''}.</p>
          {next && (
            <>
              <p>Ближайший рабочий день — {formatDay(next)}:</p>
              <Rows date={next} status={status} />
            </>
          )}
        </>
      );
    }
  }
}

function WeekStrip({ week, status }: { week: Week; status: StatusFn }) {
  return (
    <ol className="weekstrip">
      {weekDays(roadmap, week).map((d) => {
        const key = dayKey(d.date);
        return (
          <li key={d.date} className={d.holiday ? 'is-off' : undefined}>
            <span>{key ? DAY_LABEL[key] : ''} {formatShort(d.date)}</span>
            {d.holiday ? (
              <span className="muted">праздник</span>
            ) : (
              problemsOn(planProblems, d.date).map((p) => <StatusDot key={p.id} status={status(p.id)} />)
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default function TodayPage() {
  const today = useToday();
  const progress = useProgress();
  const status: StatusFn = (id) => statusOf(progress, id);
  const pos = positionOf(roadmap, today);
  const week = pos.kind === 'in' ? pos.week : null;
  const nextCheckpoint = roadmap.checkpoints.find((c) => c.date !== null && c.date >= today);
  const total = tally(planProblems, status);
  const byPhase = tallyBy(planProblems, (p) => p.phase, status);

  return (
    <section className="page">
      <header className="page__head">
        <p className="eyebrow">
          {formatDay(today)}
          {week && ` · Фаза ${week.phase} «${phaseTitle(week.phase)}»`}
        </p>
        <h1>{week ? `${week.id} · ${week.topic}` : 'Сегодня'}</h1>
      </header>
      <div className="grid-2">
        <section className="panel" aria-labelledby="today-tasks">
          <h2 id="today-tasks">Задачи на сегодня</h2>
          <TodayTasks pos={pos} today={today} status={status} />
        </section>
        <section className="panel" aria-labelledby="today-checkpoint">
          <h2 id="today-checkpoint">Ближайшая КТ</h2>
          {nextCheckpoint?.date ? (
            <p>
              <Link to={`/checkpoints/${nextCheckpoint.id}`}>{nextCheckpoint.title}</Link>
              <br />
              <span className="muted">
                {formatDay(nextCheckpoint.date)} · {nextCheckpoint.date === today
                  ? 'сегодня'
                  : `через ${daysBetween(today, nextCheckpoint.date)} ${plural(daysBetween(today, nextCheckpoint.date), 'день', 'дня', 'дней')}`}
              </span>
            </p>
          ) : (
            <p className="muted">Все КТ с датой уже прошли.</p>
          )}
        </section>
        {week && week.mode === 'new' && (
          <section className="panel" aria-labelledby="today-week">
            <h2 id="today-week">Неделя</h2>
            <WeekStrip week={week} status={status} />
            <Link to={`/weeks/${week.id}`}>Вся неделя {week.id}</Link>
          </section>
        )}
        <section className="panel" aria-labelledby="today-progress">
          <h2 id="today-progress">Прогресс</h2>
          <p>{total.done} / {total.total} задач плана с попыткой</p>
          {roadmap.phases.map((ph) => {
            const t = byPhase.get(String(ph.id)) ?? { done: 0, total: 0 };
            return (
              <div key={ph.id} className="phase-bar">
                <span>{ph.title}</span>
                <ProgressBar done={t.done} total={t.total} label={`Фаза ${ph.id}: ${t.done} из ${t.total}`} />
              </div>
            );
          })}
        </section>
      </div>
      {week && week.resolve_hint.length > 0 && (
        <p className="muted">
          Повтор по графику (из плана, для справки):{' '}
          {week.resolve_hint.map((id, i) => (
            <span key={id}>
              {i > 0 && ', '}
              <Link to={`/problems/${id}`}>{id}</Link>
            </span>
          ))}
        </p>
      )}
    </section>
  );
}
