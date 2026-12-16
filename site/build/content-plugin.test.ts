import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import type { ViteDevServer } from 'vite';
import { describe, expect, it, vi } from 'vitest';
import { compileAll, contentPlugin } from './content-plugin';

const CONTENT = path.resolve(__dirname, '../../content');

/** Copy content/ to a temp dir so a test can break one file. */
function fixture(edit: (dir: string) => void): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'gprep-content-'));
  cpSync(CONTENT, dir, { recursive: true });
  edit(dir);
  return dir;
}

function editFile(dir: string, rel: string, fn: (text: string) => string) {
  const file = path.join(dir, rel);
  writeFileSync(file, fn(readFileSync(file, 'utf8')));
}

describe('compileAll: «База»', () => {
  const { base } = compileAll(CONTENT); // once for the block: a full compile takes seconds

  it('lists every topic of content/base in order, each with its own chunk', () => {
    const files = readdirSync(path.join(CONTENT, 'base')).filter((f) => f.endsWith('.md'));
    expect(base.index.map((i) => i.id)).toEqual(['internet', 'unit-testing']);
    expect(base.docs.size).toBe(files.length);
    expect(base.index[0]).toEqual({ id: 'internet', title: 'Как работает интернет', summary: expect.any(String) });
  });

  it('fails on a file name that differs from the id and on a taken order', () => {
    const dir = fixture((d) => {
      editFile(d, 'base/unit-testing.md', (t) => t.replace('order: 2', 'order: 1'));
      writeFileSync(path.join(d, 'base', 'misnamed.md'), '---\nid: other\ntitle: T\nsummary: S\norder: 9\n---\n# T\n');
    });
    try {
      expect(() => compileAll(dir)).toThrow(/base\/misnamed\.md: frontmatter id is other[\s\S]*base\/unit-testing\.md: order 1 is taken by internet/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('is empty without content/base', () => {
    // SD conspectuses link into «База»: without it they would be broken links, so they go too.
    const dir = fixture((d) => {
      rmSync(path.join(d, 'base'), { recursive: true });
      rmSync(path.join(d, 'system-design', 'theory'), { recursive: true });
    });
    try {
      expect(compileAll(dir).base).toEqual({ index: [], docs: new Map() });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('compileAll on the real content', () => {
  const { index, cards, theory } = compileAll(CONTENT);

  it('builds the index, every plan card, a card for every ladder step and every conspectus', () => {
    // Content grows with every TASK-004 package: count it from the roadmap and the folders, not as literals.
    const ladder = index.roadmap.ladders.flatMap((l) => l.levels.flatMap((lv) => lv.problems)).length;
    const planCards = readdirSync(path.join(CONTENT, 'problems')).length;
    const conspectuses = readdirSync(path.join(CONTENT, 'theory')).filter((f) => f.endsWith('.md')).length;
    expect(ladder).toBeGreaterThanOrEqual(91);
    expect(planCards).toBeGreaterThanOrEqual(22);
    expect(conspectuses).toBeGreaterThanOrEqual(9);
    expect(index.problems).toHaveLength(85 + ladder);
    expect(cards.size).toBe(planCards + ladder);
    expect(theory.size).toBe(conspectuses);
    expect(index.theoryIds).toContain('hash-map');
  });

  it('rewrites the conspectus link to the ladder booklet into a filtered problem list', () => {
    const doc = [...theory.values()].find((t) => t.frontmatter.id === 'hash-map')!;
    expect(doc.links).toContain('#/problems?scope=ladder&pattern=hash-map');
  });

  it('marks hasTests exactly for the cards that ship tests.json', () => {
    const withTests = ['problems', 'ladder'].flatMap((folder) =>
      readdirSync(path.join(CONTENT, folder)).filter((d) => existsSync(path.join(CONTENT, folder, d, 'tests.json'))),
    );
    expect(index.problems.filter((p) => p.hasTests)).toHaveLength(withTests.length);
    expect(withTests.length).toBeGreaterThanOrEqual(132);
    expect(index.problems.find((p) => p.id === 'w01-01')?.hasTests).toBe(true);
    expect(index.problems.find((p) => p.id === 'w06-01')?.hasTests).toBe(false); // no card at all (W6 cards come later, TASK-004)
  });

  it('drops the audit table from the roadmap', () => {
    expect('audit' in index.roadmap).toBe(false);
    expect(index.roadmap.weeks).toHaveLength(17);
  });
});

// Each case copies content/ and compiles all ~100 cards: a few seconds apiece.
describe('compileAll content checks', { timeout: 30_000 }, () => {
  it('fails when card frontmatter disagrees with roadmap.json', () => {
    const dir = fixture((d) =>
      editFile(d, 'problems/w01-01-pair-with-target-sum/problem.md', (t) => t.replace('date: "2027-01-04"', 'date: "2027-01-05"')),
    );
    expect(() => compileAll(dir)).toThrow(/w01-01: date is "2027-01-05"/);
  });

  it('compiles a card without starter.js and tests.json', () => {
    const dir = fixture((d) => {
      rmSync(path.join(d, 'problems/w01-01-pair-with-target-sum/starter.js'));
      rmSync(path.join(d, 'problems/w01-01-pair-with-target-sum/tests.json'));
    });
    const card = [...compileAll(dir).cards.values()].find((c) => c.frontmatter.id === 'w01-01')!;
    expect(card.starter).toBeNull();
  });

  it.each(['starter.js', 'solution.js'])('fails when a card has tests.json but no %s', (file) => {
    const dir = fixture((d) => rmSync(path.join(d, 'problems/w01-01-pair-with-target-sum', file)));
    expect(() => compileAll(dir)).toThrow(/w01-01-pair-with-target-sum: tests\.json requires starter\.js and solution\.js/);
  });

  it('fails when tests.json disagrees with the frontmatter', () => {
    const dir = fixture((d) =>
      editFile(d, 'problems/w01-01-pair-with-target-sum/tests.json', (t) => t.replace('"function": "pairWithTargetSum"', '"function": "other"')),
    );
    expect(() => compileAll(dir)).toThrow(/w01-01: tests\.json function is "other", card says "pairWithTargetSum"/);
  });

  it('fails when a ladder card disagrees with roadmap.json', () => {
    const dir = fixture((d) =>
      editFile(d, 'ladder/hash-map-l1-1-first-unique-character-in-a-string/problem.md', (t) => t.replace('level: 1', 'level: 2')),
    );
    expect(() => compileAll(dir)).toThrow(/hash-map-l1-1: level is 2/);
  });

  it('fails on a ladder link to a pattern without a ladder', () => {
    const dir = fixture((d) => editFile(d, 'theory/hash-map.md', (t) => `${t}\n[more](../booklets/ladder-dp.md)\n`));
    expect(() => compileAll(dir)).toThrow(/hash-map: broken link #\/problems\?scope=ladder&pattern=dp/);
  });

  it('fails on a link to a problem that does not exist', () => {
    const dir = fixture((d) =>
      editFile(d, 'theory/hash-map.md', (t) => `${t}\n[gone](../problems/w99-01-missing/problem.md)\n`),
    );
    expect(() => compileAll(dir)).toThrow(/hash-map: broken link #\/problems\/w99-01/);
  });

  it('lists every problem at once', () => {
    const dir = fixture((d) => {
      editFile(d, 'problems/w01-01-pair-with-target-sum/problem.md', (t) => t.replace('format: solo', 'format: group'));
      editFile(d, 'theory/stack.md', (t) => `${t}\n[top](#top)\n`);
    });
    expect(() => compileAll(dir)).toThrow(/format is "group"[\s\S]*unsupported link: #top/);
  });
});

describe('contentPlugin in dev', () => {
  function devServer() {
    const watcher = Object.assign(new EventEmitter(), { add: vi.fn() });
    const server = { watcher, moduleGraph: { invalidateAll: vi.fn() }, ws: { send: vi.fn() } };
    const plugin = contentPlugin({ contentDir: CONTENT });
    (plugin.configureServer as (s: ViteDevServer) => void)(server as unknown as ViteDevServer);
    return server;
  }

  it.each(['change', 'add', 'unlink'])('recompiles and reloads when a content file gets "%s"', (event) => {
    const server = devServer();
    server.watcher.emit('all', event, path.join(CONTENT, 'problems', 'w05-01-new', 'problem.md'));
    expect(server.moduleGraph.invalidateAll).toHaveBeenCalledOnce();
    expect(server.ws.send).toHaveBeenCalledWith({ type: 'full-reload' });
  });

  it('ignores files outside content/', () => {
    const server = devServer();
    server.watcher.emit('all', 'add', path.join(CONTENT, '..', 'site', 'src', 'x.ts'));
    expect(server.ws.send).not.toHaveBeenCalled();
  });
});
