import { describe, expect, it } from 'vitest';
import roadmapJson from '../../../content/roadmap.json';
import type { SiteRoadmap } from '../content/types';
import { LAYOUT, edgePath, layoutPatterns, related } from './patternLayout';

const { patterns } = roadmapJson as unknown as SiteRoadmap;
const layout = layoutPatterns(patterns);

describe('layoutPatterns', () => {
  it('places every pattern once, without overlaps', () => {
    expect(layout.nodes).toHaveLength(17);
    const spots = new Set(layout.nodes.map((n) => `${n.x},${n.y}`));
    expect(spots.size).toBe(17);
  });

  it('draws one edge per prerequisite', () => {
    const expected = patterns.reduce((n, p) => n + p.prerequisites.length, 0);
    expect(layout.edges).toHaveLength(expected);
    expect(layout.edges).toContainEqual({ from: 'two-pointers', to: 'sliding-window' });
  });

  it('puts weeks in numeric order, W10 last', () => {
    expect(layout.rows.map((r) => r.week)).toEqual(['W0', 'W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10']);
  });

  it('fits the 1280 px desktop main area (~950 px)', () => {
    expect(layout.width).toBeLessThanOrEqual(950);
  });
});

describe('related', () => {
  it('returns direct prerequisites and dependents', () => {
    expect([...related('heap', layout.edges)].sort()).toEqual(['graph', 'heap', 'tree']);
  });
});

describe('edgePath', () => {
  it('connects sides within a row and bottom-to-top across rows', () => {
    const [bigO, matrix] = layout.nodes;
    expect(edgePath(bigO, matrix)).toBe(`M${bigO.x + LAYOUT.nodeW},${bigO.y + LAYOUT.nodeH / 2} L${matrix.x},${matrix.y + LAYOUT.nodeH / 2}`);
    const hash = layout.nodes.find((n) => n.id === 'hash-map')!;
    expect(edgePath(bigO, hash)).toMatch(/^M\d+,\d+ C/);
  });
});
