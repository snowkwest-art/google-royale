import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Kbd } from './Badges';

export interface Crumb { label: string; to?: string; mono?: boolean }

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Путь" className="crumbs">
      <ol>
        {items.map((c) => (
          <li key={c.label} className={c.mono ? 'mono' : undefined}>
            {c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** A neighbour page: id (mono), its title, an optional key hint and a mark when it lies in another week. */
export interface NavTarget { to: string; id: string; title?: string; hotkey?: string; crossing?: string }

function Neighbour({ target, rel }: { target: NavTarget; rel: 'prev' | 'next' }) {
  const arrow = rel === 'prev' ? '‹' : '›';
  return (
    <Link to={target.to} rel={rel} className="pn__link" aria-keyshortcuts={target.hotkey} title={target.title}>
      {rel === 'prev' && (target.hotkey ? <Kbd>{target.hotkey}</Kbd> : <span aria-hidden="true">{arrow}</span>)}
      <span className="pn__id">{target.id}</span>
      {target.title && <span className="pn__title">{target.title}</span>}
      {target.crossing && <span className="pn__cross">→ {target.crossing}</span>}
      {rel === 'next' && (target.hotkey ? <Kbd>{target.hotkey}</Kbd> : <span aria-hidden="true">{arrow}</span>)}
    </Link>
  );
}

/** Sticky bar on every inner page: where you are on the left, the neighbours on the right (TASK-002, A-04). */
export function ContextBar({ crumbs, prev = null, next = null, aside }: {
  crumbs: Crumb[]; prev?: NavTarget | null; next?: NavTarget | null; aside?: ReactNode;
}) {
  return (
    <div className="ctxbar">
      <Breadcrumbs items={crumbs} />
      {aside}
      {(prev || next) && (
        <nav aria-label="Соседние страницы" className="pn">
          {prev && <Neighbour target={prev} rel="prev" />}
          {next && <Neighbour target={next} rel="next" />}
        </nav>
      )}
    </div>
  );
}

export function NotFound({ title = 'Страница не найдена' }: { title?: string }) {
  return (
    <section className="page">
      <h1 className="t-h1">{title}</h1>
      <p className="lead">
        Проверьте адрес или вернитесь к <Link to="/roadmap">роадмапу</Link> или <Link to="/problems">списку задач</Link>.
      </p>
    </section>
  );
}

/** Mono caps label followed by a rule to the end of the line. */
export function SectionHeader({ id, children, aside }: { id?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="sec-head">
      <h2 id={id} className="t-label">{children}</h2>
      {aside}
    </div>
  );
}
