import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { checkpointById, planProblems, roadmap, weekById } from '../../content';
import { positionOf } from '../../domain/calendar';
import { tallyBy } from '../../domain/metrics';
import { statusOf } from '../../progress/schema';
import { useProgress } from '../../progress/store';
import { formatRange } from '../../ui/format';
import { useToday } from '../../ui/hooks';
import { MODE_LABEL } from '../../ui/labels';

/** FR-001: phases and weeks; a 17-segment strip filled by the share of attempted problems. */
export default function RoadmapPage() {
  const progress = useProgress();
  const pos = positionOf(roadmap, useToday());
  const current = pos.kind === 'in' ? pos.week.id : null;
  const byWeek = tallyBy(planProblems, (p) => p.week, (id) => statusOf(progress, id));

  return (
    <section className="page">
      <h1>Роадмап</h1>
      <ol className="strip" aria-label="Недели: доля задач с попыткой">
        {roadmap.weeks.map((w) => {
          const t = byWeek.get(w.id) ?? { done: 0, total: 0 };
          const fill = t.total ? Math.round((t.done / t.total) * 100) : 0;
          return (
            <li key={w.id}>
              <Link
                to={`/weeks/${w.id}`}
                className={w.id === current ? 'strip__seg is-current' : 'strip__seg'}
                style={{ '--fill': `${fill}%` } as CSSProperties}
                title={`${w.id}: ${t.done} из ${t.total}`}
              >
                {w.id}
              </Link>
            </li>
          );
        })}
      </ol>
      {roadmap.phases.map((phase) => (
        <section key={phase.id} className="phase" aria-labelledby={`phase-${phase.id}`}>
          <h2 id={`phase-${phase.id}`}>Фаза {phase.id} · {phase.title}</h2>
          <ul className="weeks">
            {phase.weeks.map((id) => {
              const w = weekById.get(id)!;
              const t = byWeek.get(id) ?? { done: 0, total: 0 };
              const cp = w.checkpoint ? checkpointById.get(w.checkpoint) : undefined;
              return (
                <li key={id} className={id === current ? 'week-row is-current' : 'week-row'} aria-current={id === current ? 'date' : undefined}>
                  <Link to={`/weeks/${id}`} className="week-row__id">{id}</Link>
                  <span className="muted">{formatRange(w.start, w.end)}</span>
                  <span className="week-row__topic">{w.topic}</span>
                  <span>{w.problems.length ? `${t.done}/${t.total} задач` : MODE_LABEL[w.mode]}</span>
                  {cp && <Link to={`/checkpoints/${cp.id}`} className="tag">{cp.title}</Link>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </section>
  );
}
