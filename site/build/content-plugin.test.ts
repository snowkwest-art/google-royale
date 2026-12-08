import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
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

describe('compileAll on the real content', () => {
  const { index, cards, theory } = compileAll(CONTENT);

  it('builds the index, 17 cards and 7 theory docs', () => {
    expect(index.problems).toHaveLength(85);
    expect(cards.size).toBe(17);
    expect(theory.size).toBe(7);
    expect(index.theoryIds).toContain('hash-map');
  });

  it('drops the audit table from the roadmap', () => {
    expect('audit' in index.roadmap).toBe(false);
    expect(index.roadmap.weeks).toHaveLength(17);
  });
});

describe('compileAll content checks', () => {
  it('fails when card frontmatter disagrees with roadmap.json', () => {
    const dir = fixture((d) =>
      editFile(d, 'problems/w01-01-pair-with-target-sum/problem.md', (t) => t.replace('date: "2027-01-04"', 'date: "2027-01-05"')),
    );
    expect(() => compileAll(dir)).toThrow(/w01-01: date is "2027-01-05"/);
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
