import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildIndex, compileCard, compileMarkdown, compileTheory, crossCheck,
  extractDetails, normalizeEol, rewriteHref,
} from './content-core';
import type { SiteRoadmap } from '../src/content/types';

const CONTENT = path.resolve(__dirname, '../../content');
const read = (...p: string[]) => readFileSync(path.join(CONTENT, ...p), 'utf8');
const CARD = 'problems/w01-01-pair-with-target-sum';

describe('normalizeEol', () => {
  it('turns CRLF and lone CR into LF', () => {
    expect(normalizeEol('a\r\nb\rc\n')).toBe('a\nb\nc\n');
  });
});

describe('extractDetails', () => {
  it('returns summary and body of each block', () => {
    const md = '<details>\n<summary>Hint 1</summary>\n\nBody **one**\n\n</details>\n\n<details><summary>Hint 2</summary>Two</details>';
    expect(extractDetails(md)).toEqual([
      { summary: 'Hint 1', body: 'Body **one**' },
      { summary: 'Hint 2', body: 'Two' },
    ]);
  });

  it('rejects text outside the blocks', () => {
    expect(() => extractDetails('stray text\n<details><summary>x</summary>y</details>')).toThrow(/outside <details>/);
  });
});

describe('rewriteHref', () => {
  it.each([
    ['../problems/w01-01-pair-with-target-sum/problem.md', '#/problems/w01-01'],
    ['../../problems/pool-07-some-title/problem.md', '#/problems/pool-07'],
    ['../theory/hash-map.md', '#/patterns/hash-map'],
    ['https://leetcode.com/problems/two-sum/', 'https://leetcode.com/problems/two-sum/'],
  ])('%s -> %s', (href, expected) => {
    expect(rewriteHref(href)).toBe(expected);
  });

  it.each(['#section', './other.md', '../booklets/W01.md'])('rejects %s', (href) => {
    expect(rewriteHref(href)).toBeNull();
  });
});

describe('compileMarkdown', () => {
  it('strips scripts, highlights code and opens external links in a new tab', () => {
    const { html } = compileMarkdown('<script>alert(1)</script>\n\n```js\nconst x = 1;\n```\n\n[LC](https://leetcode.com)');
    expect(html).not.toContain('<script');
    expect(html).toContain('class="hljs language-js"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('collects internal links and h2/h3 headings with sec- ids when slug is on', () => {
    const r = compileMarkdown('## Шаблоны кода\n\n### Один\n\n[a](../problems/w01-01-x/problem.md)', { slug: true });
    expect(r.links).toEqual(['#/problems/w01-01']);
    expect(r.headings).toEqual([
      { id: 'sec-шаблоны-кода', title: 'Шаблоны кода', level: 2 },
      { id: 'sec-один', title: 'Один', level: 3 },
    ]);
  });

  it('throws on an in-page anchor', () => {
    expect(() => compileMarkdown('[x](#top)')).toThrow(/unsupported link: #top/);
  });
});

describe('compileCard', () => {
  const card = compileCard(read(CARD, 'problem.md'), read(CARD, 'starter.js'));

  it('splits hints and follow-ups out of the HTML', () => {
    expect(card.frontmatter.id).toBe('w01-01');
    expect(card.hints).toHaveLength(3);
    expect(card.hints[0].label).toBe('Подсказка 1 · направление');
    expect(card.followUps.length).toBeGreaterThanOrEqual(2);
    expect(Object.values(card.html).join('')).not.toContain('<details');
  });

  it('keeps every regular section and highlights the starter', () => {
    expect(Object.keys(card.html).sort()).toEqual(
      ['checklist', 'commonMistakes', 'complexity', 'constraints', 'examples', 'solution', 'statement', 'whyItWorks'],
    );
    expect(card.starter).toContain('export function pairWithTargetSum');
    expect(card.starterHtml).toContain('hljs');
  });

  it('parses a CRLF file exactly like an LF file', () => {
    const crlf = compileCard(read(CARD, 'problem.md').replace(/\n/g, '\r\n'), read(CARD, 'starter.js'));
    expect(crlf).toEqual(card);
  });

  it('rejects sections out of order', () => {
    const text = read(CARD, 'problem.md').replace('## Examples', '## Exemples');
    expect(() => compileCard(text, '')).toThrow(/sections must be/);
  });
});

describe('compileTheory', () => {
  it('drops the H1, builds a toc and rewrites problem links', () => {
    const doc = compileTheory(read('theory/hash-map.md'));
    expect(doc.frontmatter.id).toBe('hash-map');
    expect(doc.html).not.toContain('<h1');
    expect(doc.toc[0]).toEqual({ id: 'sec-как-узнать-по-условию', title: 'Как узнать по условию', level: 2 });
    expect(doc.links).toContain('#/problems/w01-01');
  });
});

describe('buildIndex and crossCheck', () => {
  const roadmap = JSON.parse(read('roadmap.json')) as SiteRoadmap;
  const card = compileCard(read(CARD, 'problem.md'), read(CARD, 'starter.js'));
  const index = buildIndex(roadmap, new Map([[card.frontmatter.id, card.frontmatter]]));

  it('lists 62 plan and 23 pool problems', () => {
    expect(index.filter((p) => p.kind === 'plan')).toHaveLength(62);
    expect(index.filter((p) => p.kind === 'pool')).toHaveLength(23);
  });

  it('takes the title from the card and marks hasCard', () => {
    const item = index.find((p) => p.id === 'w01-01')!;
    expect(item).toMatchObject({ title: 'Pair With Target Sum', hasCard: true, week: 'W1', phase: 1, format: 'solo' });
    expect(index.find((p) => p.id === 'w05-01')).toMatchObject({ title: null, hasCard: false });
  });

  it('accepts a matching card and reports a wrong date', () => {
    expect(crossCheck(card.frontmatter, index)).toEqual([]);
    expect(crossCheck({ ...card.frontmatter, date: '2027-01-05' }, index)).toEqual([
      'w01-01: date is "2027-01-05", roadmap.json says "2027-01-04"',
    ]);
  });

  it('reports a card that is not in the roadmap', () => {
    expect(crossCheck({ ...card.frontmatter, id: 'w99-01' }, index)).toEqual(['w99-01: not in roadmap.json']);
  });
});
