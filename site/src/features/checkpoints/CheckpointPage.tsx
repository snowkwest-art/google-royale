import { Link, useParams } from 'react-router';
import { checkpointById, planProblems } from '../../content';
import type { Criterion } from '../../content/types';
import { evaluateCriterion, type CriterionResult } from '../../domain/metrics';
import { statusOf } from '../../progress/schema';
import { progressActions, useProgress } from '../../progress/store';
import { StatusDot } from '../../ui/Badges';
import { formatDay, plural } from '../../ui/format';
import { useToday } from '../../ui/hooks';
import { daysBetween } from '../../domain/calendar';
import { ContextBar, NotFound } from '../../ui/Nav';

const OP_SIGN: Record<string, string> = { '>=': '≥', '<=': '≤', '>': '>', '<': '<', '==': '=' };

/** The state as a chip: shape + colour + text, like the statuses (G-01). */
function State({ c, result, onToggle }: { c: Criterion; result: CriterionResult; onToggle: () => void }) {
  switch (result.state) {
    case 'open':
    case 'pass':
      if (c.source === 'manual') {
        return (
          <label className={`crit-check${result.state === 'pass' ? ' is-pass' : ''}`}>
            <input type="checkbox" aria-label={c.text} checked={result.state === 'pass'} onChange={onToggle} />
            {result.state === 'pass' ? 'выполнено' : 'отметить'}
          </label>
        );
      }
      return (
        <span className="crit-state is-pass">
          <StatusDot status="clean" decorative />выполнено{result.state === 'pass' && result.value !== undefined ? ` (${result.value})` : ''}
        </span>
      );
    case 'below':
      return <span className="crit-state is-below"><StatusDot status="unsolved" decorative />пока {result.value} из {c.value}</span>;
    case 'pending':
      return <span className="crit-state is-pending"><StatusDot status="todo" decorative />будет посчитано позже</span>;
  }
}

/** FR-014: criteria with thresholds; manual ones are ticked by hand, problemsAttempted is counted. */
export default function CheckpointPage() {
  const { id = '' } = useParams();
  const progress = useProgress();
  const today = useToday();
  const cp = checkpointById.get(id);
  if (!cp) return <NotFound title="Контрольная точка не найдена" />;
  const status = (pid: string) => statusOf(progress, pid);
  const left = cp.date ? daysBetween(today, cp.date) : null;

  return (
    <section className="page">
      <ContextBar crumbs={[
        { label: 'Роадмап', to: '/roadmap' },
        ...(cp.week ? [{ label: cp.week, to: `/weeks/${cp.week}`, mono: true }] : []),
        { label: cp.title },
      ]} />
      <header className="page__head">
        <h1 className="t-h1"><span className="kt-diamond kt-diamond--lg" aria-hidden="true" />{cp.title}</h1>
        <p className="meta-line mono">
          <span>{cp.date ? formatDay(cp.date) : 'дата не задана'}</span>
          {cp.week && <Link to={`/weeks/${cp.week}`}>{cp.week}</Link>}
          {left !== null && (
            <span>{left > 0 ? `через ${left} ${plural(left, 'день', 'дня', 'дней')}` : left === 0 ? 'сегодня' : 'прошла'}</span>
          )}
        </p>
      </header>
      {cp.boss && (
        <section className="card card--stamp" aria-labelledby="cp-boss">
          <h2 id="cp-boss" className="t-label card__title">Уровень-босс</h2>
          <p>{cp.boss}</p>
        </section>
      )}
      <table className="ctable">
        <caption className="t-label">Критерии — обязательны все</caption>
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
                <td className="mono">{c.value !== undefined ? `${OP_SIGN[c.op ?? '>='] ?? c.op} ${c.value}` : '—'}</td>
                <td>{c.target ?? '—'}</td>
                <td className="t-small meta">{c.source === 'manual' ? 'вручную' : 'авто'}</td>
                <td><State c={c} result={result} onToggle={() => progressActions.toggleCriterion(key)} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <section className="card card--warn" aria-labelledby="cp-fail">
        <h2 id="cp-fail" className="t-label card__title">Если не пройдена</h2>
        <p>{cp.on_fail}</p>
      </section>
    </section>
  );
}
