import { mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  collectMermaid, diagramKey, diagramLabel, labelSvg, naturalWidth, renameIds, renderDiagrams, RENDER_PREFIX, type RenderFn,
} from './diagrams';
import { compileMarkdown } from './content-core';

const FLOW = 'flowchart LR\n  A --> B';
const md = (...blocks: string[]) => blocks.map((b) => '```mermaid\n' + b + '\n```').join('\n\nText.\n\n');

/** A renderer that echoes each source into an SVG with the batch id, like mermaid-isomorphic does. */
const echo = (): RenderFn & { calls: string[][] } => {
  const calls: string[][] = [];
  const fn = (async (sources: string[]) => {
    calls.push(sources);
    return sources.map((s, i) => ({
      status: 'fulfilled' as const,
      value: { svg: `<svg id="${RENDER_PREFIX}-${i}"><style>#${RENDER_PREFIX}-${i} .n{}</style><text>${s.length}</text></svg>` },
    }));
  }) as RenderFn & { calls: string[][] };
  fn.calls = calls;
  return fn;
};

describe('collectMermaid', () => {
  it('finds fenced mermaid blocks in order and skips other code', () => {
    const text = md(FLOW, 'sequenceDiagram\n  A->>B: hi') + '\n\n```js\nconst a = 1;\n```\n';
    expect(collectMermaid(text)).toEqual([FLOW, 'sequenceDiagram\n  A->>B: hi']);
  });

  it('finds what the page renders too: an indented fence, a ~~~ fence, a fence inside a list', () => {
    const fence = '```';
    const text = `  ${fence}mermaid\n  ${FLOW}\n  ${fence}\n\n~~~mermaid\nstateDiagram-v2\n  A --> B\n~~~\n\n- item\n\n  ${fence}mermaid\n  erDiagram\n  ${fence}\n`;
    // Markdown strips the fence's indent from its lines, as the page does.
    expect(collectMermaid(text)).toEqual(['flowchart LR\nA --> B', 'stateDiagram-v2\n  A --> B', 'erDiagram']);
    // Same keys as the rendered page: every block gets its SVG.
    const svgs = new Map(collectMermaid(text).map((src) => [diagramKey('x', src), '<svg></svg>']));
    expect(() => compileMarkdown(text, { diagrams: { svgs, owner: 'x' } })).not.toThrow();
  });
});

describe('diagram labels', () => {
  it('names a diagram by its number and kind', () => {
    expect(diagramLabel(2, 'sequenceDiagram\n  A->>B: hi')).toBe('Схема 2, диаграмма последовательности');
    expect(diagramLabel(1, FLOW)).toBe('Схема 1, блок-схема');
    expect(diagramLabel(3, 'journey\n  title x')).toBe('Схема 3');
  });

  it("makes the SVG one image with that name instead of mermaid's document role", () => {
    const svg = '<svg id="d-1" role="graphics-document document" aria-roledescription="flowchart-v2"><g/></svg>';
    expect(labelSvg(svg, 'Схема 1, "блок"')).toBe('<svg role="img" aria-label="Схема 1, &quot;блок&quot;" id="d-1" aria-roledescription="flowchart-v2"><g/></svg>');
  });
});

describe('diagramKey and renameIds', () => {
  it('is stable for a card and differs between cards and sources', () => {
    expect(diagramKey('w06-d1', FLOW)).toBe(diagramKey('w06-d1', FLOW + '\n'));
    expect(diagramKey('w06-d1', FLOW)).not.toBe(diagramKey('w06-d2', FLOW));
    expect(diagramKey('w06-d1', FLOW)).not.toBe(diagramKey('w06-d1', 'flowchart TB\n  A --> B'));
  });

  it('renames every batch id, but not a longer one with the same start', () => {
    const svg = `<svg id="${RENDER_PREFIX}-1"><marker id="${RENDER_PREFIX}-1_end"/><g id="${RENDER_PREFIX}-12"/><path marker-end="url(#${RENDER_PREFIX}-1_end)"/></svg>`;
    expect(renameIds(svg, 1, 'abc')).toBe(`<svg id="d-abc"><marker id="d-abc_end"/><g id="${RENDER_PREFIX}-12"/><path marker-end="url(#d-abc_end)"/></svg>`);
  });
});

describe('renderDiagrams', () => {
  it('draws everything in one batch, then serves the disk cache without a browser', async () => {
    const cacheDir = mkdtempSync(path.join(tmpdir(), 'gprep-diagrams-'));
    const jobs = [{ owner: 'w06-d1', n: 1, source: FLOW }, { owner: 'w06-d1', n: 2, source: 'flowchart TB\n  X' }];
    const first = echo();
    const a = await renderDiagrams(jobs, { cacheDir, render: first });
    expect(first.calls).toHaveLength(1);
    expect(a.errors).toEqual([]);
    const key = diagramKey('w06-d1', FLOW);
    expect(a.svgs.get(key)).toContain(`id="d-${key}"`);
    expect(a.svgs.get(key)).not.toContain(RENDER_PREFIX);
    expect(readdirSync(cacheDir)).toHaveLength(2);

    const second = echo();
    const b = await renderDiagrams(jobs, { cacheDir, render: second });
    expect(second.calls).toHaveLength(0);
    expect(b.svgs).toEqual(a.svgs);
  });

  it('drops cached SVGs that no diagram uses any more, and leaves other files alone', async () => {
    const cacheDir = mkdtempSync(path.join(tmpdir(), 'gprep-diagrams-'));
    await renderDiagrams([{ owner: 'w00-d1', n: 1, source: FLOW }, { owner: 'w00-d1', n: 2, source: 'flowchart TB\n  X' }], { cacheDir, render: echo() });
    writeFileSync(path.join(cacheDir, 'notes.txt'), 'keep');
    await renderDiagrams([{ owner: 'w00-d1', n: 1, source: FLOW }], { cacheDir, render: echo() });
    expect(readdirSync(cacheDir).sort()).toEqual([`${diagramKey('w00-d1', FLOW)}.svg`, 'notes.txt']);
  });

  it('names the card and the diagram that mermaid could not parse', async () => {
    const render: RenderFn = async () => [{ status: 'rejected', reason: new Error('Parse error on line 2:\n...') }];
    const res = await renderDiagrams([{ owner: 'w07-e2', n: 3, source: 'flowchart LR\n A -->|x(y)| B' }], { cacheDir: null, render });
    expect(res.errors).toEqual(['w07-e2: схема 3: Parse error on line 2:']);
  });

  it('says how to install Chromium when the browser is missing', async () => {
    const render = vi.fn<RenderFn>().mockRejectedValue(new Error("browserType.launch: Executable doesn't exist at C:\\pw\\chrome.exe"));
    const res = await renderDiagrams([{ owner: 'w06-d1', n: 1, source: FLOW }], { cacheDir: null, render });
    expect(res.errors).toEqual([expect.stringContaining('npx playwright install chromium')]);
    expect(res.unavailable).toMatch(/нет Chromium/);
  });
});

describe('rehypeDiagrams inside compileMarkdown', () => {
  const svgs = new Map([[diagramKey('w06-d1', FLOW), '<svg id="d-x"><style>#d-x{}</style></svg>']]);

  it('swaps the code block for a figure with the SVG, after the sanitizer', () => {
    const { html } = compileMarkdown(md(FLOW) + '\n\n<script>alert(1)</script>\n', { diagrams: { svgs, owner: 'w06-d1' } });
    expect(html).toContain('<figure class="diagram" tabindex="0" aria-label="Схема 1, блок-схема"><svg role="img" aria-label="Схема 1, блок-схема" id="d-x"><style>#d-x{}</style></svg></figure>');
    expect(html).not.toContain('language-mermaid');
    expect(html).not.toContain('<script>');
  });

  it('leaves the block as code when the document has no diagrams (problem cards, conspectuses)', () => {
    expect(compileMarkdown(md(FLOW)).html).toContain('language-mermaid">flowchart LR');
  });

  it('fails when a diagram has no SVG', () => {
    expect(() => compileMarkdown(md('flowchart LR\n  Q'), { diagrams: { svgs, owner: 'w06-d1' } })).toThrow(/diagram 1 has no SVG/);
  });
});

describe('naturalWidth', () => {
  it('pins the width mermaid put into max-width, so a wide diagram scrolls instead of shrinking', () => {
    const svg = '<svg id="d-1" width="100%" class="flowchart" style="max-width: 442.7px;" viewBox="0 0 442.7 814"><g/></svg>';
    expect(naturalWidth(svg)).toBe('<svg id="d-1" width="443" class="flowchart" viewBox="0 0 442.7 814"><g/></svg>');
  });

  it('keeps other style rules and leaves an SVG without max-width alone', () => {
    expect(naturalWidth('<svg width="100%" style="max-width: 10px; background: white">')).toBe('<svg width="10" style="background: white">');
    expect(naturalWidth('<svg width="20"><g/></svg>')).toBe('<svg width="20"><g/></svg>');
  });
});
