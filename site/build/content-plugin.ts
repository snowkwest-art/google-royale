// Vite plugin: compiles content/ at build time (ADR-002).
//   virtual:content-index         -> ContentIndex  (initial chunk)
//   <card dir>/problem.md?card    -> ProblemCard   (one lazy chunk per card)
//   theory/<id>.md?theory         -> TheoryDoc     (one lazy chunk per doc)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import type { Plugin, ViteDevServer } from 'vite';
import { buildIndex, compileCard, compileTheory, crossCheck, normalizeEol } from './content-core.ts';
import type { ContentIndex, ProblemCard, ProblemFrontmatter, Roadmap, TheoryDoc } from '../src/content/types';

const VIRTUAL_INDEX = 'virtual:content-index';
const RESOLVED_INDEX = '\0' + VIRTUAL_INDEX;

export interface CompiledContent {
  index: ContentIndex;
  cards: Map<string, ProblemCard>; // key: absolute posix path of problem.md
  theory: Map<string, TheoryDoc>;  // key: absolute posix path of theory/<id>.md
}

const posix = (p: string) => p.split(path.sep).join('/');

/** Compile everything and run every content check. Throws one error listing all problems. */
export function compileAll(contentDir: string): CompiledContent {
  const read = (...p: string[]) => normalizeEol(readFileSync(path.join(contentDir, ...p), 'utf8'));
  const { audit: _audit, ...roadmap } = JSON.parse(read('roadmap.json')) as Roadmap;
  const errors: string[] = [];

  const cards = new Map<string, ProblemCard>();
  const frontmatters = new Map<string, ProblemFrontmatter>();
  for (const dir of readdirSync(path.join(contentDir, 'problems')).sort()) {
    const file = path.join(contentDir, 'problems', dir, 'problem.md');
    if (!existsSync(file)) continue;
    try {
      const card = compileCard(read('problems', dir, 'problem.md'), read('problems', dir, 'starter.js'));
      if (!dir.startsWith(`${card.frontmatter.id}-`)) errors.push(`${dir}: folder must start with id ${card.frontmatter.id}`);
      cards.set(posix(file), card);
      frontmatters.set(card.frontmatter.id, card.frontmatter);
    } catch (e) {
      errors.push((e as Error).message);
    }
  }

  const problems = buildIndex(roadmap, frontmatters);
  for (const fm of frontmatters.values()) errors.push(...crossCheck(fm, problems));

  const theory = new Map<string, TheoryDoc>();
  for (const f of readdirSync(path.join(contentDir, 'theory')).filter((x) => x.endsWith('.md')).sort()) {
    try {
      const doc = compileTheory(read('theory', f));
      if (`${doc.frontmatter.id}.md` !== f) errors.push(`theory/${f}: frontmatter id is ${doc.frontmatter.id}`);
      if (!roadmap.patterns.some((p) => p.id === doc.frontmatter.id)) errors.push(`theory/${f}: unknown pattern`);
      theory.set(posix(path.join(contentDir, 'theory', f)), doc);
    } catch (e) {
      errors.push((e as Error).message);
    }
  }

  // Every internal link must point at something that exists.
  const problemIds = new Set(problems.map((p) => p.id));
  const patternIds = new Set<string>(roadmap.patterns.map((p) => p.id));
  for (const doc of [...cards.values(), ...theory.values()]) {
    for (const link of doc.links) {
      const [, kind, id] = link.match(/^#\/(problems|patterns)\/(.+)$/) ?? [];
      const ok = kind === 'problems' ? problemIds.has(id) : patternIds.has(id);
      if (!ok) errors.push(`${doc.frontmatter.id}: broken link ${link}`);
    }
  }

  if (errors.length) throw new Error(`content check failed:\n  - ${errors.join('\n  - ')}`);
  const theoryIds = [...theory.values()].map((t) => t.frontmatter.id);
  return { index: { roadmap, problems, theoryIds }, cards, theory };
}

export function contentPlugin({ contentDir }: { contentDir: string }): Plugin {
  let compiled: CompiledContent | null = null;
  const get = () => (compiled ??= compileAll(contentDir));
  return {
    name: 'gprep-content',
    enforce: 'pre',
    resolveId(id) {
      if (id === VIRTUAL_INDEX) return RESOLVED_INDEX;
    },
    load(id) {
      if (id === RESOLVED_INDEX) return `export default ${JSON.stringify(get().index)};`;
      const [file, query] = id.split('?');
      if (query === 'card') {
        const card = get().cards.get(posix(file));
        if (!card) throw new Error(`no compiled card for ${file}`);
        return `export default ${JSON.stringify(card)};`;
      }
      if (query === 'theory') {
        const doc = get().theory.get(posix(file));
        if (!doc) throw new Error(`no compiled theory for ${file}`);
        return `export default ${JSON.stringify(doc)};`;
      }
    },
    buildStart() {
      compiled = null;
      get(); // fail fast on any content error
    },
    configureServer(server: ViteDevServer) {
      server.watcher.add(contentDir);
      // 'all', not just 'change': a new card (add) or a removed one (unlink) must be recompiled too.
      server.watcher.on('all', (_event, file) => {
        if (!posix(file).startsWith(posix(contentDir))) return;
        compiled = null;
        server.moduleGraph.invalidateAll();
        server.ws.send({ type: 'full-reload' });
      });
    },
  };
}
