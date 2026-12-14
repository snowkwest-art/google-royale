// Pure build-time functions: markdown + frontmatter -> data for the site (ADR-002). Node only.
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeSanitize from 'rehype-sanitize';
import rehypeSlug from 'rehype-slug';
import rehypeHighlight from 'rehype-highlight';
import rehypeStringify from 'rehype-stringify';
import { visit } from 'unist-util-visit';
import { toString } from 'hast-util-to-string';
import type { Root, Element } from 'hast';
import { parseProblemMd } from '../../tools/verify.mjs';
import { LADDER_SECTIONS, PROBLEM_SECTIONS, SD_SECTIONS, SD_TOPIC_SECTIONS } from '../../content/schema.ts';
import { collectMermaid, rehypeDiagrams } from './diagrams.ts';
import type {
  BaseDoc, BaseFrontmatter, CardFrontmatter, CardHtmlKey, CardKind, Heading, LadderFrontmatter, ProblemCard,
  ProblemIndexItem, SdCard, SdFrontmatter, SdIndexItem, SdPlan, SdSection, SdTopicDoc, SdTopicFrontmatter, SiteRoadmap,
  TheoryDoc, TheoryFrontmatter,
} from '../src/content/types';

/** CRLF -> LF. A Windows checkout with core.autocrlf=true would otherwise break frontmatter parsing (ADR-006). */
export const normalizeEol = (text: string): string => text.replace(/\r\n?/g, '\n');

export interface DetailsBlock { summary: string; body: string }

/** Pull <details><summary>…</summary>…</details> blocks out of a section. Anything left over is an error. */
export function extractDetails(md: string): DetailsBlock[] {
  const re = /<details>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g;
  const blocks = [...md.matchAll(re)].map((m) => ({ summary: m[1].trim(), body: m[2].trim() }));
  const rest = md.replace(re, '').trim();
  if (rest) throw new Error(`unexpected content outside <details>: "${rest.slice(0, 60)}"`);
  return blocks;
}

const PROBLEM_LINK = /^(?:\.\.\/)+problems\/((?:w\d{2}|pool)-\d{2})-[^/]+\/problem\.md$/;
const THEORY_LINK = /^(?:\.\.\/)+theory\/([a-z0-9-]+)\.md$/;
const LADDER_BOOKLET_LINK = /^(?:\.\.\/)+booklets\/ladder-([a-z0-9-]+)\.md$/;
// TASK-007: links to SD topics and cards from a conspectus (./sd-x.md, ../cards/…), a card (../../theory/sd-x.md)
// or «База» (../system-design/…). Pattern ids never start with sd-, so theory/sd-* is a topic, never a pattern.
const SD_TOPIC_LINK = /^(?:\.\/|(?:\.\.\/)+(?:system-design\/)?theory\/)(sd-[a-z0-9]+(?:-[a-z0-9]+)*)\.md$/;
const SD_CARD_LINK = /^(?:\.\.\/)+(?:system-design\/)?cards\/(w(?:0\d|1[0-4])-d\d+|ex-\d{2})-[^/]+\/design\.md$/;
const BASE_LINK = /^(?:\.\.\/)+base\/([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/;

/** Site href of a pattern's ladder: the problem list filtered to its steps. */
export const ladderListHref = (patternId: string) => `#/problems?scope=ladder&pattern=${patternId}`;

/** Markdown href -> site href. null = unsupported, including "#anchor" (forbidden with the hash router, ADR-003). */
export function rewriteHref(href: string): string | null {
  if (/^(https?:|mailto:)/.test(href)) return href;
  const problem = href.match(PROBLEM_LINK);
  if (problem) return `#/problems/${problem[1]}`;
  const topic = href.match(SD_TOPIC_LINK);
  if (topic) return `#/sd/topics/${topic[1]}`;
  const theory = href.match(THEORY_LINK);
  if (theory) return `#/patterns/${theory[1]}`;
  const ladder = href.match(LADDER_BOOKLET_LINK);
  if (ladder) return ladderListHref(ladder[1]);
  const sdCard = href.match(SD_CARD_LINK);
  if (sdCard) return `#/sd/${sdCard[1]}`;
  const base = href.match(BASE_LINK);
  if (base) return `#/base/${base[1]}`;
  return null;
}

interface CompileResult { html: string; headings: Heading[]; links: string[] }

/** What the plugins below collect while one document is processed; lives in the vfile's data. */
type Collected = {
  errors: string[]; links: string[]; headings: Heading[];
  diagrams?: { svgs: ReadonlyMap<string, string>; owner: string };
};
const collected = (file: { data: unknown }) => file.data as Collected;

function rehypeSiteLinks() {
  return (tree: Root, file: { data: unknown }) => {
    const { errors, links } = collected(file);
    visit(tree, 'element', (node: Element) => {
      if (node.tagName !== 'a') return;
      const href = String(node.properties.href ?? '');
      const target = rewriteHref(href);
      if (target === null) {
        errors.push(`unsupported link: ${href}`);
        return;
      }
      node.properties.href = target;
      if (target.startsWith('#/')) links.push(target);
      else {
        node.properties.target = '_blank';
        node.properties.rel = ['noopener', 'noreferrer'];
      }
    });
  };
}

function rehypeCollectHeadings() {
  return (tree: Root, file: { data: unknown }) => {
    const { headings } = collected(file);
    visit(tree, 'element', (node: Element) => {
      if ((node.tagName === 'h2' || node.tagName === 'h3') && node.properties.id) {
        headings.push({ id: String(node.properties.id), title: toString(node), level: node.tagName === 'h2' ? 2 : 3 });
      }
    });
  };
}

const noop = () => undefined;

/**
 * Sanitize first (safety net, ADR-008), then the trusted transforms: diagrams (SVG drawn at build, ADR-013),
 * slugs, highlighting, links. `allowDangerousHtml` only lets out the raw SVG nodes rehypeDiagrams adds:
 * remark-rehype drops raw HTML from markdown before it gets here.
 */
const pipeline = (slug: boolean) =>
  unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSanitize)
    .use(rehypeDiagrams)
    .use(slug ? rehypeSlug : noop, { prefix: 'sec-' })
    .use(rehypeHighlight, { detect: false })
    .use(rehypeSiteLinks)
    .use(rehypeCollectHeadings)
    .use(rehypeStringify, { allowDangerousHtml: true })
    .freeze();

// Built once: setting up the pipeline costs far more than running it, and there are ~1500 sections to compile.
const PROCESSORS = { plain: pipeline(false), slug: pipeline(true) };

/** Markdown -> HTML, plus the internal links and h2/h3 headings found. Throws on an unsupported link. */
export function compileMarkdown(
  md: string,
  opts: { slug?: boolean; diagrams?: Collected['diagrams'] } = {},
): CompileResult {
  const data: Collected = { errors: [], links: [], headings: [], diagrams: opts.diagrams };
  const file = PROCESSORS[opts.slug ? 'slug' : 'plain'].processSync({ value: md, data });
  const { errors, links, headings } = collected(file);
  if (errors.length) throw new Error(errors.join('; '));
  return { html: String(file), headings, links };
}

const SECTION_KEY: Record<string, CardHtmlKey> = {
  Statement: 'statement', Examples: 'examples', Constraints: 'constraints',
  Solution: 'solution', 'Why it works': 'whyItWorks', Complexity: 'complexity',
  'Common mistakes': 'commonMistakes',
};

/**
 * problem.md (+ optional starter.js) -> ProblemCard. A ladder step has the lighter section list:
 * no follow-ups and no re-solve checklist. Since 2026-12-09 new cards ship problem.md only (starter = null).
 */
export function compileCard(text: string, starter: string | null, kind: CardKind = 'plan'): ProblemCard {
  const { fm, sections } = parseProblemMd(normalizeEol(text)) as {
    fm: CardFrontmatter;
    sections: { title: string; content: string }[];
  };
  const expected: readonly string[] = kind === 'ladder' ? LADDER_SECTIONS : PROBLEM_SECTIONS;
  const titles = sections.map((s) => s.title);
  if (titles.join('|') !== expected.join('|')) {
    throw new Error(`${fm.id}: sections must be ${expected.join(', ')}; got ${titles.join(', ')}`);
  }
  const html = {} as Record<CardHtmlKey, string>;
  const links: string[] = [];
  let hints: ProblemCard['hints'] = [];
  let followUps: ProblemCard['followUps'] = [];
  let checklist: string | null = null;
  for (const { title, content } of sections) {
    try {
      if (title === 'Hints' || title === 'Follow-ups') {
        const items = extractDetails(content).map(({ summary, body }) => {
          const compiled = compileMarkdown(body);
          links.push(...compiled.links);
          return { summary, html: compiled.html };
        });
        if (title === 'Hints') hints = items.map((i) => ({ label: i.summary, html: i.html }));
        else followUps = items.map((i) => ({ question: i.summary, html: i.html }));
      } else {
        const compiled = compileMarkdown(content);
        links.push(...compiled.links);
        if (title === 'Re-solve checklist') checklist = compiled.html;
        else html[SECTION_KEY[title]] = compiled.html;
      }
    } catch (e) {
      throw new Error(`${fm.id} / ${title}: ${(e as Error).message}`, { cause: e });
    }
  }
  if (hints.length !== 3) throw new Error(`${fm.id}: expected 3 hints, got ${hints.length}`);
  const code = starter === null ? null : normalizeEol(starter);
  const starterHtml = code === null ? null : compileMarkdown('```js\n' + code.trimEnd() + '\n```').html;
  return { frontmatter: fm, html, hints, followUps, checklist, starter: code, starterHtml, links };
}

export function compileTheory(text: string): TheoryDoc {
  const { fm, body } = parseProblemMd(normalizeEol(text)) as { fm: TheoryFrontmatter; body: string };
  const md = body.replace(/^\s*# .+\n/, ''); // the page renders the title itself
  try {
    const compiled = compileMarkdown(md, { slug: true });
    return { frontmatter: fm, html: compiled.html, toc: compiled.headings, links: compiled.links };
  } catch (e) {
    throw new Error(`theory ${fm.id}: ${(e as Error).message}`, { cause: e });
  }
}

/** The diagram owner of a base topic: never clashes with an SD card id (w00-d1, ex-01). */
export const baseDiagramOwner = (id: string) => `base-${id}`;

/** A base topic (content/base/<id>.md): fundamentals outside the plan, compiled like a theory doc; diagrams as in SD (ADR-013). */
export function compileBaseDoc(text: string, svgs?: ReadonlyMap<string, string>): BaseDoc {
  const { fm, body } = parseProblemMd(normalizeEol(text)) as { fm: BaseFrontmatter; body: string };
  const issues = [
    typeof fm.id === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(fm.id) ? '' : 'id must be kebab-case',
    typeof fm.title === 'string' && fm.title ? '' : 'title missing',
    typeof fm.summary === 'string' && fm.summary ? '' : 'summary missing',
    Number.isInteger(fm.order) ? '' : 'order must be an integer',
  ].filter(Boolean);
  if (issues.length) throw new Error(`base ${String(fm.id)}: ${issues.join(', ')}`);
  const md = body.replace(/^\s*# .+\n/, ''); // the page renders the title itself
  try {
    const compiled = compileMarkdown(md, { slug: true, diagrams: svgs && { svgs, owner: baseDiagramOwner(fm.id) } });
    return { frontmatter: fm, html: compiled.html, toc: compiled.headings, links: compiled.links };
  } catch (e) {
    throw new Error(`base ${fm.id}: ${(e as Error).message}`, { cause: e });
  }
}

export const isLadderCard = (fm: CardFrontmatter | undefined): fm is LadderFrontmatter =>
  fm !== undefined && 'level' in fm;

/** Flat list of all plan, pool and ladder problems, in roadmap order. */
export function buildIndex(
  roadmap: SiteRoadmap,
  cards: Map<string, CardFrontmatter>,
  withTests: ReadonlySet<string> = new Set(),
): ProblemIndexItem[] {
  const plan = roadmap.weeks.flatMap((w) =>
    w.problems.map((p): ProblemIndexItem => ({
      id: p.id, kind: 'plan', title: cards.get(p.id)?.title ?? null, source: p.source,
      week: w.id, phase: w.phase, date: p.date, order: p.order, format: p.format,
      timer_minutes: p.timer_minutes, patterns: p.patterns, grind75: p.grind75,
      poolLevel: null, level: null, hasCard: cards.has(p.id), hasTests: withTests.has(p.id), ...(p.note ? { note: p.note } : {}),
    })),
  );
  const pool = roadmap.pool.levels.flatMap((l) =>
    l.problems.map((p): ProblemIndexItem => ({
      id: p.id, kind: 'pool', title: cards.get(p.id)?.title ?? null, source: p.source,
      week: null, phase: null, date: null, order: null, format: null, timer_minutes: null,
      patterns: p.patterns, grind75: p.grind75, poolLevel: l.level, level: null, hasCard: cards.has(p.id), hasTests: withTests.has(p.id),
    })),
  );
  const ladder = roadmap.ladders.flatMap((lad) =>
    lad.levels.flatMap((lv) =>
      lv.problems.map((p, i): ProblemIndexItem => {
        const card = cards.get(p.id);
        return {
          id: p.id, kind: 'ladder', title: card?.title ?? null, source: p.source,
          week: null, phase: null, date: null, order: i + 1, format: null,
          timer_minutes: isLadderCard(card) ? card.timer_minutes : null,
          patterns: [lad.pattern], grind75: false, poolLevel: null, level: lv.level, hasCard: card !== undefined, hasTests: withTests.has(p.id),
        };
      }),
    ),
  );
  return [...plan, ...pool, ...ladder];
}

/** Card frontmatter must agree with roadmap.json. Returns the mismatches (empty = ok). */
export function crossCheck(fm: CardFrontmatter, index: ProblemIndexItem[]): string[] {
  const item = index.find((p) => p.id === fm.id);
  if (!item) return [`${fm.id}: not in roadmap.json`];
  const errors: string[] = [];
  const same = (field: string, card: unknown, roadmap: unknown) => {
    if (JSON.stringify(card) !== JSON.stringify(roadmap)) {
      errors.push(`${fm.id}: ${field} is ${JSON.stringify(card)}, roadmap.json says ${JSON.stringify(roadmap)}`);
    }
  };
  same('source.url', fm.source.url, item.source.url);
  if (isLadderCard(fm)) {
    if (item.kind !== 'ladder') return [`${fm.id}: a ladder card, but roadmap.json lists a ${item.kind} problem`];
    same('pattern', fm.pattern, item.patterns[0]);
    same('level', fm.level, item.level);
    return errors;
  }
  if (item.kind === 'ladder') return [`${fm.id}: roadmap.json lists a ladder step, but the card is a plan card`];
  same('patterns', fm.patterns, item.patterns);
  if (item.kind === 'plan') {
    same('week', fm.week, item.week);
    same('date', fm.date, item.date);
    same('format', fm.format, item.format);
  }
  return errors;
}

// ---------- system design (TASK-006): a separate scope with its own index ----------

/** w00-d1 … w14-d9: mandatory, in a plan week; ex-01 …: extra, in the «Дополнительно» pool. */
export const SD_ID = /^(w(0\d|1[0-4])-d\d+|ex-\d{2})$/;
const SD_HALVES = Object.keys(SD_SECTIONS) as (keyof typeof SD_SECTIONS)[];

/**
 * design.md -> SdCard. The body is two H2 halves, «Задача» and «Решение», each with a fixed list of H3
 * subsections (SD_SECTIONS). The page shows the task at once and keeps the solution behind a lock.
 * With `svgs` the mermaid blocks become ready SVG; without (unit tests) they stay code.
 */
export function compileSdCard(text: string, svgs?: ReadonlyMap<string, string>): SdCard {
  const { fm, body, sections } = parseProblemMd(normalizeEol(text)) as {
    fm: SdFrontmatter; body: string; sections: { title: string; content: string }[];
  };
  const titles = sections.map((s) => s.title);
  if (titles.join('|') !== SD_HALVES.join('|')) {
    throw new Error(`${fm.id}: sections must be ${SD_HALVES.join(', ')}; got ${titles.join(', ')}`);
  }
  const links: string[] = [];
  const [task, solution] = sections.map(({ title, content }): SdSection => {
    let compiled: CompileResult;
    try {
      compiled = compileMarkdown(content, { slug: true, diagrams: svgs && { svgs, owner: fm.id } });
    } catch (e) {
      throw new Error(`${fm.id} / ${title}: ${(e as Error).message}`, { cause: e });
    }
    // Compare compiled headings, not raw lines: a "### " inside a code block is not a section.
    const got = compiled.headings.filter((h) => h.level === 3).map((h) => h.title);
    const expected: readonly string[] = SD_SECTIONS[title as keyof typeof SD_SECTIONS];
    if (got.join('|') !== expected.join('|')) {
      throw new Error(`${fm.id} / ${title}: subsections must be ${expected.join(', ')}; got ${got.join(', ')}`);
    }
    links.push(...compiled.links);
    return { html: compiled.html, toc: compiled.headings };
  });
  const ids = [...task.toc, ...solution.toc].map((h) => h.id);
  const dup = ids.find((id, i) => ids.indexOf(id) !== i);
  if (dup) throw new Error(`${fm.id}: heading id ${dup} occurs in both halves`);
  return { frontmatter: fm, task, solution, diagrams: collectMermaid(body).length, links };
}

/** plan.json against roadmap weeks: exactly W0…W14 in order, every topic named once and known, extra groups well-formed. */
export function checkSdPlan(plan: SdPlan, roadmapWeekIds: readonly string[]): string[] {
  const errors: string[] = [];
  const expected = Array.from({ length: 15 }, (_, i) => `W${i}`);
  const got = plan.weeks.map((w) => w.id);
  if (got.join('|') !== expected.join('|')) errors.push(`plan.json: weeks must be ${expected.join(', ')}; got ${got.join(', ')}`);
  for (const id of got) if (!roadmapWeekIds.includes(id)) errors.push(`plan.json: week ${id} is not in roadmap.json`);
  const known = new Set(plan.topics.map((t) => t.id));
  if (known.size !== plan.topics.length) errors.push('plan.json: a topic is listed twice in topics');
  const placed = plan.weeks.flatMap((w) => w.topics);
  for (const t of placed) if (!known.has(t)) errors.push(`plan.json: unknown topic ${t}`);
  for (const t of new Set(placed)) if (placed.indexOf(t) !== placed.lastIndexOf(t)) errors.push(`plan.json: topic ${t} is in two weeks`);
  for (const t of known) if (!placed.includes(t)) errors.push(`plan.json: topic ${t} is in no week`);
  const extra = plan.extra as Partial<SdPlan['extra']> | undefined;
  if (!extra || typeof extra.title !== 'string' || typeof extra.note !== 'string' || !Array.isArray(extra.groups)) {
    errors.push('plan.json: extra must be { title, note, groups: [{ title, ids }] }');
    return errors;
  }
  const titles = extra.groups.map((g) => g.title);
  for (const t of new Set(titles)) if (titles.indexOf(t) !== titles.lastIndexOf(t)) errors.push(`plan.json: extra group title «${t}» is used twice`);
  const grouped = extra.groups.flatMap((g) => g.ids);
  for (const id of grouped) if (!/^ex-\d{2}$/.test(id)) errors.push(`plan.json: extra group lists ${id}, not an ex-NN card`);
  for (const id of new Set(grouped)) if (grouped.indexOf(id) !== grouped.lastIndexOf(id)) errors.push(`plan.json: ${id} is in two extra groups`);
  return errors;
}

/** Every extra card in exactly one group, and every grouped id is a real card. */
export function checkSdExtraGroups(plan: SdPlan, cardIds: readonly string[]): string[] {
  const grouped = new Set((plan.extra?.groups ?? []).flatMap((g) => g.ids));
  const errors: string[] = [];
  for (const id of cardIds) if (id.startsWith('ex-') && !grouped.has(id)) errors.push(`${id}: extra card is in no group of plan.json`);
  for (const id of grouped) if (!cardIds.includes(id)) errors.push(`plan.json: extra group lists ${id}, but there is no such card`);
  return errors;
}

const sdWeekOfId = (id: string) => (id.startsWith('ex-') ? 'extra' : `W${Number(id.slice(1, 3))}`);

/** Card frontmatter against its folder, its own id and the plan. Returns the mismatches (empty = ok). */
export function crossCheckSd(fm: SdFrontmatter, dir: string, ctx: { plan: SdPlan }): string[] {
  const id = String(fm.id);
  if (!SD_ID.test(id)) return [`${dir}: id ${id} must look like w00-d1 or ex-01`];
  const errors: string[] = [];
  const err = (msg: string) => errors.push(`${id}: ${msg}`);
  if (dir !== `${id}-${fm.slug}`) err(`folder must be ${id}-${fm.slug}, got ${dir}`);
  if (fm.week !== sdWeekOfId(id)) err(`week is ${fm.week}, the id says ${sdWeekOfId(id)}`);
  const tier = id.startsWith('ex-') ? 'extra' : 'mandatory';
  if (fm.tier !== tier) err(`tier is ${fm.tier}, the id says ${tier}`);
  if (!['L0', 'L1', 'L2'].includes(fm.level)) err(`level ${fm.level} is not L0, L1 or L2`);
  else if (fm.timer !== (fm.level === 'L0' ? 30 : 45)) err(`timer ${fm.timer} does not fit level ${fm.level} (L0: 30, else 45)`);
  if (!['A', 'B', 'C', 'D'].includes(fm.evidence)) err(`evidence ${fm.evidence} is not A–D`);
  if (!fm.title || !fm.evidence_note) err('title and evidence_note are required');
  const topics = new Set(ctx.plan.topics.map((t) => t.id));
  for (const t of fm.theory ?? []) if (!topics.has(t)) err(`unknown theory topic ${t} (not in plan.json)`);
  // A mandatory card comes no earlier than the theory it relies on (positions in the plan, so a typo cannot slip by).
  if (fm.week !== 'extra') {
    const pos = (week: string) => ctx.plan.weeks.findIndex((w) => w.id === week);
    if (pos(fm.week) < 0) err(`week ${fm.week} is not in plan.json`);
    else {
      for (const t of fm.theory ?? []) {
        const at = ctx.plan.weeks.find((w) => w.topics.includes(t));
        if (at && pos(at.id) > pos(fm.week)) err(`theory ${t} is in ${at.id}, after the card's week ${fm.week}`);
      }
    }
  }
  if (!fm.sources?.length) err('sources are empty');
  for (const s of fm.sources ?? []) {
    if (s.url !== null && !/^https:\/\//.test(s.url)) err(`source url must be https or null: ${s.url}`);
  }
  return errors;
}

const sdWeekRank = (week: string) => (week === 'extra' ? 99 : Number(week.slice(1)));
const sdNumber = (id: string) => Number(id.match(/\d+$/)![0]);

/** Plan order: week W0…W14, then the extra pool; inside, the number in the id. */
export function buildSdIndex(fms: readonly SdFrontmatter[]): SdIndexItem[] {
  return [...fms]
    .sort((a, b) =>
      sdWeekRank(a.week) - sdWeekRank(b.week) || sdNumber(a.id) - sdNumber(b.id))
    .map((fm, i): SdIndexItem => ({
      id: fm.id, title: fm.title, week: fm.week, tier: fm.tier, level: fm.level, timer: fm.timer,
      evidence: fm.evidence, evidenceNote: fm.evidence_note, theory: fm.theory ?? [],
      algorithms: fm.related?.algorithms ?? [], js: fm.related?.js ?? [], order: i + 1,
    }));
}

// ---------- system design theory (TASK-007): one conspectus per plan topic ----------

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const sectionName = (s: (typeof SD_TOPIC_SECTIONS)[number]) => (typeof s === 'string' ? s : s.join(' | '));

/** The H2 titles of a conspectus against SD_TOPIC_SECTIONS: same count and order, either variant in the third slot. */
export function checkSdTopicSections(got: readonly string[]): boolean {
  return got.length === SD_TOPIC_SECTIONS.length
    && SD_TOPIC_SECTIONS.every((s, i) => (typeof s === 'string' ? got[i] === s : (s as readonly string[]).includes(got[i])));
}

/**
 * theory/<id>.md -> SdTopicDoc. Title and week come from plan.json, so the H1 must repeat the plan title.
 * «Где тренировать» is built by the page, so it cannot be a section here (the skeleton check refuses it).
 * Diagrams are owned by the topic id: sd-* never clashes with a card id or base-*.
 */
export function compileSdTopic(text: string, plan: SdPlan, svgs?: ReadonlyMap<string, string>): SdTopicDoc {
  const { fm, body } = parseProblemMd(normalizeEol(text)) as { fm: SdTopicFrontmatter; body: string };
  const id = String(fm.id);
  const title = plan.topics.find((t) => t.id === fm.id)?.title;
  const h1 = /^\s*# (.+)\n/.exec(body)?.[1].trim() ?? '';
  const issues = [
    title ? '' : 'id is not a topic in plan.json',
    fm.status === 'draft' || fm.status === 'ready' ? '' : 'status must be draft or ready',
    typeof fm.checked === 'string' && ISO_DATE.test(fm.checked) ? '' : 'checked must be YYYY-MM-DD',
    !title || h1 === title ? '' : `h1 must be «${title}», got «${h1}»`,
  ].filter(Boolean);
  if (issues.length) throw new Error(`sd-topic ${id}: ${issues.join(', ')}`);
  let compiled: CompileResult;
  try {
    compiled = compileMarkdown(body.replace(/^\s*# .+\n/, ''), { slug: true, diagrams: svgs && { svgs, owner: id } });
  } catch (e) {
    throw new Error(`sd-topic ${id}: ${(e as Error).message}`, { cause: e });
  }
  const got = compiled.headings.filter((h) => h.level === 2).map((h) => h.title);
  if (!checkSdTopicSections(got)) {
    throw new Error(`sd-topic ${id}: sections must be ${SD_TOPIC_SECTIONS.map(sectionName).join(', ')}; got ${got.join(', ')}`);
  }
  return { frontmatter: fm, html: compiled.html, toc: compiled.headings, links: compiled.links, diagrams: collectMermaid(body).length };
}

// ---------- internal links across all scopes ----------

/** Every page an internal link may point at. `extra`: whole hrefs that are valid as they are (the ladder lists). */
export interface LinkTargets {
  problems: ReadonlySet<string>; patterns: ReadonlySet<string>; sd: ReadonlySet<string>;
  sdTopics: ReadonlySet<string>; base: ReadonlySet<string>; extra: ReadonlySet<string>;
}

const INTERNAL_LINK = /^#\/(problems|patterns|base|sd\/topics|sd)\/([^/?#]+)$/;

/** The internal links that lead nowhere. «sd/topics» is tried before «sd», so #/sd/topics/<id> is a topic. */
export function brokenLinks(links: readonly string[], t: LinkTargets): string[] {
  const sets: Record<string, ReadonlySet<string>> = {
    problems: t.problems, patterns: t.patterns, base: t.base, 'sd/topics': t.sdTopics, sd: t.sd,
  };
  return links.filter((link) => {
    if (t.extra.has(link)) return false;
    const m = INTERNAL_LINK.exec(link);
    return !m || !sets[m[1]].has(m[2]);
  });
}
