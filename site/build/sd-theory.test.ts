import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { SdPlan } from '../src/content/types';
import { brokenLinks, checkSdTopicSections, compileSdTopic, type LinkTargets } from './content-core';
import { compileAll, contentPlugin } from './content-plugin';
import { diagramKey, type RenderFn } from './diagrams';

// TASK-007: theory conspectuses of the SD plan (system-design/theory/<sd-id>.md).

const CONTENT = path.resolve(__dirname, '../../content');
const PLAN = JSON.parse(readFileSync(path.join(CONTENT, 'system-design/plan.json'), 'utf8')) as SdPlan;
const SECTIONS = ['Зачем на интервью', 'Ключевые идеи', 'Варианты и компромиссы', 'Ответ уровня L5', 'Частые ошибки', 'Проверь себя', 'Источники'];
const FLOW = 'flowchart LR\n  A --> B';

/** A conspectus of sd-component-api with the full skeleton; `edit` may break the body. */
function topicText(fm: Record<string, unknown> = {}, edit: (body: string) => string = (b) => b): string {
  const yaml = Object.entries({ id: 'sd-component-api', status: 'draft', checked: '2026-12-15', ...fm })
    .map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`).join('\n');
  const title = PLAN.topics.find((t) => t.id === 'sd-component-api')!.title;
  const body = `# ${title}\n\n` + SECTIONS.map((s) => `## ${s}\n\nТекст про ${s}.\n`).join('\n')
    .replace('Текст про Ключевые идеи.', '```mermaid\n' + FLOW + '\n```');
  return `---\n${yaml}\n---\n\n${edit(body)}`;
}

describe('compileSdTopic', () => {
  it('compiles a conspectus without its H1, with the H2 contents; an unquoted date stays a string', () => {
    const doc = compileSdTopic(topicText(), PLAN);
    expect(doc.frontmatter).toEqual({ id: 'sd-component-api', status: 'draft', checked: '2026-12-15' });
    expect(doc.toc.filter((h) => h.level === 2).map((h) => h.title)).toEqual(SECTIONS);
    expect(doc.html).not.toContain('<h1');
    expect(doc.html).not.toContain('API компонента');
    expect(doc.diagrams).toBe(1);
  });

  it('accepts «Шаги» in the third slot (a process topic)', () => {
    expect(() => compileSdTopic(topicText({}, (b) => b.replace('## Варианты и компромиссы', '## Шаги')), PLAN)).not.toThrow();
  });

  it('draws the diagrams owned by the topic id', () => {
    const svgs = new Map([[diagramKey('sd-component-api', FLOW), '<svg id="d-1"></svg>']]);
    expect(compileSdTopic(topicText(), PLAN, svgs).html).toContain('<figure class="diagram"');
    expect(compileSdTopic(topicText(), PLAN).html).toContain('language-mermaid');
  });

  it('parses a CRLF file like an LF one', () => {
    expect(compileSdTopic(topicText().replace(/\n/g, '\r\n'), PLAN)).toEqual(compileSdTopic(topicText(), PLAN));
  });

  it.each([
    [{ id: 'sd-nope' }, /sd-topic sd-nope: id is not a topic in plan\.json/],
    [{ status: 'done' }, /sd-topic sd-component-api: status must be draft or ready/],
    [{ checked: '15.12.2026' }, /sd-topic sd-component-api: checked must be YYYY-MM-DD/],
  ])('fails on bad frontmatter %o', (fm, error) => {
    expect(() => compileSdTopic(topicText(fm), PLAN)).toThrow(error);
  });

  it('fails when the H1 is not the plan title', () => {
    expect(() => compileSdTopic(topicText({}, (b) => b.replace(/^# .+/, '# API')), PLAN))
      .toThrow(/sd-topic sd-component-api: h1 must be «API компонента», got «API»/);
  });

  it('fails on a missing, extra or reordered section, «Где тренировать» included', () => {
    const broken = [
      (b: string) => b.replace('## Частые ошибки', '## Ошибки'),
      (b: string) => `${b}\n## Где тренировать\n\nсписок\n`,
      (b: string) => b.replace('## Зачем на интервью\n\nТекст про Зачем на интервью.\n', ''),
    ];
    for (const edit of broken) {
      expect(() => compileSdTopic(topicText({}, edit), PLAN)).toThrow(/sd-topic sd-component-api: sections must be Зачем на интервью, .*Варианты и компромиссы \| Шаги/);
    }
  });

  it('fails on an unsupported link, naming the topic', () => {
    expect(() => compileSdTopic(topicText({}, (b) => b.replace('Текст про Источники.', '[x](./notes.md)')), PLAN))
      .toThrow(/sd-topic sd-component-api: unsupported link: \.\/notes\.md/);
  });
});

describe('checkSdTopicSections', () => {
  it('wants exactly the skeleton, with either third section', () => {
    expect(checkSdTopicSections(SECTIONS)).toBe(true);
    expect(checkSdTopicSections(SECTIONS.map((s, i) => (i === 2 ? 'Шаги' : s)))).toBe(true);
    expect(checkSdTopicSections(SECTIONS.slice(1))).toBe(false);
    expect(checkSdTopicSections([...SECTIONS, 'Где тренировать'])).toBe(false);
  });
});

describe('brokenLinks', () => {
  const targets: LinkTargets = {
    problems: new Set(['w01-01']), patterns: new Set(['two-pointers']), sd: new Set(['w00-d1']),
    sdTopics: new Set(['sd-radio']), base: new Set(['internet']), extra: new Set(['#/problems?scope=ladder&pattern=dp']),
  };

  it('accepts every kind of existing target', () => {
    expect(brokenLinks(['#/problems/w01-01', '#/patterns/two-pointers', '#/sd/w00-d1', '#/sd/topics/sd-radio',
      '#/base/internet', '#/problems?scope=ladder&pattern=dp'], targets)).toEqual([]);
  });

  it('returns the links whose target does not exist', () => {
    const bad = ['#/sd/w09-d9', '#/sd/topics/sd-nope', '#/base/nope', '#/sd/topics', '#/nope/x', '#/problems/sd-radio'];
    expect(brokenLinks(bad, targets)).toEqual(bad);
  });
});

/** A copy of content/ with one conspectus written in; returns the copy's path. */
function withTopic(text: string, file = 'sd-component-api.md'): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'gprep-sdt-'));
  cpSync(CONTENT, dir, { recursive: true });
  mkdirSync(path.join(dir, 'system-design/theory'), { recursive: true });
  writeFileSync(path.join(dir, 'system-design/theory', file), text);
  return dir;
}
const stub: RenderFn = async (sources) => sources.map((_, i) => ({ status: 'fulfilled', value: { svg: `<svg id="gpdiag-${i}"></svg>` } }));

describe('compileAll: conspectuses', () => {
  it('puts a topic with a file into topicDocs and its doc into sd.topics', () => {
    const { sd } = compileAll(withTopic(topicText()));
    expect(sd.index.topicDocs['sd-component-api']).toEqual({ status: 'draft', checked: '2026-12-15' });
    expect([...sd.topics.values()].map((d) => d.frontmatter.id)).toContain('sd-component-api');
  });

  it('fails when the file name is not the id', () => {
    expect(() => compileAll(withTopic(topicText(), 'sd-rendering.md'))).toThrow(/theory\/sd-rendering\.md: frontmatter id is sd-component-api/);
  });

  it('accepts links to a card, a topic and «База», and fails on a card that does not exist', () => {
    const good = topicText({}, (b) => b.replace('Текст про Источники.',
      '[Modal](../cards/w00-d1-modal-dialog/design.md), [RADIO](./sd-radio.md), [Интернет](../../base/internet.md)'));
    expect(() => compileAll(withTopic(good))).not.toThrow();
    const bad = topicText({}, (b) => b.replace('Текст про Источники.', '[x](../cards/w14-d9-nope/design.md)'));
    expect(() => compileAll(withTopic(bad))).toThrow(/sd-component-api: broken link #\/sd\/w14-d9/);
  });
});

describe('compileAll: links into system design from cards and «База»', () => {
  /** A copy of content/ with one file rewritten. */
  function withEdit(rel: string, edit: (text: string) => string): string {
    const dir = mkdtempSync(path.join(tmpdir(), 'gprep-sdl-'));
    cpSync(CONTENT, dir, { recursive: true });
    const file = path.join(dir, rel);
    writeFileSync(file, edit(readFileSync(file, 'utf8')));
    return dir;
  }
  const CARD = 'system-design/cards/w00-d1-modal-dialog/design.md';

  it('lets a card link to a topic, and names the topic when it is not in the plan', () => {
    const ok = withEdit(CARD, (t) => t.replace('### Prompt\n', '### Prompt\n\nСм. [RADIO](../../theory/sd-radio.md).\n'));
    expect(() => compileAll(ok)).not.toThrow();
    const bad = withEdit(CARD, (t) => t.replace('### Prompt\n', '### Prompt\n\nСм. [x](../../theory/sd-nope.md).\n'));
    expect(() => compileAll(bad)).toThrow(/w00-d1: broken link #\/sd\/topics\/sd-nope/);
  });

  it('lets «База» link to an SD card and a topic', () => {
    const dir = withEdit('base/internet.md', (t) => `${t}\n\nСм. [Modal](../system-design/cards/w00-d1-modal-dialog/design.md) и [RADIO](../system-design/theory/sd-radio.md).\n`);
    const { base } = compileAll(dir);
    const doc = [...base.docs.values()].find((d) => d.frontmatter.id === 'internet')!;
    expect(doc.links).toEqual(expect.arrayContaining(['#/sd/w00-d1', '#/sd/topics/sd-radio']));
  });
});

describe('contentPlugin: topic chunks', () => {
  it('serves a conspectus as ?sdtopic with its diagram as SVG', async () => {
    const dir = withTopic(topicText());
    const plugin = contentPlugin({ contentDir: dir, render: stub, cacheDir: null });
    const file = path.join(dir, 'system-design/theory/sd-component-api.md').split(path.sep).join('/');
    const out = await (plugin.load as (id: string) => Promise<string>)(`${file}?sdtopic`);
    const doc = JSON.parse(out.replace(/^export default /, '').replace(/;$/, ''));
    expect(doc.frontmatter.id).toBe('sd-component-api');
    expect(doc.html).toMatch(/<figure class="diagram"[^>]*><svg role="img"/);
  });
});

describe('conspectuses on the real content', () => {
  it('compiles the pilot topics as drafts with a check date', () => {
    const { sd } = compileAll(CONTENT);
    expect(Object.keys(sd.index.topicDocs).sort()).toEqual(expect.arrayContaining(['sd-component-api', 'sd-radio']));
    for (const meta of Object.values(sd.index.topicDocs)) expect(meta!.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
