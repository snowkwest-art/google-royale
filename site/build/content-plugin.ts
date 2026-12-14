// Vite plugin: compiles content/ at build time (ADR-002).
//   virtual:content-index         -> ContentIndex  (initial chunk)
//   <card dir>/problem.md?card    -> ProblemCard   (one lazy chunk per card)
//   theory/<id>.md?theory         -> TheoryDoc     (one lazy chunk per doc)
//   virtual:sd-index              -> SdIndex       (system design, TASK-006: only in the SD section's chunk)
//   <sd card dir>/design.md?sd    -> SdCard        (one lazy chunk per card, diagrams already SVG)
//   virtual:base-index            -> BaseIndexItem[] (the «База» section: only in its own chunk)
//   base/<id>.md?base             -> BaseDoc       (one lazy chunk per topic)
//   system-design/theory/<id>.md?sdtopic -> SdTopicDoc (one lazy chunk per SD topic, TASK-007)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import type { Plugin, ViteDevServer } from 'vite';
import {
  baseDiagramOwner, brokenLinks, buildIndex, buildSdIndex, checkSdExtraGroups, checkSdPlan, compileBaseDoc, compileCard, compileSdCard,
  compileSdTopic, compileTheory, crossCheck, crossCheckSd, ladderListHref, normalizeEol, type LinkTargets,
} from './content-core.ts';
import { chromiumRenderer, collectMermaid, renderDiagrams, type DiagramJob, type DiagramSet, type RenderFn } from './diagrams.ts';
import { parseProblemMd } from '../../tools/verify.mjs';
import type {
  BaseDoc, BaseIndexItem, CardFrontmatter, ContentIndex, ProblemCard, Roadmap, SdCard, SdFrontmatter, SdIndex, SdPlan, SdTopicDoc,
  TheoryDoc,
} from '../src/content/types';

const VIRTUAL_INDEX = 'virtual:content-index';
const RESOLVED_INDEX = '\0' + VIRTUAL_INDEX;
const VIRTUAL_SD = 'virtual:sd-index';
const RESOLVED_SD = '\0' + VIRTUAL_SD;
const SD_DIR = 'system-design';
const VIRTUAL_BASE = 'virtual:base-index';
const RESOLVED_BASE = '\0' + VIRTUAL_BASE;
const BASE_DIR = 'base';
/** The ?query of every per-document chunk this plugin serves. */
const CHUNK_QUERIES = new Set(['card', 'theory', 'sd', 'base', 'sdtopic']);

export interface CompiledContent {
  index: ContentIndex;
  cards: Map<string, ProblemCard>; // key: absolute posix path of problem.md
  theory: Map<string, TheoryDoc>;  // key: absolute posix path of theory/<id>.md
  // keys: absolute posix path of design.md / theory/<id>.md
  sd: { index: SdIndex; cards: Map<string, SdCard>; topics: Map<string, SdTopicDoc> };
  base: { index: BaseIndexItem[]; docs: Map<string, BaseDoc> }; // key: absolute posix path of base/<id>.md
}

const posix = (p: string) => p.split(path.sep).join('/');

/** The SD card folders, sorted; empty when content/ has no system-design/. */
function sdCardDirs(contentDir: string): string[] {
  const root = path.join(contentDir, SD_DIR, 'cards');
  return existsSync(root) ? readdirSync(root).filter((d) => existsSync(path.join(root, d, 'design.md'))).sort() : [];
}

/** The conspectus files (TASK-007), sorted; empty when there is no system-design/theory/. */
function sdTopicFiles(contentDir: string): string[] {
  const root = path.join(contentDir, SD_DIR, 'theory');
  return existsSync(root) ? readdirSync(root).filter((f) => f.endsWith('.md')).sort() : [];
}

/**
 * Every mermaid block of the SD cards and conspectuses, owned by the card or topic id.
 * A file that does not parse is skipped here: compileAll reports it.
 */
export function collectSdDiagrams(contentDir: string): DiagramJob[] {
  const topics = sdTopicFiles(contentDir).flatMap((f) => {
    try {
      const { fm, body } = parseProblemMd(readFileSync(path.join(contentDir, SD_DIR, 'theory', f), 'utf8')) as {
        fm: { id: string }; body: string;
      };
      return collectMermaid(body).map((source, i) => ({ owner: String(fm.id), n: i + 1, source }));
    } catch {
      return [];
    }
  });
  const cards = sdCardDirs(contentDir).flatMap((dir) => {
    try {
      const { fm, body } = parseProblemMd(readFileSync(path.join(contentDir, SD_DIR, 'cards', dir, 'design.md'), 'utf8')) as {
        fm: SdFrontmatter; body: string;
      };
      return collectMermaid(body).map((source, i) => ({ owner: String(fm.id), n: i + 1, source }));
    } catch {
      return [];
    }
  });
  return [...cards, ...topics];
}

/** Every mermaid block of the base topics, owned by `base-<id>`. A topic that does not parse is left to compileAll. */
export function collectBaseDiagrams(contentDir: string): DiagramJob[] {
  const root = path.join(contentDir, BASE_DIR);
  if (!existsSync(root)) return [];
  return readdirSync(root).filter((f) => f.endsWith('.md')).sort().flatMap((f) => {
    try {
      const { fm, body } = parseProblemMd(readFileSync(path.join(root, f), 'utf8')) as { fm: { id: unknown }; body: string };
      return collectMermaid(body).map((source, i) => ({ owner: baseDiagramOwner(String(fm.id)), n: i + 1, source }));
    } catch {
      return [];
    }
  });
}

/** The SD scope: plan, cards and their checks. Never touches `problems`: the scopes do not mix (§15). */
function compileSd(
  contentDir: string, roadmap: Omit<Roadmap, 'audit'>, diagrams: DiagramSet | undefined, errors: string[],
): CompiledContent['sd'] {
  const cards = new Map<string, SdCard>();
  const planFile = path.join(contentDir, SD_DIR, 'plan.json');
  if (!existsSync(planFile)) return { index: { plan: { version: 1, weeks: [], topics: [], extra: { title: '', note: '', groups: [] } }, items: [], topicDocs: {} }, cards, topics: new Map() };
  const plan = JSON.parse(readFileSync(planFile, 'utf8')) as SdPlan;
  errors.push(...checkSdPlan(plan, roadmap.weeks.map((w) => w.id)));
  if (diagrams) errors.push(...diagrams.errors);
  const fms: SdFrontmatter[] = [];
  for (const dir of sdCardDirs(contentDir)) {
    const file = path.join(contentDir, SD_DIR, 'cards', dir, 'design.md');
    try {
      const card = compileSdCard(readFileSync(file, 'utf8'), diagrams?.svgs);
      const fm = card.frontmatter;
      if (fms.some((f) => f.id === fm.id)) errors.push(`${dir}: duplicate system design id ${fm.id}`);
      errors.push(...crossCheckSd(fm, dir, { plan }));
      cards.set(posix(file), card);
      fms.push(fm);
    } catch (e) {
      errors.push(`system-design/${dir}: ${(e as Error).message}`);
    }
  }
  errors.push(...checkSdExtraGroups(plan, fms.map((f) => f.id)));

  // TASK-007: conspectuses. A plan topic without a file still has a page (a stub with the cards that use it).
  const topics = new Map<string, SdTopicDoc>();
  const topicDocs: SdIndex['topicDocs'] = {};
  for (const f of sdTopicFiles(contentDir)) {
    const file = path.join(contentDir, SD_DIR, 'theory', f);
    try {
      const doc = compileSdTopic(readFileSync(file, 'utf8'), plan, diagrams?.svgs);
      const { id, status, checked } = doc.frontmatter;
      if (`${id}.md` !== f) errors.push(`system-design/theory/${f}: frontmatter id is ${id}`);
      topics.set(posix(file), doc);
      topicDocs[id] = { status, checked };
    } catch (e) {
      errors.push(`system-design/theory/${f}: ${(e as Error).message}`);
    }
  }
  return { index: { plan, items: buildSdIndex(fms), topicDocs }, cards, topics };
}

/** The «База» topics, in `order`; empty when content/ has no base/. */
function compileBase(contentDir: string, diagrams: DiagramSet | undefined, errors: string[]): CompiledContent['base'] {
  const docs = new Map<string, BaseDoc>();
  const root = path.join(contentDir, BASE_DIR);
  if (!existsSync(root)) return { index: [], docs };
  for (const f of readdirSync(root).filter((x) => x.endsWith('.md')).sort()) {
    const file = path.join(root, f);
    try {
      const doc = compileBaseDoc(readFileSync(file, 'utf8'), diagrams?.svgs);
      const { id, order } = doc.frontmatter;
      if (`${id}.md` !== f) errors.push(`base/${f}: frontmatter id is ${id}`);
      const clash = [...docs.values()].find((d) => d.frontmatter.order === order);
      if (clash) errors.push(`base/${f}: order ${order} is taken by ${clash.frontmatter.id}`);
      docs.set(posix(file), doc);
    } catch (e) {
      errors.push((e as Error).message);
    }
  }
  const index = [...docs.values()]
    .map((d) => d.frontmatter)
    .sort((a, b) => a.order - b.order)
    .map(({ id, title, summary }) => ({ id, title, summary }));
  return { index, docs };
}

/**
 * Compile everything and run every content check. Throws one error listing all problems.
 * `diagrams` are the SVGs for the SD cards' mermaid blocks (prepareDiagrams); without them the blocks stay code.
 */
export function compileAll(contentDir: string, { diagrams }: { diagrams?: DiagramSet } = {}): CompiledContent {
  const read = (...p: string[]) => normalizeEol(readFileSync(path.join(contentDir, ...p), 'utf8'));
  const { audit: _audit, ...roadmap } = JSON.parse(read('roadmap.json')) as Roadmap;
  const errors: string[] = [];

  const cards = new Map<string, ProblemCard>();
  const frontmatters = new Map<string, CardFrontmatter>();
  const withTests = new Set<string>();
  // problems/ holds plan and pool cards; ladder/ the optional steps (no follow-ups, not re-solved).
  for (const [folder, kind] of [['problems', 'plan'], ['ladder', 'ladder']] as const) {
    const root = path.join(contentDir, folder);
    if (!existsSync(root)) continue;
    for (const dir of readdirSync(root).sort()) {
      const file = path.join(root, dir, 'problem.md');
      if (!existsSync(file)) continue;
      // Since 2026-12-09 a new card ships problem.md only; starter.js is optional.
      const starter = existsSync(path.join(root, dir, 'starter.js')) ? read(folder, dir, 'starter.js') : null;
      const hasTestsFile = existsSync(path.join(root, dir, 'tests.json'));
      try {
        const card = compileCard(read(folder, dir, 'problem.md'), starter, kind);
        if (!dir.startsWith(`${card.frontmatter.id}-`)) errors.push(`${dir}: folder must start with id ${card.frontmatter.id}`);
        cards.set(posix(file), card);
        frontmatters.set(card.frontmatter.id, card.frontmatter);
        if (hasTestsFile) {
          // TASK-005 (ADR-011): the solve mode needs the starter to show and the reference for custom cases.
          if (starter === null || !existsSync(path.join(root, dir, 'solution.js'))) {
            errors.push(`${dir}: tests.json requires starter.js and solution.js`);
          } else {
            const fm = card.frontmatter;
            const tests = JSON.parse(read(folder, dir, 'tests.json')) as { function?: string; class?: string };
            if ((tests.function ?? null) !== (('function' in fm ? fm.function : undefined) ?? null)) {
              errors.push(`${fm.id}: tests.json function is ${JSON.stringify(tests.function)}, card says ${JSON.stringify('function' in fm ? fm.function : undefined)}`);
            }
            if ((tests.class ?? null) !== (('class' in fm ? fm.class : undefined) ?? null)) {
              errors.push(`${fm.id}: tests.json class is ${JSON.stringify(tests.class)}, card says ${JSON.stringify('class' in fm ? fm.class : undefined)}`);
            }
            withTests.add(card.frontmatter.id);
          }
        }
      } catch (e) {
        errors.push((e as Error).message);
      }
    }
  }

  const problems = buildIndex(roadmap, frontmatters, withTests);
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

  const base = compileBase(contentDir, diagrams, errors);
  const sd = compileSd(contentDir, roadmap, diagrams, errors);

  // Every internal link must point at something that exists, across all scopes (TASK-007: SD cards, topics, «База»).
  const targets: LinkTargets = {
    problems: new Set(problems.map((p) => p.id)),
    patterns: new Set(roadmap.patterns.map((p) => p.id)),
    sd: new Set(sd.index.items.map((i) => i.id)),
    sdTopics: new Set(sd.index.plan.topics.map((t) => t.id)), // every plan topic has a page, with or without a conspectus
    base: new Set(base.index.map((b) => b.id)),
    extra: new Set(roadmap.ladders.map((l) => ladderListHref(l.pattern))),
  };
  const docs = [...cards.values(), ...theory.values(), ...base.docs.values(), ...sd.cards.values(), ...sd.topics.values()];
  for (const doc of docs) {
    for (const link of brokenLinks(doc.links, targets)) errors.push(`${doc.frontmatter.id}: broken link ${link}`);
  }

  if (errors.length) throw new Error(`content check failed:\n  - ${errors.join('\n  - ')}`);
  const theoryIds = [...theory.values()].map((t) => t.frontmatter.id);
  return { index: { roadmap, problems, theoryIds }, cards, theory, sd, base };
}

const DEFAULT_CACHE = path.resolve(import.meta.dirname, '../node_modules/.cache/gprep-diagrams');

/** SVGs for every SD and base-topic diagram: from the disk cache, the rest drawn in one Chromium session (ADR-013). */
export const prepareDiagrams = (contentDir: string, opts: { cacheDir: string | null; render: RenderFn }) =>
  renderDiagrams([...collectSdDiagrams(contentDir), ...collectBaseDiagrams(contentDir)], opts);

export function contentPlugin({ contentDir, render = chromiumRenderer(), cacheDir = DEFAULT_CACHE }: {
  contentDir: string;
  render?: RenderFn;          // tests pass a stub; the default drives Chromium
  cacheDir?: string | null;   // null = no disk cache
}): Plugin {
  // The dev server without Chromium shows the diagrams as code and warns; build and tests still fail.
  let devServer = false;
  // A promise: diagrams are drawn asynchronously before the (synchronous) compile.
  let compiled: Promise<CompiledContent> | null = null;
  const get = () =>
    (compiled ??= prepareDiagrams(contentDir, { cacheDir, render }).then((diagrams) => {
      if (devServer && diagrams.unavailable) {
        console.warn(`[gprep-content] ${diagrams.unavailable}: схемы system design показаны кодом`);
        return compileAll(contentDir);
      }
      return compileAll(contentDir, { diagrams });
    }));
  return {
    name: 'gprep-content',
    enforce: 'pre',
    configResolved(config) {
      devServer = config.command === 'serve' && config.mode !== 'test';
    },
    resolveId(id) {
      if (id === VIRTUAL_INDEX) return RESOLVED_INDEX;
      if (id === VIRTUAL_SD) return RESOLVED_SD;
      if (id === VIRTUAL_BASE) return RESOLVED_BASE;
    },
    async load(id) {
      if (id === RESOLVED_INDEX) return `export default ${JSON.stringify((await get()).index)};`;
      if (id === RESOLVED_SD) return `export default ${JSON.stringify((await get()).sd.index)};`;
      if (id === RESOLVED_BASE) return `export default ${JSON.stringify((await get()).base.index)};`;
      const [file, query] = id.split('?');
      if (!CHUNK_QUERIES.has(query)) return;
      const all = await get();
      if (query === 'base') {
        const doc = all.base.docs.get(posix(file));
        if (!doc) throw new Error(`no compiled base topic for ${file}`);
        return `export default ${JSON.stringify(doc)};`;
      }
      if (query === 'sdtopic') {
        const doc = all.sd.topics.get(posix(file));
        if (!doc) throw new Error(`no compiled system design topic for ${file}`);
        return `export default ${JSON.stringify(doc)};`;
      }
      if (query === 'sd') {
        const card = all.sd.cards.get(posix(file));
        if (!card) throw new Error(`no compiled system design card for ${file}`);
        return `export default ${JSON.stringify(card)};`;
      }
      if (query === 'card') {
        const card = all.cards.get(posix(file));
        if (!card) throw new Error(`no compiled card for ${file}`);
        return `export default ${JSON.stringify(card)};`;
      }
      if (query === 'theory') {
        const doc = all.theory.get(posix(file));
        if (!doc) throw new Error(`no compiled theory for ${file}`);
        return `export default ${JSON.stringify(doc)};`;
      }
    },
    async buildStart() {
      compiled = null;
      await get(); // fail fast on any content error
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
