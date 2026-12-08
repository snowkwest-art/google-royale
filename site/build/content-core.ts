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
import { PROBLEM_SECTIONS } from '../../content/schema.ts';
import type {
  CardHtmlKey, Heading, ProblemCard, ProblemFrontmatter, ProblemIndexItem,
  SiteRoadmap, TheoryDoc, TheoryFrontmatter,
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

/** Markdown href -> site href. null = unsupported, including "#anchor" (forbidden with the hash router, ADR-003). */
export function rewriteHref(href: string): string | null {
  if (/^(https?:|mailto:)/.test(href)) return href;
  const problem = href.match(PROBLEM_LINK);
  if (problem) return `#/problems/${problem[1]}`;
  const theory = href.match(THEORY_LINK);
  if (theory) return `#/patterns/${theory[1]}`;
  return null;
}

interface CompileResult { html: string; headings: Heading[]; links: string[] }

function rehypeSiteLinks(errors: string[], links: string[]) {
  return (tree: Root) => {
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

function rehypeCollectHeadings(headings: Heading[]) {
  return (tree: Root) => {
    visit(tree, 'element', (node: Element) => {
      if ((node.tagName === 'h2' || node.tagName === 'h3') && node.properties.id) {
        headings.push({ id: String(node.properties.id), title: toString(node), level: node.tagName === 'h2' ? 2 : 3 });
      }
    });
  };
}

const noop = () => undefined;

/** Markdown -> HTML. Sanitize first (safety net, ADR-008), then the trusted transforms: slugs, highlighting, links. */
export function compileMarkdown(md: string, opts: { slug?: boolean } = {}): CompileResult {
  const errors: string[] = [];
  const headings: Heading[] = [];
  const links: string[] = [];
  const html = String(
    unified()
      .use(remarkParse)
      .use(remarkGfm)
      .use(remarkRehype)
      .use(rehypeSanitize)
      .use(opts.slug ? rehypeSlug : noop, { prefix: 'sec-' })
      .use(rehypeHighlight, { detect: false })
      .use(rehypeSiteLinks, errors, links)
      .use(rehypeCollectHeadings, headings)
      .use(rehypeStringify)
      .processSync(md),
  );
  if (errors.length) throw new Error(errors.join('; '));
  return { html, headings, links };
}

const SECTION_KEY: Record<string, CardHtmlKey> = {
  Statement: 'statement', Examples: 'examples', Constraints: 'constraints',
  Solution: 'solution', 'Why it works': 'whyItWorks', Complexity: 'complexity',
  'Common mistakes': 'commonMistakes', 'Re-solve checklist': 'checklist',
};

export function compileCard(text: string, starter: string): ProblemCard {
  const { fm, sections } = parseProblemMd(normalizeEol(text)) as {
    fm: ProblemFrontmatter;
    sections: { title: string; content: string }[];
  };
  const titles = sections.map((s) => s.title);
  if (titles.join('|') !== PROBLEM_SECTIONS.join('|')) {
    throw new Error(`${fm.id}: sections must be ${PROBLEM_SECTIONS.join(', ')}; got ${titles.join(', ')}`);
  }
  const html = {} as Record<CardHtmlKey, string>;
  const links: string[] = [];
  let hints: ProblemCard['hints'] = [];
  let followUps: ProblemCard['followUps'] = [];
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
        html[SECTION_KEY[title]] = compiled.html;
      }
    } catch (e) {
      throw new Error(`${fm.id} / ${title}: ${(e as Error).message}`, { cause: e });
    }
  }
  if (hints.length !== 3) throw new Error(`${fm.id}: expected 3 hints, got ${hints.length}`);
  const code = normalizeEol(starter);
  const starterHtml = compileMarkdown('```js\n' + code.trimEnd() + '\n```').html;
  return { frontmatter: fm, html, hints, followUps, starter: code, starterHtml, links };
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

/** Flat list of all plan and pool problems, in roadmap order. */
export function buildIndex(roadmap: SiteRoadmap, cards: Map<string, ProblemFrontmatter>): ProblemIndexItem[] {
  const plan = roadmap.weeks.flatMap((w) =>
    w.problems.map((p): ProblemIndexItem => ({
      id: p.id, kind: 'plan', title: cards.get(p.id)?.title ?? null, source: p.source,
      week: w.id, phase: w.phase, date: p.date, order: p.order, format: p.format,
      timer_minutes: p.timer_minutes, patterns: p.patterns, grind75: p.grind75,
      poolLevel: null, hasCard: cards.has(p.id), ...(p.note ? { note: p.note } : {}),
    })),
  );
  const pool = roadmap.pool.levels.flatMap((l) =>
    l.problems.map((p): ProblemIndexItem => ({
      id: p.id, kind: 'pool', title: cards.get(p.id)?.title ?? null, source: p.source,
      week: null, phase: null, date: null, order: null, format: null, timer_minutes: null,
      patterns: p.patterns, grind75: p.grind75, poolLevel: l.level, hasCard: cards.has(p.id),
    })),
  );
  return [...plan, ...pool];
}

/** Card frontmatter must agree with roadmap.json. Returns the mismatches (empty = ok). */
export function crossCheck(fm: ProblemFrontmatter, index: ProblemIndexItem[]): string[] {
  const item = index.find((p) => p.id === fm.id);
  if (!item) return [`${fm.id}: not in roadmap.json`];
  const errors: string[] = [];
  const same = (field: string, card: unknown, roadmap: unknown) => {
    if (JSON.stringify(card) !== JSON.stringify(roadmap)) {
      errors.push(`${fm.id}: ${field} is ${JSON.stringify(card)}, roadmap.json says ${JSON.stringify(roadmap)}`);
    }
  };
  same('source.url', fm.source.url, item.source.url);
  same('patterns', fm.patterns, item.patterns);
  if (item.kind === 'plan') {
    same('week', fm.week, item.week);
    same('date', fm.date, item.date);
    same('format', fm.format, item.format);
  }
  return errors;
}
