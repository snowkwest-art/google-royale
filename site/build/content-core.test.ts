import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildIndex, compileBaseDoc, compileCard, compileMarkdown, compileTheory, crossCheck,
  extractDetails, normalizeEol, rewriteHref,
} from './content-core';
import type { CardFrontmatter, SiteRoadmap } from '../src/content/types';

const CONTENT = path.resolve(__dirname, '../../content');
const read = (...p: string[]) => readFileSync(path.join(CONTENT, ...p), 'utf8');
const CARD = 'problems/w01-01-pair-with-target-sum';
const LADDER = 'ladder/hash-map-l1-1-first-unique-character-in-a-string';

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
    ['../booklets/ladder-hash-map.md', '#/problems?scope=ladder&pattern=hash-map'],
    // TASK-007: a conspectus links to other topics, SD cards and «База»
    ['./sd-client-cache.md', '#/sd/topics/sd-client-cache'],
    ['../cards/w00-d1-modal-dialog/design.md', '#/sd/w00-d1'],
    ['../cards/ex-11-offline-first-sync/design.md', '#/sd/ex-11'],
    ['../../base/internet.md', '#/base/internet'],
    ['../../theory/two-pointers.md', '#/patterns/two-pointers'],
    // a card links to a topic; «База» links into system design
    ['../../theory/sd-radio.md', '#/sd/topics/sd-radio'],
    ['../system-design/theory/sd-radio.md', '#/sd/topics/sd-radio'],
    ['../system-design/cards/w00-d1-modal-dialog/design.md', '#/sd/w00-d1'],
  ])('%s -> %s', (href, expected) => {
    expect(rewriteHref(href)).toBe(expected);
  });

  it.each(['#section', './other.md', '../booklets/W01.md', '../cards/w99-d1-x/design.md', './sd-x.txt'])('rejects %s', (href) => {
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
      ['commonMistakes', 'complexity', 'constraints', 'examples', 'solution', 'statement', 'whyItWorks'],
    );
    expect(card.checklist).toContain('<li>');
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

  it('compiles a card without a starter file', () => {
    const bare = compileCard(read(CARD, 'problem.md'), null);
    expect(bare.starter).toBeNull();
    expect(bare.starterHtml).toBeNull();
    expect(bare.html).toEqual(card.html);
  });
});

describe('compileCard for a ladder step', () => {
  const step = compileCard(read(LADDER, 'problem.md'), null, 'ladder');

  it('has hints and a solution but no follow-ups or re-solve checklist', () => {
    expect(step.frontmatter).toMatchObject({ id: 'hash-map-l1-1', level: 1, optional: true });
    expect(step.hints).toHaveLength(3);
    expect(step.followUps).toEqual([]);
    expect(step.checklist).toBeNull();
    expect(step.html.solution).toContain('<pre>');
  });

  it('expects the ladder sections, not the plan ones', () => {
    expect(() => compileCard(read(LADDER, 'problem.md'), null)).toThrow(/sections must be/);
    expect(() => compileCard(read(CARD, 'problem.md'), null, 'ladder')).toThrow(/sections must be/);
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

describe('compileBaseDoc', () => {
  const doc = (fm: string, body = '# T\n\n## Part\n\ntext\n') => `---\n${fm}\n---\n${body}`;

  it('compiles a real topic: no H1, a toc, external links open in a new tab', () => {
    const topic = compileBaseDoc(read('base/internet.md'));
    expect(topic.frontmatter).toMatchObject({ id: 'internet', order: 1 });
    expect(topic.html).not.toContain('<h1');
    expect(topic.toc.some((h) => h.title === '4. Найти адрес: DNS' && h.level === 2)).toBe(true);
    expect(topic.html).toContain('target="_blank"');
  });

  it('rejects a bad frontmatter with every issue named', () => {
    expect(() => compileBaseDoc(doc('id: Bad_Id\ntitle: T'))).toThrow(
      'base Bad_Id: id must be kebab-case, summary missing, order must be an integer',
    );
  });

  it('rejects a link the site cannot route', () => {
    expect(() => compileBaseDoc(doc('id: t\ntitle: T\nsummary: S\norder: 1', '# T\n\n[x](#anchor)\n'))).toThrow(
      'base t: unsupported link: #anchor',
    );
  });
});

describe('buildIndex and crossCheck', () => {
  const roadmap = JSON.parse(read('roadmap.json')) as SiteRoadmap;
  const card = compileCard(read(CARD, 'problem.md'), read(CARD, 'starter.js'));
  const step = compileCard(read(LADDER, 'problem.md'), null, 'ladder');
  const index = buildIndex(roadmap, new Map<string, CardFrontmatter>([
    [card.frontmatter.id, card.frontmatter],
    [step.frontmatter.id, step.frontmatter],
  ]));

  it('lists 62 plan, 23 pool and every ladder step of roadmap.json', () => {
    // The ladder grows with every TASK-004 package: count it from the roadmap, not as a literal.
    const steps = roadmap.ladders.flatMap((l) => l.levels.flatMap((lv) => lv.problems));
    expect(steps.length).toBeGreaterThanOrEqual(91);
    expect(index.filter((p) => p.kind === 'plan')).toHaveLength(62);
    expect(index.filter((p) => p.kind === 'pool')).toHaveLength(23);
    expect(index.filter((p) => p.kind === 'ladder')).toHaveLength(steps.length);
  });

  it('puts ladder steps outside the calendar, with their pattern, level and timer', () => {
    expect(index.find((p) => p.id === 'hash-map-l1-1')).toMatchObject({
      kind: 'ladder', title: 'First Lonely Letter', hasCard: true, patterns: ['hash-map'], level: 1, order: 1,
      week: null, phase: null, date: null, format: null, timer_minutes: 20,
    });
    expect(index.find((p) => p.id === 'big-o-l0-1')?.source).toEqual(
      { site: 'Original', title: 'Min, Max and Sum', url: null, difficulty: 'easy' },
    );
  });

  it('checks a ladder card against its roadmap entry', () => {
    expect(crossCheck(step.frontmatter, index)).toEqual([]);
    expect(crossCheck({ ...step.frontmatter, level: 2 }, index)).toEqual(['hash-map-l1-1: level is 2, roadmap.json says 1']);
  });

  it('takes the title from the card and marks hasCard', () => {
    const item = index.find((p) => p.id === 'w01-01')!;
    expect(item).toMatchObject({ title: 'Pair With Target Sum', hasCard: true, hasTests: false, week: 'W1', phase: 1, format: 'solo' });
    expect(index.find((p) => p.id === 'w05-01')).toMatchObject({ title: null, hasCard: false });
  });

  it('sets hasTests from the ids passed in', () => {
    const withTests = buildIndex(roadmap, new Map<string, CardFrontmatter>([[card.frontmatter.id, card.frontmatter]]), new Set(['w01-01']));
    expect(withTests.find((p) => p.id === 'w01-01')?.hasTests).toBe(true);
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
