// Mermaid diagrams -> SVG at build time (ADR-010). Node only.
// The author writes ```mermaid in markdown; the site gets a ready <figure class="diagram"><svg>, no JS at runtime.
// Rendering needs a browser: mermaid-isomorphic drives Playwright's Chromium, the one e2e already uses.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { SKIP, visit } from 'unist-util-visit';
import { toString } from 'hast-util-to-string';
import type { Element, Root } from 'hast';
import type { Raw } from 'mdast-util-to-hast';

/** One diagram to render: `owner` is the card id, `n` its 1-based number in the card (for error messages). */
export interface DiagramJob { owner: string; n: number; source: string }

/** Ready SVGs by diagramKey(), plus one message per diagram that failed. */
export interface DiagramSet { svgs: ReadonlyMap<string, string>; errors: string[] }

/** Renders sources in one batch; result i belongs to source i and its SVG ids start with `${RENDER_PREFIX}-${i}`. */
export type RenderFn = (sources: string[]) => Promise<PromiseSettledResult<{ svg: string }>[]>;

export const RENDER_PREFIX = 'gpdiag';
const MERMAID_CONFIG = { theme: 'neutral' } as const;

/** Mermaid's version is part of the cache key: an upgrade redraws every diagram. */
const MERMAID_VERSION = (() => {
  const require = createRequire(import.meta.url);
  for (const pkg of ['mermaid/package.json', 'mermaid-isomorphic/package.json']) {
    try {
      return `${pkg.split('/')[0]}@${(require(pkg) as { version: string }).version}`;
    } catch { /* not resolvable from here; try the next one */ }
  }
  return 'unknown';
})();

/** Fenced mermaid blocks of a markdown text, in order, trimmed the same way rehypeDiagrams reads them. */
export function collectMermaid(md: string): string[] {
  return [...md.matchAll(/^```mermaid\n([\s\S]*?)^```[ \t]*$/gm)].map((m) => m[1].trim());
}

/** Stable key of one diagram of one card: also the SVG's id (`d-<key>`), unique on the page. */
export function diagramKey(owner: string, source: string): string {
  const hash = createHash('sha256').update(`${MERMAID_VERSION}\0${JSON.stringify(MERMAID_CONFIG)}\0${owner}\0${source.trim()}`);
  return hash.digest('hex').slice(0, 16);
}

/** Batch ids `gpdiag-<i>` -> `d-<key>`, so a diagram's SVG does not depend on which batch drew it. */
export const renameIds = (svg: string, index: number, key: string): string =>
  svg.replace(new RegExp(`${RENDER_PREFIX}-${index}(?![0-9])`, 'g'), `d-${key}`);

/**
 * Mermaid draws `width="100%" style="max-width: Npx"`: a wide diagram shrinks to the text column and its labels
 * get tiny. Pin the natural width instead; `.diagram` scrolls sideways when the diagram is wider than the column.
 */
export function naturalWidth(svg: string): string {
  const open = /^<svg\b[^>]*>/.exec(svg)?.[0];
  const w = open && /max-width:\s*([\d.]+)px;?/.exec(open);
  if (!open || !w) return svg;
  const fixed = open
    .replace(/\swidth="100%"/, ` width="${Math.ceil(Number(w[1]))}"`)
    .replace(/max-width:\s*[\d.]+px;?\s*/, '')
    .replace(/\sstyle="\s*"/, '');
  return fixed + svg.slice(open.length);
}

const firstLine = (e: unknown) => String(e instanceof Error ? e.message : e).split('\n').find((l) => l.trim()) ?? 'unknown error';

/** Draw what the disk cache lacks in one browser session; failures come back as messages, not throws. */
export async function renderDiagrams(
  jobs: readonly DiagramJob[],
  { cacheDir, render }: { cacheDir: string | null; render: RenderFn },
): Promise<DiagramSet> {
  const svgs = new Map<string, string>();
  const errors: string[] = [];
  const missing: (DiagramJob & { key: string })[] = [];
  const cacheFile = (key: string) => path.join(cacheDir!, `${key}.svg`);
  for (const job of jobs) {
    const key = diagramKey(job.owner, job.source);
    if (svgs.has(key) || missing.some((m) => m.key === key)) continue;
    if (cacheDir && existsSync(cacheFile(key))) svgs.set(key, readFileSync(cacheFile(key), 'utf8'));
    else missing.push({ ...job, key });
  }
  if (!missing.length) return { svgs, errors };

  let results: PromiseSettledResult<{ svg: string }>[];
  try {
    results = await render(missing.map((m) => m.source));
  } catch (e) {
    const hint = /Executable doesn't exist|playwright install/i.test(String(e))
      ? 'нет Chromium для Playwright, выполните `npx playwright install chromium`'
      : firstLine(e);
    return { svgs, errors: [`схемы mermaid не отрисованы (${missing.length} шт.): ${hint}`] };
  }
  if (cacheDir) mkdirSync(cacheDir, { recursive: true });
  missing.forEach((m, i) => {
    const r = results[i];
    if (r?.status !== 'fulfilled') {
      errors.push(`${m.owner}: схема ${m.n}: ${firstLine(r?.reason ?? 'no result')}`);
      return;
    }
    const svg = renameIds(r.value.svg, i, m.key);
    svgs.set(m.key, svg);
    if (cacheDir) writeFileSync(cacheFile(m.key), svg);
  });
  return { svgs, errors };
}

/** The real renderer. Imported lazily, so tests with a stub never load Playwright. */
export function chromiumRenderer(): RenderFn {
  let renderer: ReturnType<typeof import('mermaid-isomorphic').createMermaidRenderer> | undefined;
  return async (sources) => {
    const { createMermaidRenderer } = await import('mermaid-isomorphic');
    renderer ??= createMermaidRenderer();
    return renderer(sources, { prefix: RENDER_PREFIX, mermaidConfig: MERMAID_CONFIG });
  };
}

/** What compileMarkdown passes in the vfile data when a document may contain diagrams. */
export interface DiagramData { diagrams?: { svgs: ReadonlyMap<string, string>; owner: string }; errors: string[] }

const isMermaidCode = (node: unknown): node is Element =>
  (node as Element)?.type === 'element' && (node as Element).tagName === 'code' &&
  ([] as unknown[]).concat((node as Element).properties?.className ?? []).includes('language-mermaid');

/**
 * Swap `pre > code.language-mermaid` for `figure.diagram` with the ready SVG. Runs after rehype-sanitize,
 * which would strip SVG; the SVG is trusted (own content, mermaid securityLevel 'strict', ADR-008/010).
 * Without diagrams in the data (problem cards, conspectuses, unit tests) the block stays code.
 */
export function rehypeDiagrams() {
  return (tree: Root, file: { data: unknown }) => {
    const data = file.data as DiagramData;
    if (!data.diagrams) return;
    const { svgs, owner } = data.diagrams;
    let n = 0;
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'pre' || !parent || index === undefined || !isMermaidCode(node.children[0])) return;
      n += 1;
      const svg = svgs.get(diagramKey(owner, toString(node.children[0])));
      if (!svg) {
        data.errors.push(`diagram ${n} has no SVG`);
        return SKIP;
      }
      const raw: Raw = { type: 'raw', value: naturalWidth(svg) };
      parent.children[index] = {
        type: 'element', tagName: 'figure', properties: { className: ['diagram'] },
        children: [raw as unknown as Element],
      };
      return SKIP;
    });
  };
}
