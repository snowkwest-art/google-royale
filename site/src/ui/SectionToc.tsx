import { useEffect, useState } from 'react';

// jsdom and old engines have no matchMedia: treat as "no preference".
const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export interface TocItem { id: string; title: string; level?: 2 | 3 }

/**
 * Sticky table of contents. Buttons + scrollIntoView, never href="#id":
 * an in-page anchor would replace the hash route (ADR-003).
 */
export function SectionToc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const top = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActive(top.target.id);
      },
      { rootMargin: '0px 0px -70% 0px' },
    );
    for (const item of items) {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav aria-label="Оглавление" className="toc">
      <ul>
        {items.map((item) => (
          <li key={item.id} className={item.level === 3 ? 'toc__sub' : undefined}>
            <button
              type="button"
              aria-current={active === item.id ? 'location' : undefined}
              onClick={() => document.getElementById(item.id)?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })}
            >
              {item.title}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
