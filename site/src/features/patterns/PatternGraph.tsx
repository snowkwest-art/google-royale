import { useState } from 'react';
import { useHref, useLinkClickHandler } from 'react-router';
import { LAYOUT, edgePath, related, type LayoutNode, type PatternLayout } from '../../domain/patternLayout';

const truncate = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Per node: plan problems with an attempt, and per ladder level 'none' | 'part' | 'all' (TASK-002, F-01). */
export interface NodeProgress { done: number; total: number; ladder: ('none' | 'part' | 'all')[] }

/**
 * A real SVG link: Ctrl/middle click and "open in new tab" work, Enter activates it natively.
 * useLinkClickHandler routes a plain click through the router and leaves modified clicks to the browser.
 */
function GraphNode({ node, ready, dim, onHover, progress }: {
  node: LayoutNode; ready: boolean; dim: boolean; onHover: (id: string | null) => void; progress: NodeProgress;
}) {
  const barW = LAYOUT.nodeW - 24;
  const pipsW = progress.ladder.length * 9;
  const to = `/patterns/${node.id}`;
  const href = useHref(to);
  const onClick = useLinkClickHandler(to); // HTMLAnchorElement typing: JSX types <a> as HTML even inside <svg>
  return (
    <a
      href={href}
      onClick={onClick}
      className={`graph__node${dim ? ' is-dim' : ''}${node.kind === 'foundation' ? ' is-foundation' : ''}`}
      aria-label={ready ? node.title : `${node.title} (конспект готовится)`}
      onMouseEnter={() => onHover(node.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(node.id)}
      onBlur={() => onHover(null)}
    >
      <g transform={`translate(${node.x},${node.y})`}>
        <title>{node.title}</title>
        <rect width={LAYOUT.nodeW} height={LAYOUT.nodeH} rx={4} className={`graph__box${ready ? '' : ' is-dashed'}`} />
        <text x={12} y={LAYOUT.nodeH / 2 - 2} dominantBaseline="middle">{truncate(node.title, pipsW ? 36 : 42)}</text>
        {progress.ladder.map((l, i) => (
          <rect
            key={i}
            x={LAYOUT.nodeW - 12 - pipsW + i * 9}
            y={LAYOUT.nodeH / 2 - 5}
            width={6}
            height={6}
            rx={1}
            className={`graph__pip is-${l}`}
          />
        ))}
        {progress.total > 0 && (
          <>
            <rect x={12} y={LAYOUT.nodeH - 8} width={barW} height={2} className="graph__track" />
            <rect x={12} y={LAYOUT.nodeH - 8} width={(barW * progress.done) / progress.total} height={2} className="graph__fill" />
          </>
        )}
      </g>
    </a>
  );
}

/** FR-004: SVG map. Hover or focus highlights direct prerequisites and what the node unlocks. */
export function PatternGraph({ layout, hasTheory, progressOf, currentWeek }: {
  layout: PatternLayout;
  hasTheory: (id: string) => boolean;
  progressOf: (id: string) => NodeProgress;
  currentWeek: string | null;
}) {
  const [hover, setHover] = useState<string | null>(null);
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
        <marker id="arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" />
        </marker>
      </defs>
      {layout.rows.map((r) => (
        <g key={r.week} className={`graph__row${r.week === currentWeek ? ' is-now' : ''}`}>
          {r.week === currentWeek && <rect x={0} y={r.y - 12} width={layout.width} height={LAYOUT.nodeH + 24} className="graph__now" />}
          <text className="graph__week" x={LAYOUT.pad} y={r.y + LAYOUT.nodeH / 2} dominantBaseline="middle">{r.week}</text>
        </g>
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
      {layout.nodes.map((n) => (
        <GraphNode
          key={n.id}
          node={n}
          ready={n.kind === 'foundation' || hasTheory(n.id)}
          dim={lit !== null && !lit.has(n.id)}
          onHover={setHover}
          progress={progressOf(n.id)}
        />
      ))}
    </svg>
  );
}
