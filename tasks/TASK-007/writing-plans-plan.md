# Теория system design: конспекты тем — план реализации

**Task:** TASK-007

> **For Claude:** Use `using-git-worktrees` to create isolated workspace, then implement with `coder` skill. Для страниц (задачи 9–13) — `coder-frontend`.

**Goal:** Добавить в группу «System design» боковой панели пункт «Теория» (`#/sd/topics`), страницы тем `#/sd/topics/:id` и выложить пилотные конспекты `sd-radio` и `sd-component-api` с тегом «черновик».

**Architecture:** Конспект — `content/system-design/theory/<sd-id>.md`. Сборка проверяет frontmatter, H1 и скелет из семи H2 и компилирует его в ленивый чанк `?sdtopic`, как «Базу». Индекс SD получает `topicDocs` (статус и дата сверки тем с файлом). Страницы живут в фиче `features/system-design`. Страница есть у каждой темы плана: у темы без конспекта это заглушка с «Где тренировать». Источники: `specs/architect-architecture.md` §16 и `tasks/TASK-007/brainstorming-design.md` (формат конспекта).

**Tech Stack:** Vite 8 (свой плагин контента), unified/remark/rehype, mermaid-isomorphic (ADR-013), React 19, react-router 8 (hash), Vitest (`build`, `app`), Playwright, LHCI.

---

## Перед началом

- Ветка: `git switch -c feat/sd-theory` от актуального `main`.
- Команды запускаются из корня репозитория.
- Тесты сборки: `npm test -w site -- --project build <файл>`. Тесты приложения: `npm test -w site -- --project app <файл>`. Первый прогон `app` после правок иногда падает из-за переоптимизации Vite. Если упало на чужом тесте, запустите ещё раз, прежде чем разбираться.
- Схемы mermaid в тестах сборки рисует заглушка. Для `npm run build -w site` нужен Chromium: `npx playwright install chromium`.
- Каждый коммит заканчивается строкой `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. В примерах ниже она опущена.

## Карта задач

| # | Что | Слой |
|---|---|---|
| 1 | Типы и скелет конспекта | content |
| 2 | Ссылки на темы, карточки SD и «Базу» в `rewriteHref` | build |
| 3 | `compileSdTopic` | build |
| 4 | Проверка ссылок между всеми скоупами (`brokenLinks`) | build |
| 5 | Плагин: `theory/*.md`, `topicDocs`, `?sdtopic`, схемы тем | build |
| 6 | Пилотный конспект `sd-radio` | content |
| 7 | Пилотный конспект `sd-component-api` | content |
| 8 | Рантайм: `content/sd.ts` и `domain/sd.ts` | app |
| 9 | Строка темы и тег состояния (общие для двух списков) | app |
| 10 | Страница `#/sd/topics` | app |
| 11 | Страница `#/sd/topics/:id` | app |
| 12 | Маршруты, боковая панель, `g k`, иконка, справка | app |
| 13 | Чипы тем на карточке — ссылки | app |
| 14 | e2e и LHCI | test |
| 15 | Документы: MANIFEST, дизайн-спека, README | docs |
| 16 | Полная проверка, коммит, (по запросу) пуш и деплой | — |

---

### Task 1: Типы и скелет конспекта

**Files:**
- Modify: `content/schema.ts` (после `SdPlan`, около строки 375)
- Modify: `site/src/content/types.ts` (импорт из схемы и блок SD около строк 85–106)

**Step 1: Добавить типы в `content/schema.ts`** (сразу после `interface SdPlan`):

```ts
// ---------- system-design/theory/<sd-id>.md: a topic conspectus (TASK-007) ----------

/** The H2 skeleton of a conspectus, in order. The third slot is «Варианты и компромиссы», or «Шаги» for a process topic. */
export const SD_TOPIC_SECTIONS = [
  'Зачем на интервью', 'Ключевые идеи', ['Варианты и компромиссы', 'Шаги'], 'Ответ уровня L5',
  'Частые ошибки', 'Проверь себя', 'Источники',
] as const;

export type SdTopicStatus = 'draft' | 'ready';

/** Title and week live in plan.json only. */
export interface SdTopicFrontmatter {
  id: SdTopicId;          // equals the file name and a topic of plan.json
  status: SdTopicStatus;  // draft: shown with the «черновик» tag until the owner has read it
  checked: ISODate;       // when the changeable facts were last checked
}
```

Проверьте, что `ISODate` объявлен в схеме выше (`grep -n "type ISODate" content/schema.ts`).

**Step 2: Типы для сайта в `site/src/content/types.ts`.**

Добавить `SdTopicFrontmatter, SdTopicStatus` в оба списка: в `import type { … } from '../../../content/schema'` и в `export type { … }`. Затем заменить `SdIndex`:

```ts
/** Status and check date of a topic that has a conspectus (TASK-007). */
export interface SdTopicMeta { status: SdTopicStatus; checked: ISODate }

export interface SdIndex {
  plan: SdPlan;
  items: SdIndexItem[];
  /** Only the topics with a theory/<id>.md; a topic of the plan without one shows a stub page. */
  topicDocs: Partial<Record<SdTopicId, SdTopicMeta>>;
}

export interface SdTopicDoc {
  frontmatter: SdTopicFrontmatter;
  html: string;
  toc: Heading[];
  links: string[];
  diagrams: number;
}
```

**Step 3: Убрать `topicIds` в плагине** (`site/build/content-plugin.ts`, строки 81 и 100): `topicIds: []` → `topicDocs: {}`. Поле нигде не читается (`grep -rn topicIds site/src site/build` должен ничего не найти).

**Step 4: Проверить типы.**

Run: `npm run typecheck -w site`
Expected: без ошибок.

**Step 5: Commit**

```bash
git add content/schema.ts site/src/content/types.ts site/build/content-plugin.ts
git commit -m "feat(sd-theory): conspectus types and skeleton (TASK-007)"
```

---

### Task 2: Ссылки на темы, карточки SD и «Базу»

**Files:**
- Modify: `site/build/content-core.ts:35-52` (`*_LINK`, `rewriteHref`)
- Test: `site/build/content-core.test.ts` (найдите `describe('rewriteHref'`; если его нет, создайте блок)

**Step 1: Написать падающий тест.**

```ts
describe('rewriteHref: system design and «База» (TASK-007)', () => {
  it('maps a topic, an SD card and a base topic to their pages', () => {
    expect(rewriteHref('./sd-client-cache.md')).toBe('#/sd/topics/sd-client-cache');
    expect(rewriteHref('../cards/w00-d1-modal-dialog/design.md')).toBe('#/sd/w00-d1');
    expect(rewriteHref('../cards/ex-11-offline-first-sync/design.md')).toBe('#/sd/ex-11');
    expect(rewriteHref('../../base/internet.md')).toBe('#/base/internet');
  });

  it('keeps patterns as they were and refuses a sibling file that is not a topic', () => {
    expect(rewriteHref('../../theory/two-pointers.md')).toBe('#/patterns/two-pointers');
    expect(rewriteHref('./notes.md')).toBeNull();
    expect(rewriteHref('../cards/w99-d1-x/design.md')).toBeNull();
  });
});
```

**Step 2: Запустить, убедиться, что падает.**

Run: `npm test -w site -- --project build build/content-core.test.ts`
Expected: FAIL, `expected null to be '#/sd/topics/sd-client-cache'`.

**Step 3: Реализация** (к остальным `*_LINK`):

```ts
const SD_TOPIC_LINK = /^\.\/(sd-[a-z0-9]+(?:-[a-z0-9]+)*)\.md$/;
const SD_CARD_LINK = /^(?:\.\.\/)+cards\/(w(?:0\d|1[0-4])-d\d+|ex-\d{2})-[^/]+\/design\.md$/;
const BASE_LINK = /^(?:\.\.\/)+base\/([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/;
```

В `rewriteHref`, перед `return null`:

```ts
  const topic = href.match(SD_TOPIC_LINK);
  if (topic) return `#/sd/topics/${topic[1]}`;
  const sdCard = href.match(SD_CARD_LINK);
  if (sdCard) return `#/sd/${sdCard[1]}`;
  const base = href.match(BASE_LINK);
  if (base) return `#/base/${base[1]}`;
```

**Step 4: Запустить тесты сборки целиком.**

Run: `npm test -w site -- --project build`
Expected: PASS. Тест «fails on a relative link» в `system-design.test.ts` по-прежнему проходит: `../w01-d1-x/design.md` не содержит `cards/`.

**Step 5: Commit**

```bash
git add site/build/content-core.ts site/build/content-core.test.ts
git commit -m "feat(sd-theory): links to topics, SD cards and «База» (TASK-007)"
```

---

### Task 3: `compileSdTopic`

**Files:**
- Modify: `site/build/content-core.ts` (после `buildSdIndex`)
- Test: `site/build/sd-theory.test.ts` (новый)

**Step 1: Написать падающие тесты.**

```ts
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { SdPlan } from '../src/content/types';
import { checkSdTopicSections, compileSdTopic } from './content-core';
import { diagramKey } from './diagrams';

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
  it('compiles a conspectus without its H1, with the H2 contents', () => {
    const doc = compileSdTopic(topicText(), PLAN);
    expect(doc.frontmatter).toEqual({ id: 'sd-component-api', status: 'draft', checked: '2026-12-15' });
    expect(doc.toc.filter((h) => h.level === 2).map((h) => h.title)).toEqual(SECTIONS);
    expect(doc.html).not.toContain('<h1');
    expect(doc.diagrams).toBe(1);
  });

  it('accepts «Шаги» in the third slot (a process topic)', () => {
    expect(() => compileSdTopic(topicText({}, (b) => b.replace('## Варианты и компромиссы', '## Шаги')), PLAN)).not.toThrow();
  });

  it('draws the diagrams owned by the topic id', () => {
    const svgs = new Map([[diagramKey('sd-component-api', FLOW), '<svg id="d-1"></svg>']]);
    expect(compileSdTopic(topicText(), PLAN, svgs).html).toContain('<figure class="diagram"');
  });

  it('parses a CRLF file like an LF one', () => {
    expect(compileSdTopic(topicText().replace(/\n/g, '\r\n'), PLAN)).toEqual(compileSdTopic(topicText(), PLAN));
  });

  it.each([
    [{ id: 'sd-nope' }, /sd-topic sd-nope: id is not a topic in plan.json/],
    [{ status: 'done' }, /status must be draft or ready/],
    [{ checked: '15.12.2026' }, /checked must be YYYY-MM-DD/],
  ])('fails on bad frontmatter %o', (fm, error) => {
    expect(() => compileSdTopic(topicText(fm), PLAN)).toThrow(error);
  });

  it('fails when the H1 is not the plan title', () => {
    expect(() => compileSdTopic(topicText({}, (b) => b.replace(/^# .+/, '# API')), PLAN))
      .toThrow(/sd-topic sd-component-api: h1 must be «.+», got «API»/);
  });

  it('fails on a missing, extra or reordered section, «Где тренировать» included', () => {
    const broken = [
      (b: string) => b.replace('## Частые ошибки', '## Ошибки'),
      (b: string) => `${b}\n## Где тренировать\n\nсписок\n`,
      (b: string) => b.replace('## Зачем на интервью', '## Ключевые идеи 2'),
    ];
    for (const edit of broken) {
      expect(() => compileSdTopic(topicText({}, edit), PLAN)).toThrow(/sd-topic sd-component-api: sections must be/);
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
  });
});
```

**Step 2: Запустить, убедиться, что падает.**

Run: `npm test -w site -- --project build build/sd-theory.test.ts`
Expected: FAIL, `compileSdTopic is not a function` (нет экспорта).

**Step 3: Реализация в `content-core.ts`.**

Импорт: `SD_TOPIC_SECTIONS` из `../../content/schema.ts` (рядом с `SD_SECTIONS`); `SdTopicDoc, SdTopicFrontmatter` — в `import type` из `../src/content/types`.

```ts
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
```

Сначала проверьте сигнатуру `compileMarkdown(md, { slug, diagrams })` и тип `CompileResult` в начале файла: они уже используются в `compileSdCard`.

**Step 4: Запустить тесты.**

Run: `npm test -w site -- --project build build/sd-theory.test.ts`
Expected: PASS (12 тестов).

YAML: `checked: 2026-12-15` без кавычек пакет `yaml` разбирает как строку (схема core). Тест «compiles a conspectus» это фиксирует: тестовый файл пишет дату без кавычек.

**Step 5: Commit**

```bash
git add site/build/content-core.ts site/build/sd-theory.test.ts
git commit -m "feat(sd-theory): compileSdTopic with the skeleton check (TASK-007)"
```

---

### Task 4: Проверка ссылок между всеми скоупами

Сейчас `compileAll` проверяет ссылки только у задач, паттернов и «Базы» (`content-plugin.ts:192-204`) и только на `problems`/`patterns`. SD компилируется после проверки. Ссылки карточек SD и конспектов не проверяются вовсе.

**Files:**
- Modify: `site/build/content-core.ts` (новая чистая функция `brokenLinks`)
- Modify: `site/build/content-plugin.ts:192-210`
- Test: `site/build/sd-theory.test.ts`

**Step 1: Падающий тест.**

```ts
import { brokenLinks, type LinkTargets } from './content-core';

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
    expect(brokenLinks(['#/sd/w09-d9', '#/sd/topics/sd-nope', '#/base/nope', '#/sd/topics', '#/nope/x'], targets))
      .toEqual(['#/sd/w09-d9', '#/sd/topics/sd-nope', '#/base/nope', '#/sd/topics', '#/nope/x']);
  });
});
```

**Step 2: Запустить → FAIL** (`brokenLinks is not a function`).

**Step 3: Реализация в `content-core.ts`.**

```ts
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
```

**Step 4: Перестроить конец `compileAll` в `content-plugin.ts`.**

Заменить блок от `// Every internal link must point at something that exists.` до `const sd = compileSd(...)` включительно:

```ts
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
```

`sd.topics` появится в задаче 5. Пока добавьте в `CompiledContent['sd']` поле `topics: Map<string, SdTopicDoc>` и возвращайте `topics: new Map()` в обеих ветках `compileSd`. Импорты: `brokenLinks, type LinkTargets` из `./content-core.ts`, `SdTopicDoc` из типов.

**Step 5: Тесты сборки целиком, на реальном контенте.**

Run: `npm test -w site -- --project build`
Expected: PASS. Если упал «real content» с `broken link`, значит в существующей карточке SD или в «Базе» есть ссылка в никуда, которую раньше не проверяли. Исправьте ссылку в контенте (не ослабляйте проверку) и отметьте это в сообщении коммита.

**Step 6: Commit**

```bash
git add site/build/content-core.ts site/build/content-plugin.ts site/build/sd-theory.test.ts
git commit -m "feat(build): check internal links across all scopes (TASK-007)"
```

---

### Task 5: Плагин — конспекты, `topicDocs`, `?sdtopic`, схемы тем

**Files:**
- Modify: `site/build/content-plugin.ts` (шапка-комментарий, `collectSdDiagrams`, `compileSd`, `load`)
- Test: `site/build/sd-theory.test.ts`

**Step 1: Падающие тесты** (на временной копии контента с одним конспектом, чтобы не зависеть от задачи 6):

```ts
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { compileAll, contentPlugin } from './content-plugin';
import type { RenderFn } from './diagrams';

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
    expect(sd.index.topicDocs).toMatchObject({ 'sd-component-api': { status: 'draft', checked: '2026-12-15' } });
    expect([...sd.topics.values()].map((d) => d.frontmatter.id)).toContain('sd-component-api');
  });

  it('fails when the file name is not the id', () => {
    expect(() => compileAll(withTopic(topicText(), 'sd-radio.md'))).toThrow(/theory\/sd-radio\.md: frontmatter id is sd-component-api/);
  });

  it('fails on a link to a card or a topic that does not exist, and accepts real ones', () => {
    const good = topicText({}, (b) => b.replace('Текст про Источники.',
      '[Modal](../cards/w00-d1-modal-dialog/design.md), [RADIO](./sd-radio.md), [Интернет](../../base/internet.md)'));
    expect(() => compileAll(withTopic(good))).not.toThrow();
    const bad = topicText({}, (b) => b.replace('Текст про Источники.', '[x](../cards/w14-d9-nope/design.md)'));
    expect(() => compileAll(withTopic(bad))).toThrow(/sd-component-api: broken link #\/sd\/w14-d9/);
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
```

Если в файле нужен общий `topicText` для двух `describe`, он уже объявлен наверху файла (задача 3).

**Step 2: Запустить → FAIL** (`topicDocs` пустой).

**Step 3: Реализация в `content-plugin.ts`.**

1. Шапка-комментарий: добавить строку `//   system-design/theory/<id>.md?sdtopic -> SdTopicDoc (one lazy chunk per topic, TASK-007)`.
2. Хелпер рядом с `sdCardDirs`:

```ts
/** The conspectus files, sorted; empty when there is no system-design/theory/. */
function sdTopicFiles(contentDir: string): string[] {
  const root = path.join(contentDir, SD_DIR, 'theory');
  return existsSync(root) ? readdirSync(root).filter((f) => f.endsWith('.md')).sort() : [];
}
```

3. `collectSdDiagrams`: к результату по карточкам добавить схемы тем, владелец — id темы:

```ts
  const topics = sdTopicFiles(contentDir).flatMap((f) => {
    try {
      const { fm, body } = parseProblemMd(readFileSync(path.join(contentDir, SD_DIR, 'theory', f), 'utf8')) as { fm: { id: string }; body: string };
      return collectMermaid(body).map((source, i) => ({ owner: String(fm.id), n: i + 1, source }));
    } catch {
      return []; // compileAll reports it
    }
  });
  return [...cards, ...topics];
```

(переименуйте текущий результат `sdCardDirs(...).flatMap(...)` в `const cards = …`.)

4. `compileSd`: после цикла по карточкам и `checkSdExtraGroups`:

```ts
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
```

5. `load`: добавить `'sdtopic'` в список запросов и ветку:

```ts
      if (query === 'sdtopic') {
        const doc = all.sd.topics.get(posix(file));
        if (!doc) throw new Error(`no compiled system design topic for ${file}`);
        return `export default ${JSON.stringify(doc)};`;
      }
```

6. Импорт `compileSdTopic` из `./content-core.ts`.

Чтобы список запросов не разрастался, условие можно заменить на `const QUERIES = new Set(['card', 'theory', 'sd', 'base', 'sdtopic'])` и `if (!QUERIES.has(query)) return;`.

**Step 4: Тесты сборки целиком.**

Run: `npm test -w site -- --project build`
Expected: PASS.

**Step 5: Commit**

```bash
git add site/build/content-plugin.ts site/build/sd-theory.test.ts
git commit -m "feat(sd-theory): compile conspectuses into topicDocs and ?sdtopic chunks (TASK-007)"
```

---

### Task 6: Пилотный конспект `sd-radio`

Контентная задача: кода нет, проверяет сборка. Формат — `tasks/TASK-007/brainstorming-design.md`, разделы «Скелет», «Язык и стиль», «Граница с карточками и Базой», «Как пишется черновик».

**Files:**
- Create: `content/system-design/theory/sd-radio.md`

**Step 1: Собрать материал.**

Run: `grep -l "sd-radio" content/system-design/cards/*/design.md | wc -l`
Expected: 24.

Прочитайте у 4–5 обязательных карточек W0–W3 (`w00-d1` … `w03-d1`) разделы «Ход ответа по минутам», «Вопросы интервьюеру», «Уровни ответа», «Частые ошибки». Выпишите названия шагов «Хода ответа» в точности, как в карточках: «Вопросы и требования → Архитектура → Модель данных → Интерфейсы → Глубина → Итог».

**Step 2: Написать файл.**

```markdown
---
id: sd-radio
status: draft
checked: 2026-12-15
---

# <title из plan.json для sd-radio — скопировать точно>

## Зачем на интервью
## Ключевые идеи
## Шаги
## Ответ уровня L5
## Частые ошибки
## Проверь себя
## Источники
```

Содержание:
- **Ключевые идеи** (4–7): каждая — «X, потому что Y». Обязательно расшифровка букв: R — Requirements, A — Architecture, D — Data model, I — Interface (API), O — Optimizations, и соответствие шагам «Хода ответа» карточек. Одна схема mermaid по желанию: шаги на шкале времени.
- **Шаги**: таблица `Шаг · Минуты (30 / 45) · Что сказать · Что записать или нарисовать`. Сумма минут — 30 и 45.
- **Ответ уровня L5**: 3–5 фраз по-английски (например, как начать с вопросов и как закончить итогом). Под ними таблица `Слабо (L4) · L5`, 3–4 строки, по-русски.
- **Проверь себя**: 4–6 нумерованных вопросов. Под каждым строка `Ориентир: …` (1–2 строки).
- **Источники**: 2–6 ссылок. Первая помечена «прочитать, если есть 20 минут». Ссылки на карточки — относительные: `../cards/w00-d1-modal-dialog/design.md`.
- Объём 4–8 KB: `wc -c content/system-design/theory/sd-radio.md`.

**Step 3: Проверить сборкой.**

Run: `npm test -w site -- --project build build/sd-theory.test.ts build/system-design.test.ts`
Expected: PASS. Ошибки формата приходят как `sd-topic sd-radio: …`.

**Step 4: Commit**

```bash
git add content/system-design/theory/sd-radio.md
git commit -m "content(sd-theory): sd-radio conspectus, draft (TASK-007)"
```

---

### Task 7: Пилотный конспект `sd-component-api`

**Files:**
- Create: `content/system-design/theory/sd-component-api.md`

**Step 1: Собрать материал.** `grep -l "sd-component-api" content/system-design/cards/*/design.md` даёт 9 карточек. Из их «Интерфейсов», «Глубины» и «Follow-up» выпишите повторяющиеся решения: controlled/uncontrolled, composition (compound components, slots) против props-конфигурации, render props и headless, события и колбэки, a11y-контракт (роли, фокус), версия и обратная совместимость API.

**Step 2: Написать файл** — тот же frontmatter (`id: sd-component-api`), H1 из `plan.json`, третий раздел «Варианты и компромиссы»: таблица `Подход · Когда брать · Цена · Пример задачи` на 3–6 строк. В «Пример задачи» — ссылка на карточку. Под таблицей **выбор по умолчанию** и когда от него уходить. Остальные разделы — как в задаче 6. Изменчивые факты (поведение ARIA-ролей) — со ссылкой на WAI-ARIA APG или MDN.

**Step 3: Проверить сборкой** — как в задаче 6, плюс `wc -c` (4–8 KB).

**Step 4: Commit**

```bash
git add content/system-design/theory/sd-component-api.md
git commit -m "content(sd-theory): sd-component-api conspectus, draft (TASK-007)"
```

---

### Task 8: Рантайм — `content/sd.ts` и `domain/sd.ts`

**Files:**
- Modify: `site/src/content/sd.ts`
- Modify: `site/src/domain/sd.ts`
- Test: `site/src/domain/sd.test.ts`, `site/src/content/sd.test.ts` (создайте, если его нет)

**Step 1: Падающие тесты.**

`site/src/domain/sd.test.ts`:

```ts
import { sdTopicState } from './sd';

describe('sdTopicState', () => {
  it('is missing without a conspectus, else its status', () => {
    expect(sdTopicState(undefined)).toBe('missing');
    expect(sdTopicState({ status: 'draft', checked: '2026-12-15' })).toBe('draft');
    expect(sdTopicState({ status: 'ready', checked: '2026-12-15' })).toBe('ready');
  });
});
```

`site/src/content/sd.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { sdCardsOfTopic, sdTopicOrder, sdTopicWeek, sdTopicMeta } from './sd';

describe('SD topics at runtime', () => {
  it('orders the 23 topics by plan week and knows each one’s week', () => {
    expect(sdTopicOrder).toHaveLength(23);
    expect(sdTopicOrder.slice(0, 3)).toEqual(['sd-google-round', 'sd-radio', 'sd-component-api']);
    expect(sdTopicWeek('sd-rendering')).toBe('W1');
  });

  it('lists the cards of a topic: mandatory in plan order, then extra', () => {
    const cards = sdCardsOfTopic('sd-radio');
    expect(cards).toHaveLength(24);
    const firstExtra = cards.findIndex((c) => c.tier === 'extra');
    expect(cards.slice(0, firstExtra).every((c) => c.tier === 'mandatory')).toBe(true);
    expect(cards.slice(firstExtra).every((c) => c.tier === 'extra')).toBe(true);
    expect(cards[0].id).toBe('w00-d1');
  });

  it('has meta only for topics with a conspectus', () => {
    expect(sdTopicMeta('sd-radio')?.status).toBe('draft');
    expect(sdTopicMeta('sd-rendering')).toBeUndefined();
  });
});
```

Порядок тем W0 в `plan.json` (`weeks[0].topics`): `sd-google-round`, `sd-radio`, `sd-component-api`; тест на него опирается.

**Step 2: Запустить → FAIL.**

Run: `npm test -w site -- --project app src/domain/sd.test.ts src/content/sd.test.ts`

**Step 3: Реализация.**

`domain/sd.ts`:

```ts
import type { SdTopicMeta } from '../content/types';

/** What a topic shows next to its title: no conspectus yet, a draft the owner has not read, or ready. */
export type SdTopicState = 'missing' | SdTopicMeta['status'];
export const sdTopicState = (meta: SdTopicMeta | undefined): SdTopicState => meta?.status ?? 'missing';
```

(`domain/sd.ts` уже берёт типы через `import type … from '../content/types'`: добавьте `SdTopicMeta` в этот импорт.)

`content/sd.ts`, после `sdTopicUsage`:

```ts
/** Topics in plan order (W0 first): the neighbours of a topic page and the theory list. */
export const sdTopicOrder: SdTopicId[] = sdPlan.weeks.flatMap((w) => w.topics);
const topicWeek = new Map(sdPlan.weeks.flatMap((w) => w.topics.map((t) => [t, w.id] as const)));
export const sdTopicWeek = (id: SdTopicId) => topicWeek.get(id) ?? null;
export const sdTopicMeta = (id: SdTopicId) => sd.topicDocs[id];
/** «Где тренировать»: the cards that rely on a topic, mandatory in plan order first, then extra (items are already in that order). */
export const sdCardsOfTopic = (id: SdTopicId) => sdItems.filter((i) => i.theory.includes(id));
```

`sdTopicUsage` замените на `(id) => sdCardsOfTopic(id).length`, чтобы не дублировать фильтр.

Загрузчик тем, после `useSdCard`:

```ts
const topicModules = import.meta.glob<SdTopicDoc>('../../../content/system-design/theory/*.md', {
  query: '?sdtopic',
  import: 'default',
});
const topicLoaders = new Map(
  Object.entries(topicModules).flatMap(([p, load]) => {
    const id = /theory\/(sd-[a-z0-9-]+)\.md$/.exec(p)?.[1];
    return id ? [[id, load] as const] : [];
  }),
);

/** The compiled conspectus, or null when the topic has none yet. Suspends while its chunk loads. */
export function useSdTopic(id: string): SdTopicDoc | null {
  const load = topicLoaders.get(id);
  return load ? use(cached(`sdtopic:${id}`, load)) : null;
}
```

Импорт типов: `SdTopicDoc` из `./types`.

`buildSdIndex` уже сортирует по неделе и номеру с пулом «доп.» в конце, поэтому `sdCardsOfTopic` порядок не пересчитывает: тест это закрепляет.

**Step 4: Запустить → PASS**, затем `npm run typecheck -w site`.

**Step 5: Commit**

```bash
git add site/src/content/sd.ts site/src/domain/sd.ts site/src/domain/sd.test.ts site/src/content/sd.test.ts
git commit -m "feat(sd-theory): topic order, meta, cards of a topic, lazy conspectus loader (TASK-007)"
```

---

### Task 9: Строка темы и тег состояния

Строки тем сейчас рисует `TheoryTopics` внутри `SdPage.tsx:24-39` (название, id, «в N задачах», тег «конспект готовится»). Выносим их в общий компонент для `#/sd` и `#/sd/topics`. Название становится ссылкой, тег показывает состояние.

**Files:**
- Create: `site/src/features/system-design/SdTopicList.tsx`
- Modify: `site/src/features/system-design/SdPage.tsx:24-39, 73`
- Modify: `site/src/styles/app.css:705-708` (`.sd-topic`)
- Test: `site/src/features/system-design/SdPage.test.tsx`

**Step 1: Падающий тест** — дополнить первый тест `SdPage: by weeks`:

```ts
    const radio = within(w0).getByRole('link', { name: 'RADIO: каркас ответа' });
    expect(radio).toHaveAttribute('href', '/sd/topics/sd-radio');
    expect(within(radio.closest('li')!).getByText('черновик')).toBeInTheDocument();
    const w1 = region(/^W1 · /);
    expect(within(w1).getAllByText('конспект готовится').length).toBeGreaterThan(0);
```

(Название `RADIO: каркас ответа` уже проверяется в этом тесте: это title темы в `plan.json`.)

**Step 2: Запустить → FAIL** (ссылки нет).

Run: `npm test -w site -- --project app src/features/system-design/SdPage.test.tsx`

**Step 3: Реализация.**

`SdTopicList.tsx`:

```tsx
import { Link } from 'react-router';
import { sdTopicMeta, sdTopicTitle, sdTopicUsage } from '../../content/sd';
import type { SdTopicId } from '../../content/types';
import { sdTopicState, type SdTopicState } from '../../domain/sd';
import { plural } from '../../ui/format';

const TAG: Record<SdTopicState, string | null> = { missing: 'конспект готовится', draft: 'черновик', ready: null };

/** The state of a topic next to its title; a ready conspectus needs no tag. */
export function SdTopicTag({ id }: { id: SdTopicId }) {
  const text = TAG[sdTopicState(sdTopicMeta(id))];
  return text ? <span className="tag">{text}</span> : null;
}

/** Theory topics as rows: the title links to the topic page (every plan topic has one, TASK-007). */
export function SdTopicList({ topics }: { topics: readonly SdTopicId[] }) {
  return (
    <ul className="sd-topics">
      {topics.map((t) => {
        const used = sdTopicUsage(t);
        return (
          <li key={t} className="sd-topic">
            <Link className="sd-topic__title" to={`/sd/topics/${t}`}>{sdTopicTitle(t)}</Link>
            <span className="mono sd-topic__id">{t}</span>
            <span className="t-small meta">{used ? `в ${used} ${plural(used, 'задаче', 'задачах', 'задачах')}` : 'пока ни в одной задаче'}</span>
            <SdTopicTag id={t} />
          </li>
        );
      })}
    </ul>
  );
}
```

В `SdPage.tsx` удалите `TheoryTopics` вместе с ненужными импортами (`sdTopicTitle`, `sdTopicUsage`, `plural`, `SdWeek`, если они больше нигде не нужны) и замените строку 73:

```tsx
            {w.topics.length > 0 && <SdTopicList topics={w.topics} />}
```

CSS: у `.sd-topic` последняя колонка `auto` уже вмещает тег или пустоту. Ссылке нужен только цвет ссылки вместо `--ink-2`:

```css
.sd-topic__title { color: var(--ink); }
```

(Проверьте, как ссылки оформлены в `.prow`, и возьмите тот же стиль, чтобы строки тем и задач выглядели одинаково.)

**Step 4: Запустить → PASS.**

**Step 5: Commit**

```bash
git add site/src/features/system-design/SdTopicList.tsx site/src/features/system-design/SdPage.tsx site/src/features/system-design/SdPage.test.tsx site/src/styles/app.css
git commit -m "feat(sd-theory): topic rows link to topic pages, with a state tag (TASK-007)"
```

---

### Task 10: Страница `#/sd/topics`

**Files:**
- Create: `site/src/features/system-design/SdTopicsPage.tsx`
- Modify: `site/src/app/router.tsx` (маршрут, порядок важен: см. шаг 3)
- Test: `site/src/features/system-design/SdTopicsPage.test.tsx` (новый)

**Step 1: Падающий тест.**

```tsx
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../test/renderApp';

describe('SdTopicsPage', () => {
  it('lists the 23 topics by theory week with their state, and counts the conspectuses', async () => {
    renderApp('/sd/topics');
    expect(await screen.findByRole('heading', { level: 1, name: 'Теория system design' })).toBeInTheDocument();
    expect(screen.getByText('Конспектов: 2 из 23')).toBeInTheDocument();
    const w0 = screen.getByRole('region', { name: /^W0 · / });
    expect(within(w0).getByRole('link', { name: 'RADIO: каркас ответа' })).toHaveAttribute('href', '/sd/topics/sd-radio');
    for (let n = 0; n <= 5; n++) expect(screen.getByRole('region', { name: new RegExp(`^W${n} · `) })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /^W6 · / })).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /./ }).filter((a) => a.getAttribute('href')?.startsWith('/sd/topics/'))).toHaveLength(23);
  });
});
```

**Step 2: Запустить → FAIL** (маршрута нет, NotFound).

**Step 3: Реализация.**

`SdTopicsPage.tsx`:

```tsx
import { weekById } from '../../content';
import { sdPlan, sdTopicMeta, sdTopicOrder } from '../../content/sd';
import { formatRange } from '../../ui/format';
import { SectionHeader } from '../../ui/Nav';
import { SdTopicList } from './SdTopicList';

/** #/sd/topics: the theory of the SD plan by week (W0–W5). Sits next to the cards in the sidebar's System design group. */
export default function SdTopicsPage() {
  const ready = sdTopicOrder.filter((t) => sdTopicMeta(t)).length;
  return (
    <section className="page page--sd">
      <header className="page__head">
        <p className="t-label eyebrow">System design · теория</p>
        <h1 className="t-h1">Теория system design</h1>
        <p className="t-small meta">
          Конспектов: {ready} из {sdTopicOrder.length}. Тема без конспекта открывается всё равно: там список задач, где она нужна.
        </p>
      </header>
      {sdPlan.weeks.filter((w) => w.topics.length > 0).map((w) => {
        const week = weekById.get(w.id);
        return (
          <section key={w.id} className="sd-week" aria-labelledby={`sdt-${w.id}-h`}>
            <SectionHeader id={`sdt-${w.id}-h`}>
              {w.id}{week && ` · ${formatRange(week.start, week.end)}`} · {w.focus}
            </SectionHeader>
            <SdTopicList topics={w.topics} />
          </section>
        );
      })}
    </section>
  );
}
```

Счётчик в тесте («Конспектов: 2 из 23») ищет текст целиком. Если `getByText` его не найдёт из-за второго предложения в том же `<p>`, вынесите счётчик в отдельный `<p>` или проверяйте через регулярное выражение `/^Конспектов: 2 из 23/`.

`router.tsx`, перед `{ path: 'sd/:id', … }`:

```tsx
          { path: 'sd/topics', lazy: page(() => import('../features/system-design/SdTopicsPage')) },
```

Статический сегмент выигрывает у `:id` по рангу маршрута независимо от порядка, но держите маршруты рядом и в этом порядке для читаемости.

**Step 4: Запустить → PASS.**

**Step 5: Commit**

```bash
git add site/src/features/system-design/SdTopicsPage.tsx site/src/features/system-design/SdTopicsPage.test.tsx site/src/app/router.tsx
git commit -m "feat(sd-theory): #/sd/topics theory list (TASK-007)"
```

---

### Task 11: Страница `#/sd/topics/:id`

**Files:**
- Create: `site/src/features/system-design/SdTopicPage.tsx`
- Modify: `site/src/app/router.tsx`
- Test: `site/src/features/system-design/SdTopicPage.test.tsx` (новый)

**Step 1: Падающие тесты.**

```tsx
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../test/renderApp';

const open = async (path: string, title: string) => {
  const r = renderApp(path);
  await screen.findByRole('heading', { level: 1, name: title });
  return r;
};

describe('SdTopicPage', () => {
  it('shows a conspectus with its week, check date, draft tag, contents and where to train', async () => {
    await open('/sd/topics/sd-radio', 'RADIO: каркас ответа');
    expect(screen.getByText(/^W0 · .* · теория$/)).toBeInTheDocument();
    expect(screen.getByText(/сверено 15\.12\.2026/)).toBeInTheDocument();
    expect(screen.getByText('черновик')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Шаги' })).toBeInTheDocument();
    const train = screen.getByRole('navigation', { name: 'Где тренировать' });
    const links = within(train).getAllByRole('link');
    expect(links).toHaveLength(24);
    expect(links[0]).toHaveAttribute('href', '/sd/w00-d1');
    expect(links.at(-1)!.textContent).toMatch(/^доп\. · ex-/);
  });

  it('links its neighbours in plan order and keeps «Теория» in the crumbs', async () => {
    await open('/sd/topics/sd-radio', 'RADIO: каркас ответа');
    expect(screen.getByRole('link', { name: 'Теория' })).toHaveAttribute('href', '/sd/topics');
    expect(screen.getByRole('link', { name: /API компонента/ })).toHaveAttribute('href', '/sd/topics/sd-component-api');
  });

  it('opens a topic without a conspectus as a stub with where to train', async () => {
    await open('/sd/topics/sd-rendering', 'Рендеринг');
    expect(screen.getByText('Конспект готовится')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: 'Ключевые идеи' })).not.toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Где тренировать' })).toBeInTheDocument();
  });

  it('says so for a topic that is not in the plan', async () => {
    renderApp('/sd/topics/sd-nope');
    expect(await screen.findByRole('heading', { name: 'Тема не найдена' })).toBeInTheDocument();
  });
});
```

Названия взяты из `plan.json`: `sd-radio` — «RADIO: каркас ответа», `sd-component-api` — «API компонента», `sd-rendering` — «Рендеринг». Дата «15.12.2026» — та, что записана в `checked` пилота. Полную дату `ui/format.ts` пока не форматирует (есть `formatDay`, `formatShort`, `formatRange`), поэтому шаг 3 добавляет `formatDate`.

**Step 2: Запустить → FAIL.**

**Step 3: Реализация** `SdTopicPage.tsx` (по образцу `features/base/BaseTopicPage.tsx`):

```tsx
import { Link, useParams } from 'react-router';
import { weekById } from '../../content';
import {
  sdCardsOfTopic, sdGroupTitle, sdTopicMeta, sdTopicOrder, sdTopicTitle, sdTopicWeek, useSdTopic,
} from '../../content/sd';
import type { SdTopicId } from '../../content/types';
import { formatDate, formatRange } from '../../ui/format';
import { Html } from '../../ui/Html';
import { ContextBar, NotFound, type NavTarget } from '../../ui/Nav';
import { SectionToc } from '../../ui/SectionToc';
import { SdTopicTag } from './SdTopicList';

const target = (id: SdTopicId | undefined): NavTarget | null =>
  id ? { to: `/sd/topics/${id}`, id, title: sdTopicTitle(id) } : null;

/** «Где тренировать»: built from the cards' theory, never written by hand (the build refuses it as a section). */
function WhereToTrain({ id }: { id: SdTopicId }) {
  const cards = sdCardsOfTopic(id);
  if (!cards.length) return <p className="t-small meta">Пока ни в одной задаче.</p>;
  return (
    <nav aria-label="Где тренировать" className="chips-inline sd-train">
      <span className="t-label">Где тренировать</span>
      {cards.map((c) => (
        <Link key={c.id} className="chip" to={`/sd/${c.id}`}>
          {c.tier === 'extra' ? `доп. · ${c.id} ${c.title}` : `${c.week} ${c.title}`}
        </Link>
      ))}
    </nav>
  );
}

function TopicView({ id }: { id: SdTopicId }) {
  const doc = useSdTopic(id); // null: no conspectus yet; suspends while the chunk loads
  const meta = sdTopicMeta(id);
  const weekId = sdTopicWeek(id)!;
  const week = weekById.get(weekId);
  const at = sdTopicOrder.indexOf(id);
  return (
    <div className="page page--sd-topic">
      <ContextBar
        crumbs={[{ label: 'System design', to: '/sd' }, { label: 'Теория', to: '/sd/topics' }, { label: sdTopicTitle(id) }]}
        prev={target(sdTopicOrder[at - 1])}
        next={target(sdTopicOrder[at + 1])}
      />
      <div className="with-toc">
        <article className="with-toc__main">
          <header className="page__head">
            <p className="t-label eyebrow">{weekId}{week && ` · ${formatRange(week.start, week.end)}`} · теория</p>
            <h1 className="t-h1">{sdTopicTitle(id)}</h1>
            <p className="meta-line">
              {meta && <span className="t-small meta">сверено {formatDate(meta.checked)}</span>}
              <SdTopicTag id={id} />
            </p>
            <WhereToTrain id={id} />
          </header>
          {doc
            ? <Html html={doc.html} className="theory t-prose base-doc" />
            : <p className="muted">Конспект готовится. Пока можно тренироваться на задачах выше.</p>}
        </article>
        {doc && (
          <aside className="toc-col">
            <SectionToc items={doc.toc} />
          </aside>
        )}
      </div>
    </div>
  );
}

export default function SdTopicPage() {
  const { id = '' } = useParams();
  if (!sdTopicOrder.includes(id as SdTopicId)) return <NotFound title="Тема не найдена" />;
  return <TopicView key={id} id={id as SdTopicId} />;
}
```

`sdGroupTitle` не нужен, если подпись доп. задачи — `доп. · <id> <title>`. Уберите его из импорта, иначе lint упадёт.

`ui/format.ts` — новый форматтер (и тест в `ui/format.test.ts`: `formatDate('2026-12-15')` → `'15.12.2026'`):

```ts
const dateFmt = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
/** "15.12.2026" */
export const formatDate = (iso: ISODate) => dateFmt.format(asUtc(iso));
``` `SdTopicTag` у темы без конспекта показывает «конспект готовится», и в заглушке получится два одинаковых текста. Поэтому в заглушке тег не выводится (`{meta && <SdTopicTag id={id} />}`), а тест ищет «Конспект готовится» в тексте под шапкой.

Стиль `.base-doc` годится для таблиц и схем конспекта; отдельный класс не нужен. Для `.sd-train` добавьте отступ сверху (`margin-top: var(--s-3)`) в `app.css` рядом с `.sd-topic`.

`router.tsx`, после `sd/topics`:

```tsx
          { path: 'sd/topics/:id', lazy: page(() => import('../features/system-design/SdTopicPage')) },
```

**Step 4: Запустить → PASS**, затем `npm run lint -w site`.

**Step 5: Commit**

```bash
git add site/src/features/system-design/SdTopicPage.tsx site/src/features/system-design/SdTopicPage.test.tsx site/src/app/router.tsx site/src/styles/app.css site/src/ui/format.ts site/src/ui/format.test.ts
git commit -m "feat(sd-theory): #/sd/topics/:id with where to train and a stub without a conspectus (TASK-007)"
```

---

### Task 12: Боковая панель, `g k`, иконка, справка

**Files:**
- Modify: `site/src/app/Sidebar.tsx:17-42` (`NavItem`, `NAV`, `sectionOf`, `aria-label` у ссылки)
- Modify: `site/src/app/Layout.tsx:58-65` (`useGoKeys`)
- Modify: `site/src/app/HotkeysHelp.tsx:6`
- Modify: `site/src/ui/Icon.tsx` (иконка `theory`)
- Test: `site/src/app/Layout.test.tsx`

**Step 1: Падающие тесты** — изменить первый тест и добавить два:

```ts
    expect(within(sections).getAllByRole('link').map((a) => a.getAttribute('aria-label'))).toEqual(
      ['Сегодня', 'Роадмап', 'Задачи', 'Паттерны', 'Задачи system design', 'Теория system design', 'База'],
    );
    // …
    expect(within(within(sections).getByRole('group', { name: 'System design' })).getAllByRole('link')).toHaveLength(2);
```

```ts
  it('marks «Теория» on a topic page and «Задачи» on an SD card', async () => {
    const { router } = renderApp('/sd/topics/sd-radio');
    await screen.findByRole('heading', { level: 1, name: 'RADIO: каркас ответа' });
    const sections = screen.getByRole('navigation', { name: 'Разделы' });
    expect(within(sections).getByRole('link', { name: 'Теория system design' })).toHaveAttribute('aria-current', 'page');
    await act(() => router.navigate('/sd/w00-d1'));
    await screen.findByRole('heading', { level: 1, name: 'Modal Dialog' });
    expect(within(sections).getByRole('link', { name: 'Задачи system design' })).toHaveAttribute('aria-current', 'page');
  });

  it('opens the theory with g k, even on a page where k alone means «previous»', async () => {
    const { router } = renderApp('/problems/w01-01');
    await screen.findByRole('heading', { level: 1 });
    fireEvent.keyDown(window, { key: 'g' });
    fireEvent.keyDown(window, { key: 'k' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/sd/topics'));
  });
```

Обновите и другие тесты, где ссылка ищется по имени `System design` (`grep -rn "name: 'System design'" site/src`).

**Step 2: Запустить → FAIL.**

Run: `npm test -w site -- --project app src/app/Layout.test.tsx`

**Step 3: Реализация.**

`Sidebar.tsx`:

```ts
/** `name`: the accessible name when the visible label repeats one from another group («Задачи»). */
type NavItem = { to: string; label: string; name?: string; icon: IconName; keys: string };
```

```ts
  {
    title: 'System design',
    items: [
      { to: '/sd', label: 'Задачи', name: 'Задачи system design', icon: 'sd', keys: 'g s' },
      { to: '/sd/topics', label: 'Теория', name: 'Теория system design', icon: 'theory', keys: 'g k' },
    ],
  },
```

В ссылке: `title={n.name ?? n.label}` и `aria-label={n.name ?? n.label}`.

`sectionOf` — тема проверяется первой:

```ts
  if (/^\/sd\/topics(\/|$)/.test(pathname)) return '/sd/topics';
  if (/^\/sd(\/|$)/.test(pathname)) return '/sd';
```

Комментарий над `NAV` и JSDoc `Sidebar` дополнить: «System design: задачи и теория».

`Layout.tsx`: в `useGoKeys` добавить `k: () => navigate('/sd/topics'),`.

`HotkeysHelp.tsx`: строку `['g s · g b', 'System design · База']` заменить двумя:

```ts
  ['g s · g k', 'System design: задачи · теория'],
  ['g b', 'База'],
```

`Icon.tsx`: в `PATHS` добавить `theory` в стиле соседних 24×24 иконок с обводкой, например раскрытый конспект с линиями текста:

```tsx
  theory: <><rect x="5" y="3" width="14" height="18" rx="1.5" /><path d="M8.5 8h7M8.5 12h7M8.5 16h4" /></>,
```

**Step 4: Запустить → PASS**, затем все тесты `app`: `npm test -w site -- --project app`.

**Step 5: Commit**

```bash
git add site/src/app/Sidebar.tsx site/src/app/Layout.tsx site/src/app/HotkeysHelp.tsx site/src/ui/Icon.tsx site/src/app/Layout.test.tsx
git commit -m "feat(sd-theory): «Теория» next to the SD cards in the sidebar, g k (TASK-007)"
```

---

### Task 13: Чипы тем на карточке — ссылки

**Files:**
- Modify: `site/src/features/system-design/SdCardPage.tsx:108`
- Test: `site/src/features/system-design/SdCardPage.test.tsx`

**Step 1: Падающий тест** — в «links to the algorithm week a card relies on…» добавить:

```ts
    expect(screen.getByRole('link', { name: 'RADIO: каркас ответа' })).toHaveAttribute('href', '/sd/topics/sd-radio');
```

(у `w00-d1` в `theory` есть `sd-radio`.)

**Step 2: Запустить → FAIL.**

**Step 3: Реализация.**

```tsx
              {item.theory.map((t) => <Link key={t} className="chip" to={`/sd/topics/${t}`} title={t}>{sdTopicTitle(t)}</Link>)}
```

**Step 4: Запустить → PASS.**

**Step 5: Commit**

```bash
git add site/src/features/system-design/SdCardPage.tsx site/src/features/system-design/SdCardPage.test.tsx
git commit -m "feat(sd-theory): topic chips on a card link to the topic (TASK-007)"
```

---

### Task 14: e2e и LHCI

**Files:**
- Modify: `site/e2e/smoke.spec.ts` (после теста system design, строка ~108)
- Modify: `site/lighthouserc.cjs:10`

**Step 1: e2e.**

```ts
test('system design theory: from the sidebar to a topic and on to a card (TASK-007)', async ({ page }) => {
  await page.goto('#/');
  await page.getByRole('link', { name: 'Теория system design' }).click();
  await expect(h1(page)).toHaveText('Теория system design');
  await page.getByRole('link', { name: 'RADIO: каркас ответа' }).click();
  await expect(h1(page)).toHaveText('RADIO: каркас ответа');
  await expect(page.getByRole('heading', { level: 2, name: 'Шаги' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Где тренировать' }).getByRole('link').first().click();
  await expect(h1(page)).toHaveText('Modal Dialog');
});
```

**Step 2: LHCI** — в `url` добавить `` `${base}#/sd/topics` `` и `` `${base}#/sd/topics/sd-radio` ``.

**Step 3: Запустить.**

Run: `npm run build -w site && npm run e2e -w site -- --project chromium`
Expected: все тесты PASS.

Run: `npm run lhci -w site`
Expected: все URL проходят пороги (performance ≥ 0.9, accessibility ≥ 0.95).

**Step 4: Commit**

```bash
git add site/e2e/smoke.spec.ts site/lighthouserc.cjs
git commit -m "test(sd-theory): e2e path through the theory, LHCI on its pages (TASK-007)"
```

---

### Task 15: Документы

**Files:**
- Modify: `specs/MANIFEST.md` (строка TASK-007 в «Tasks»: статус «Реализовано: инфраструктура и пилот `sd-radio`, `sd-component-api` (черновики)»)
- Modify: `specs/frontend-design-spec.md` (раздел SD: пункт «Теория» в группе панели, строка темы с тегом, страница темы, «Где тренировать»)
- Modify: `specs/architect-architecture.md` §16: абзац «Реализовано (дата)» с фактическими размерами (начальный JS, чанк конспекта из вывода `check:bundle` и `vite build`) и отличиями от плана, если они были
- Modify: `README.md`: где лежат конспекты и как добавить новый (одна строка с путём к скелету в дизайне TASK-007)

**Step 1:** Внести правки.

**Step 2: Commit**

```bash
git add specs/ README.md
git commit -m "docs(sd-theory): theory section in specs and README (TASK-007)"
```

---

### Task 16: Полная проверка

Повторите шаги CI из `.github/workflows/deploy.yml` в его порядке:

```bash
npm run test:lib -w tools
npm run verify -w tools
npm run lint -w site
npm run typecheck -w site
npm test -w site
npm run build -w site
npm run check:bundle -w site
npm run e2e -w site
```

Expected:
- `test:lib` — 16 passed; `verify` — 141/141 (конспекты SD инструменты не читают).
- `npm test -w site` — всё PASS. Если со второго прогона падает только `app`-тест, который этой задачи не касается, это известный шум переоптимизации Vite: запустите ещё раз.
- `check:bundle` — начальный JS ≈ 136 KB из 200 (рост ≤ 0.3 KB), режим решения в своём лимите.

Затем вручную в `npm run dev -w site`:
- обе пилотные страницы в светлой и тёмной теме;
- схема (если есть) читается, таблица «Варианты и компромиссы» и «Шаги» не вылезает за колонку;
- клавиатура: `g k`, Tab по «Где тренировать»;
- заглушка `#/sd/topics/sd-rendering`.

**Коммит, пуш и деплой — только по запросу владельца.** Пилот выкладывается с `status: draft`. После вычитки владелец присылает замечания («тема · раздел · что не так»). В коммите правок `status` меняется на `ready`.

---

## После пилота (вне этого плана)

Пакеты контента по одному коммиту и деплою на пакет, формат тот же (задачи 6–7):

| Пакет | Темы | Срок |
|---|---|---|
| W0 | `sd-google-round` (только открытые материалы Google; остальное помечено как предположение) | до 23.12 |
| W1 | `sd-rendering`, `sd-network-api`, `sd-client-cache`, `sd-request-control` | до 04.01 |
| W2 | `sd-state`, `sd-lists`, `sd-perf`, `sd-a11y-i18n` | до 11.01 |
| W3 | `sd-security`, `sd-media`, `sd-offline`, `sd-delivery` | до 18.01 |

Тесты, которые зависят от числа конспектов («Конспектов: 2 из 23» в задаче 10), обновляются в каждом пакете. Чтобы этого не делать, считайте ожидание в тесте через `Object.keys(sd.topicDocs).length`.
