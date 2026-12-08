// Layout of the pattern map (FR-004): one row per week, at most two nodes per row.
// Rows instead of week columns: at 1280 px the main area is ~950 px, and 11 columns leave < 90 px per node.
import type { PatternNode } from '../content/types';

export const LAYOUT = { pad: 16, labelW: 48, colW: 330, nodeW: 310, nodeH: 40, rowH: 64 } as const;

export interface LayoutNode { id: string; title: string; kind: PatternNode['kind']; week: string; x: number; y: number }
export interface LayoutEdge { from: string; to: string } // prerequisite -> dependent
export interface PatternLayout { nodes: LayoutNode[]; edges: LayoutEdge[]; rows: { week: string; y: number }[]; width: number; height: number }

export function layoutPatterns(patterns: PatternNode[]): PatternLayout {
  const weeks = [...new Set(patterns.map((p) => p.week))].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  const { pad, labelW, colW, nodeW, nodeH, rowH } = LAYOUT;
  const nodes = patterns.map((p): LayoutNode => {
    const row = weeks.indexOf(p.week);
    const col = patterns.filter((q) => q.week === p.week).indexOf(p);
    return { id: p.id, title: p.title, kind: p.kind, week: p.week, x: pad + labelW + col * colW, y: pad + row * rowH };
  });
  const edges = patterns.flatMap((p) => p.prerequisites.map((from) => ({ from, to: p.id })));
  const maxCols = Math.max(...weeks.map((w) => patterns.filter((p) => p.week === w).length));
  return {
    nodes,
    edges,
    rows: weeks.map((week, i) => ({ week, y: pad + i * rowH })),
    width: pad * 2 + labelW + (maxCols - 1) * colW + nodeW,
    height: pad * 2 + (weeks.length - 1) * rowH + nodeH,
  };
}

/** The node, its direct prerequisites and the nodes it directly unlocks. */
export function related(id: string, edges: LayoutEdge[]): Set<string> {
  const out = new Set([id]);
  for (const e of edges) {
    if (e.to === id) out.add(e.from);
    if (e.from === id) out.add(e.to);
  }
  return out;
}

/** SVG path for an edge: side to side within a row, otherwise bottom of the prerequisite to top of the dependent. */
export function edgePath(from: LayoutNode, to: LayoutNode): string {
  const { nodeW, nodeH } = LAYOUT;
  if (from.y === to.y) {
    const y = from.y + nodeH / 2;
    const [a, b] = from.x < to.x ? [from.x + nodeW, to.x] : [from.x, to.x + nodeW];
    return `M${a},${y} L${b},${y}`;
  }
  const x1 = from.x + nodeW / 2;
  const y1 = from.y + nodeH;
  const x2 = to.x + nodeW / 2;
  const y2 = to.y;
  const mid = (y1 + y2) / 2;
  return `M${x1},${y1} C${x1},${mid} ${x2},${mid} ${x2},${y2}`;
}
