import { Link, useParams } from 'react-router';
import { checkpointById, planProblems } from '../../content';
import type { Criterion } from '../../content/types';
import { evaluateCriterion, type CriterionResult } from '../../domain/metrics';
import { statusOf } from '../../progress/schema';
import { progressActions, useProgress } from '../../progress/store';
import { formatDay } from '../../ui/format';
import { Breadcrumbs, NotFound } from '../../ui/Nav';

function State({ c, result, onToggle }: { c: Criterion; result: CriterionResult; onToggle: () => void }) {
  switch (result.state) {
    case 'open':
    case 'pass':
      if (c.source === 'manual') {
        return (
          <label>
            <input type="checkbox" aria-label={c.text} checked={result.state === 'pass'} onChange={onToggle} /> {result.state === 'pass' ? 'выполнено' : 'отметить'}
          </label>
        );
      }
      return <span className="ok">выполнено{result.state === 'pass' && result.value !== undefined ? ` (${result.value})` : ''}</span>;
    case 'below':
      return <span>пока {result.value} из {c.value}</span>;
    case 'pending':
      return <span className="muted">будет посчитано позже</span>;
  }
}

/** FR-014: criteria with thresholds; manual ones are ticked by hand, problemsAttempted is counted. */
export default function CheckpointPage() {
  const { id = '' } = useParams();
  const progress = useProgress();
  const cp = checkpointById.get(id);
  if (!cp) return <NotFound title="Контрольная точка не найдена" />;
  const status = (pid: string) => statusOf(progress, pid);

  return (
    <section className="page">
      <Breadcrumbs items={[{ label: 'Роадмап', to: '/roadmap' }, { label: cp.title }]} />
      <h1>{cp.title}</h1>
      <p className="muted">
        {cp.date ? formatDay(cp.date) : 'дата не задана'}
        {cp.week && <> · <Link to={`/weeks/${cp.week}`}>{cp.week}</Link></>}
      </p>
      {cp.boss && (
        <section className="panel">
          <h2>Уровень-босс</h2>
          <p>{cp.boss}</p>
        </section>
      )}
      <table className="table">
        <caption>Критерии — обязательны все</caption>
        <thead>
          <tr><th>Критерий</th><th>Порог</th><th>Цель</th><th>Источник</th><th>Состояние</th></tr>
        </thead>
        <tbody>
          {cp.criteria.map((c) => {
            const key = `${cp.id}.${c.id}`;
            const result = evaluateCriterion(c, {
              checkpointWeek: cp.week, planItems: planProblems, statusOf: status, ticked: progress.criteria[key] === true,
            });
            return (
              <tr key={c.id}>
                <td>{c.text}</td>
                <td>{c.value !== undefined ? `${c.op ?? '>='} ${c.value}` : '—'}</td>
                <td>{c.target ?? '—'}</td>
                <td>{c.source === 'manual' ? 'вручную' : 'авто'}</td>
                <td><State c={c} result={result} onToggle={() => progressActions.toggleCriterion(key)} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <section className="panel">
        <h2>Если не пройдена</h2>
        <p>{cp.on_fail}</p>
      </section>
    </section>
  );
}
