import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { SD_SECTIONS } from '../../content/schema';
import type { SdFrontmatter, SdPlan } from '../src/content/types';
import { buildSdIndex, checkSdExtraGroups, checkSdPlan, compileSdCard, crossCheckSd } from './content-core';
import { compileAll, contentPlugin } from './content-plugin';
import { diagramKey, type RenderFn } from './diagrams';

const CONTENT = path.resolve(__dirname, '../../content');
const PLAN = JSON.parse(readFileSync(path.join(CONTENT, 'system-design/plan.json'), 'utf8')) as SdPlan;
const FLOW = 'flowchart LR\n  A --> B';

const FM: SdFrontmatter = {
  id: 'w00-d1', slug: 'modal-dialog', title: 'Modal Dialog', week: 'W0', tier: 'mandatory', level: 'L0', timer: 30,
  evidence: 'D', evidence_note: 'связи с Google не нашли', theory: ['sd-radio'],
  related: { js: ['focus management'] }, sources: [{ title: 'MDN', url: 'https://developer.mozilla.org/', used: 'тема' }],
};

/** A design.md with the full skeleton; `edit` may break the body. */
function cardText(fm: Partial<SdFrontmatter> = {}, edit: (body: string) => string = (b) => b): string {
  const yaml = Object.entries({ ...FM, ...fm }).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n');
  const half = (title: keyof typeof SD_SECTIONS) =>
    `## ${title}\n\n` + SD_SECTIONS[title].map((h) => `### ${h}\n\nТекст про ${h}.\n`).join('\n');
  const body = `# Modal Dialog\n\n${half('Задача')}\n${half('Решение')}`
    .replace('### Архитектура\n\nТекст про Архитектура.\n', '### Архитектура\n\n```mermaid\n' + FLOW + '\n```\n');
  return `---\n${yaml}\n---\n\n${edit(body)}`;
}

describe('compileSdCard', () => {
  it('splits the card into the task and the solution, each with its own table of contents', () => {
    const card = compileSdCard(cardText());
    expect(card.frontmatter.id).toBe('w00-d1');
    expect(card.task.toc.map((h) => h.title)).toEqual([...SD_SECTIONS['Задача']]);
    expect(card.solution.toc.map((h) => h.title)).toEqual([...SD_SECTIONS['Решение']]);
    expect(card.task.html).toContain('Текст про Prompt');
    expect(card.task.html).not.toContain('Ход ответа');
    expect(card.task.html).not.toContain('Modal Dialog'); // the page renders the title itself
    expect(card.diagrams).toBe(1);
  });

  it('turns mermaid into the ready SVG when diagrams are given, and keeps code otherwise', () => {
    const svgs = new Map([[diagramKey('w00-d1', FLOW), '<svg id="d-1"></svg>']]);
    expect(compileSdCard(cardText(), svgs).solution.html).toContain('<figure class="diagram" tabindex="0" aria-label="Схема 1, блок-схема"><svg role="img" aria-label="Схема 1, блок-схема" id="d-1"></svg></figure>');
    expect(compileSdCard(cardText()).solution.html).toContain('language-mermaid');
  });

  it('parses a CRLF file like an LF one', () => {
    expect(compileSdCard(cardText().replace(/\n/g, '\r\n'))).toEqual(compileSdCard(cardText()));
  });

  it('fails on a missing or reordered subsection, naming the card and the half', () => {
    expect(() => compileSdCard(cardText({}, (b) => b.replace('### Out of scope\n', '### Вне скоупа\n'))))
      .toThrow(/w00-d1 \/ Задача: subsections must be/);
    expect(() => compileSdCard(cardText({}, (b) => b.replace('## Решение', '## Ответ')))).toThrow(/w00-d1: sections must be Задача, Решение/);
  });

  it('fails on a relative link', () => {
    expect(() => compileSdCard(cardText({}, (b) => b.replace('Текст про Prompt.', '[см.](../w01-d1-x/design.md)'))))
      .toThrow(/w00-d1 \/ Задача: unsupported link/);
  });
});

describe('crossCheckSd', () => {
  const ctx = { plan: PLAN };
  const check = (fm: Partial<SdFrontmatter>, dir?: string) => {
    const full = { ...FM, ...fm };
    return crossCheckSd(full, dir ?? `${full.id}-${full.slug}`, ctx);
  };

  it('accepts a consistent card', () => expect(check({})).toEqual([]));

  it.each<[string, Partial<SdFrontmatter>, RegExp]>([
    ['id shape', { id: 'w15-d1' }, /must look like w00-d1 or ex-01/],
    ['extra inside a week', { id: 'w06-e1' }, /must look like/],
    ['a problem id', { id: 'w06-01' as string }, /must look like/], // the id shapes never overlap: scopes stay apart
    ['week vs id', { week: 'W7' }, /week is W7, the id says W0/],
    ['extra vs id', { id: 'ex-01', week: 'W14', tier: 'extra' }, /week is W14, the id says extra/],
    ['tier vs id', { tier: 'extra' }, /tier is extra, the id says mandatory/],
    ['theory after the card', { theory: ['sd-radio', 'sd-realtime'] }, /theory sd-realtime is in W4, after the card's week W0/],
    ['week outside the plan', { id: 'w00-d1', week: 'W15' }, /week W15 is not in plan.json/],
    ['timer vs level', { level: 'L1' }, /timer 30 does not fit level L1/],
    ['unknown topic', { theory: ['sd-nope'] }, /unknown theory topic sd-nope/],
    ['source url', { sources: [{ title: 'x', url: 'http://x', used: 'y' }] }, /source url must be https or null/],
  ])('reports %s', (_name, fm, re) => {
    expect(check(fm).join('\n')).toMatch(re);
  });

  it('lets an extra card use any theory: it has no week', () => {
    expect(check({ id: 'ex-01', week: 'extra', tier: 'extra', theory: ['sd-backend-3'] })).toEqual([]);
  });

  it('accepts a source without a url (our own plan)', () => {
    expect(check({ sources: [{ title: 'План', url: null, used: 'тема' }] })).toEqual([]);
  });

  it('reports a folder that does not match id and slug', () => {
    expect(check({}, 'w00-d1-modal')).toEqual(['w00-d1: folder must be w00-d1-modal-dialog, got w00-d1-modal']);
  });
});

describe('checkSdPlan', () => {
  const weeks = Array.from({ length: 17 }, (_, i) => `W${i}`);

  it('accepts the real plan', () => expect(checkSdPlan(PLAN, weeks)).toEqual([]));

  it('reports missing weeks and topics placed twice or nowhere', () => {
    const plan: SdPlan = {
      ...PLAN,
      weeks: PLAN.weeks.slice(0, 14).map((w) => (w.id === 'W1' ? { ...w, topics: [...w.topics, 'sd-radio'] } : w)),
      topics: [...PLAN.topics, { id: 'sd-extra', title: 'Лишняя' }],
    };
    expect(checkSdPlan(plan, weeks)).toEqual([
      expect.stringMatching(/weeks must be W0, .*W14; got W0, .*W13$/),
      'plan.json: topic sd-radio is in two weeks',
      'plan.json: topic sd-extra is in no week',
    ]);
  });

  it('reports a plan without a well-formed extra pool', () => {
    const { extra: _extra, ...noExtra } = PLAN;
    expect(checkSdPlan(noExtra as SdPlan, weeks)).toEqual(['plan.json: extra must be { title, note, groups: [{ title, ids }] }']);
    expect(checkSdPlan({ ...PLAN, extra: { ...PLAN.extra, groups: {} as never } }, weeks)).toHaveLength(1);
  });

  it('reports two extra groups with the same title (the page keys groups by title)', () => {
    const plan: SdPlan = { ...PLAN, extra: { ...PLAN.extra, groups: [{ title: 'A', ids: ['ex-01'] }, { title: 'A', ids: ['ex-02'] }] } };
    expect(checkSdPlan(plan, weeks)).toEqual(['plan.json: extra group title «A» is used twice']);
  });

  it('reports extra groups with a foreign or repeated id', () => {
    const plan: SdPlan = { ...PLAN, extra: { ...PLAN.extra, groups: [{ title: 'A', ids: ['ex-01', 'w00-d1'] }, { title: 'B', ids: ['ex-01'] }] } };
    expect(checkSdPlan(plan, weeks)).toEqual([
      'plan.json: extra group lists w00-d1, not an ex-NN card',
      'plan.json: ex-01 is in two extra groups',
    ]);
  });
});

describe('checkSdExtraGroups', () => {
  const plan: SdPlan = { ...PLAN, extra: { ...PLAN.extra, groups: [{ title: 'A', ids: ['ex-01', 'ex-02'] }] } };
  it('wants every extra card in a group and every grouped id to exist', () => {
    expect(checkSdExtraGroups(plan, ['w00-d1', 'ex-01', 'ex-02'])).toEqual([]);
    expect(checkSdExtraGroups(plan, ['w00-d1', 'ex-01', 'ex-03'])).toEqual([
      'ex-03: extra card is in no group of plan.json',
      'plan.json: extra group lists ex-02, but there is no such card',
    ]);
  });
});

describe('buildSdIndex', () => {
  it('orders by week, then number; the extra pool last', () => {
    const fm = (id: string, week: SdFrontmatter['week'], tier: SdFrontmatter['tier']) => ({ ...FM, id, week, tier });
    const ids = buildSdIndex([
      fm('ex-10', 'extra', 'extra'), fm('ex-02', 'extra', 'extra'), fm('w06-d2', 'W6', 'mandatory'),
      fm('w10-d1', 'W10', 'mandatory'), fm('w06-d1', 'W6', 'mandatory'), fm('w00-d1', 'W0', 'mandatory'),
    ]).map((i) => `${i.order}:${i.id}`);
    expect(ids).toEqual(['1:w00-d1', '2:w06-d1', '3:w06-d2', '4:w10-d1', '5:ex-02', '6:ex-10']);
  });
});

describe('system design on the real content', () => {
  const { index, sd } = compileAll(CONTENT);

  it('compiles all 48 cards: 21 mandatory, 27 extra, 90 diagrams', () => {
    expect(sd.cards.size).toBe(48);
    expect(sd.index.items.filter((i) => i.tier === 'mandatory')).toHaveLength(21);
    expect([...sd.cards.values()].reduce((n, c) => n + c.diagrams, 0)).toBe(90);
  });

  it('puts a mandatory card in every week from W0 and every extra card in the pool (mandatory + extra)', () => {
    const byWeek: Record<string, string> = {};
    for (const w of [...new Set(sd.index.items.map((i) => i.week))]) {
      const of = sd.index.items.filter((i) => i.week === w);
      byWeek[w] = `${of.filter((i) => i.tier === 'mandatory').length}+${of.filter((i) => i.tier === 'extra').length}`;
    }
    expect(byWeek).toEqual({
      W0: '1+0', W1: '1+0', W2: '1+0', W3: '1+0', W4: '1+0', W5: '1+0', W6: '2+0', W7: '2+0', W8: '2+0', W9: '2+0',
      W10: '1+0', W11: '2+0', W12: '1+0', W13: '2+0', W14: '1+0', extra: '0+27',
    });
  });

  it('keeps the scopes apart: no SD id among the problems, the plan still has 62', () => {
    const problemIds = new Set(index.problems.map((p) => p.id));
    expect(sd.index.items.filter((i) => problemIds.has(i.id))).toEqual([]);
    expect(index.problems.filter((p) => p.kind === 'plan')).toHaveLength(62);
    expect(JSON.stringify(index)).not.toMatch(/w00-d1|ex-01/);
  });
});

describe('contentPlugin: system design modules', { timeout: 60_000 }, () => { // compiles all the content
  /** Stub renderer: one tiny SVG per source, no browser. */
  const stub: RenderFn = async (sources) => sources.map((_, i) => ({ status: 'fulfilled', value: { svg: `<svg id="gpdiag-${i}"></svg>` } }));

  it('serves virtual:sd-index and a card chunk with diagrams as SVG', async () => {
    const plugin = contentPlugin({ contentDir: CONTENT, render: stub, cacheDir: null });
    const resolve = plugin.resolveId as (id: string) => string | undefined;
    const load = plugin.load as (id: string) => Promise<string | undefined>;
    const sdIndex = await load(resolve('virtual:sd-index')!);
    expect(sdIndex).toMatch(/^export default \{"plan":\{"version":1/);
    const file = path.join(CONTENT, 'system-design/cards/w00-d1-modal-dialog/design.md').split(path.sep).join('/');
    const card = JSON.parse((await load(`${file}?sd`))!.replace(/^export default /, '').replace(/;$/, ''));
    expect(card.frontmatter.id).toBe('w00-d1');
    expect(card.solution.html).toMatch(/<figure class="diagram" tabindex="0" aria-label="Схема 1, [^"]+"><svg role="img" aria-label="Схема 1, [^"]+" id="d-[0-9a-f]{16}"/);
  });

  it('without Chromium the dev server shows diagrams as code, the build still fails', async () => {
    const noBrowser: RenderFn = async () => { throw new Error("browserType.launch: Executable doesn't exist"); };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const dev = contentPlugin({ contentDir: CONTENT, render: noBrowser, cacheDir: null });
    (dev.configResolved as (c: object) => void)({ command: 'serve', mode: 'development' });
    await (dev.buildStart as () => Promise<void>).call({});
    const file = path.join(CONTENT, 'system-design/cards/w00-d1-modal-dialog/design.md').split(path.sep).join('/');
    const html = JSON.parse((await (dev.load as (id: string) => Promise<string>)(`${file}?sd`)).replace(/^export default /, '').replace(/;$/, '')).solution.html;
    expect(html).toContain('language-mermaid');
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/нет Chromium.*показаны кодом/));
    warn.mockRestore();

    const build = contentPlugin({ contentDir: CONTENT, render: noBrowser, cacheDir: null });
    (build.configResolved as (c: object) => void)({ command: 'build', mode: 'production' });
    await expect((build.buildStart as () => Promise<void>).call({})).rejects.toThrow(/нет Chromium/);
  });

  it('fails the build on a diagram mermaid cannot parse', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'gprep-sd-'));
    cpSync(CONTENT, dir, { recursive: true });
    const failing: RenderFn = async (sources) => sources.map((s) =>
      s.includes('jump(id)') ? { status: 'rejected', reason: new Error('Parse error on line 8:') } : { status: 'fulfilled', value: { svg: '<svg></svg>' } });
    const file = path.join(dir, 'system-design/cards/ex-03-read-only-lookup/design.md');
    writeFileSync(file, readFileSync(file, 'utf8').replace('-->|"shard = jump(id)"|', '-->|shard = jump(id)|'));
    const plugin = contentPlugin({ contentDir: dir, render: failing, cacheDir: null });
    await expect((plugin.buildStart as () => Promise<void>).call({})).rejects.toThrow(/ex-03: схема 1: Parse error on line 8:/);
  });
});
