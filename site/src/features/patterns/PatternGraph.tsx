import { useState } from 'react';
import { useNavigate } from 'react-router';
import { LAYOUT, edgePath, related, type PatternLayout } from '../../domain/patternLayout';

const truncate = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** FR-004: SVG map. Hover or focus highlights direct prerequisites and what the node unlocks. */
export function PatternGraph({ layout, hasTheory }: { layout: PatternLayout; hasTheory: (id: string) => boolean }) {
  const [hover, setHover] = useState<string | null>(null);
  const navigate = useNavigate();
  const lit = hover ? related(hover, layout.edges) : null;
  const byId = new Map(layout.nodes.map((n) => [n.id, n]));

  return (
    <svg
      className="graph"
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      width={layout.width}
      role="group"
      aria-label={`Карта паттернов: ${layout.nodes.length} узлов`}
    >
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" />
        </marker>
      </defs>
      {layout.rows.map((r) => (
        <text key={r.week} className="graph__week" x={LAYOUT.pad} y={r.y + LAYOUT.nodeH / 2} dominantBaseline="middle">
          {r.week}
        </text>
      ))}
      {layout.edges.map((e) => {
        const from = byId.get(e.from)!;
        const to = byId.get(e.to)!;
        const on = hover !== null && (e.from === hover || e.to === hover);
        const faint = !on && (hover !== null || from.kind === 'foundation');
        return (
          <path
            key={`${e.from}->${e.to}`}
            d={edgePath(from, to)}
            className={`graph__edge${on ? ' is-on' : ''}${faint ? ' is-faint' : ''}`}
            markerEnd="url(#arrow)"
          />
        );
      })}
      {layout.nodes.map((n) => {
        const ready = n.kind === 'foundation' || hasTheory(n.id);
        const dim = lit !== null && !lit.has(n.id);
        return (
          <g
            key={n.id}
            className={`graph__node${dim ? ' is-dim' : ''}${n.kind === 'foundation' ? ' is-foundation' : ''}`}
            transform={`translate(${n.x},${n.y})`}
            role="link"
            tabIndex={0}
            aria-label={ready ? n.title : `${n.title} (конспект готовится)`}
            onMouseEnter={() => setHover(n.id)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(n.id)}
            onBlur={() => setHover(null)}
            onClick={() => navigate(`/patterns/${n.id}`)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') navigate(`/patterns/${n.id}`);
            }}
          >
            <title>{n.title}</title>
            <rect width={LAYOUT.nodeW} height={LAYOUT.nodeH} rx={8} className={ready ? undefined : 'is-dashed'} />
            <text x={12} y={LAYOUT.nodeH / 2} dominantBaseline="middle">{truncate(n.title, 42)}</text>
          </g>
        );
      })}
    </svg>
  );
}
