import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { checkpointById, roadmap, weekById } from '../../content';
import { statusOf } from '../../progress/schema';
import { useProgress } from '../../progress/store';
import { formatRange } from '../../ui/format';
import { useToday } from '../../ui/hooks';
import { MODE_LABEL } from '../../ui/labels';
import { SectionHeader } from '../../ui/Nav';
import { Route } from '../../ui/Route';
import { dayLine, focusWeekId, routeModel } from './routeModel';

/** FR-001: the route of 17 weeks, then every phase as a table with shared columns (TASK-002, C-01…C-03). */
export default function RoadmapPage() {
  const progress = useProgress();
  const today = useToday();
  const status = (id: string) => statusOf(progress, id);
  const route = routeModel(today, status);
  const current = route.stations.find((s) => s.current)?.id ?? null;
  const focus = focusWeekId(today);
  const { byWeek, extrasByWeek } = route;

  return (
    <section className="page">
      <header className="page__head">
        <p className="t-label eyebrow">{dayLine(today)}{focus && ` · ${focus}`}</p>
        <h1 className="t-h1">Роадмап</h1>
      </header>
      <Route stations={route.stations} phases={route.phases} pin={route.pin} />
      {roadmap.phases.map((phase) => (
        <section key={phase.id} className="phase" aria-labelledby={`phase-${phase.id}`}>
          <SectionHeader id={`phase-${phase.id}`}>Фаза {phase.id} · {phase.title}</SectionHeader>
          <ul className="wtable">
            {phase.weeks.map((id) => {
              const w = weekById.get(id)!;
              const t = byWeek.get(id) ?? { done: 0, total: 0 };
              const te = extrasByWeek.get(id);
              const cp = w.checkpoint ? checkpointById.get(w.checkpoint) : undefined;
              const isCurrent = id === current;
              return (
                <li key={id} className={`wtable__row${isCurrent ? ' is-current' : ''}`} aria-current={isCurrent ? 'date' : undefined}>
                  <Link to={`/weeks/${id}`} className="wtable__id">{id}</Link>
                  <span className="wtable__dates">{formatRange(w.start, w.end)}</span>
                  <span className="wtable__topic">
                    {w.topic}
                    {isCurrent && <span className="mark wtable__now">сейчас</span>}
                  </span>
                  <span className="wtable__cell">
                    {w.problems.length ? (
                      <span className="wtable__prog">
                        <span className="minibar" aria-hidden="true">
                          <i style={{ '--fill': `${t.total ? (t.done / t.total) * 100 : 0}%` } as CSSProperties} />
                        </span>
                        <span>{t.done} из {t.total}</span>
                      </span>
                    ) : (
                      <span className="wtable__prog meta">{MODE_LABEL[w.mode]}</span>
                    )}
                    {te && (
                      <span className="wtable__extra" title="Дополнительные задачи недели: не входят в план, КТ и прогресс">
                        доп. {te.done}/{te.total}
                      </span>
                    )}
                  </span>
                  <span className="wtable__kt">
                    {cp && (
                      <Link to={`/checkpoints/${cp.id}`} className="kt-link">
                        <span className="kt-diamond" aria-hidden="true" />
                        {cp.title}
                      </Link>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </section>
  );
}
