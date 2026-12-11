import type { ReactNode } from 'react';

/** A titled section of a problem or design card; `aside` sits on the heading line. */
export function CardSection({ id, title, aside, children }: { id: string; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="card-section" aria-labelledby={`${id}-h`}>
      <div className="card-section__head">
        <h2 id={`${id}-h`} className="t-h2">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}
