import { hasTheory, ladderProblems, planProblems, roadmap } from '../../content';
import type { PatternId } from '../../content/types';
import { tally } from '../../domain/metrics';
import { layoutPatterns } from '../../domain/patternLayout';
import { statusOf } from '../../progress/schema';
import { useProgress } from '../../progress/store';
import { useToday } from '../../ui/hooks';
import { focusWeekId } from '../roadmap/routeModel';
import { PatternGraph, type NodeProgress } from './PatternGraph';

const layout = layoutPatterns(roadmap.patterns);
const LEVELS = roadmap.ladder_rules.levels.map((l) => l.level);

/** FR-004 with progress on every node (TASK-002, F-01). */
export default function PatternsPage() {
  const progress = useProgress();
  const today = useToday();
  const status = (id: string) => statusOf(progress, id);
  const progressOf = (id: string): NodeProgress => {
    const t = tally(planProblems.filter((p) => p.patterns.includes(id as PatternId)), status);
    const steps = ladderProblems.filter((p) => p.patterns[0] === id);
    const ladder = steps.length
      ? LEVELS.filter((l) => steps.some((s) => s.level === l)).map((l) => {
          const lt = tally(steps.filter((s) => s.level === l), status);
          return lt.done === 0 ? 'none' : lt.done === lt.total ? 'all' : 'part';
        })
      : [];
    return { done: t.done, total: t.total, ladder } as NodeProgress;
  };
  return (
    <section className="page page--wide">
      <header className="page__head">
        <h1 className="t-h1">Карта паттернов</h1>
        <p className="lead">Строки — недели, стрелки — «нужно знать до». Наведите на узел или сфокусируйте его, чтобы подсветить связи.</p>
      </header>
      <ul className="legend" aria-label="Легенда">
        <li><span className="legend__box" aria-hidden="true" />конспект есть</li>
        <li><span className="legend__box is-dashed" aria-hidden="true" />конспект готовится</li>
        <li><span className="legend__bar" aria-hidden="true" />доля задач плана с попыткой</li>
        <li><span className="legend__pips" aria-hidden="true"><i className="is-all" /><i className="is-part" /><i /></span>ступени: пройдено · начато · нет</li>
        <li><span className="legend__now" aria-hidden="true" />текущая неделя</li>
      </ul>
      <div className="graph-wrap">
        <PatternGraph layout={layout} hasTheory={hasTheory} progressOf={progressOf} currentWeek={focusWeekId(today)} />
      </div>
    </section>
  );
}
