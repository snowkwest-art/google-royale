import { hasTheory, roadmap } from '../../content';
import { layoutPatterns } from '../../domain/patternLayout';
import { PatternGraph } from './PatternGraph';

const layout = layoutPatterns(roadmap.patterns);

export default function PatternsPage() {
  return (
    <section className="page">
      <h1>Карта паттернов</h1>
      <p className="muted">
        Строки — недели, стрелки — «нужно знать до». Пунктир — конспекта пока нет. Наведите на узел, чтобы подсветить связи.
      </p>
      <PatternGraph layout={layout} hasTheory={hasTheory} />
    </section>
  );
}
