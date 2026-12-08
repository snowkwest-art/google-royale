import { useParams } from 'react-router';
import { patternById, problems, roadmap } from '../../content';
import { useTheory } from '../../content/hooks';
import type { PatternNode } from '../../content/types';
import { sortProblems } from '../../domain/selectors';
import { statusOf } from '../../progress/schema';
import { useProgress } from '../../progress/store';
import { PatternChip } from '../../ui/Badges';
import { Html } from '../../ui/Html';
import { Breadcrumbs, NotFound } from '../../ui/Nav';
import { ProblemRow } from '../../ui/ProblemRow';
import { SectionToc } from '../../ui/SectionToc';

function Chips({ title, ids }: { title: string; ids: string[] }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {ids.length ? (
        <p className="chips-inline">
          {ids.map((id) => <PatternChip key={id} id={id} title={patternById.get(id)?.title ?? id} />)}
        </p>
      ) : (
        <p className="muted">Нет</p>
      )}
    </section>
  );
}

function PatternView({ node }: { node: PatternNode }) {
  const doc = useTheory(node.id); // suspends while the chunk loads
  const progress = useProgress();
  const unlocks = roadmap.patterns.filter((p) => p.prerequisites.includes(node.id)).map((p) => p.id);
  // Anchor problems are listed inside the conspectus itself ("## Опорные задачи"), so only the full list is added here.
  const all = sortProblems(problems.filter((p) => p.patterns.includes(node.id)), 'date');

  return (
    <div className="with-toc">
      <article className="page">
        <Breadcrumbs items={[{ label: 'Паттерны', to: '/patterns' }, { label: node.title }]} />
        <h1>{node.title}</h1>
        <p className="muted">{node.week} · {node.kind === 'foundation' ? 'основа' : 'паттерн'}</p>
        <div className="grid-2">
          <Chips title="Пререквизиты" ids={node.prerequisites} />
          <Chips title="Открывает" ids={unlocks} />
        </div>
        {doc ? (
          <Html html={doc.html} className="theory" />
        ) : (
          <section className="panel">
            <h2>{node.kind === 'foundation' ? 'Отдельного конспекта нет' : 'Конспект готовится'}</h2>
            <p className="muted">Материалы недели — на странице недели {node.week}.</p>
          </section>
        )}
        <section>
          <h2>Все задачи с паттерном ({all.length})</h2>
          {all.map((p) => <ProblemRow key={p.id} item={p} status={statusOf(progress, p.id)} />)}
        </section>
      </article>
      {doc && (
        <aside className="toc-col">
          <SectionToc items={doc.toc} />
        </aside>
      )}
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
