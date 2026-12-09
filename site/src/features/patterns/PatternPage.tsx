import { Link, useParams } from 'react-router';
import { ladderProblems, patternById, problems, roadmap } from '../../content';
import { useTheory } from '../../content/hooks';
import type { PatternNode, ProblemIndexItem } from '../../content/types';
import { sortProblems } from '../../domain/selectors';
import { tally } from '../../domain/metrics';
import { statusOf, type ProgressV1 } from '../../progress/schema';
import { useProgress } from '../../progress/store';
import { PatternChip } from '../../ui/Badges';
import { Html } from '../../ui/Html';
import { ContextBar, NotFound, SectionHeader } from '../../ui/Nav';
import { ProblemRow } from '../../ui/ProblemRow';
import { SectionToc } from '../../ui/SectionToc';

/** «после: A, B · открывает: C» as one row of chips (F-02). */
function Relations({ prerequisites, unlocks }: { prerequisites: string[]; unlocks: string[] }) {
  const chips = (ids: string[]) => ids.map((id) => <PatternChip key={id} id={id} title={patternById.get(id)?.title ?? id} />);
  return (
    <div className="relations">
      <p className="relations__group">
        <span className="t-label">После</span>
        {prerequisites.length ? chips(prerequisites) : <span className="meta t-small">ничего — это основа</span>}
      </p>
      <p className="relations__group">
        <span className="t-label">Открывает</span>
        {unlocks.length ? chips(unlocks) : <span className="meta t-small">ничего</span>}
      </p>
    </div>
  );
}

/** Optional steps inside the pattern: warm-up, easy, into medium. All levels are open (a personal project). */
function Ladder({ steps, progress }: { steps: ProblemIndexItem[]; progress: ProgressV1 }) {
  const status = (id: string) => statusOf(progress, id);
  const levels = roadmap.ladder_rules.levels.map((l) => ({ ...l, steps: steps.filter((p) => p.level === l.level) }));
  return (
    <section aria-labelledby="ladder-h" className="ladder">
      <SectionHeader id="ladder-h" aside={<span className="tag" title="Дополнительные: не входят в план, КТ и прогресс">доп.</span>}>Ступени по желанию</SectionHeader>
      <p className="t-small meta">Не входят в план и КТ, не перерешиваются. Любую задачу можно пропустить.</p>
      {levels.filter((l) => l.steps.length).map((l) => {
        const t = tally(l.steps, status);
        return (
          <div key={l.level} className="ladder__level">
            <div className="ladder__head">
              <h3 className="t-h3">{l.title} · {t.done}/{t.total}</h3>
              <span className="pips" aria-hidden="true">
                {l.steps.map((p) => <i key={p.id} className={status(p.id) !== 'todo' ? 'is-on' : undefined} />)}
              </span>
            </div>
            {l.steps.map((p) => <ProblemRow key={p.id} item={p} status={status(p.id)} />)}
          </div>
        );
      })}
    </section>
  );
}

function PatternView({ node }: { node: PatternNode }) {
  const doc = useTheory(node.id); // suspends while the chunk loads
  const progress = useProgress();
  const unlocks = roadmap.patterns.filter((p) => p.prerequisites.includes(node.id)).map((p) => p.id);
  // Anchor problems are listed inside the conspectus itself ("## Опорные задачи"), so only the full list is added here.
  const all = sortProblems(problems.filter((p) => p.kind !== 'ladder' && p.patterns.includes(node.id)), 'date');
  const steps = ladderProblems.filter((p) => p.patterns[0] === node.id);

  return (
    <div className="page">
      <ContextBar crumbs={[{ label: 'Паттерны', to: '/patterns' }, { label: node.title }]} />
      <div className="with-toc">
        <article className="with-toc__main">
          <header className="page__head">
            <p className="t-label eyebrow">
              <Link to={`/weeks/${node.week}`}>{node.week}</Link> · {node.kind === 'foundation' ? 'основа' : 'паттерн'}
            </p>
            <h1 className="t-h1">{node.title}</h1>
            <Relations prerequisites={node.prerequisites} unlocks={unlocks} />
          </header>
          {doc ? (
            <Html html={doc.html} className="theory t-prose" />
          ) : (
            <section className="card">
              <h2 className="t-h2">{node.kind === 'foundation' ? 'Отдельного конспекта нет' : 'Конспект готовится'}</h2>
              <p className="meta">Материалы недели — на странице недели <Link to={`/weeks/${node.week}`}>{node.week}</Link>.</p>
            </section>
          )}
          {steps.length > 0 && <Ladder steps={steps} progress={progress} />}
          <section aria-labelledby="pattern-problems-h">
            <SectionHeader id="pattern-problems-h">Все задачи с паттерном ({all.length})</SectionHeader>
            {all.map((p) => <ProblemRow key={p.id} item={p} status={statusOf(progress, p.id)} />)}
          </section>
        </article>
        {doc && (
          <aside className="toc-col">
            <SectionToc items={doc.toc} />
          </aside>
        )}
      </div>
    </div>
  );
}

/** FR-005 */
export default function PatternPage() {
  const { id = '' } = useParams();
  const node = patternById.get(id);
  if (!node) return <NotFound title="Паттерн не найден" />;
  return <PatternView key={node.id} node={node} />;
}
