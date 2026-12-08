import { Link } from 'react-router';

export interface Crumb { label: string; to?: string }

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Путь" className="crumbs">
      <ol>
        {items.map((c) => (
          <li key={c.label}>{c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}</li>
        ))}
      </ol>
    </nav>
  );
}

export interface NavTarget { to: string; label: string }

export function PrevNext({ prev, next }: { prev: NavTarget | null; next: NavTarget | null }) {
  return (
    <nav aria-label="Соседние страницы" className="prevnext">
      {prev ? <Link to={prev.to} rel="prev">‹ {prev.label}</Link> : <span />}
      {next ? <Link to={next.to} rel="next">{next.label} ›</Link> : <span />}
    </nav>
  );
}

export function NotFound({ title = 'Страница не найдена' }: { title?: string }) {
  return (
    <section className="page">
      <h1>{title}</h1>
      <p>
        Проверьте адрес или вернитесь к <Link to="/roadmap">роадмапу</Link> или <Link to="/problems">списку задач</Link>.
      </p>
    </section>
  );
}

export function ProgressBar({ done, total, label }: { done: number; total: number; label: string }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
      <span className="bar__fill" style={{ width: `${pct}%` }} />
    </div>
  );
}
