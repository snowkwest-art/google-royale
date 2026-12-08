# Google L5 Prep Site Implementation Plan

**Task:** TASK-001

> **For Claude:** Use `using-git-worktrees` to create isolated workspace, then implement with `coder` skill.

**Goal:** Статический десктопный сайт на GitHub Pages: роадмап 17 недель, список из 85 задач, карточки задач с подсказками и решением, карта паттернов, контрольные точки и личный прогресс в localStorage с экспортом и импортом JSON.

**Architecture:** SPA на Vite + React 19 с hash-роутингом. Собственный Vite-плагин (`site/build/`) при сборке компилирует `content/` в индекс JSON и HTML-чанки на каждую карточку и конспект; в браузер не попадают ни YAML, ни markdown-движок. Слои `app → features → ui`, `features → progress / content / domain`, `domain` — чистые функции; границы проверяет ESLint. Прогресс — журнал попыток в одном ключе localStorage, статус вычисляется. Деплой — GitHub Actions с гейтами (тесты, lint, typecheck, бюджет бандла, Playwright, Lighthouse).

**Tech Stack:** Node 24, npm workspaces, Vite 8, React 19.3, react-router 8.5, TypeScript 6.0, unified (remark/rehype) + yaml только при сборке, Vitest 5 + Testing Library + jsdom 31, ESLint 10 + typescript-eslint + import-x + react-hooks, Playwright 1.65, Lighthouse CI 0.16, GitHub Actions + Pages.

---

## Перед началом

- Источники требований: `tasks/TASK-001/requirements-analyst-requirements.md` (FR/NFR/BR), `tasks/TASK-001/brainstorming-design.md` (экраны), `specs/architect-architecture.md` раздел `[TASK-001]` (ADR-001…009, слои). Номера FR/NFR/BR/ADR в коде и тестах ссылаются на них.
- **Node 24** (`.nvmrc`). react-router 8 требует Node ≥ 22.22, jsdom 31 — ≥ 22.22.2; на Node 22.19 установка выдаёт предупреждения `EBADENGINE`. Обновитесь до 24 до Task 1.
- Все команды — для Git Bash, из корня репозитория `google-prep/`, если не сказано иное.
- Весь код ниже проверен: план целиком воспроизведён с нуля в чистой папке (перенос, `npm install`, каждый шаг TDD, коммиты, e2e на Chromium/Firefox/WebKit и Lighthouse). Блоки `Expected` — реальный вывод этого прогона. Счётчики пакетов в `npm install` и хеши файлов у вас будут другими.
- Если `.claude/settings.json` задаёт `NODE_ENV=development`, сборка всё равно продакшен: `vite.config.ts` переопределяет его при `vite build` (без этого бандл раздувается с 118 до 176 KB gzip).

## Отклонения от дизайна и архитектуры

Найдены при прототипировании, учтены в коде плана и в `specs/`:

| Было | Стало | Почему |
|---|---|---|
| React 18 | React 19.3 | Нужны `use()` (Suspense для чанков карточек), `useEffectEvent` для хоткеев; react-router 8 требует React 19 |
| Node 22 в `.nvmrc` | Node 24 | Требования движков react-router 8 и jsdom 31 |
| TypeScript «последний» | `~6.0.3` | typescript-eslint 8.75 не поддерживает TS ≥ 6.1 / 7 |
| CSS Modules | Один глобальный stylesheet (`tokens.css`, `app.css`, `hljs.css`) с БЭМ-подобными классами | ~180 строк CSS на весь сайт; модули не окупаются |
| Граф паттернов: недели — колонки | Недели — строки | 11 колонок на ~950 px дают узлы уже 90 px; строки по 310 px читаются и помещаются в 1280 px без прокрутки |
| Блок «Опорные задачи» на странице паттерна | Убран | Этот раздел уже есть в самом конспекте; дублировался заголовок |
| — | Эффекты всегда с телом `{ … }` | В Chromium `window.scrollTo` теперь возвращает Promise; `useLayoutEffect(() => window.scrollTo(0, 0))` ронял страницу при навигации. Регрессионный тест — Task 19 |
| — | Хоткеи подписываются в `useLayoutEffect` | Пассивный эффект в WebKit мог выполниться позже отрисовки: на новой задаче `k` ещё обрабатывал слушатель предыдущей и уводил на две задачи назад. Ловит e2e j/k (Task 29) |
| — | Цели в боковой панели и таблице ≥ 24 px, цвет комментариев в подсветке #9aa1ad | Иначе Lighthouse Accessibility < 0.95 (WCAG 2.5.8 и контраст) |

## Карта задач

| # | Что | Слой |
|---|---|---|
| 1–2 | Корень репозитория, перенос `artifacts/`, CRLF в `tools/verify.mjs` | репо |
| 3 | Каркас `site/`: конфиги, ESLint с границами слоёв | site |
| 4–5 | Компиляция контента и Vite-плагин | `site/build` |
| 6–9 | Календарь, фильтры, метрики, раскладка графа | `src/domain` |
| 10–13 | Схема прогресса, действия, импорт/экспорт, store | `src/progress` |
| 14 | Доступ к контенту в рантайме | `src/content` |
| 15–18 | Форматирование, хуки, таймер, UI-примитивы, стили | `src/ui`, `src/styles` |
| 19 | Каркас приложения, роутер, заглушки страниц | `src/app` |
| 20–27 | Страницы: Сегодня, Роадмап, Неделя, Задачи, Карточка, Паттерны, КТ, Настройки | `src/features` |
| 28–31 | Бюджет бандла, e2e, Lighthouse, CI/деплой, README | CI |

---

### Task 1: Корень репозитория и перенос artifacts/

**Files:**
- Move: `artifacts/content/ → content/`
- Move: `artifacts/tools/ → tools/`
- Move: `artifacts/README.md → README.md`
- Create: `.gitattributes`
- Create: `.gitignore`
- Create: `.nvmrc`
- Create: `package.json`

Корень репозитория — `google-prep/`. Содержимое `artifacts/` переезжает в корень, `tasks/`, `specs/` и `.claude/` попадают в репозиторий, локальные настройки Claude — нет. `.gitattributes` создаётся до первого `git add` (ADR-006): в индекс попадает только LF.

**Step 1: Проверить Node**

Run: `node --version`
Expected: `v24.x.x`. Если ниже — установите Node 24 (nvm-windows: `nvm install 24 && nvm use 24`).

**Step 2: Перенести контент в корень и создать репозиторий**

Run: `mv artifacts/content artifacts/tools artifacts/README.md . && rmdir artifacts && git init -b main`
Expected: PASS — `Initialized empty Git repository`

**Step 3: Создать служебные файлы**

`.gitattributes`

```text
# ADR-006: LF everywhere, so hashes, frontmatter parsing and snapshots match on Windows and CI.
* text=auto eol=lf
*.png binary
*.jpg binary
*.ico binary
```

`.gitignore`

```text
node_modules/
dist/
site/playwright-report/
site/test-results/
site/.lighthouseci/
.claude/settings.local.json
.claude/worktrees/
*.log
```

`.nvmrc`

```text
24
```

`package.json` — workspace `site` добавится в Task 3

```json
{
  "name": "google-prep",
  "private": true,
  "type": "module",
  "workspaces": ["tools"],
  "engines": { "node": ">=24" },
  "scripts": {
    "dev": "npm run dev -w site",
    "build": "npm run build -w site",
    "check": "npm run test:lib -w tools && npm run verify -w tools && npm run lint -w site && npm run typecheck -w site && npm test -w site && npm run build -w site && npm run check:bundle -w site"
  }
}
```

**Step 4: Установить зависимости tools и проверить их самотесты**

Run: `npm install`
Expected: PASS (ставится `yaml` для tools, создаётся `package-lock.json`)
```text
added 2 packages, and audited 4 packages in 1s
```

Run: `npm run test:lib -w tools`
Expected: PASS

**Step 5: Убедиться, что локальные настройки Claude не попадут в git**

Run: `git check-ignore .claude/settings.local.json`
Expected: PASS — путь напечатан, значит файл игнорируется
```text
.claude/settings.local.json
```

**Step 6: Commit**

```bash
git add .gitattributes .gitignore .nvmrc package.json package-lock.json README.md content tools specs tasks .claude
git commit -m "chore: move content and tools to the repository root"
```

### Task 2: CRLF в parseProblemMd (ADR-006)

**Files:**
- Modify: `tools/verify.mjs:35-37`
- Test: `tools/test-lib.mjs`

Плагин сайта переиспользует `parseProblemMd` из `tools/verify.mjs`. При checkout с `core.autocrlf=true` файлы приходят с CRLF, и регулярка frontmatter не срабатывает.

**Step 1: Написать падающий тест**

`tools/test-lib.mjs`. Найти:

```js
import { compareValues, runTests } from './runner.js';
```

Заменить на:

```js
import { compareValues, runTests } from './runner.js';
import { parseProblemMd } from './verify.mjs';
```

`tools/test-lib.mjs`. Найти:

```js
console.log(`\n${n} lib tests passed`);
```

Заменить на:

```js
test('parseProblemMd accepts CRLF line endings', () => {
  const lf = '---\nid: w01-01\n---\n# T\n\n## Условие\n\nText\n';
  const crlf = parseProblemMd(lf.replace(/\n/g, '\r\n'));
  assert.equal(crlf.fm.id, 'w01-01');
  assert.deepEqual(crlf.sections, parseProblemMd(lf).sections);
});

console.log(`\n${n} lib tests passed`);
```

**Step 2: Запустить и увидеть падение**

Run: `npm run test:lib -w tools`
Expected: FAIL
```text
if (!m) throw new Error('No frontmatter');
Error: No frontmatter
```

**Step 3: Нормализовать переводы строк**

`tools/verify.mjs`. Найти:

```js
export function parseProblemMd(text) {
  const m = text.match(
```

Заменить на:

```js
export function parseProblemMd(text) {
  // A Windows checkout with core.autocrlf=true yields CRLF; normalise before matching.
  const m = text.replace(/\r\n?/g, '\n').match(
```

**Step 4: Запустить самотесты и проверку контента**

Run: `npm run test:lib -w tools`
Expected: PASS

Run: `npm run verify -w tools`
Expected: PASS

**Step 5: Commit**

```bash
git add tools/verify.mjs tools/test-lib.mjs
git commit -m "fix(tools): accept CRLF line endings in problem.md"
```

### Task 3: Каркас site/: конфиги, тестовое окружение, ESLint

**Files:**
- Modify: `package.json`
- Create: `site/package.json`
- Create: `site/tsconfig.json`
- Create: `site/vite.config.ts`
- Create: `site/vitest.config.ts`
- Create: `site/index.html`
- Create: `site/eslint.config.js`
- Create: `site/src/test/setup.ts`

Vitest делится на два проекта: `build` (node: код плагина, в нём импортируется `tools/verify.mjs` с shebang) и `app` (jsdom). ESLint с первого дня держит границы слоёв (architecture §3): `ui/` и `domain/` не видят runtime-модулей контента, `localStorage` разрешён только в `progress/store.ts`, `dangerouslySetInnerHTML` — только в `ui/Html.tsx`. Плагин контента подключится в Task 5.

**Step 1: Добавить workspace site**

`package.json`. Найти:

```json
"workspaces": ["tools"],
```

Заменить на:

```json
"workspaces": ["tools", "site"],
```

**Step 2: Создать пакет и конфиги**

`site/package.json`

```json
{
  "name": "site",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "lint": "eslint .",
    "typecheck": "tsc -p .",
    "check:bundle": "node scripts/check-bundle.mjs",
    "e2e": "playwright test",
    "lhci": "lhci autorun"
  },
  "dependencies": {
    "react": "^19.3.1",
    "react-dom": "^19.3.1",
    "react-router": "^8.5.3"
  },
  "devDependencies": {
    "@lhci/cli": "^0.16.1",
    "@playwright/test": "^1.65.2",
    "@testing-library/jest-dom": "^8.0.0",
    "@testing-library/react": "^16.3.3",
    "@testing-library/user-event": "^14.6.14",
    "@types/hast": "^3.0.5",
    "@types/node": "^26.6.11",
    "@types/react": "^19.3.3",
    "@types/react-dom": "^19.3.0",
    "@vitejs/plugin-react": "^6.3.1",
    "eslint": "^10.16.0",
    "eslint-plugin-import-x": "^4.19.0",
    "eslint-plugin-react-hooks": "^7.1.1",
    "hast-util-to-string": "^3.0.1",
    "jsdom": "^31.0.1",
    "rehype-highlight": "^7.0.2",
    "rehype-sanitize": "^6.0.0",
    "rehype-slug": "^6.0.0",
    "rehype-stringify": "^10.0.1",
    "remark-gfm": "^4.0.1",
    "remark-parse": "^11.0.0",
    "remark-rehype": "^11.1.2",
    "typescript": "~6.0.3",
    "typescript-eslint": "^8.75.0",
    "unified": "^11.0.5",
    "unist-util-visit": "^5.2.0",
    "vite": "^8.4.2",
    "vitest": "^5.1.2",
    "yaml": "^2.9.1"
  },
  "engines": { "node": ">=24" }
}
```

`site/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "skipLibCheck": true,
    "allowJs": true,
    "checkJs": false,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "verbatimModuleSyntax": true,
    "noUnusedLocals": true,
    "noFallthroughCasesInSwitch": true,
    "types": ["vite/client", "node", "@testing-library/jest-dom/vitest"]
  },
  "include": ["src", "build", "e2e", "scripts", "vite.config.ts", "vitest.config.ts", "playwright.config.ts", "../content/schema.ts"]
}
```

`site/vite.config.ts` — первая версия, без плагина контента

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// On GitHub Pages the site lives under /<repo>/; Actions sets GITHUB_REPOSITORY=<owner>/<repo>.
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1];

export default defineConfig(({ command }) => {
  // A NODE_ENV=development from the shell (e.g. .claude/settings.json) would otherwise yield a dev React bundle.
  if (command === 'build') process.env.NODE_ENV = 'production';
  return {
    base: repo ? `/${repo}/` : '/',
    plugins: [react()],
    server: { fs: { allow: ['..'] } },
  };
});
```

`site/vitest.config.ts`

```ts
import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default defineConfig((env) => mergeConfig(viteConfig(env), {
  test: {
    projects: [
      { extends: true, test: { name: 'build', environment: 'node', include: ['build/**/*.test.ts'] } },
      { extends: true, test: { name: 'app', environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'], setupFiles: ['./src/test/setup.ts'] } },
    ],
  },
}));
```

`site/index.html`

```html
<!doctype html>
<html lang="ru">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1280" />
    <!-- No external scripts, so a strict policy costs nothing (ADR-008). -->
    <meta
      http-equiv="Content-Security-Policy"
      content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self'; base-uri 'self'; form-action 'none'"
    />
    <meta name="description" content="Подготовка к алгоритмическим интервью Google L5: роадмап, задачи, конспекты" />
    <title>Google L5 prep</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/app/main.tsx"></script>
  </body>
</html>
```

`site/eslint.config.js`

```js
// Layer rules from specs/architect-architecture.md §3, enforced in CI.
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import importX, { createNodeResolver } from 'eslint-plugin-import-x';

/** Runtime content modules. content/types.ts is types only and may be imported from any layer. */
const CONTENT_RUNTIME = ['./src/content/index.ts', './src/content/hooks.ts', './src/content/loaders.ts'];
const zone = (target, from, message) => ({ target, from, message });

export default tseslint.config(
  { ignores: ['dist', 'playwright-report', 'test-results', '.lighthouseci'] },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks, 'import-x': importX },
    settings: { 'import-x/resolver-next': [createNodeResolver({ extensions: ['.ts', '.tsx', '.js', '.mjs'] })] },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'import-x/no-restricted-paths': ['error', {
        zones: [
          zone('./src/ui', ['./src/features', './src/progress', './src/app', ...CONTENT_RUNTIME], 'ui/ gets data through props'),
          zone('./src/domain', ['./src/features', './src/ui', './src/progress', './src/app', ...CONTENT_RUNTIME], 'domain/ is pure'),
          zone(['./src/progress', './src/content'], ['./src/features', './src/ui', './src/app'], 'state and data layers do not import UI'),
          zone('./src/features', './src/app', 'features do not import the app shell'),
          zone('./src', './build', 'build/ is Node-only; the app gets content through virtual modules'),
        ],
      }],
      'no-restricted-syntax': ['error',
        { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: 'Only ui/Html.tsx may inject HTML (ADR-008)' },
        { selector: "MemberExpression[object.name='localStorage']", message: 'Only progress/store.ts touches localStorage (ADR-004)' },
        { selector: "MemberExpression[property.name='localStorage']", message: 'Only progress/store.ts touches localStorage (ADR-004)' },
      ],
    },
  },
  { files: ['src/ui/Html.tsx', 'src/progress/store.ts'], rules: { 'no-restricted-syntax': 'off' } },
  { files: ['src/test/**', 'src/**/*.test.{ts,tsx}'], rules: { 'no-restricted-syntax': 'off', 'import-x/no-restricted-paths': 'off' } },
);
```

`site/src/test/setup.ts` — первая версия; сброс store добавится в Task 13

```ts
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// jsdom does not implement layout APIs.
window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
Element.prototype.scrollIntoView = vi.fn();
window.confirm = vi.fn(() => true);

afterEach(() => {
  cleanup();
  localStorage.clear();
});
```

**Step 3: Установить зависимости**

Run: `npm install`
Expected: PASS
```text
added 636 packages, and audited 641 packages in 25s
```

**Step 4: Проверить, что инструменты запускаются**

Run: `npm run lint -w site`
Expected: PASS

Run: `npm run typecheck -w site`
Expected: PASS

Run: `npm test -w site -- --passWithNoTests`
Expected: PASS
```text
No test files found, exiting with code 0
```

**Step 5: Commit**

```bash
git add package.json package-lock.json site
git commit -m "chore(site): scaffold Vite + React + Vitest + ESLint"
```

### Task 4: Компиляция контента: content-core

**Files:**
- Create: `site/src/content/types.ts`
- Create: `site/src/content/virtual.d.ts`
- Create: `site/build/content-core.ts`
- Test: `site/build/content-core.test.ts`

Чистые функции сборки (ADR-002, ADR-008):
- `extractDetails` разбирает `<details>` в Hints и Follow-ups;
- `rewriteHref` превращает относительные ссылки на карточки и конспекты в hash-маршруты;
- `compileMarkdown` — unified с санитайзером, `rehype-slug` с префиксом `sec-` (у якорей не бывает id, совпадающих с маршрутом) и подсветкой;
- `compileCard` и `compileTheory`;
- `buildIndex` — 62 задачи плана и 23 из пула;
- `crossCheck` — frontmatter против `roadmap.json`.

Типы результата живут в `src/content/types.ts`: build импортирует их из src, но не наоборот.

**Step 1: Создать типы контента**

`site/src/content/types.ts`

```ts
// Shapes produced by site/build/content-plugin.ts and consumed by the app.
// Types only: build/ imports them from here; the app never imports build/ (architecture §3).
import type {
  Roadmap, ProblemFrontmatter, TheoryFrontmatter, ProblemSource,
  WeekId, Phase, Format, PatternId, ProblemId, ISODate,
} from '../../../content/schema';

export type {
  Roadmap, Week, PatternNode, Checkpoint, CheckpointId, Criterion, Resource,
  ProblemFrontmatter, TheoryFrontmatter, ProblemSource, WeekId, Phase, Format,
  PatternId, ProblemId, ISODate, Difficulty,
} from '../../../content/schema';

export interface Heading { id: string; title: string; level: 2 | 3 }

export type CardHtmlKey =
  | 'statement' | 'examples' | 'constraints' | 'solution'
  | 'whyItWorks' | 'complexity' | 'commonMistakes' | 'checklist';

export interface ProblemCard {
  frontmatter: ProblemFrontmatter;
  html: Record<CardHtmlKey, string>;
  hints: { label: string; html: string }[];       // exactly 3
  followUps: { question: string; html: string }[];
  starter: string;                                  // raw code, for "Copy"
  starterHtml: string;                              // highlighted at build time
  links: string[];                                  // internal links, checked at build time
}

export interface TheoryDoc {
  frontmatter: TheoryFrontmatter;
  html: string;
  toc: Heading[];
  links: string[];
}

export interface ProblemIndexItem {
  id: ProblemId;
  kind: 'plan' | 'pool';
  title: string | null;          // our title from the card; null while there is no card
  source: ProblemSource;
  week: WeekId | null;
  phase: Phase | null;
  date: ISODate | null;
  order: number | null;
  format: Format | null;         // null for pool problems
  timer_minutes: number | null;
  patterns: PatternId[];
  grind75: boolean;
  poolLevel: 1 | 2 | 3 | null;
  hasCard: boolean;
  note?: string;
}

export type SiteRoadmap = Omit<Roadmap, 'audit'>;

export interface ContentIndex {
  roadmap: SiteRoadmap;
  problems: ProblemIndexItem[];
  theoryIds: PatternId[];
}
```

`site/src/content/virtual.d.ts`

```ts
declare module 'virtual:content-index' {
  const index: import('./types').ContentIndex;
  export default index;
}
```

**Step 2: Написать падающие тесты**

`site/build/content-core.test.ts`

````ts
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildIndex, compileCard, compileMarkdown, compileTheory, crossCheck,
  extractDetails, normalizeEol, rewriteHref,
} from './content-core';
import type { SiteRoadmap } from '../src/content/types';

const CONTENT = path.resolve(__dirname, '../../content');
const read = (...p: string[]) => readFileSync(path.join(CONTENT, ...p), 'utf8');
const CARD = 'problems/w01-01-pair-with-target-sum';

describe('normalizeEol', () => {
  it('turns CRLF and lone CR into LF', () => {
    expect(normalizeEol('a\r\nb\rc\n')).toBe('a\nb\nc\n');
  });
});

describe('extractDetails', () => {
  it('returns summary and body of each block', () => {
    const md = '<details>\n<summary>Hint 1</summary>\n\nBody **one**\n\n</details>\n\n<details><summary>Hint 2</summary>Two</details>';
    expect(extractDetails(md)).toEqual([
      { summary: 'Hint 1', body: 'Body **one**' },
      { summary: 'Hint 2', body: 'Two' },
    ]);
  });

  it('rejects text outside the blocks', () => {
    expect(() => extractDetails('stray text\n<details><summary>x</summary>y</details>')).toThrow(/outside <details>/);
  });
});

describe('rewriteHref', () => {
  it.each([
    ['../problems/w01-01-pair-with-target-sum/problem.md', '#/problems/w01-01'],
    ['../../problems/pool-07-some-title/problem.md', '#/problems/pool-07'],
    ['../theory/hash-map.md', '#/patterns/hash-map'],
    ['https://leetcode.com/problems/two-sum/', 'https://leetcode.com/problems/two-sum/'],
  ])('%s -> %s', (href, expected) => {
    expect(rewriteHref(href)).toBe(expected);
  });

  it.each(['#section', './other.md', '../booklets/W01.md'])('rejects %s', (href) => {
    expect(rewriteHref(href)).toBeNull();
  });
});

describe('compileMarkdown', () => {
  it('strips scripts, highlights code and opens external links in a new tab', () => {
    const { html } = compileMarkdown('<script>alert(1)</script>\n\n```js\nconst x = 1;\n```\n\n[LC](https://leetcode.com)');
    expect(html).not.toContain('<script');
    expect(html).toContain('class="hljs language-js"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('collects internal links and h2/h3 headings with sec- ids when slug is on', () => {
    const r = compileMarkdown('## Шаблоны кода\n\n### Один\n\n[a](../problems/w01-01-x/problem.md)', { slug: true });
    expect(r.links).toEqual(['#/problems/w01-01']);
    expect(r.headings).toEqual([
      { id: 'sec-шаблоны-кода', title: 'Шаблоны кода', level: 2 },
      { id: 'sec-один', title: 'Один', level: 3 },
    ]);
  });

  it('throws on an in-page anchor', () => {
    expect(() => compileMarkdown('[x](#top)')).toThrow(/unsupported link: #top/);
  });
});

describe('compileCard', () => {
  const card = compileCard(read(CARD, 'problem.md'), read(CARD, 'starter.js'));

  it('splits hints and follow-ups out of the HTML', () => {
    expect(card.frontmatter.id).toBe('w01-01');
    expect(card.hints).toHaveLength(3);
    expect(card.hints[0].label).toBe('Подсказка 1 · направление');
    expect(card.followUps.length).toBeGreaterThanOrEqual(2);
    expect(Object.values(card.html).join('')).not.toContain('<details');
  });

  it('keeps every regular section and highlights the starter', () => {
    expect(Object.keys(card.html).sort()).toEqual(
      ['checklist', 'commonMistakes', 'complexity', 'constraints', 'examples', 'solution', 'statement', 'whyItWorks'],
    );
    expect(card.starter).toContain('export function pairWithTargetSum');
    expect(card.starterHtml).toContain('hljs');
  });

  it('parses a CRLF file exactly like an LF file', () => {
    const crlf = compileCard(read(CARD, 'problem.md').replace(/\n/g, '\r\n'), read(CARD, 'starter.js'));
    expect(crlf).toEqual(card);
  });

  it('rejects sections out of order', () => {
    const text = read(CARD, 'problem.md').replace('## Examples', '## Exemples');
    expect(() => compileCard(text, '')).toThrow(/sections must be/);
  });
});

describe('compileTheory', () => {
  it('drops the H1, builds a toc and rewrites problem links', () => {
    const doc = compileTheory(read('theory/hash-map.md'));
    expect(doc.frontmatter.id).toBe('hash-map');
    expect(doc.html).not.toContain('<h1');
    expect(doc.toc[0]).toEqual({ id: 'sec-как-узнать-по-условию', title: 'Как узнать по условию', level: 2 });
    expect(doc.links).toContain('#/problems/w01-01');
  });
});

describe('buildIndex and crossCheck', () => {
  const roadmap = JSON.parse(read('roadmap.json')) as SiteRoadmap;
  const card = compileCard(read(CARD, 'problem.md'), read(CARD, 'starter.js'));
  const index = buildIndex(roadmap, new Map([[card.frontmatter.id, card.frontmatter]]));

  it('lists 62 plan and 23 pool problems', () => {
    expect(index.filter((p) => p.kind === 'plan')).toHaveLength(62);
    expect(index.filter((p) => p.kind === 'pool')).toHaveLength(23);
  });

  it('takes the title from the card and marks hasCard', () => {
    const item = index.find((p) => p.id === 'w01-01')!;
    expect(item).toMatchObject({ title: 'Pair With Target Sum', hasCard: true, week: 'W1', phase: 1, format: 'solo' });
    expect(index.find((p) => p.id === 'w05-01')).toMatchObject({ title: null, hasCard: false });
  });

  it('accepts a matching card and reports a wrong date', () => {
    expect(crossCheck(card.frontmatter, index)).toEqual([]);
    expect(crossCheck({ ...card.frontmatter, date: '2027-01-05' }, index)).toEqual([
      'w01-01: date is "2027-01-05", roadmap.json says "2027-01-04"',
    ]);
  });

  it('reports a card that is not in the roadmap', () => {
    expect(crossCheck({ ...card.frontmatter, id: 'w99-01' }, index)).toEqual(['w99-01: not in roadmap.json']);
  });
});
````

Run: `npm test -w site -- build/content-core.test.ts`
Expected: FAIL
```text
Error: Cannot find module './content-core' imported from google-prep/site/build/content-core.test.ts
Test Files  1 failed (1)
```

**Step 3: Реализовать content-core**

`site/build/content-core.ts`

````ts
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
````

Run: `npm test -w site -- build/content-core.test.ts`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  22 passed (22)
```

Run: `npm run typecheck -w site`
Expected: PASS

**Step 4: Commit**

```bash
git add site/src/content/types.ts site/src/content/virtual.d.ts site/build/content-core.ts site/build/content-core.test.ts
git commit -m "feat(build): compile problem cards and theory to HTML at build time"
```

### Task 5: Vite-плагин контента

**Files:**
- Create: `site/build/content-plugin.ts`
- Modify: `site/vite.config.ts`
- Test: `site/build/content-plugin.test.ts`

`compileAll` компилирует весь `content/` и собирает все ошибки в одно исключение `content check failed` (сборка падает, деплоя нет). Плагин отдаёт три вида модулей:
- `virtual:content-index` — индекс;
- `problem.md?card` — карточка;
- `theory/*.md?theory` — конспект.

В dev-режиме плагин следит за `content/` и перезагружает страницу.

**Step 1: Написать падающие тесты**

`site/build/content-plugin.test.ts`

```ts
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { compileAll } from './content-plugin';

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
```

Run: `npm test -w site -- build/content-plugin.test.ts`
Expected: FAIL
```text
Error: Cannot find module './content-plugin' imported from google-prep/site/build/content-plugin.test.ts
Test Files  1 failed (1)
```

**Step 2: Реализовать плагин**

`site/build/content-plugin.ts`

```ts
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
      server.watcher.on('change', (file) => {
        if (!posix(file).startsWith(posix(contentDir))) return;
        compiled = null;
        server.moduleGraph.invalidateAll();
        server.ws.send({ type: 'full-reload' });
      });
    },
  };
}
```

Run: `npm test -w site -- build/content-plugin.test.ts`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  5 passed (5)
```

**Step 3: Подключить плагин**

`site/vite.config.ts` — заменить файл целиком

```ts
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { contentPlugin } from './build/content-plugin.ts';

// On GitHub Pages the site lives under /<repo>/; Actions sets GITHUB_REPOSITORY=<owner>/<repo>.
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1];

export default defineConfig(({ command }) => {
  // A NODE_ENV=development from the shell (e.g. .claude/settings.json) would otherwise yield a dev React bundle.
  if (command === 'build') process.env.NODE_ENV = 'production';
  return {
    base: repo ? `/${repo}/` : '/',
    plugins: [react(), contentPlugin({ contentDir: path.resolve(import.meta.dirname, '../content') })],
    server: { fs: { allow: ['..'] } },
  };
});
```

Run: `npm test -w site`
Expected: PASS — оба файла проекта build

Run: `npm run typecheck -w site`
Expected: PASS

**Step 4: Commit**

```bash
git add site/build/content-plugin.ts site/build/content-plugin.test.ts site/vite.config.ts
git commit -m "feat(build): serve compiled content through a Vite plugin"
```

### Task 6: Календарь плана (domain/calendar)

**Files:**
- Create: `site/src/domain/types.ts`
- Create: `site/src/domain/calendar.ts`
- Test: `site/src/domain/calendar.test.ts`

«Сегодня» считается по Варшаве через `Intl` (architecture §6), даты — строки `YYYY-MM-DD`. `positionOf` определяет, где сегодня в плане: `before`, `in`, `break` или `after`. Выходные после недели, которая кончается в пятницу, относятся к этой неделе. Праздники берутся из `roadmap.json`.

**Step 1: Подготовить зависимости теста**

`site/src/domain/types.ts`

```ts
/** Result of one attempt at a problem. */
export type Outcome = 'clean' | 'hint' | 'unsolved';

/** Current status of a problem: the outcome of the last attempt, or 'todo' when there is none. */
export type Status = 'todo' | Outcome;

export const STATUSES: readonly Status[] = ['todo', 'clean', 'hint', 'unsolved'];
```

**Step 2: Написать падающие тесты**

`site/src/domain/calendar.test.ts`

```ts
import { describe, expect, it } from 'vitest';
import roadmapJson from '../../../content/roadmap.json';
import type { SiteRoadmap } from '../content/types';
import {
  addDays, dayKey, daysBetween, isWorkday, nextWorkday, positionOf, todayISO, weekDays,
} from './calendar';

const roadmap = roadmapJson as unknown as SiteRoadmap;

describe('todayISO', () => {
  it('uses the Warsaw date, not UTC or the browser zone', () => {
    expect(todayISO(Date.parse('2026-12-31T23:30:00Z'))).toBe('2027-01-01'); // 00:30 in Warsaw
    expect(todayISO(Date.parse('2027-01-04T22:59:00Z'))).toBe('2027-01-04'); // 23:59 in Warsaw
  });

  it('handles the switch to summer time', () => {
    expect(todayISO(Date.parse('2027-03-27T23:30:00Z'))).toBe('2027-03-28'); // 00:30 CET
    expect(todayISO(Date.parse('2027-03-28T22:30:00Z'))).toBe('2027-03-29'); // 00:30 CEST
  });
});

describe('date arithmetic', () => {
  it('adds days across month, year and DST boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29');
    expect(daysBetween('2026-12-10', '2026-12-14')).toBe(4);
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2);
  });

  it('maps weekdays to day keys', () => {
    expect(dayKey('2027-01-04')).toBe('mon');
    expect(dayKey('2027-01-08')).toBe('fri');
    expect(dayKey('2027-01-09')).toBeNull();
  });
});

describe('positionOf', () => {
  it.each([
    ['2026-12-10', { kind: 'before', daysLeft: 4 }, 'W0'],
    ['2026-12-16', { kind: 'in' }, 'W0'],
    ['2027-01-06', { kind: 'in' }, 'W1'],   // holiday inside W1
    ['2027-01-09', { kind: 'in' }, 'W1'],   // Saturday after W1
    ['2027-04-24', { kind: 'in' }, 'W16'],  // Saturday after the last week
  ])('%s', (date, shape, weekId) => {
    const pos = positionOf(roadmap, date);
    expect(pos).toMatchObject(shape);
    expect('week' in pos && pos.week.id).toBe(weekId);
  });

  it('reports the winter break before W1', () => {
    const pos = positionOf(roadmap, '2026-12-24'); // W0 ends on Wednesday 23.12
    expect(pos.kind).toBe('break');
    expect(pos.kind === 'break' && pos.next.id).toBe('W1');
  });

  it('reports the end of the plan', () => {
    expect(positionOf(roadmap, '2027-04-26').kind).toBe('after');
  });
});

describe('workdays', () => {
  it('skips holidays and weekends', () => {
    expect(isWorkday(roadmap, '2027-01-06')).toBe(false);
    expect(nextWorkday(roadmap, '2027-01-05')).toBe('2027-01-07');
    expect(nextWorkday(roadmap, '2026-12-23')).toBe('2027-01-04');
    expect(nextWorkday(roadmap, '2027-04-23')).toBeNull();
  });

  it('lists Mon–Fri of a week with flags', () => {
    const w1 = roadmap.weeks.find((w) => w.id === 'W1')!;
    expect(weekDays(roadmap, w1)).toEqual([
      { date: '2027-01-04', workday: true, holiday: false },
      { date: '2027-01-05', workday: true, holiday: false },
      { date: '2027-01-06', workday: false, holiday: true },
      { date: '2027-01-07', workday: true, holiday: false },
      { date: '2027-01-08', workday: true, holiday: false },
    ]);
  });
});
```

Run: `npm test -w site -- src/domain/calendar.test.ts`
Expected: FAIL
```text
Error: Failed to resolve import "./calendar" from "src/domain/calendar.test.ts". Does the file exist?
Test Files  1 failed (1)
```

**Step 3: Реализовать**

`site/src/domain/calendar.ts`

```ts
// Plan dates are 'YYYY-MM-DD' strings in Europe/Warsaw (BR-001, ADR-009).
// Arithmetic goes through UTC midnight of those strings, so the browser time zone never matters.
import type { ISODate, SiteRoadmap, Week } from '../content/types';

const warsaw = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit',
});

/** Calendar date in Warsaw at the given instant. */
export function todayISO(now: number | Date = Date.now()): ISODate {
  const p = Object.fromEntries(warsaw.formatToParts(now).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

const DAY_MS = 86_400_000;
const utc = (d: ISODate) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));

export const addDays = (d: ISODate, n: number): ISODate => new Date(utc(d) + n * DAY_MS).toISOString().slice(0, 10);
export const daysBetween = (from: ISODate, to: ISODate): number => Math.round((utc(to) - utc(from)) / DAY_MS);
/** 0 = Sunday … 6 = Saturday. */
export const weekday = (d: ISODate): number => new Date(utc(d)).getUTCDay();

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri';
const DAY_KEYS = [null, 'mon', 'tue', 'wed', 'thu', 'fri', null] as const;
export const dayKey = (d: ISODate): DayKey | null => DAY_KEYS[weekday(d)];

export const isHoliday = (r: SiteRoadmap, d: ISODate) => r.holidays.includes(d);
export const isWorkday = (r: SiteRoadmap, d: ISODate) => r.weeks.some((w) => w.workdays.includes(d));

export type Position =
  | { kind: 'before'; week: Week; daysLeft: number }
  | { kind: 'in'; week: Week }
  | { kind: 'break'; next: Week }
  | { kind: 'after'; last: Week };

/** Where a date falls in the plan. The weekend right after a week that ends on Friday still belongs to it. */
export function positionOf(r: SiteRoadmap, d: ISODate): Position {
  const first = r.weeks[0];
  const last = r.weeks[r.weeks.length - 1];
  if (d < first.start) return { kind: 'before', week: first, daysLeft: daysBetween(d, first.start) };
  const week = r.weeks.find(
    (w) => w.start <= d && (d <= w.end || (weekday(w.end) === 5 && d <= addDays(w.end, 2))),
  );
  if (week) return { kind: 'in', week };
  if (d > last.end) return { kind: 'after', last };
  return { kind: 'break', next: r.weeks.find((w) => w.start > d)! };
}

/** First plan workday strictly after d, or null after the plan. */
export function nextWorkday(r: SiteRoadmap, d: ISODate): ISODate | null {
  return r.weeks.flatMap((w) => w.workdays).find((x) => x > d) ?? null;
}

export interface WeekDay { date: ISODate; workday: boolean; holiday: boolean }

/** Mon–Fri dates of a week, with workday and holiday flags (BR-002). */
export function weekDays(r: SiteRoadmap, week: Week): WeekDay[] {
  const days: WeekDay[] = [];
  for (let d = week.start; d <= week.end; d = addDays(d, 1)) {
    if (weekday(d) === 0 || weekday(d) === 6) continue;
    days.push({ date: d, workday: week.workdays.includes(d), holiday: isHoliday(r, d) });
  }
  return days;
}
```

Run: `npm test -w site -- src/domain/calendar.test.ts`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  13 passed (13)
```

Run: `npm run typecheck -w site`
Expected: PASS

**Step 4: Commit**

```bash
git add site/src/domain/types.ts site/src/domain/calendar.ts site/src/domain/calendar.test.ts
git commit -m "feat(domain): plan calendar in Europe/Warsaw"
```

### Task 7: Фильтры и сортировка задач (domain/selectors)

**Files:**
- Create: `site/src/domain/fixtures.ts`
- Create: `site/src/domain/selectors.ts`
- Test: `site/src/domain/selectors.test.ts`

FR-006–008. Фильтры живут в query-параметрах. `parseFilters` пропускает только известные значения (белый список), `filtersToParams` пишет списки через запятую, булевы — как `1`/`0`. `neighbours` задаёт порядок j/k по дате плана.

**Step 1: Подготовить зависимости теста**

`site/src/domain/fixtures.ts`

```ts
// Test helpers shared by domain, progress and feature tests.
import type { ProblemIndexItem } from '../content/types';

export function item(partial: Partial<ProblemIndexItem> & { id: string }): ProblemIndexItem {
  return {
    kind: 'plan', title: null,
    source: { site: 'LeetCode', title: `LC ${partial.id}`, url: `https://leetcode.com/problems/${partial.id}/`, difficulty: 'easy' },
    week: 'W1', phase: 1, date: '2027-01-04', order: 1, format: 'solo', timer_minutes: 40,
    patterns: ['hash-map'], grind75: true, poolLevel: null, hasCard: false,
    ...partial,
  };
}
```

**Step 2: Написать падающие тесты**

`site/src/domain/selectors.test.ts`

```ts
import { describe, expect, it } from 'vitest';
import { item } from './fixtures';
import {
  DEFAULT_FILTERS, filterProblems, filtersToParams, neighbours, parseFilters,
  problemsOn, sortProblems, type ProblemFilters,
} from './selectors';
import type { Status } from './types';

const items = [
  item({ id: 'w01-02', date: '2027-01-05', title: 'Tile Rearrangement Check' }),
  item({ id: 'w01-01', date: '2027-01-04', title: 'Pair With Target Sum', hasCard: true,
    source: { site: 'LeetCode', title: 'Two Sum', url: 'u', difficulty: 'easy' } }),
  item({ id: 'w10-01', week: 'W10', phase: 2, date: '2027-03-08', format: 'group', patterns: ['dp'],
    source: { site: 'LeetCode', title: 'House Robber', url: 'u', difficulty: 'medium' }, grind75: false }),
  item({ id: 'w02-01', week: 'W2', date: '2027-01-11', order: 2, patterns: ['two-pointers', 'hash-map'] }),
  item({ id: 'w02-02', week: 'W2', date: '2027-01-11', order: 1, format: 'timed' }),
  item({ id: 'pool-02', kind: 'pool', week: null, phase: null, date: null, order: null, format: null, poolLevel: 2,
    source: { site: 'LeetCode', title: 'Hard One', url: 'u', difficulty: 'hard' } }),
  item({ id: 'pool-01', kind: 'pool', week: null, phase: null, date: null, order: null, format: null, poolLevel: 1 }),
];
const statuses: Record<string, Status> = { 'w01-01': 'clean', 'w02-01': 'hint' };
const statusOf = (id: string) => statuses[id] ?? 'todo';
const ids = (list: { id: string }[]) => list.map((p) => p.id);
const filters = (patch: Partial<ProblemFilters>) => ({ ...DEFAULT_FILTERS, ...patch });
const known = { weeks: ['W1', 'W2', 'W10'], patterns: ['hash-map', 'dp', 'two-pointers'] };

describe('parseFilters / filtersToParams', () => {
  it('round-trips non-default filters', () => {
    const f = filters({ q: 'sum', week: ['W1', 'W2'], status: ['todo'], grind75: true, card: false, sort: 'difficulty', desc: true });
    const sp = filtersToParams(f);
    expect(sp.toString()).toBe('q=sum&week=W1%2CW2&status=todo&grind75=1&card=0&sort=difficulty&desc=1');
    expect(parseFilters(sp, known)).toEqual(f);
  });

  it('drops unknown values and falls back to defaults', () => {
    const sp = new URLSearchParams('week=W1,W99&format=solo,bogus&sort=evil&grind75=maybe');
    expect(parseFilters(sp, known)).toEqual(filters({ week: ['W1'], format: ['solo'] }));
  });

  it('gives an empty query string for default filters', () => {
    expect(filtersToParams(DEFAULT_FILTERS).toString()).toBe('');
  });
});

describe('filterProblems', () => {
  const run = (patch: Partial<ProblemFilters>) => ids(filterProblems(items, filters(patch), statusOf));

  it('returns everything with default filters', () => {
    expect(run({})).toHaveLength(items.length);
  });

  it('searches our title, the original title and the id', () => {
    expect(run({ q: 'two sum' })).toEqual(['w01-01']);
    expect(run({ q: 'TILE' })).toEqual(['w01-02']);
    expect(run({ q: 'w10' })).toEqual(['w10-01']);
  });

  it('combines filters as an intersection', () => {
    expect(run({ week: ['W2'], format: ['timed'] })).toEqual(['w02-02']);
    expect(run({ pattern: ['hash-map'], status: ['hint'] })).toEqual(['w02-01']);
  });

  it('filters by status, scope, Grind 75 and card', () => {
    expect(run({ status: ['clean', 'hint'] })).toEqual(['w01-01', 'w02-01']);
    expect(run({ scope: ['pool-2'] })).toEqual(['pool-02']);
    expect(run({ grind75: false })).toEqual(['w10-01']);
    expect(run({ card: true })).toEqual(['w01-01']);
  });

  it('never matches a pool problem on format', () => {
    expect(run({ format: ['solo', 'group', 'timed'] })).not.toContain('pool-01');
  });
});

describe('sortProblems', () => {
  it('sorts plan problems by date and order, then the pool by level', () => {
    expect(ids(sortProblems(items, 'date'))).toEqual(['w01-01', 'w01-02', 'w02-02', 'w02-01', 'w10-01', 'pool-01', 'pool-02']);
  });

  it('sorts weeks numerically (W10 after W2)', () => {
    expect(ids(sortProblems(items, 'week')).slice(0, 5)).toEqual(['w01-01', 'w01-02', 'w02-02', 'w02-01', 'w10-01']);
  });

  it('sorts by difficulty and can reverse', () => {
    expect(ids(sortProblems(items, 'difficulty', true)).slice(0, 2)).toEqual(['pool-02', 'w10-01']);
  });
});

describe('navigation helpers', () => {
  it('finds neighbours within the plan, not across into the pool', () => {
    expect(neighbours(items, 'w01-02')).toMatchObject({ prev: { id: 'w01-01' }, next: { id: 'w02-02' } });
    expect(neighbours(items, 'w10-01').next).toBeNull();
    expect(neighbours(items, 'pool-01')).toMatchObject({ prev: null, next: { id: 'pool-02' } });
  });

  it('lists the problems of a day in order', () => {
    expect(ids(problemsOn(items, '2027-01-11'))).toEqual(['w02-02', 'w02-01']);
  });
});
```

Run: `npm test -w site -- src/domain/selectors.test.ts`
Expected: FAIL
```text
Error: Failed to resolve import "./selectors" from "src/domain/selectors.test.ts". Does the file exist?
Test Files  1 failed (1)
```

**Step 3: Реализовать**

`site/src/domain/selectors.ts`

```ts
// Filtering, sorting and navigation over the problem index. Pure functions (FR-007, FR-008).
import type { Difficulty, Format, ISODate, ProblemIndexItem } from '../content/types';
import { STATUSES, type Status } from './types';

export type Scope = 'plan' | 'pool-1' | 'pool-2' | 'pool-3';
export type SortKey = 'date' | 'difficulty' | 'week' | 'id';

export interface ProblemFilters {
  q: string;
  phase: string[];
  week: string[];
  pattern: string[];
  format: Format[];
  difficulty: Difficulty[];
  status: Status[];
  scope: Scope[];
  grind75: boolean | null;
  card: boolean | null;
  sort: SortKey;
  desc: boolean;
}

export const DEFAULT_FILTERS: ProblemFilters = {
  q: '', phase: [], week: [], pattern: [], format: [], difficulty: [], status: [], scope: [],
  grind75: null, card: null, sort: 'date', desc: false,
};

export const FORMATS: readonly Format[] = ['solo', 'group', 'timed'];
export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard'];
export const SCOPES: readonly Scope[] = ['plan', 'pool-1', 'pool-2', 'pool-3'];
const SORTS: readonly SortKey[] = ['date', 'difficulty', 'week', 'id'];
const LIST_KEYS = ['phase', 'week', 'pattern', 'format', 'difficulty', 'status', 'scope'] as const;

/** Read filters from the URL. Unknown values are dropped (whitelist), so a hand-edited URL cannot break the page. */
export function parseFilters(sp: URLSearchParams, known: { weeks: string[]; patterns: string[] }): ProblemFilters {
  const allowed: Record<(typeof LIST_KEYS)[number], readonly string[]> = {
    phase: ['1', '2', '3', '4'], week: known.weeks, pattern: known.patterns,
    format: FORMATS, difficulty: DIFFICULTIES, status: STATUSES, scope: SCOPES,
  };
  const list = (key: (typeof LIST_KEYS)[number]) =>
    (sp.get(key) ?? '').split(',').filter((v) => allowed[key].includes(v));
  const bool = (key: string) => (sp.get(key) === '1' ? true : sp.get(key) === '0' ? false : null);
  const sort = sp.get('sort') as SortKey;
  return {
    q: (sp.get('q') ?? '').slice(0, 100),
    phase: list('phase'),
    week: list('week'),
    pattern: list('pattern'),
    format: list('format') as Format[],
    difficulty: list('difficulty') as Difficulty[],
    status: list('status') as Status[],
    scope: list('scope') as Scope[],
    grind75: bool('grind75'),
    card: bool('card'),
    sort: SORTS.includes(sort) ? sort : 'date',
    desc: sp.get('desc') === '1',
  };
}

/** Filters back to URL params; defaults are omitted so a clean list has a clean URL. */
export function filtersToParams(f: ProblemFilters): URLSearchParams {
  const sp = new URLSearchParams();
  if (f.q) sp.set('q', f.q);
  for (const key of LIST_KEYS) if (f[key].length) sp.set(key, f[key].join(','));
  if (f.grind75 !== null) sp.set('grind75', f.grind75 ? '1' : '0');
  if (f.card !== null) sp.set('card', f.card ? '1' : '0');
  if (f.sort !== 'date') sp.set('sort', f.sort);
  if (f.desc) sp.set('desc', '1');
  return sp;
}

export const scopeOf = (p: ProblemIndexItem): Scope => (p.kind === 'plan' ? 'plan' : (`pool-${p.poolLevel}` as Scope));

export function filterProblems(
  items: ProblemIndexItem[],
  f: ProblemFilters,
  statusOf: (id: string) => Status,
): ProblemIndexItem[] {
  const q = f.q.trim().toLowerCase();
  const any = <T>(selected: T[], value: T) => selected.length === 0 || selected.includes(value);
  return items.filter((p) =>
    (!q || [p.id, p.title ?? '', p.source.title].some((s) => s.toLowerCase().includes(q))) &&
    any(f.phase, String(p.phase)) &&
    any(f.week, p.week ?? '') &&
    (f.pattern.length === 0 || p.patterns.some((x) => f.pattern.includes(x))) &&
    (f.format.length === 0 || (p.format !== null && f.format.includes(p.format))) &&
    any(f.difficulty, p.source.difficulty) &&
    any(f.status, statusOf(p.id)) &&
    any(f.scope, scopeOf(p)) &&
    (f.grind75 === null || p.grind75 === f.grind75) &&
    (f.card === null || p.hasCard === f.card),
  );
}

export const weekNumber = (weekId: string | null) => (weekId ? Number(weekId.slice(1)) : Number.POSITIVE_INFINITY);
const DIFFICULTY_RANK: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 };

/** Plan problems by date and order of the day; pool problems after them, by level. */
function byDate(a: ProblemIndexItem, b: ProblemIndexItem): number {
  if (a.kind !== b.kind) return a.kind === 'plan' ? -1 : 1;
  if (a.kind === 'plan') return (a.date ?? '').localeCompare(b.date ?? '') || (a.order ?? 0) - (b.order ?? 0);
  return (a.poolLevel ?? 0) - (b.poolLevel ?? 0) || a.id.localeCompare(b.id);
}

const COMPARATORS: Record<SortKey, (a: ProblemIndexItem, b: ProblemIndexItem) => number> = {
  date: byDate,
  difficulty: (a, b) => DIFFICULTY_RANK[a.source.difficulty] - DIFFICULTY_RANK[b.source.difficulty] || byDate(a, b),
  week: (a, b) => weekNumber(a.week) - weekNumber(b.week) || byDate(a, b),
  id: (a, b) => a.id.localeCompare(b.id),
};

export function sortProblems(items: ProblemIndexItem[], sort: SortKey, desc = false): ProblemIndexItem[] {
  const sorted = [...items].sort(COMPARATORS[sort]);
  return desc ? sorted.reverse() : sorted;
}

/** Previous and next problem in plan order (or pool order for a pool problem): ‹ › buttons and j/k. */
export function neighbours(items: ProblemIndexItem[], id: string) {
  const current = items.find((p) => p.id === id);
  const seq = sortProblems(items.filter((p) => p.kind === current?.kind), 'date');
  const i = seq.findIndex((p) => p.id === id);
  return { prev: i > 0 ? seq[i - 1] : null, next: i >= 0 && i < seq.length - 1 ? seq[i + 1] : null };
}

export function problemsOn(items: ProblemIndexItem[], date: ISODate): ProblemIndexItem[] {
  return sortProblems(items.filter((p) => p.kind === 'plan' && p.date === date), 'date');
}

export function problemsOfWeek(items: ProblemIndexItem[], weekId: string): ProblemIndexItem[] {
  return sortProblems(items.filter((p) => p.week === weekId), 'date');
}
```

Run: `npm test -w site -- src/domain/selectors.test.ts`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  13 passed (13)
```

Run: `npm run typecheck -w site`
Expected: PASS

**Step 4: Commit**

```bash
git add site/src/domain/fixtures.ts site/src/domain/selectors.ts site/src/domain/selectors.test.ts
git commit -m "feat(domain): problem filters, sorting and neighbours"
```

### Task 8: Метрики и критерии КТ (domain/metrics)

**Files:**
- Create: `site/src/domain/metrics.ts`
- Test: `site/src/domain/metrics.test.ts`

FR-014. Автоматически оценивается только `problemsAttempted` по задачам до недели КТ: `pass`, `below` или `pending`. Остальные критерии отмечаются вручную (`open`).

**Step 1: Написать падающие тесты**

`site/src/domain/metrics.test.ts`

```ts
import { describe, expect, it } from 'vitest';
import type { Criterion } from '../content/types';
import { item } from './fixtures';
import { evaluateCriterion, tally, tallyBy } from './metrics';
import type { Status } from './types';

const items = [
  item({ id: 'w01-01', week: 'W1' }),
  item({ id: 'w01-02', week: 'W1' }),
  item({ id: 'w04-01', week: 'W4' }),
  item({ id: 'w05-01', week: 'W5', phase: 2 }),
];
const done: Record<string, Status> = { 'w01-01': 'clean', 'w04-01': 'unsolved', 'w05-01': 'hint' };
const statusOf = (id: string) => done[id] ?? 'todo';

describe('tally', () => {
  it('counts problems with at least one attempt', () => {
    expect(tally(items, statusOf)).toEqual({ done: 3, total: 4 });
  });

  it('groups by week', () => {
    expect(Object.fromEntries(tallyBy(items, (p) => p.week, statusOf))).toEqual({
      W1: { done: 1, total: 2 }, W4: { done: 1, total: 1 }, W5: { done: 1, total: 1 },
    });
  });
});

describe('evaluateCriterion', () => {
  const count: Criterion = { id: 'count', text: '≥2 задач', source: 'auto', metric: 'problemsAttempted', op: '>=', value: 2, target: 3 };
  const ctx = { checkpointWeek: 'W4', planItems: items, statusOf, ticked: false };

  it('counts attempted problems up to the checkpoint week only', () => {
    expect(evaluateCriterion(count, ctx)).toEqual({ state: 'pass', value: 2 }); // W5 is not counted
    expect(evaluateCriterion({ ...count, value: 3 }, ctx)).toEqual({ state: 'below', value: 2 });
  });

  it('uses the tick for manual criteria', () => {
    const manual: Criterion = { id: 'm', text: 'mock пройден', source: 'manual' };
    expect(evaluateCriterion(manual, ctx)).toEqual({ state: 'open' });
    expect(evaluateCriterion(manual, { ...ctx, ticked: true })).toEqual({ state: 'pass' });
  });

  it('leaves other auto metrics pending', () => {
    expect(evaluateCriterion({ ...count, metric: 'bossClean' }, ctx)).toEqual({ state: 'pending' });
  });
});
```

Run: `npm test -w site -- src/domain/metrics.test.ts`
Expected: FAIL
```text
Error: Failed to resolve import "./metrics" from "src/domain/metrics.test.ts". Does the file exist?
Test Files  1 failed (1)
```

**Step 2: Реализовать**

`site/src/domain/metrics.ts`

```ts
// Progress numbers and checkpoint criteria (FR-003, FR-014).
// Only problemsAttempted is computed in the MVP; other auto metrics wait for progress-model.md (FR-103).
import type { Criterion, ProblemIndexItem } from '../content/types';
import { weekNumber } from './selectors';
import type { Status } from './types';

export interface Tally { done: number; total: number }

export function tally(items: ProblemIndexItem[], statusOf: (id: string) => Status): Tally {
  return { done: items.filter((p) => statusOf(p.id) !== 'todo').length, total: items.length };
}

/** Plan problems grouped by a key (week id or phase), with how many have at least one attempt. */
export function tallyBy(
  items: ProblemIndexItem[],
  key: (p: ProblemIndexItem) => string | number | null,
  statusOf: (id: string) => Status,
): Map<string, Tally> {
  const out = new Map<string, Tally>();
  for (const p of items) {
    const k = key(p);
    if (k === null) continue;
    const t = out.get(String(k)) ?? { done: 0, total: 0 };
    t.total++;
    if (statusOf(p.id) !== 'todo') t.done++;
    out.set(String(k), t);
  }
  return out;
}

export type CriterionResult =
  | { state: 'pass'; value?: number }
  | { state: 'below'; value: number }     // auto metric under the threshold (so far)
  | { state: 'open' }                     // manual, not ticked yet
  | { state: 'pending' };                 // auto metric not computed in the MVP

export function evaluateCriterion(
  c: Criterion,
  ctx: { checkpointWeek: string | null; planItems: ProblemIndexItem[]; statusOf: (id: string) => Status; ticked: boolean },
): CriterionResult {
  if (c.source === 'manual') return ctx.ticked ? { state: 'pass' } : { state: 'open' };
  if (c.metric !== 'problemsAttempted' || c.value === undefined) return { state: 'pending' };
  const upTo = weekNumber(ctx.checkpointWeek);
  const value = tally(ctx.planItems.filter((p) => weekNumber(p.week) <= upTo), ctx.statusOf).done;
  const ok = c.op === '<=' ? value <= c.value : value >= c.value;
  return ok ? { state: 'pass', value } : { state: 'below', value };
}
```

Run: `npm test -w site -- src/domain/metrics.test.ts`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  5 passed (5)
```

Run: `npm run typecheck -w site`
Expected: PASS

**Step 3: Commit**

```bash
git add site/src/domain/metrics.ts site/src/domain/metrics.test.ts
git commit -m "feat(domain): progress tallies and checkpoint criteria"
```

### Task 9: Раскладка графа паттернов (domain/patternLayout)

**Files:**
- Create: `site/src/domain/patternLayout.ts`
- Test: `site/src/domain/patternLayout.test.ts`

FR-005. Недели — строки, узлы по 310 px; ширина графа ≤ 950 px, чтобы на 1280 px не было горизонтальной прокрутки (NFR-003, проверяет e2e в Task 29). `related` подсвечивает пререквизиты и то, что паттерн открывает.

**Step 1: Написать падающие тесты**

`site/src/domain/patternLayout.test.ts`

```ts
import { describe, expect, it } from 'vitest';
import roadmapJson from '../../../content/roadmap.json';
import type { SiteRoadmap } from '../content/types';
import { LAYOUT, edgePath, layoutPatterns, related } from './patternLayout';

const { patterns } = roadmapJson as unknown as SiteRoadmap;
const layout = layoutPatterns(patterns);

describe('layoutPatterns', () => {
  it('places every pattern once, without overlaps', () => {
    expect(layout.nodes).toHaveLength(17);
    const spots = new Set(layout.nodes.map((n) => `${n.x},${n.y}`));
    expect(spots.size).toBe(17);
  });

  it('draws one edge per prerequisite', () => {
    const expected = patterns.reduce((n, p) => n + p.prerequisites.length, 0);
    expect(layout.edges).toHaveLength(expected);
    expect(layout.edges).toContainEqual({ from: 'two-pointers', to: 'sliding-window' });
  });

  it('puts weeks in numeric order, W10 last', () => {
    expect(layout.rows.map((r) => r.week)).toEqual(['W0', 'W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10']);
  });

  it('fits the 1280 px desktop main area (~950 px)', () => {
    expect(layout.width).toBeLessThanOrEqual(950);
  });
});

describe('related', () => {
  it('returns direct prerequisites and dependents', () => {
    expect([...related('heap', layout.edges)].sort()).toEqual(['graph', 'heap', 'tree']);
  });
});

describe('edgePath', () => {
  it('connects sides within a row and bottom-to-top across rows', () => {
    const [bigO, matrix] = layout.nodes;
    expect(edgePath(bigO, matrix)).toBe(`M${bigO.x + LAYOUT.nodeW},${bigO.y + LAYOUT.nodeH / 2} L${matrix.x},${matrix.y + LAYOUT.nodeH / 2}`);
    const hash = layout.nodes.find((n) => n.id === 'hash-map')!;
    expect(edgePath(bigO, hash)).toMatch(/^M\d+,\d+ C/);
  });
});
```

Run: `npm test -w site -- src/domain/patternLayout.test.ts`
Expected: FAIL
```text
Error: Failed to resolve import "./patternLayout" from "src/domain/patternLayout.test.ts". Does the file exist?
Test Files  1 failed (1)
```

**Step 2: Реализовать**

`site/src/domain/patternLayout.ts`

```ts
// Layout of the pattern map (FR-004): one row per week, at most two nodes per row.
// Rows instead of week columns: at 1280 px the main area is ~950 px, and 11 columns leave < 90 px per node.
import type { PatternNode } from '../content/types';

export const LAYOUT = { pad: 16, labelW: 48, colW: 330, nodeW: 310, nodeH: 40, rowH: 64 } as const;

export interface LayoutNode { id: string; title: string; kind: PatternNode['kind']; week: string; x: number; y: number }
export interface LayoutEdge { from: string; to: string } // prerequisite -> dependent
export interface PatternLayout { nodes: LayoutNode[]; edges: LayoutEdge[]; rows: { week: string; y: number }[]; width: number; height: number }

export function layoutPatterns(patterns: PatternNode[]): PatternLayout {
  const weeks = [...new Set(patterns.map((p) => p.week))].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  const { pad, labelW, colW, nodeW, nodeH, rowH } = LAYOUT;
  const nodes = patterns.map((p): LayoutNode => {
    const row = weeks.indexOf(p.week);
    const col = patterns.filter((q) => q.week === p.week).indexOf(p);
    return { id: p.id, title: p.title, kind: p.kind, week: p.week, x: pad + labelW + col * colW, y: pad + row * rowH };
  });
  const edges = patterns.flatMap((p) => p.prerequisites.map((from) => ({ from, to: p.id })));
  const maxCols = Math.max(...weeks.map((w) => patterns.filter((p) => p.week === w).length));
  return {
    nodes,
    edges,
    rows: weeks.map((week, i) => ({ week, y: pad + i * rowH })),
    width: pad * 2 + labelW + (maxCols - 1) * colW + nodeW,
    height: pad * 2 + (weeks.length - 1) * rowH + nodeH,
  };
}

/** The node, its direct prerequisites and the nodes it directly unlocks. */
export function related(id: string, edges: LayoutEdge[]): Set<string> {
  const out = new Set([id]);
  for (const e of edges) {
    if (e.to === id) out.add(e.from);
    if (e.from === id) out.add(e.to);
  }
  return out;
}

/** SVG path for an edge: side to side within a row, otherwise bottom of the prerequisite to top of the dependent. */
export function edgePath(from: LayoutNode, to: LayoutNode): string {
  const { nodeW, nodeH } = LAYOUT;
  if (from.y === to.y) {
    const y = from.y + nodeH / 2;
    const [a, b] = from.x < to.x ? [from.x + nodeW, to.x] : [from.x, to.x + nodeW];
    return `M${a},${y} L${b},${y}`;
  }
  const x1 = from.x + nodeW / 2;
  const y1 = from.y + nodeH;
  const x2 = to.x + nodeW / 2;
  const y2 = to.y;
  const mid = (y1 + y2) / 2;
  return `M${x1},${y1} C${x1},${mid} ${x2},${mid} ${x2},${y2}`;
}
```

Run: `npm test -w site -- src/domain/patternLayout.test.ts`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  6 passed (6)
```

Run: `npm run typecheck -w site`
Expected: PASS

**Step 3: Commit**

```bash
git add site/src/domain/patternLayout.ts site/src/domain/patternLayout.test.ts
git commit -m "feat(domain): week-per-row layout for the pattern graph"
```

### Task 10: Схема прогресса (progress/schema)

**Files:**
- Create: `site/src/progress/schema.ts`
- Test: `site/src/progress/schema.test.ts`

ADR-004/005. Хранится журнал попыток, статус вычисляется из последней попытки. `isProgressV1` — ручной гард без библиотек валидации: импорт приходит из файла, и ему нельзя доверять.

**Step 1: Написать падающие тесты**

`site/src/progress/schema.test.ts`

```ts
import { describe, expect, it } from 'vitest';
import { emptyProgress, isProgressV1, statusOf, type ProgressV1 } from './schema';

const sample: ProgressV1 = {
  version: 1,
  updatedAt: '2027-01-04T10:00:00.000Z',
  criteria: { 'KT1.count': true },
  problems: {
    'w01-01': {
      attempts: [
        { at: '2027-01-04T09:00:00.000Z', date: '2027-01-04', outcome: 'unsolved' },
        { at: '2027-01-04T10:00:00.000Z', date: '2027-01-04', outcome: 'hint' },
      ],
      reveal: { date: '2027-01-04', hints: 2, solution: false },
      note: 'забыл про has()',
    },
  },
};

describe('statusOf', () => {
  it('is the outcome of the last attempt', () => {
    expect(statusOf(sample, 'w01-01')).toBe('hint');
  });

  it('is todo without attempts', () => {
    expect(statusOf(sample, 'w01-02')).toBe('todo');
    expect(statusOf(emptyProgress(), 'w01-01')).toBe('todo');
  });
});

describe('isProgressV1', () => {
  it('accepts valid data and the empty state', () => {
    expect(isProgressV1(sample)).toBe(true);
    expect(isProgressV1(emptyProgress())).toBe(true);
  });

  it.each([
    ['null', null],
    ['array', []],
    ['wrong version', { ...sample, version: 2 }],
    ['bad outcome', { ...sample, problems: { x: { attempts: [{ at: 't', date: '2027-01-04', outcome: 'great' }], reveal: null } } }],
    ['bad date', { ...sample, problems: { x: { attempts: [{ at: 't', date: '4.01.2027', outcome: 'clean' }], reveal: null } } }],
    ['bad hints count', { ...sample, problems: { x: { attempts: [], reveal: { date: '2027-01-04', hints: 5, solution: false } } } }],
    ['non-boolean criterion', { ...sample, criteria: { 'KT1.count': 'yes' } }],
    ['missing updatedAt', { version: 1, problems: {}, criteria: {} }],
  ])('rejects %s', (_name, value) => {
    expect(isProgressV1(value)).toBe(false);
  });
});
```

Run: `npm test -w site -- src/progress/schema.test.ts`
Expected: FAIL
```text
Error: Failed to resolve import "./schema" from "src/progress/schema.test.ts". Does the file exist?
Test Files  1 failed (1)
```

**Step 2: Реализовать**

`site/src/progress/schema.ts`

```ts
// Progress data, version 1 (ADR-004). The status of a problem is derived from its attempts, never stored.
import type { ISODate } from '../content/types';
import type { Outcome, Status } from '../domain/types';

export interface Attempt {
  at: string;       // ISO timestamp
  date: ISODate;    // Warsaw calendar day of the attempt
  outcome: Outcome;
}

export interface Reveal {
  date: ISODate;    // last day something was opened
  hints: 0 | 1 | 2 | 3;
  solution: boolean;
}

export interface ProblemProgress {
  attempts: Attempt[];  // ascending by `at`; every change of status is a new attempt (FR-012)
  reveal: Reveal | null;
  note?: string;        // at most NOTE_MAX characters
}

export interface ProgressV1 {
  version: 1;
  problems: Record<string, ProblemProgress>;
  criteria: Record<string, boolean>; // `${checkpointId}.${criterionId}` -> ticked (manual criteria)
  updatedAt: string;
}

export const CURRENT_VERSION = 1;
export const NOTE_MAX = 500;

export const emptyProgress = (now: Date = new Date()): ProgressV1 => ({
  version: 1, problems: {}, criteria: {}, updatedAt: now.toISOString(),
});

export function statusOf(p: ProgressV1, id: string): Status {
  const attempts = p.problems[id]?.attempts;
  return attempts?.length ? attempts[attempts.length - 1].outcome : 'todo';
}

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isDate = (x: unknown) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
const OUTCOMES: readonly unknown[] = ['clean', 'hint', 'unsolved'];

function isAttempt(x: unknown): x is Attempt {
  return isObject(x) && typeof x.at === 'string' && isDate(x.date) && OUTCOMES.includes(x.outcome);
}

function isReveal(x: unknown): x is Reveal {
  return isObject(x) && isDate(x.date) && [0, 1, 2, 3].includes(x.hints as number) && typeof x.solution === 'boolean';
}

function isProblemProgress(x: unknown): x is ProblemProgress {
  return isObject(x) &&
    Array.isArray(x.attempts) && x.attempts.every(isAttempt) &&
    (x.reveal === null || isReveal(x.reveal)) &&
    (x.note === undefined || typeof x.note === 'string');
}

/** Hand-written guard: the schema is small, so no zod (ADR-004). */
export function isProgressV1(x: unknown): x is ProgressV1 {
  return isObject(x) &&
    x.version === 1 &&
    typeof x.updatedAt === 'string' &&
    isObject(x.problems) && Object.values(x.problems).every(isProblemProgress) &&
    isObject(x.criteria) && Object.values(x.criteria).every((v) => typeof v === 'boolean');
}
```

Run: `npm test -w site -- src/progress/schema.test.ts`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  11 passed (11)
```

Run: `npm run typecheck -w site`
Expected: PASS

**Step 3: Commit**

```bash
git add site/src/progress/schema.ts site/src/progress/schema.test.ts
git commit -m "feat(progress): v1 schema with attempt log and derived status"
```

### Task 11: Действия над прогрессом (progress/actions)

**Files:**
- Create: `site/src/progress/actions.ts`
- Test: `site/src/progress/actions.test.ts`

Чистые функции `(progress, …) → progress`. Каждая смена статуса — новая попытка; тот же исход повторно ничего не меняет. BR-003: групповая задача не может быть «чисто». Подсказки открываются только по порядку. Заметка обрезается до 500 символов. Пустые записи удаляются.

**Step 1: Написать падающие тесты**

`site/src/progress/actions.test.ts`

```ts
import { describe, expect, it } from 'vitest';
import {
  openNextHint, openSolution, ProgressRuleError, resetReveal, setNote, setOutcome,
  toggleCriterion, undoLastAttempt, type Clock,
} from './actions';
import { emptyProgress, statusOf } from './schema';

const clock = (iso: string): Clock => ({ now: new Date(iso), today: iso.slice(0, 10) });
const t1 = clock('2027-01-04T09:00:00.000Z');
const t2 = clock('2027-01-04T10:00:00.000Z');
const t3 = clock('2027-01-11T10:00:00.000Z');
const start = emptyProgress(new Date('2027-01-01T00:00:00.000Z'));

describe('setOutcome', () => {
  it('appends an attempt with time and Warsaw date and updates updatedAt', () => {
    const p = setOutcome(start, 'w01-01', 'unsolved', 'solo', t1);
    expect(p.problems['w01-01'].attempts).toEqual([{ at: '2027-01-04T09:00:00.000Z', date: '2027-01-04', outcome: 'unsolved' }]);
    expect(p.updatedAt).toBe('2027-01-04T09:00:00.000Z');
    expect(start.problems).toEqual({}); // input untouched
  });

  it('records every change of status, even on the same day', () => {
    let p = setOutcome(start, 'w01-01', 'unsolved', 'solo', t1);
    p = setOutcome(p, 'w01-01', 'hint', 'solo', t2);
    p = setOutcome(p, 'w01-01', 'clean', 'solo', t3);
    expect(p.problems['w01-01'].attempts.map((a) => a.outcome)).toEqual(['unsolved', 'hint', 'clean']);
    expect(statusOf(p, 'w01-01')).toBe('clean');
  });

  it('does nothing when the status does not change', () => {
    const p = setOutcome(start, 'w01-01', 'hint', 'solo', t1);
    expect(setOutcome(p, 'w01-01', 'hint', 'solo', t2)).toBe(p);
  });

  it('caps group problems at hint (BR-003)', () => {
    expect(() => setOutcome(start, 'w01-03', 'clean', 'group', t1)).toThrow(ProgressRuleError);
    expect(statusOf(setOutcome(start, 'w01-03', 'hint', 'group', t1), 'w01-03')).toBe('hint');
  });
});

describe('undoLastAttempt', () => {
  it('removes the last attempt; removing all returns to todo and drops the entry', () => {
    let p = setOutcome(start, 'w01-01', 'unsolved', 'solo', t1);
    p = setOutcome(p, 'w01-01', 'clean', 'solo', t2);
    p = undoLastAttempt(p, 'w01-01', t3);
    expect(statusOf(p, 'w01-01')).toBe('unsolved');
    p = undoLastAttempt(p, 'w01-01', t3);
    expect(statusOf(p, 'w01-01')).toBe('todo');
    expect(p.problems).toEqual({});
  });

  it('does nothing without attempts', () => {
    expect(undoLastAttempt(start, 'w01-01', t1)).toBe(start);
  });
});

describe('reveal', () => {
  it('opens hints one by one up to three', () => {
    let p = start;
    for (let i = 0; i < 4; i++) p = openNextHint(p, 'w01-01', t1);
    expect(p.problems['w01-01'].reveal).toEqual({ date: '2027-01-04', hints: 3, solution: false });
  });

  it('opens the solution and keeps the hint count; reset hides everything', () => {
    let p = openNextHint(start, 'w01-01', t1);
    p = openSolution(p, 'w01-01', t3);
    expect(p.problems['w01-01'].reveal).toEqual({ date: '2027-01-11', hints: 1, solution: true });
    expect(openSolution(p, 'w01-01', t3)).toBe(p);
    p = resetReveal(p, 'w01-01', t3);
    expect(p.problems).toEqual({});
  });
});

describe('setNote', () => {
  it('trims, limits to 500 characters and deletes an empty note', () => {
    let p = setNote(start, 'w01-01', `  ${'x'.repeat(600)}  `, t1);
    expect(p.problems['w01-01'].note).toHaveLength(500);
    p = setNote(p, 'w01-01', '   ', t2);
    expect(p.problems).toEqual({});
  });
});

describe('toggleCriterion', () => {
  it('ticks and unticks a manual criterion', () => {
    const p = toggleCriterion(start, 'KT2.mock', t1);
    expect(p.criteria).toEqual({ 'KT2.mock': true });
    expect(toggleCriterion(p, 'KT2.mock', t2).criteria).toEqual({});
  });
});
```

Run: `npm test -w site -- src/progress/actions.test.ts`
Expected: FAIL
```text
Error: Failed to resolve import "./actions" from "src/progress/actions.test.ts". Does the file exist?
Test Files  1 failed (1)
```

**Step 2: Реализовать**

`site/src/progress/actions.ts`

```ts
// Pure state transitions over ProgressV1. Each returns a new object, or the same object when nothing changes.
import type { Format, ISODate } from '../content/types';
import type { Outcome } from '../domain/types';
import { NOTE_MAX, type ProblemProgress, type ProgressV1 } from './schema';

export class ProgressRuleError extends Error {}

export interface Clock { now: Date; today: ISODate }

const EMPTY: ProblemProgress = { attempts: [], reveal: null };

function updateProblem(p: ProgressV1, id: string, clock: Clock, fn: (cur: ProblemProgress) => ProblemProgress): ProgressV1 {
  const cur = p.problems[id] ?? EMPTY;
  const next = fn(cur);
  if (next === cur) return p;
  const problems = { ...p.problems };
  const empty = next.attempts.length === 0 && next.reveal === null && !next.note;
  if (empty) delete problems[id];
  else problems[id] = next;
  return { ...p, problems, updatedAt: clock.now.toISOString() };
}

/**
 * Record an outcome. Every change of status is a new attempt (FR-012); picking the current status again is a no-op.
 * BR-003: a group problem is capped at 'hint'.
 */
export function setOutcome(p: ProgressV1, id: string, outcome: Outcome, format: Format | null, clock: Clock): ProgressV1 {
  if (format === 'group' && outcome === 'clean') {
    throw new ProgressRuleError('Задачу формата «группа» нельзя отметить «чисто» (BR-003)');
  }
  return updateProblem(p, id, clock, (cur) => {
    if (cur.attempts[cur.attempts.length - 1]?.outcome === outcome) return cur;
    return { ...cur, attempts: [...cur.attempts, { at: clock.now.toISOString(), date: clock.today, outcome }] };
  });
}

/** Remove the last attempt (protection from a misclick). Removing all attempts makes the problem 'todo' again. */
export function undoLastAttempt(p: ProgressV1, id: string, clock: Clock): ProgressV1 {
  return updateProblem(p, id, clock, (cur) =>
    cur.attempts.length ? { ...cur, attempts: cur.attempts.slice(0, -1) } : cur,
  );
}

/** Open the next hint, strictly in order 1 -> 2 -> 3 (BR-004). */
export function openNextHint(p: ProgressV1, id: string, clock: Clock): ProgressV1 {
  return updateProblem(p, id, clock, (cur) => {
    const hints = cur.reveal?.hints ?? 0;
    if (hints >= 3) return cur;
    return { ...cur, reveal: { date: clock.today, hints: (hints + 1) as 1 | 2 | 3, solution: cur.reveal?.solution ?? false } };
  });
}

export function openSolution(p: ProgressV1, id: string, clock: Clock): ProgressV1 {
  return updateProblem(p, id, clock, (cur) =>
    cur.reveal?.solution ? cur : { ...cur, reveal: { date: clock.today, hints: cur.reveal?.hints ?? 0, solution: true } },
  );
}

/** "Hide again" before a re-solve. */
export function resetReveal(p: ProgressV1, id: string, clock: Clock): ProgressV1 {
  return updateProblem(p, id, clock, (cur) => (cur.reveal ? { ...cur, reveal: null } : cur));
}

export function setNote(p: ProgressV1, id: string, text: string, clock: Clock): ProgressV1 {
  const note = text.trim().slice(0, NOTE_MAX);
  return updateProblem(p, id, clock, (cur) => {
    if ((cur.note ?? '') === note) return cur;
    const { note: _old, ...rest } = cur;
    return note ? { ...rest, note } : rest;
  });
}

export function toggleCriterion(p: ProgressV1, key: string, clock: Clock): ProgressV1 {
  const criteria = { ...p.criteria };
  if (criteria[key]) delete criteria[key];
  else criteria[key] = true;
  return { ...p, criteria, updatedAt: clock.now.toISOString() };
}
```

Run: `npm test -w site -- src/progress/actions.test.ts`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  10 passed (10)
```

Run: `npm run typecheck -w site`
Expected: PASS

**Step 3: Commit**

```bash
git add site/src/progress/actions.ts site/src/progress/actions.test.ts
git commit -m "feat(progress): pure actions for attempts, reveals, notes and criteria"
```

### Task 12: Экспорт и импорт (progress/io)

**Files:**
- Create: `site/src/progress/io.ts`
- Test: `site/src/progress/io.test.ts`

FR-013. Экспорт кладёт прогресс в обёртку `{app:'gprep', version, exportedAt, progress}`. Импорт проверяет файл и показывает ошибки по-русски; неизвестные id задач отбрасываются со списком, файл из будущей версии отклоняется. `migrate` — точка расширения для v2.

**Step 1: Написать падающие тесты**

`site/src/progress/io.test.ts`

```ts
import { describe, expect, it } from 'vitest';
import { setOutcome } from './actions';
import { exportProgress, migrate, parseImport } from './io';
import { emptyProgress } from './schema';

const clock = { now: new Date('2027-01-04T09:00:00.000Z'), today: '2027-01-04' };
const progress = setOutcome(emptyProgress(clock.now), 'w01-01', 'hint', 'solo', clock);
const known = new Set(['w01-01', 'w01-02']);

describe('exportProgress', () => {
  it('names the file by date and wraps progress with app and version', () => {
    const { filename, json } = exportProgress(progress, new Date('2027-01-12T08:00:00.000Z'));
    expect(filename).toBe('gprep-progress-2027-01-12.json');
    expect(JSON.parse(json)).toEqual({ app: 'gprep', version: 1, exportedAt: '2027-01-12T08:00:00.000Z', progress });
  });
});

describe('parseImport', () => {
  it('round-trips an export', () => {
    const result = parseImport(exportProgress(progress).json, known);
    expect(result).toEqual({ ok: true, progress, dropped: [], problems: 1, updatedAt: progress.updatedAt });
  });

  it('drops unknown problem ids and reports them', () => {
    const withGhost = setOutcome(progress, 'w99-01', 'clean', 'solo', clock);
    const result = parseImport(exportProgress(withGhost).json, known);
    expect(result.ok && result.dropped).toEqual(['w99-01']);
    expect(result.ok && Object.keys(result.progress.problems)).toEqual(['w01-01']);
  });

  it.each([
    ['not JSON', 'oops', 'Это не JSON-файл.'],
    ['another app', JSON.stringify({ app: 'other', version: 1, progress }), 'Это не файл прогресса gprep.'],
    ['newer version', JSON.stringify({ app: 'gprep', version: 9, progress }), 'Файл из более новой версии сайта (v9). Обновите страницу.'],
    ['broken data', JSON.stringify({ app: 'gprep', version: 1, progress: { version: 1 } }), 'Файл повреждён: данные не прошли проверку.'],
  ])('rejects %s', (_name, text, error) => {
    expect(parseImport(text, known)).toEqual({ ok: false, error });
  });
});

describe('migrate', () => {
  it('passes current data through and rejects garbage or future versions', () => {
    expect(migrate(progress)).toBe(progress);
    expect(migrate('x')).toBeNull();
    expect(migrate({ ...progress, version: 2 })).toBeNull();
    expect(migrate({ ...progress, version: 0 })).toBeNull(); // no migration from v0
  });
});
```

Run: `npm test -w site -- src/progress/io.test.ts`
Expected: FAIL
```text
Error: Failed to resolve import "./io" from "src/progress/io.test.ts". Does the file exist?
Test Files  1 failed (1)
```

**Step 2: Реализовать**

`site/src/progress/io.ts`

```ts
// Export, import and migrations of progress (FR-013, NFR-006).
// The export format is a public contract: change it only through a migration (ADR-004).
import { CURRENT_VERSION, NOTE_MAX, isProgressV1, type ProgressV1 } from './schema';

export interface ExportFile { app: 'gprep'; version: number; exportedAt: string; progress: ProgressV1 }

/** vN -> vN+1. Empty while there is only version 1; add entries when ProgressV2 appears. */
const MIGRATIONS: Record<number, (old: Record<string, unknown>) => Record<string, unknown>> = {};

/** Bring stored or imported data to the current version. null = unusable (garbage, or from a newer app). */
export function migrate(raw: unknown): ProgressV1 | null {
  if (typeof raw !== 'object' || raw === null) return null;
  let data = raw as Record<string, unknown>;
  let version = data.version;
  if (typeof version !== 'number' || version > CURRENT_VERSION) return null;
  while (version < CURRENT_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) return null;
    data = step(data);
    version = data.version;
    if (typeof version !== 'number') return null;
  }
  return isProgressV1(data) ? data : null;
}

export function exportProgress(p: ProgressV1, now: Date = new Date()): { filename: string; json: string } {
  const file: ExportFile = { app: 'gprep', version: CURRENT_VERSION, exportedAt: now.toISOString(), progress: p };
  return { filename: `gprep-progress-${now.toISOString().slice(0, 10)}.json`, json: JSON.stringify(file, null, 2) };
}

export type ImportResult =
  | { ok: true; progress: ProgressV1; dropped: string[]; problems: number; updatedAt: string }
  | { ok: false; error: string };

/** Parse an export file. Never throws: the caller shows `error` and keeps the current data. */
export function parseImport(text: string, knownIds: Set<string>): ImportResult {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Это не JSON-файл.' };
  }
  if (typeof file !== 'object' || file === null || (file as { app?: unknown }).app !== 'gprep') {
    return { ok: false, error: 'Это не файл прогресса gprep.' };
  }
  const { version, progress: raw } = file as { version?: unknown; progress?: unknown };
  if (typeof version === 'number' && version > CURRENT_VERSION) {
    return { ok: false, error: `Файл из более новой версии сайта (v${version}). Обновите страницу.` };
  }
  const progress = migrate(raw);
  if (!progress) return { ok: false, error: 'Файл повреждён: данные не прошли проверку.' };

  const dropped = Object.keys(progress.problems).filter((id) => !knownIds.has(id));
  const problems = Object.fromEntries(
    Object.entries(progress.problems)
      .filter(([id]) => knownIds.has(id))
      .map(([id, pp]) => [id, pp.note && pp.note.length > NOTE_MAX ? { ...pp, note: pp.note.slice(0, NOTE_MAX) } : pp]),
  );
  return {
    ok: true,
    progress: { ...progress, problems },
    dropped,
    problems: Object.keys(problems).length,
    updatedAt: progress.updatedAt,
  };
}
```

Run: `npm test -w site -- src/progress/io.test.ts`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  8 passed (8)
```

Run: `npm run typecheck -w site`
Expected: PASS

**Step 3: Commit**

```bash
git add site/src/progress/io.ts site/src/progress/io.test.ts
git commit -m "feat(progress): JSON export and validated import"
```

### Task 13: Store прогресса и настроек

**Files:**
- Create: `site/src/progress/store.ts`
- Create: `site/src/progress/settings.ts`
- Modify: `site/src/test/setup.ts`
- Test: `site/src/progress/store.test.tsx`
- Test: `site/src/progress/settings.test.ts`

Единственное место, где трогается `localStorage` (ESLint это проверяет). Весь снимок пишется одной записью.
- Повреждённые данные копируются в `gprep.progress.corrupt-<ts>`, store стартует пустым, health = `recovered`.
- Если хранилище недоступно или переполнено, работа продолжается в памяти, health = `memory`; баннер покажет Task 19.
- Событие `storage` синхронизирует вкладки.
- Хуки построены на `useSyncExternalStore`.

**Step 1: Написать падающие тесты**

`site/src/progress/store.test.tsx`

```tsx
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { emptyProgress } from './schema';
import { STORAGE_KEY, createProgressStore, progressActions, useStatus, type KeyValueStorage } from './store';

class MemoryStorage implements KeyValueStorage {
  data = new Map<string, string>();
  failWrites = false;
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) {
    if (this.failWrites) throw new DOMException('quota', 'QuotaExceededError');
    this.data.set(k, v);
  }
  removeItem(k: string) { this.data.delete(k); }
}

const NOW = new Date('2027-01-04T09:00:00.000Z');
const now = () => NOW;
const stored = { ...emptyProgress(NOW), criteria: { 'KT1.count': true } };

describe('createProgressStore: loading', () => {
  it('starts empty when nothing is stored', () => {
    const store = createProgressStore(new MemoryStorage(), now);
    expect(store.getState()).toEqual({ progress: emptyProgress(NOW), health: 'ok', corruptKey: null });
  });

  it('loads valid stored data', () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify(stored));
    expect(createProgressStore(storage, now).getState().progress).toEqual(stored);
  });

  it.each([
    ['broken JSON', '{oops'],
    ['a newer version', JSON.stringify({ ...stored, version: 7 })],
  ])('sets aside %s and starts clean', (_name, raw) => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, raw);
    const store = createProgressStore(storage, now);
    const key = `${STORAGE_KEY}.corrupt-${NOW.getTime()}`;
    expect(store.getState()).toEqual({ progress: emptyProgress(NOW), health: 'recovered', corruptKey: key });
    expect(store.corruptRaw()).toBe(raw);
    store.dismissRecovered();
    expect(store.getState().health).toBe('ok');
  });

  it('works in memory without storage', () => {
    expect(createProgressStore(null, now).getState().health).toBe('memory');
  });
});

describe('createProgressStore: updates', () => {
  it('persists the whole snapshot and notifies subscribers', () => {
    const storage = new MemoryStorage();
    const store = createProgressStore(storage, now);
    const listener = vi.fn();
    store.subscribe(listener);
    store.update((p) => ({ ...p, criteria: { x: true } }));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).criteria).toEqual({ x: true });
  });

  it('ignores an update that returns the same object', () => {
    const store = createProgressStore(new MemoryStorage(), now);
    const listener = vi.fn();
    store.subscribe(listener);
    store.update((p) => p);
    expect(listener).not.toHaveBeenCalled();
  });

  it('keeps working in memory when a write fails', () => {
    const storage = new MemoryStorage();
    const store = createProgressStore(storage, now);
    storage.failWrites = true;
    store.update((p) => ({ ...p, criteria: { x: true } }));
    expect(store.getState().health).toBe('memory');
    expect(store.getState().progress.criteria).toEqual({ x: true });
  });

  it('re-reads storage after another tab wrote it', () => {
    const storage = new MemoryStorage();
    const store = createProgressStore(storage, now);
    storage.setItem(STORAGE_KEY, JSON.stringify(stored));
    store.reloadFromStorage();
    expect(store.getState().progress).toEqual(stored);
  });
});

describe('hooks', () => {
  function Status({ id }: { id: string }) {
    return <span>{useStatus(id)}</span>;
  }

  it('re-renders when an action changes the status, and saves to localStorage', () => {
    render(<Status id="w01-01" />);
    expect(screen.getByText('todo')).toBeInTheDocument();
    act(() => progressActions.setOutcome('w01-01', 'hint', 'solo'));
    expect(screen.getByText('hint')).toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY)).toContain('"outcome":"hint"');
    act(() => progressActions.undoLastAttempt('w01-01'));
    expect(screen.getByText('todo')).toBeInTheDocument();
  });
});
```

`site/src/progress/settings.test.ts`

```ts
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, SETTINGS_KEY, createSettingsStore } from './settings';

const storage = (raw: string | null) => {
  const data = new Map<string, string>(raw === null ? [] : [[SETTINGS_KEY, raw]]);
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: () => {}, data };
};

describe('settings store', () => {
  it('falls back to defaults on missing or broken data', () => {
    expect(createSettingsStore(storage(null)).getState()).toEqual(DEFAULT_SETTINGS);
    expect(createSettingsStore(storage('{bad')).getState()).toEqual(DEFAULT_SETTINGS);
    expect(createSettingsStore(storage('{"theme":"neon"}')).getState()).toEqual(DEFAULT_SETTINGS);
  });

  it('saves a patch', () => {
    const s = storage(null);
    const store = createSettingsStore(s);
    store.set({ theme: 'dark' });
    expect(store.getState()).toEqual({ theme: 'dark', sidebarCollapsed: false });
    expect(JSON.parse(s.data.get(SETTINGS_KEY)!)).toEqual({ theme: 'dark', sidebarCollapsed: false });
  });
});
```

Run: `npm test -w site -- src/progress/store.test.tsx src/progress/settings.test.ts`
Expected: FAIL
```text
Error: Failed to resolve import "./settings" from "src/progress/settings.test.ts". Does the file exist?
Test Files  2 failed (2)
```

**Step 2: Реализовать store и настройки**

`site/src/progress/store.ts`

```ts
// The only module that touches localStorage (ADR-004). Own store: getState/subscribe + useSyncExternalStore.
import { useSyncExternalStore } from 'react';
import type { Format } from '../content/types';
import { todayISO } from '../domain/calendar';
import type { Outcome, Status } from '../domain/types';
import * as actions from './actions';
import { migrate } from './io';
import { emptyProgress, statusOf, type ProblemProgress, type ProgressV1 } from './schema';

export const STORAGE_KEY = 'gprep.progress';

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** ok; memory = nothing is saved (storage unavailable or full); recovered = stored data was broken and set aside. */
export type Health = 'ok' | 'memory' | 'recovered';

export interface StoreState { progress: ProgressV1; health: Health; corruptKey: string | null }

export function createProgressStore(storage: KeyValueStorage | null, now: () => Date = () => new Date()) {
  const listeners = new Set<() => void>();

  function load(): StoreState {
    const fresh = (health: Health, corruptKey: string | null = null): StoreState =>
      ({ progress: emptyProgress(now()), health, corruptKey });
    if (!storage) return fresh('memory');
    let raw: string | null;
    try {
      raw = storage.getItem(STORAGE_KEY);
    } catch {
      return fresh('memory');
    }
    if (raw === null) return fresh('ok');
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // broken JSON: handled below like any invalid data
    }
    const progress = migrate(parsed);
    if (progress) return { progress, health: 'ok', corruptKey: null };
    // Keep the raw data so the user can download it, then start clean (NFR-006).
    const corruptKey = `${STORAGE_KEY}.corrupt-${now().getTime()}`;
    try {
      storage.setItem(corruptKey, raw);
    } catch {
      // nothing more we can do
    }
    return fresh('recovered', corruptKey);
  }

  let state = load();
  const emit = () => listeners.forEach((l) => l());

  /** One action = one synchronous write of the whole snapshot (ADR-004). */
  function commit(progress: ProgressV1) {
    let health = state.health;
    if (storage) {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(progress));
      } catch {
        health = 'memory';
      }
    }
    state = { ...state, progress, health };
    emit();
  }

  return {
    getState: (): StoreState => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    update(fn: (p: ProgressV1) => ProgressV1) {
      const next = fn(state.progress);
      if (next !== state.progress) commit(next);
    },
    replace(progress: ProgressV1) {
      commit(progress);
    },
    /** Another tab wrote the key: re-read it. Last write wins. */
    reloadFromStorage() {
      state = load();
      emit();
    },
    dismissRecovered() {
      if (state.health !== 'recovered') return;
      state = { ...state, health: 'ok' };
      emit();
    },
    corruptRaw(): string | null {
      return state.corruptKey && storage ? storage.getItem(state.corruptKey) : null;
    },
  };
}

export type ProgressStore = ReturnType<typeof createProgressStore>;

/** localStorage if it works (it may throw in private mode or when disabled), otherwise null. */
export function browserStorage(): KeyValueStorage | null {
  try {
    const s = window.localStorage;
    s.setItem('__gprep_probe__', '1');
    s.removeItem('__gprep_probe__');
    return s;
  } catch {
    return null;
  }
}

export const progressStore = createProgressStore(typeof window === 'undefined' ? null : browserStorage());

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) progressStore.reloadFromStorage();
  });
}

// ---------- hooks ----------

export const useStoreState = (): StoreState => useSyncExternalStore(progressStore.subscribe, progressStore.getState);
export const useProgress = (): ProgressV1 => useStoreState().progress;

export function useStatus(id: string): Status {
  return useSyncExternalStore(progressStore.subscribe, () => statusOf(progressStore.getState().progress, id));
}

export function useProblemProgress(id: string): ProblemProgress | null {
  return useSyncExternalStore(progressStore.subscribe, () => progressStore.getState().progress.problems[id] ?? null);
}

// ---------- actions bound to the app clock ----------

const clock = (): actions.Clock => ({ now: new Date(), today: todayISO() });

export const progressActions = {
  setOutcome: (id: string, outcome: Outcome, format: Format | null) =>
    progressStore.update((p) => actions.setOutcome(p, id, outcome, format, clock())),
  undoLastAttempt: (id: string) => progressStore.update((p) => actions.undoLastAttempt(p, id, clock())),
  openNextHint: (id: string) => progressStore.update((p) => actions.openNextHint(p, id, clock())),
  openSolution: (id: string) => progressStore.update((p) => actions.openSolution(p, id, clock())),
  resetReveal: (id: string) => progressStore.update((p) => actions.resetReveal(p, id, clock())),
  setNote: (id: string, text: string) => progressStore.update((p) => actions.setNote(p, id, text, clock())),
  toggleCriterion: (key: string) => progressStore.update((p) => actions.toggleCriterion(p, key, clock())),
  replace: (p: ProgressV1) => progressStore.replace(p),
  reset: () => progressStore.replace(emptyProgress()),
};
```

`site/src/progress/settings.ts`

```ts
// UI preferences (theme, collapsed sidebar). Separate key, not part of the progress export (ADR-004).
import { useSyncExternalStore } from 'react';
import { browserStorage, type KeyValueStorage } from './store';

export type Theme = 'system' | 'light' | 'dark';
export interface Settings { theme: Theme; sidebarCollapsed: boolean }

export const SETTINGS_KEY = 'gprep.settings';
export const DEFAULT_SETTINGS: Settings = { theme: 'system', sidebarCollapsed: false };

function parse(raw: string | null): Settings {
  try {
    const x = JSON.parse(raw ?? '{}') as Partial<Settings>;
    return {
      theme: x.theme === 'light' || x.theme === 'dark' ? x.theme : 'system',
      sidebarCollapsed: x.sidebarCollapsed === true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function createSettingsStore(storage: KeyValueStorage | null) {
  const listeners = new Set<() => void>();
  let state = parse(storage?.getItem(SETTINGS_KEY) ?? null);
  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    set(patch: Partial<Settings>) {
      state = { ...state, ...patch };
      try {
        storage?.setItem(SETTINGS_KEY, JSON.stringify(state));
      } catch {
        // preferences are not worth a banner
      }
      listeners.forEach((l) => l());
    },
  };
}

export const settingsStore = createSettingsStore(typeof window === 'undefined' ? null : browserStorage());
export const useSettings = (): Settings => useSyncExternalStore(settingsStore.subscribe, settingsStore.getState);
```

**Step 3: Сбрасывать store между тестами**

`site/src/test/setup.ts` — заменить файл целиком

```ts
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { emptyProgress } from '../progress/schema';
import { settingsStore } from '../progress/settings';
import { progressStore } from '../progress/store';

// jsdom does not implement layout APIs.
window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
Element.prototype.scrollIntoView = vi.fn();
window.confirm = vi.fn(() => true);

afterEach(() => {
  cleanup();
  progressStore.replace(emptyProgress());
  settingsStore.set({ theme: 'system', sidebarCollapsed: false });
  localStorage.clear();
});
```

Run: `npm test -w site -- src/progress`
Expected: PASS
```text
Test Files  5 passed (5)
Tests  41 passed (41)
```

Run: `npm run lint -w site`
Expected: PASS — правило про localStorage соблюдено

Run: `npm run typecheck -w site`
Expected: PASS

**Step 4: Commit**

```bash
git add site/src/progress/store.ts site/src/progress/settings.ts site/src/progress/store.test.tsx site/src/progress/settings.test.ts site/src/test/setup.ts
git commit -m "feat(progress): localStorage store with recovery and tab sync"
```

### Task 14: Контент в рантайме (content/index, loaders, hooks)

**Files:**
- Create: `site/src/content/index.ts`
- Create: `site/src/content/loaders.ts`
- Create: `site/src/content/hooks.ts`

`index.ts` — индекс из `virtual:content-index` и словари по id. `loaders.ts` — `import.meta.glob(..., { query: '?card' })`: Vite делает отдельный чанк на каждую карточку и конспект. `hooks.ts` — `useProblemCard` и `useTheory` на `use()` с кешем промисов; при ошибке запись удаляется из кеша, и повторная попытка снова грузит чанк. Отдельных тестов нет: всё покрывают тесты страниц (Tasks 20–27).

**Step 1: Создать модули**

`site/src/content/index.ts`

```ts
// Static content compiled at build time, plus lookups. Imported by features and app.
import index from 'virtual:content-index';
import type { Checkpoint, PatternNode, ProblemIndexItem, Week } from './types';

export const roadmap = index.roadmap;
export const problems: ProblemIndexItem[] = index.problems;
export const planProblems = problems.filter((p) => p.kind === 'plan');

export const problemById = new Map(problems.map((p) => [p.id, p]));
export const weekById = new Map<string, Week>(roadmap.weeks.map((w) => [w.id, w]));
export const patternById = new Map<string, PatternNode>(roadmap.patterns.map((p) => [p.id, p]));
export const checkpointById = new Map<string, Checkpoint>(roadmap.checkpoints.map((c) => [c.id, c]));

const theoryIds = new Set<string>(index.theoryIds);
export const hasTheory = (patternId: string) => theoryIds.has(patternId);

export const patternTitle = (id: string) => patternById.get(id)?.title ?? id;
export const phaseTitle = (phase: number) => roadmap.phases.find((p) => p.id === phase)?.title ?? `Фаза ${phase}`;
```

`site/src/content/loaders.ts`

```ts
// Lazy loaders: one chunk per card and per theory doc (compiled by build/content-plugin.ts).
import type { ProblemCard, TheoryDoc } from './types';

const cardModules = import.meta.glob<ProblemCard>('../../../content/problems/*/problem.md', {
  query: '?card',
  import: 'default',
});
const theoryModules = import.meta.glob<TheoryDoc>('../../../content/theory/*.md', {
  query: '?theory',
  import: 'default',
});

function byId<T>(mods: Record<string, () => Promise<T>>, idOf: (p: string) => string | undefined) {
  const map = new Map<string, () => Promise<T>>();
  for (const [p, load] of Object.entries(mods)) {
    const id = idOf(p);
    if (id) map.set(id, load);
  }
  return map;
}

export const cardLoaders = byId(cardModules, (p) => p.match(/problems\/((?:w\d{2}|pool)-\d{2})-/)?.[1]);
export const theoryLoaders = byId(theoryModules, (p) => p.match(/theory\/([a-z0-9-]+)\.md$/)?.[1]);
```

`site/src/content/hooks.ts`

```ts
// Suspense-based loading of lazy content chunks. Wrap callers in <Suspense> (Layout does).
import { use } from 'react';
import { cardLoaders, theoryLoaders } from './loaders';
import type { ProblemCard, TheoryDoc } from './types';

const cache = new Map<string, Promise<unknown>>();

function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  let promise = cache.get(key) as Promise<T> | undefined;
  if (!promise) {
    promise = load().catch((e: unknown) => {
      cache.delete(key); // allow a retry after a failed chunk load
      throw e;
    });
    cache.set(key, promise);
  }
  return promise;
}

/** The compiled card, or null when the problem has no card yet. Suspends while loading. */
export function useProblemCard(id: string): ProblemCard | null {
  const load = cardLoaders.get(id);
  return load ? use(cached(`card:${id}`, load)) : null;
}

/** The compiled theory doc, or null when the pattern has no conspectus yet. Suspends while loading. */
export function useTheory(patternId: string): TheoryDoc | null {
  const load = theoryLoaders.get(patternId);
  return load ? use(cached(`theory:${patternId}`, load)) : null;
}
```

Run: `npm run typecheck -w site`
Expected: PASS

Run: `npm run lint -w site`
Expected: PASS

**Step 2: Commit**

```bash
git add site/src/content/index.ts site/src/content/loaders.ts site/src/content/hooks.ts
git commit -m "feat(content): runtime index and lazy card/theory loaders"
```

### Task 15: Подписи и форматирование (ui/labels, ui/format)

**Files:**
- Create: `site/src/ui/labels.ts`
- Create: `site/src/ui/format.ts`
- Test: `site/src/ui/format.test.ts`

Даты выводятся по Варшаве («пн, 4 января»), `plural` склоняет по-русски, `formatStamp` форматирует метку времени.

**Step 1: Написать падающие тесты**

`site/src/ui/format.test.ts`

```ts
import { describe, expect, it } from 'vitest';
import { formatDay, formatRange, formatStamp, plural } from './format';

describe('format', () => {
  it('formats plan dates without shifting the day', () => {
    expect(formatDay('2027-01-04')).toBe('пн, 4 января');
    expect(formatRange('2027-01-04', '2027-01-08')).toBe('04.01–08.01');
  });

  it('formats attempt timestamps in Warsaw time', () => {
    expect(formatStamp('2027-01-04T09:00:00.000Z')).toBe('04.01, 10:00');
  });

  it.each([[1, 'день'], [3, 'дня'], [5, 'дней'], [11, 'дней'], [22, 'дня'], [25, 'дней']])('plural(%i)', (n, word) => {
    expect(plural(n, 'день', 'дня', 'дней')).toBe(word);
  });
});
```

Run: `npm test -w site -- src/ui/format.test.ts`
Expected: FAIL
```text
Error: Failed to resolve import "./format" from "src/ui/format.test.ts". Does the file exist?
Test Files  1 failed (1)
```

**Step 2: Реализовать**

`site/src/ui/labels.ts`

```ts
// Russian UI labels (NFR-007). Problem statements stay in English, as in the cards.
import type { Format, Week } from '../content/types';
import type { DayKey } from '../domain/calendar';
import type { Outcome, Status } from '../domain/types';

export const FORMAT_LABEL: Record<Format, string> = { solo: 'соло', group: 'группа', timed: 'на таймер' };
export const STATUS_LABEL: Record<Status, string> = { todo: 'не начата', clean: 'чисто', hint: 'с подсказкой', unsolved: 'не решил' };
export const OUTCOME_BUTTON: Record<Outcome, string> = { clean: 'Чисто', hint: 'С подсказкой', unsolved: 'Не решил' };
export const MODE_LABEL: Record<Week['mode'], string> = { new: 'новые задачи', 'resolve-only': 'только перерешивание' };
export const DAY_LABEL: Record<DayKey, string> = { mon: 'Пн', tue: 'Вт', wed: 'Ср', thu: 'Чт', fri: 'Пт' };
export const SCOPE_LABEL = { plan: 'план', 'pool-1': 'пул 1', 'pool-2': 'пул 2', 'pool-3': 'пул 3' } as const;
```

`site/src/ui/format.ts`

```ts
// Date and number formatting in Russian. ISO plan dates are formatted in UTC so the day never shifts.
import type { ISODate } from '../content/types';

const asUtc = (iso: ISODate) => new Date(`${iso}T00:00:00Z`);
const dayFmt = new Intl.DateTimeFormat('ru-RU', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' });
const shortFmt = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
const stampFmt = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Warsaw',
});

/** "пн, 4 января" */
export const formatDay = (iso: ISODate) => dayFmt.format(asUtc(iso));
/** "04.01" */
export const formatShort = (iso: ISODate) => shortFmt.format(asUtc(iso));
/** "04.01–08.01" */
export const formatRange = (from: ISODate, to: ISODate) => `${formatShort(from)}–${formatShort(to)}`;
/** Attempt timestamp in Warsaw time: "04.01, 10:00" */
export const formatStamp = (isoTimestamp: string) => stampFmt.format(new Date(isoTimestamp));

/** plural(5, 'день', 'дня', 'дней') -> 'дней' */
export function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}
```

Run: `npm test -w site -- src/ui/format.test.ts`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  8 passed (8)
```

Run: `npm run typecheck -w site`
Expected: PASS

**Step 3: Commit**

```bash
git add site/src/ui/labels.ts site/src/ui/format.ts site/src/ui/format.test.ts
git commit -m "feat(ui): Russian labels and date formatting"
```

### Task 16: Хуки и таймер (ui/hooks, ui/Timer)

**Files:**
- Create: `site/src/ui/hooks.ts`
- Create: `site/src/ui/Timer.tsx`
- Test: `site/src/ui/hooks.test.tsx`
- Test: `site/src/ui/Timer.test.tsx`

`useHotkey` не срабатывает, пока фокус в поле ввода, и держит актуальный обработчик через `useEffectEvent`. Подписка — в `useLayoutEffect`, чтобы слушатель менялся в том же коммите, что и страница. `useToday` раз в минуту и при возврате на вкладку пересчитывает «сегодня». Таймер считает от `Date.now()`, а не тиками, поэтому не отстаёт в фоновой вкладке; запускается и ставится на паузу клавишей `t`.

**Step 1: Написать падающие тесты**

`site/src/ui/hooks.test.tsx`

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useHotkey } from './hooks';

function Probe({ onJ }: { onJ: () => void }) {
  useHotkey('j', onJ);
  return <input aria-label="поиск" />;
}

describe('useHotkey', () => {
  it('fires on the key', () => {
    const onJ = vi.fn();
    render(<Probe onJ={onJ} />);
    fireEvent.keyDown(window, { key: 'j' });
    expect(onJ).toHaveBeenCalledTimes(1);
  });

  it('ignores typing in fields and modifier combos', () => {
    const onJ = vi.fn();
    render(<Probe onJ={onJ} />);
    fireEvent.keyDown(screen.getByLabelText('поиск'), { key: 'j' });
    fireEvent.keyDown(window, { key: 'j', ctrlKey: true });
    fireEvent.keyDown(window, { key: 'k' });
    expect(onJ).not.toHaveBeenCalled();
  });
});
```

`site/src/ui/Timer.test.tsx`

```tsx
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Timer } from './Timer';

const time = () => screen.getByLabelText('Осталось времени').textContent;
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe('Timer', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('counts down, pauses, resumes and reports the end', () => {
    render(<Timer minutes={1} />);
    expect(time()).toBe('01:00');
    fireEvent.click(screen.getByRole('button', { name: 'Старт' }));
    advance(30_000);
    expect(time()).toBe('00:30');
    fireEvent.click(screen.getByRole('button', { name: 'Пауза' }));
    advance(30_000);
    expect(time()).toBe('00:30');
    fireEvent.click(screen.getByRole('button', { name: 'Старт' }));
    advance(31_000);
    expect(time()).toBe('00:00');
    expect(screen.getByRole('status')).toHaveTextContent('Время вышло');
  });

  it('resets to the full time', () => {
    render(<Timer minutes={2} />);
    fireEvent.click(screen.getByRole('button', { name: 'Старт' }));
    advance(5_000);
    fireEvent.click(screen.getByRole('button', { name: 'Сбросить' }));
    expect(time()).toBe('02:00');
  });

  it('toggles with the t key when enabled', () => {
    render(<Timer minutes={1} hotkey />);
    fireEvent.keyDown(window, { key: 't' });
    advance(10_000);
    expect(time()).toBe('00:50');
  });
});
```

Run: `npm test -w site -- src/ui/hooks.test.tsx src/ui/Timer.test.tsx`
Expected: FAIL
```text
Error: Failed to resolve import "./hooks" from "src/ui/hooks.test.tsx". Does the file exist?
Test Files  2 failed (2)
```

**Step 2: Реализовать**

`site/src/ui/hooks.ts`

```ts
import { useEffect, useEffectEvent, useLayoutEffect, useState } from 'react';
import type { ISODate } from '../content/types';
import { todayISO } from '../domain/calendar';

export const isTypingTarget = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

/** Single-key shortcut (FR-015). Ignored while typing and with Ctrl/Meta/Alt. */
export function useHotkey(key: string, handler: (e: KeyboardEvent) => void, enabled = true) {
  const onKey = useEffectEvent((e: KeyboardEvent) => handler(e));
  // Layout effect, not a passive one: the listener must swap in the same commit that shows the new page.
  // Passive effects may run well after paint (seen in WebKit), and meanwhile the previous page's listener
  // would still answer: "k" on w01-02 navigated from w01-01 to w00-02.
  useLayoutEffect(() => {
    if (!enabled) return;
    const listener = (e: KeyboardEvent) => {
      if (e.key !== key || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (isTypingTarget(e.target)) return;
      e.preventDefault();
      onKey(e);
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [key, enabled]);
}

/** Today in Warsaw; re-checked every minute and when the tab becomes visible (a tab left open overnight). */
export function useToday(): ISODate {
  const [today, setToday] = useState(() => todayISO());
  useEffect(() => {
    const tick = () => setToday(todayISO());
    const id = window.setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return today;
}

export function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
```

`site/src/ui/Timer.tsx`

```tsx
import { useEffect, useState } from 'react';
import { useHotkey } from './hooks';

const mmss = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

/** Countdown (FR-011). Counts from Date.now(), not from ticks, so a background tab does not drift. */
export function Timer({ minutes, hotkey = false }: { minutes: number; hotkey?: boolean }) {
  const total = minutes * 60_000;
  const [endsAt, setEndsAt] = useState<number | null>(null); // running when not null
  const [left, setLeft] = useState(total);

  useEffect(() => {
    if (endsAt === null) return;
    const id = window.setInterval(() => {
      const ms = Math.max(0, endsAt - Date.now());
      setLeft(ms);
      if (ms === 0) setEndsAt(null);
    }, 250);
    return () => window.clearInterval(id);
  }, [endsAt]);

  const running = endsAt !== null;
  const toggle = () => {
    if (endsAt !== null) {
      setLeft(Math.max(0, endsAt - Date.now()));
      setEndsAt(null);
    } else if (left > 0) {
      setEndsAt(Date.now() + left);
    }
  };
  const reset = () => {
    setEndsAt(null);
    setLeft(total);
  };
  useHotkey('t', toggle, hotkey);

  const done = left === 0;
  return (
    <div className={`timer${done ? ' timer--done' : ''}`}>
      <span className="timer__time" aria-label="Осталось времени">{mmss(left)}</span>
      <button type="button" className="btn btn--small" onClick={toggle} disabled={done}>
        {running ? 'Пауза' : 'Старт'}
      </button>
      <button type="button" className="btn btn--small" onClick={reset}>Сбросить</button>
      {done && <span role="status">Время вышло</span>}
    </div>
  );
}
```

Run: `npm test -w site -- src/ui/hooks.test.tsx src/ui/Timer.test.tsx`
Expected: PASS
```text
Test Files  2 passed (2)
Tests  5 passed (5)
```

Run: `npm run typecheck -w site`
Expected: PASS

**Step 3: Commit**

```bash
git add site/src/ui/hooks.ts site/src/ui/Timer.tsx site/src/ui/hooks.test.tsx site/src/ui/Timer.test.tsx
git commit -m "feat(ui): hotkeys, today clock and interview timer"
```

### Task 17: UI-примитивы

**Files:**
- Create: `site/src/ui/Html.tsx`
- Create: `site/src/ui/Badges.tsx`
- Create: `site/src/ui/ProblemRow.tsx`
- Create: `site/src/ui/CodeBlock.tsx`
- Create: `site/src/ui/SectionToc.tsx`
- Create: `site/src/ui/Nav.tsx`

Компоненты без состояния приложения: данные получают через props, контент и прогресс не импортируют (ESLint). `Html` — единственная точка `dangerouslySetInnerHTML` (HTML уже прошёл санитайзер при сборке). `SectionToc` прокручивает к разделу кнопками через `scrollIntoView`: якорь `href="#id"` заменил бы hash-маршрут (ADR-003). Покрываются тестами страниц.

**Step 1: Создать компоненты**

`site/src/ui/Html.tsx`

```tsx
// The only place where HTML is injected (ADR-008). The HTML comes from content/ and is sanitized at build time.
export function Html({ html, className }: { html: string; className?: string }) {
  return <div className={className ? `prose ${className}` : 'prose'} dangerouslySetInnerHTML={{ __html: html }} />;
}
```

`site/src/ui/Badges.tsx`

```tsx
import { Link } from 'react-router';
import type { Difficulty, Format } from '../content/types';
import type { Status } from '../domain/types';
import { FORMAT_LABEL, STATUS_LABEL } from './labels';

export function StatusDot({ status }: { status: Status }) {
  return <span className={`dot dot--${status}`} role="img" aria-label={STATUS_LABEL[status]} title={STATUS_LABEL[status]} />;
}

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`badge badge--${status}`}>{STATUS_LABEL[status]}</span>;
}

export function FormatBadge({ format }: { format: Format }) {
  return <span className={`badge badge--format-${format}`}>{FORMAT_LABEL[format]}</span>;
}

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return <span className={`badge badge--${difficulty}`}>{difficulty}</span>;
}

export function PatternChip({ id, title }: { id: string; title: string }) {
  return <Link className="chip" to={`/patterns/${id}`}>{title}</Link>;
}

export function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span aria-hidden="true"> ↗</span>
    </a>
  );
}
```

`site/src/ui/ProblemRow.tsx`

```tsx
import { Link } from 'react-router';
import type { ProblemIndexItem } from '../content/types';
import type { Status } from '../domain/types';
import { FormatBadge, StatusDot } from './Badges';

/** One problem in a list (Today, Week). Every problem has a page, with or without a card. */
export function ProblemRow({ item, status }: { item: ProblemIndexItem; status: Status }) {
  return (
    <div className="problem-row">
      <StatusDot status={status} />
      <span className="mono muted">{item.id}</span>
      <Link to={`/problems/${item.id}`}>{item.title ?? item.source.title}</Link>
      <span className="muted">
        {item.source.title} · {item.source.difficulty}
      </span>
      {item.format && <FormatBadge format={item.format} />}
      {item.timer_minutes && <span className="muted">{item.timer_minutes} мин</span>}
      {!item.hasCard && <span className="tag">карточка готовится</span>}
    </div>
  );
}
```

`site/src/ui/CodeBlock.tsx`

```tsx
import { useState } from 'react';
import { Html } from './Html';

/** Highlighted code with a copy button. `code` is the raw text that gets copied. */
export function CodeBlock({ code, html }: { code: string; html: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked: the code is still selectable
    }
  }
  return (
    <div className="codeblock">
      <button type="button" className="btn btn--small codeblock__copy" onClick={copy}>
        {copied ? 'Скопировано' : 'Скопировать'}
      </button>
      <Html html={html} />
    </div>
  );
}
```

`site/src/ui/SectionToc.tsx`

```tsx
import { useEffect, useState } from 'react';

export interface TocItem { id: string; title: string; level?: 2 | 3 }

/**
 * Sticky table of contents. Buttons + scrollIntoView, never href="#id":
 * an in-page anchor would replace the hash route (ADR-003).
 */
export function SectionToc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const top = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActive(top.target.id);
      },
      { rootMargin: '0px 0px -70% 0px' },
    );
    for (const item of items) {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav aria-label="Оглавление" className="toc">
      <ul>
        {items.map((item) => (
          <li key={item.id} className={item.level === 3 ? 'toc__sub' : undefined}>
            <button
              type="button"
              aria-current={active === item.id ? 'location' : undefined}
              onClick={() => document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              {item.title}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
```

`site/src/ui/Nav.tsx`

```tsx
import { Link } from 'react-router';

export interface Crumb { label: string; to?: string }

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Путь" className="crumbs">
      <ol>
        {items.map((c) => (
          <li key={c.label}>{c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}</li>
        ))}
      </ol>
    </nav>
  );
}

export interface NavTarget { to: string; label: string }

export function PrevNext({ prev, next }: { prev: NavTarget | null; next: NavTarget | null }) {
  return (
    <nav aria-label="Соседние страницы" className="prevnext">
      {prev ? <Link to={prev.to} rel="prev">‹ {prev.label}</Link> : <span />}
      {next ? <Link to={next.to} rel="next">{next.label} ›</Link> : <span />}
    </nav>
  );
}

export function NotFound({ title = 'Страница не найдена' }: { title?: string }) {
  return (
    <section className="page">
      <h1>{title}</h1>
      <p>
        Проверьте адрес или вернитесь к <Link to="/roadmap">роадмапу</Link> или <Link to="/problems">списку задач</Link>.
      </p>
    </section>
  );
}

export function ProgressBar({ done, total, label }: { done: number; total: number; label: string }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
      <span className="bar__fill" style={{ width: `${pct}%` }} />
    </div>
  );
}
```

Run: `npm run typecheck -w site`
Expected: PASS

Run: `npm run lint -w site`
Expected: PASS

**Step 2: Commit**

```bash
git add site/src/ui/Html.tsx site/src/ui/Badges.tsx site/src/ui/ProblemRow.tsx site/src/ui/CodeBlock.tsx site/src/ui/SectionToc.tsx site/src/ui/Nav.tsx
git commit -m "feat(ui): badges, rows, TOC, navigation primitives"
```

### Task 18: Стили

**Files:**
- Create: `site/src/styles/tokens.css`
- Create: `site/src/styles/app.css`
- Create: `site/src/styles/hljs.css`

Токены цветов для светлой и тёмной темы: `data-theme` или `prefers-color-scheme`. Каркас — боковая панель 264 px, ниже 1199 px она сворачивается в 56 px; `body { min-width: 1024px }`, на узких экранах — горизонтальная прокрутка (NFR-003). Цели клика ≥ 24 px, контраст подсветки кода ≥ 4.5:1 — иначе не пройдёт Lighthouse в Task 30.

**Step 1: Создать стили**

`site/src/styles/tokens.css`

```css
/* Design tokens. Light by default; dark from the OS unless the user picked light; or picked dark (NFR-008). */
:root {
  --bg: #fbfaf7;
  --surface: #ffffff;
  --text: #1d1f23;
  --muted: #646a73;
  --border: #e3e1db;
  --accent: #2f5bd3;
  --accent-soft: #e6ecfb;
  --warn: #9a5b00;
  --danger: #b42318;
  --st-todo: #c4c7cc;
  --st-clean: #1f8a4c;
  --st-hint: #d29a00;
  --st-unsolved: #c2410c;
  --code-bg: #f4f2ee;
  --radius: 8px;
  --sidebar-w: 264px;
  --font: 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, 'Cascadia Code', Consolas, monospace;
  color-scheme: light;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
    --bg: #15171a;
    --surface: #1d2024;
    --text: #e7e8ea;
    --muted: #9aa1ab;
    --border: #2e3238;
    --accent: #7b9cff;
    --accent-soft: #232c45;
    --warn: #f0b44c;
    --danger: #ff7b6b;
    --st-todo: #4a4f57;
    --code-bg: #23262b;
    color-scheme: dark;
  }
}

:root[data-theme='dark'] {
  --bg: #15171a;
  --surface: #1d2024;
  --text: #e7e8ea;
  --muted: #9aa1ab;
  --border: #2e3238;
  --accent: #7b9cff;
  --accent-soft: #232c45;
  --warn: #f0b44c;
  --danger: #ff7b6b;
  --st-todo: #4a4f57;
  --code-bg: #23262b;
  color-scheme: dark;
}
```

`site/src/styles/app.css`

```css
/* Desktop only (NFR-003): designed for >= 1280 px, intact down to 1024 px, horizontal scroll below. */
* { box-sizing: border-box; }
html { background: var(--bg); color: var(--text); font: 15px/1.55 var(--font); }
body { margin: 0; min-width: 1024px; }
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }
h1 { font-size: 1.75rem; line-height: 1.25; margin: 0 0 .5rem; }
h2 { font-size: 1.15rem; margin: 1.5rem 0 .5rem; }
h3 { font-size: 1rem; margin: 1rem 0 .4rem; }
code, pre, .mono { font-family: var(--mono); font-size: .9em; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.muted { color: var(--muted); }
.small { font-size: .85rem; }
.warn { color: var(--warn); }
.error { color: var(--danger); }
.ok { color: var(--st-clean); }

/* ---------- shell ---------- */
.shell { display: grid; grid-template-columns: var(--sidebar-w) minmax(0, 1fr); min-height: 100vh; }
.shell--collapsed { grid-template-columns: 56px minmax(0, 1fr); }
.skip { position: absolute; left: -999px; }
.skip:focus { left: 8px; top: 8px; z-index: 10; }
.main { padding: 24px 32px 64px; outline: none; }
.loading { color: var(--muted); }

.sidebar { position: sticky; top: 0; height: 100vh; overflow-y: auto; border-right: 1px solid var(--border); background: var(--surface); padding: 12px; display: flex; flex-direction: column; gap: 12px; }
.sidebar__top { display: flex; align-items: center; justify-content: space-between; }
.brand { font-weight: 700; }
.icon-btn { border: 1px solid var(--border); background: none; color: inherit; border-radius: 6px; width: 28px; height: 28px; cursor: pointer; }
.nav { list-style: none; margin: 0; padding: 0; }
.nav a { display: flex; gap: 10px; padding: 6px 8px; border-radius: 6px; color: var(--text); }
.nav a.active { background: var(--accent-soft); color: var(--accent); }
.nav__icon { width: 20px; text-align: center; }
.tree { font-size: .85rem; }
.tree__phase { font-size: .75rem; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); margin: 12px 0 4px; }
/* WCAG 2.5.8: every target >= 24 px. The chevron is a 24 px box of its own, so the summary stays clickable beside its link. */
.tree summary { cursor: pointer; display: flex; align-items: center; min-height: 28px; list-style: none; }
.tree summary::-webkit-details-marker { display: none; }
.tree summary::before { content: '▸'; flex: 0 0 24px; text-align: center; color: var(--muted); }
.tree details[open] > summary::before { content: '▾'; }
.tree summary a { color: var(--text); min-height: 24px; display: inline-flex; align-items: center; }
.tree summary a.active { color: var(--accent); font-weight: 600; }
.tree ul { list-style: none; margin: 2px 0 6px 24px; padding: 0; }
.tree li { display: flex; gap: 6px; align-items: center; }
.tree li a { color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-height: 24px; line-height: 24px; }
.sidebar__progress { margin-top: auto; color: var(--muted); font-size: .85rem; }
.shell--collapsed .tree, .shell--collapsed .nav__label, .shell--collapsed .brand, .shell--collapsed .sidebar__progress { display: none; }

@media (max-width: 1199px) {
  .shell { grid-template-columns: 56px minmax(0, 1fr); }
  .tree, .nav__label, .brand, .sidebar__progress { display: none; }
}

.banner { background: #fff4e0; color: #5c3b00; border: 1px solid #f0c674; border-radius: var(--radius); padding: 10px 14px; margin-bottom: 16px; }

/* ---------- building blocks ---------- */
.page { max-width: 1100px; }
.page--wide { max-width: none; }
.page__head { margin-bottom: 16px; }
.eyebrow { color: var(--muted); margin: 0 0 4px; }
.panel { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 14px 16px; }
.panel h2 { margin-top: 0; font-size: 1rem; }
.grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; align-items: start; }
.split { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 24px; align-items: start; }
.stack { display: grid; gap: 12px; }
.btn { font: inherit; padding: 6px 12px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; }
.btn:hover:not(:disabled) { border-color: var(--accent); }
.btn:disabled { opacity: .5; cursor: not-allowed; }
.btn[aria-pressed='true'] { background: var(--accent); border-color: var(--accent); color: #fff; }
.btn--small { padding: 2px 8px; font-size: .85rem; }
.btn--link { border: none; background: none; color: var(--accent); padding: 4px 0; }
.btn--danger { border-color: var(--danger); color: var(--danger); }
.badge { display: inline-block; padding: 0 8px; border-radius: 999px; font-size: .8rem; border: 1px solid var(--border); }
.badge--clean { border-color: var(--st-clean); color: var(--st-clean); }
.badge--hint { border-color: var(--st-hint); color: var(--st-hint); }
.badge--unsolved { border-color: var(--st-unsolved); color: var(--st-unsolved); }
.badge--hard { color: var(--danger); }
.tag { font-size: .75rem; padding: 0 6px; border-radius: 4px; background: var(--accent-soft); color: var(--accent); margin-left: 6px; }
.chip { display: inline-block; font: inherit; font-size: .85rem; padding: 2px 10px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; margin: 0 6px 6px 0; }
.chip[aria-pressed='true'] { background: var(--accent); border-color: var(--accent); color: #fff; }
.chips-inline { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; flex: none; background: var(--st-todo); }
.dot--clean { background: var(--st-clean); }
.dot--hint { background: var(--st-hint); }
.dot--unsolved { background: var(--st-unsolved); }
.bar { height: 8px; background: var(--border); border-radius: 4px; overflow: hidden; }
.bar__fill { display: block; height: 100%; background: var(--accent); }
.crumbs ol { display: flex; gap: 6px; list-style: none; padding: 0; margin: 0 0 8px; font-size: .85rem; }
.crumbs li + li::before { content: '›'; margin-right: 6px; color: var(--muted); }
.prevnext { display: flex; justify-content: space-between; margin: 8px 0; }
.problem-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 6px 0; border-bottom: 1px solid var(--border); }
.field { display: grid; gap: 4px; margin-bottom: 10px; }
.field input { font: inherit; padding: 6px 8px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text); max-width: 360px; }
.overlay { position: fixed; inset: 0; background: rgb(0 0 0 / .35); display: grid; place-items: center; z-index: 20; }
.dialog { background: var(--surface); border-radius: var(--radius); padding: 20px 24px; min-width: 420px; outline: none; }
.hotkeys div { display: flex; gap: 12px; }
.hotkeys dt { width: 70px; }
.hotkeys dd { margin: 0; }
kbd { font-family: var(--mono); border: 1px solid var(--border); border-bottom-width: 2px; border-radius: 4px; padding: 0 6px; }

/* ---------- pages ---------- */
.weekstrip { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; list-style: none; padding: 0; margin: 0 0 8px; }
.weekstrip li { display: flex; flex-direction: column; gap: 4px; padding: 6px; border: 1px solid var(--border); border-radius: 6px; font-size: .8rem; }
.weekstrip li.is-off { opacity: .6; }
.phase-bar { display: grid; grid-template-columns: 130px 1fr; align-items: center; gap: 8px; margin: 4px 0; font-size: .85rem; }

.strip { display: grid; grid-template-columns: repeat(17, 1fr); gap: 4px; list-style: none; padding: 0; margin: 8px 0 24px; }
.strip__seg { display: block; text-align: center; font-size: .75rem; padding: 6px 0; border-radius: 4px; color: var(--text); border: 1px solid var(--border);
  background: linear-gradient(to top, var(--accent-soft) var(--fill), var(--surface) var(--fill)); }
.strip__seg.is-current { border-color: var(--accent); font-weight: 700; }
.weeks { list-style: none; padding: 0; margin: 0; }
.week-row { display: grid; grid-template-columns: 52px 110px minmax(0, 1fr) 140px auto; gap: 12px; align-items: center; padding: 8px 10px; border-bottom: 1px solid var(--border); }
.week-row.is-current { background: var(--accent-soft); border-radius: 6px; }
.week-row__id { font-weight: 700; }

.days { list-style: none; padding: 0; margin: 0; }
.day h3 { margin: 12px 0 4px; }
.day.is-off h3 { color: var(--muted); }
.day-rules div { display: grid; grid-template-columns: 40px 1fr; gap: 8px; margin-bottom: 8px; }
.day-rules dd { margin: 0; }

.filters { display: grid; gap: 4px; margin-bottom: 12px; }
.chips { border: none; padding: 0; margin: 0; }
.chips legend { font-size: .8rem; color: var(--muted); padding: 0; margin-bottom: 2px; }
.search { display: flex; align-items: center; gap: 8px; }
.search input { font: inherit; width: 360px; padding: 6px 10px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text); }
.table { width: 100%; border-collapse: collapse; font-size: .9rem; }
.table th, .table td { text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--border); vertical-align: top; }
.table caption { text-align: left; font-weight: 600; margin-bottom: 6px; }
.table td a { display: inline-block; min-height: 24px; line-height: 24px; }
.th-sort { font: inherit; font-weight: 600; background: none; border: none; color: inherit; cursor: pointer; padding: 0; }
.empty { padding: 24px; text-align: center; border: 1px dashed var(--border); border-radius: var(--radius); }

.problem { display: grid; grid-template-columns: minmax(0, 72ch) 280px; gap: 32px; align-items: start; }
.problem__aside { position: sticky; top: 16px; display: grid; gap: 12px; }
.signature { background: var(--code-bg); padding: 8px 12px; border-radius: 6px; overflow-x: auto; }
.card-section { scroll-margin-top: 16px; }
.hints ol { padding-left: 0; list-style: none; }
.hint { border-left: 3px solid var(--st-hint); padding-left: 12px; margin-bottom: 12px; }
.hint__label { font-weight: 600; margin: 0; }
.spoiler { border: 1px dashed var(--border); border-radius: var(--radius); padding: 12px 16px; }
.followup { border: 1px solid var(--border); border-radius: 6px; padding: 8px 12px; margin-bottom: 8px; }
.followup summary { cursor: pointer; font-weight: 600; }
.outcome__buttons { display: flex; flex-wrap: wrap; gap: 6px; }
.history { padding-left: 18px; font-size: .85rem; margin: 0; }
.note { display: grid; gap: 4px; margin-top: 10px; }
.note textarea { font: inherit; resize: vertical; padding: 6px 8px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text); }
.codeblock { position: relative; }
.codeblock__copy { position: absolute; right: 8px; top: 8px; }

.toc ul { list-style: none; margin: 0; padding: 0; border-left: 2px solid var(--border); }
.toc button { font: inherit; font-size: .85rem; background: none; border: none; color: var(--muted); text-align: left; padding: 3px 10px; cursor: pointer; }
.toc button[aria-current='location'] { color: var(--accent); font-weight: 600; }
.toc__sub button { padding-left: 22px; }
.with-toc { display: grid; grid-template-columns: minmax(0, 1fr) 240px; gap: 32px; align-items: start; }
.toc-col { position: sticky; top: 16px; }

.graph { max-width: 100%; height: auto; display: block; margin-top: 12px; }
.graph__week { font-size: 12px; fill: var(--muted); font-weight: 600; }
.graph__edge { fill: none; stroke: var(--muted); stroke-width: 1.2; }
.graph__edge.is-faint { opacity: .18; }
.graph__edge.is-on { stroke: var(--accent); stroke-width: 2; }
.graph marker path { fill: var(--muted); }
.graph__node { cursor: pointer; outline: none; }
.graph__node rect { fill: var(--surface); stroke: var(--border); stroke-width: 1.5; }
.graph__node rect.is-dashed { stroke-dasharray: 5 4; }
.graph__node.is-foundation rect { fill: var(--code-bg); }
.graph__node text { font-size: 13px; fill: var(--text); }
.graph__node:hover rect, .graph__node:focus-visible rect { stroke: var(--accent); }
.graph__node.is-dim { opacity: .3; }

/* ---------- compiled content ---------- */
.prose pre { background: var(--code-bg); padding: 10px 12px; border-radius: 6px; overflow-x: auto; }
.prose code { background: var(--code-bg); padding: 0 4px; border-radius: 4px; }
.prose pre code { background: none; padding: 0; }
.prose table { border-collapse: collapse; margin: 8px 0; }
.prose th, .prose td { border: 1px solid var(--border); padding: 4px 8px; text-align: left; vertical-align: top; }
.prose blockquote { border-left: 3px solid var(--border); margin: 0; padding-left: 12px; color: var(--muted); }
```

`site/src/styles/hljs.css`

```css
/* Minimal highlight.js theme on top of the tokens, so it follows light/dark automatically. */
:root { --hl-keyword: #a626a4; --hl-string: #50a14f; --hl-number: #986801; --hl-comment: #8a8f98; --hl-title: #4078f2; --hl-attr: #c18401; }
:root[data-theme='dark'] { --hl-keyword: #c678dd; --hl-string: #98c379; --hl-number: #d19a66; --hl-comment: #9aa1ad; --hl-title: #61afef; --hl-attr: #e5c07b; }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) { --hl-keyword: #c678dd; --hl-string: #98c379; --hl-number: #d19a66; --hl-comment: #9aa1ad; --hl-title: #61afef; --hl-attr: #e5c07b; }
}
.hljs-keyword, .hljs-built_in, .hljs-literal { color: var(--hl-keyword); }
.hljs-string, .hljs-regexp { color: var(--hl-string); }
.hljs-number { color: var(--hl-number); }
.hljs-comment { color: var(--hl-comment); font-style: italic; }
.hljs-title, .hljs-title.function_, .hljs-title.class_ { color: var(--hl-title); }
.hljs-attr, .hljs-variable, .hljs-params, .hljs-property { color: var(--hl-attr); }
```

**Step 2: Commit**

```bash
git add site/src/styles
git commit -m "feat(ui): design tokens, layout and code highlight styles"
```

### Task 19: Каркас приложения, роутер и заглушки страниц

**Files:**
- Create: `site/src/app/staleChunk.ts`
- Create: `site/src/app/RouteError.tsx`
- Create: `site/src/app/Sidebar.tsx`
- Create: `site/src/app/Banners.tsx`
- Create: `site/src/app/HotkeysHelp.tsx`
- Create: `site/src/app/Layout.tsx`
- Create: `site/src/app/router.tsx`
- Create: `site/src/app/main.tsx`
- Create: `site/src/test/renderApp.tsx`
- Create: `site/src/features/today/TodayPage.tsx`
- Create: `site/src/features/roadmap/RoadmapPage.tsx`
- Create: `site/src/features/week/WeekPage.tsx`
- Create: `site/src/features/problems/ProblemsPage.tsx`
- Create: `site/src/features/problem/ProblemPage.tsx`
- Create: `site/src/features/patterns/PatternsPage.tsx`
- Create: `site/src/features/patterns/PatternPage.tsx`
- Create: `site/src/features/checkpoints/CheckpointPage.tsx`
- Create: `site/src/features/settings/SettingsPage.tsx`
- Test: `site/src/app/Layout.test.tsx`

Каркас приложения:
- hash-роутер: каждая страница — ленивый чанк с default-экспортом;
- вложенный безпутевой маршрут с `errorElement`: если упала страница, боковая панель остаётся;
- боковая панель с деревом фаз и недель;
- баннеры состояния хранилища, справка по хоткеям (`?`);
- `staleChunk`: после деплоя старый чанк может пропасть, тогда страница один раз перезагружается.

Страницы пока заглушки: роутер должен компилироваться. Их заменят Tasks 20–27. Последний тест — регрессия: эффект не должен возвращать результат `scrollTo` (в Chromium это Promise).

**Step 1: Написать падающие тесты каркаса**

`site/src/app/Layout.test.tsx`

```tsx
import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '../test/renderApp';

describe('app shell', () => {
  it('shows the sidebar sections and a not-found page for an unknown path', async () => {
    renderApp('/nope');
    expect(await screen.findByRole('heading', { name: 'Страница не найдена' })).toBeInTheDocument();
    const sections = screen.getByRole('navigation', { name: 'Разделы' });
    expect(sections).toHaveTextContent('Сегодня');
    expect(sections).toHaveTextContent('Настройки');
  });

  it('lists all 17 weeks in the sidebar tree', async () => {
    renderApp('/nope');
    const tree = await screen.findByRole('navigation', { name: 'Недели плана' });
    expect(tree.querySelectorAll('details')).toHaveLength(17);
  });

  it('opens and closes the hotkeys help with ? and Esc', async () => {
    renderApp('/nope');
    await screen.findByRole('heading', { name: 'Страница не найдена' });
    fireEvent.keyDown(window, { key: '?' });
    expect(screen.getByRole('dialog', { name: 'Горячие клавиши' })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('collapses the sidebar and remembers it', async () => {
    renderApp('/nope');
    fireEvent.click(await screen.findByRole('button', { name: 'Свернуть панель' }));
    expect(screen.getByRole('button', { name: 'Развернуть панель' })).toHaveAttribute('aria-expanded', 'false');
    expect(localStorage.getItem('gprep.settings')).toContain('"sidebarCollapsed":true');
    fireEvent.click(screen.getByRole('button', { name: 'Развернуть панель' }));
  });

  it('survives a scrollTo that returns a Promise (current Chromium) on navigation', async () => {
    vi.mocked(window.scrollTo).mockReturnValue(Promise.resolve() as never);
    const { router } = renderApp('/nope');
    await screen.findByRole('heading', { name: 'Страница не найдена' });
    await act(() => router.navigate('/roadmap'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Роадмап' })).toBeInTheDocument();
    vi.mocked(window.scrollTo).mockReset();
  });
});
```

Run: `npm test -w site -- src/app/Layout.test.tsx`
Expected: FAIL
```text
Error: Failed to resolve import "../test/renderApp" from "src/app/Layout.test.tsx". Does the file exist?
Test Files  1 failed (1)
```

**Step 2: Создать заглушки страниц**

`site/src/features/today/TodayPage.tsx`

```tsx
// Temporary stub so the router compiles; replaced in Task 20.
export default function TodayPage() {
  return <h1>Сегодня</h1>;
}
```

`site/src/features/roadmap/RoadmapPage.tsx`

```tsx
// Temporary stub so the router compiles; replaced in Task 21.
export default function RoadmapPage() {
  return <h1>Роадмап</h1>;
}
```

`site/src/features/week/WeekPage.tsx`

```tsx
// Temporary stub so the router compiles; replaced in Task 22.
export default function WeekPage() {
  return <h1>Неделя</h1>;
}
```

`site/src/features/problems/ProblemsPage.tsx`

```tsx
// Temporary stub so the router compiles; replaced in Task 23.
export default function ProblemsPage() {
  return <h1>Задачи</h1>;
}
```

`site/src/features/problem/ProblemPage.tsx`

```tsx
// Temporary stub so the router compiles; replaced in Task 24.
export default function ProblemPage() {
  return <h1>Задача</h1>;
}
```

`site/src/features/patterns/PatternsPage.tsx`

```tsx
// Temporary stub so the router compiles; replaced in Task 25.
export default function PatternsPage() {
  return <h1>Паттерны</h1>;
}
```

`site/src/features/patterns/PatternPage.tsx`

```tsx
// Temporary stub so the router compiles; replaced in Task 25.
export default function PatternPage() {
  return <h1>Паттерн</h1>;
}
```

`site/src/features/checkpoints/CheckpointPage.tsx`

```tsx
// Temporary stub so the router compiles; replaced in Task 26.
export default function CheckpointPage() {
  return <h1>Контрольная точка</h1>;
}
```

`site/src/features/settings/SettingsPage.tsx`

```tsx
// Temporary stub so the router compiles; replaced in Task 27.
export default function SettingsPage() {
  return <h1>Настройки</h1>;
}
```

**Step 3: Создать каркас**

`site/src/app/staleChunk.ts`

```ts
// After a deploy, an open tab may ask for a chunk whose hash no longer exists (404). Reload once (ADR-007).
const KEY = 'gprep.chunk-reload-at';

export const isChunkLoadError = (e: unknown): boolean =>
  e instanceof Error &&
  /dynamically imported module|Importing a module script failed|error loading dynamically imported|Failed to fetch/i.test(e.message);

export function installStaleChunkReload() {
  window.addEventListener('vite:preloadError', (event) => {
    const last = Number(sessionStorage.getItem(KEY) ?? 0);
    if (Date.now() - last < 60_000) return; // reloaded a minute ago: let the error boundary explain
    sessionStorage.setItem(KEY, String(Date.now()));
    event.preventDefault();
    window.location.reload();
  });
}
```

`site/src/app/RouteError.tsx`

```tsx
import { isRouteErrorResponse, useRouteError } from 'react-router';
import { NotFound } from '../ui/Nav';
import { isChunkLoadError } from './staleChunk';

export function RouteError() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFound />;
  const stale = isChunkLoadError(error);
  return (
    <section className="page" role="alert">
      <h1>{stale ? 'Сайт обновился или нет сети' : 'Что-то пошло не так'}</h1>
      <p>
        {stale
          ? 'Часть страницы не загрузилась. Перезагрузите страницу: отметки сохранены в браузере.'
          : 'Ошибка при показе страницы. Перезагрузите её; если не поможет, вернитесь на главную.'}
      </p>
      <button type="button" className="btn" onClick={() => window.location.reload()}>Перезагрузить</button>
    </section>
  );
}
```

`site/src/app/Sidebar.tsx`

```tsx
import { NavLink } from 'react-router';
import { planProblems, roadmap, weekById } from '../content';
import { positionOf } from '../domain/calendar';
import { tally } from '../domain/metrics';
import { problemsOfWeek } from '../domain/selectors';
import { statusOf } from '../progress/schema';
import { settingsStore, useSettings } from '../progress/settings';
import { useProgress } from '../progress/store';
import { StatusDot } from '../ui/Badges';
import { useToday } from '../ui/hooks';

const NAV = [
  { to: '/', label: 'Сегодня', icon: '◎' },
  { to: '/roadmap', label: 'Роадмап', icon: '☰' },
  { to: '/problems', label: 'Задачи', icon: '≡' },
  { to: '/patterns', label: 'Паттерны', icon: '⬡' },
  { to: '/settings', label: 'Настройки', icon: '⚙' },
];

/** FR-006: sections + tree "phase -> week -> problems" with statuses; the current week is open. */
export function Sidebar() {
  const progress = useProgress();
  const { sidebarCollapsed: collapsed } = useSettings();
  const pos = positionOf(roadmap, useToday());
  const currentWeek = pos.kind === 'break' ? pos.next.id : pos.kind === 'after' ? pos.last.id : pos.week.id;
  const status = (id: string) => statusOf(progress, id);
  const total = tally(planProblems, status);

  return (
    <aside className="sidebar">
      <div className="sidebar__top">
        <span className="brand">L5 prep</span>
        <button
          type="button"
          className="icon-btn"
          aria-label={collapsed ? 'Развернуть панель' : 'Свернуть панель'}
          aria-expanded={!collapsed}
          onClick={() => settingsStore.set({ sidebarCollapsed: !collapsed })}
        >
          {collapsed ? '»' : '«'}
        </button>
      </div>
      <nav aria-label="Разделы">
        <ul className="nav">
          {NAV.map((n) => (
            <li key={n.to}>
              <NavLink to={n.to} end={n.to === '/'} title={n.label}>
                <span aria-hidden="true" className="nav__icon">{n.icon}</span>
                <span className="nav__label">{n.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Недели плана" className="tree">
        {roadmap.phases.map((phase) => (
          <section key={phase.id}>
            <h2 className="tree__phase">{phase.title}</h2>
            {phase.weeks.map((weekId) => {
              const week = weekById.get(weekId)!;
              return (
                <details key={weekId} open={weekId === currentWeek}>
                  <summary>
                    <NavLink to={`/weeks/${weekId}`}>{weekId} · {week.topic}</NavLink>
                  </summary>
                  <ul>
                    {problemsOfWeek(planProblems, weekId).map((p) => (
                      <li key={p.id}>
                        <StatusDot status={status(p.id)} />
                        <NavLink to={`/problems/${p.id}`}>{p.title ?? p.source.title}</NavLink>
                      </li>
                    ))}
                  </ul>
                </details>
              );
            })}
          </section>
        ))}
      </nav>
      <p className="sidebar__progress" title="Задач плана с попыткой">
        {total.done} / {total.total}
      </p>
    </aside>
  );
}
```

`site/src/app/Banners.tsx`

```tsx
import { progressStore, useStoreState } from '../progress/store';
import { downloadText } from '../ui/hooks';

/** Storage problems are always visible (NFR-006, design "Error Handling"). */
export function Banners() {
  const { health } = useStoreState();
  if (health === 'memory') {
    return (
      <div className="banner" role="alert">
        Отметки не сохранятся: браузер не даёт писать в localStorage. Экспорт в настройках работает.
      </div>
    );
  }
  if (health === 'recovered') {
    return (
      <div className="banner" role="alert">
        Сохранённый прогресс был повреждён, начат чистый.{' '}
        <button
          type="button"
          className="btn btn--small"
          onClick={() => downloadText('gprep-progress-corrupt.json', progressStore.corruptRaw() ?? '')}
        >
          Скачать повреждённые данные
        </button>{' '}
        <button type="button" className="btn btn--small" onClick={() => progressStore.dismissRecovered()}>
          Закрыть
        </button>
      </div>
    );
  }
  return null;
}
```

`site/src/app/HotkeysHelp.tsx`

```tsx
import { useEffect, useEffectEvent, useRef } from 'react';

const KEYS: [string, string][] = [
  ['/', 'поиск по задачам'],
  ['j / k', 'следующая / предыдущая задача'],
  ['h', 'открыть следующую подсказку'],
  ['s', 'показать решение (с подтверждением)'],
  ['t', 'старт / пауза таймера'],
  ['?', 'эта справка'],
  ['Esc', 'закрыть справку'],
];

export function HotkeysHelp({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useEffectEvent(onClose);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div className="overlay" onClick={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="hotkeys-title"
        className="dialog"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="hotkeys-title">Горячие клавиши</h2>
        <dl className="hotkeys">
          {KEYS.map(([key, text]) => (
            <div key={key}>
              <dt><kbd>{key}</kbd></dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
        <button type="button" className="btn" onClick={onClose}>Закрыть</button>
      </div>
    </div>
  );
}
```

`site/src/app/Layout.tsx`

```tsx
import { Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { useSettings, type Theme } from '../progress/settings';
import { useHotkey } from '../ui/hooks';
import { Banners } from './Banners';
import { HotkeysHelp } from './HotkeysHelp';
import { Sidebar } from './Sidebar';

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = theme;
}

export function Layout() {
  const settings = useSettings();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [help, setHelp] = useState(false);

  // Braces matter: an effect must return a cleanup function or nothing, and Chromium's scrollTo now returns a Promise.
  useEffect(() => {
    applyTheme(settings.theme);
  }, [settings.theme]);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  // On /problems the page focuses its own search box and keeps the filters in the URL.
  useHotkey('/', () => navigate('/problems', { state: { focusSearch: true } }), pathname !== '/problems');
  useHotkey('?', () => setHelp(true));

  return (
    <div className={settings.sidebarCollapsed ? 'shell shell--collapsed' : 'shell'}>
      <button type="button" className="skip" onClick={() => document.getElementById('main')?.focus()}>
        К содержимому
      </button>
      <Sidebar />
      <main id="main" tabIndex={-1} className="main">
        <Banners />
        <Suspense fallback={<p className="loading">Загрузка…</p>}>
          <Outlet />
        </Suspense>
      </main>
      {help && <HotkeysHelp onClose={() => setHelp(false)} />}
    </div>
  );
}
```

`site/src/app/router.tsx`

```tsx
import type { ComponentType } from 'react';
import { createHashRouter, type RouteObject } from 'react-router';
import { NotFound } from '../ui/Nav';
import { Layout } from './Layout';
import { RouteError } from './RouteError';

/** Each page is its own chunk; the page module default-exports the component. */
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({ Component: (await load()).default });

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <Layout />,
    errorElement: <RouteError />, // Layout itself failed
    children: [
      {
        errorElement: <RouteError />, // a page failed: keep the sidebar
        children: [
          { index: true, lazy: page(() => import('../features/today/TodayPage')) },
          { path: 'roadmap', lazy: page(() => import('../features/roadmap/RoadmapPage')) },
          { path: 'weeks/:weekId', lazy: page(() => import('../features/week/WeekPage')) },
          { path: 'problems', lazy: page(() => import('../features/problems/ProblemsPage')) },
          { path: 'problems/:id', lazy: page(() => import('../features/problem/ProblemPage')) },
          { path: 'patterns', lazy: page(() => import('../features/patterns/PatternsPage')) },
          { path: 'patterns/:id', lazy: page(() => import('../features/patterns/PatternPage')) },
          { path: 'checkpoints/:id', lazy: page(() => import('../features/checkpoints/CheckpointPage')) },
          { path: 'settings', lazy: page(() => import('../features/settings/SettingsPage')) },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
];

export const createAppRouter = () => createHashRouter(routes);
```

`site/src/app/main.tsx`

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import '../styles/tokens.css';
import '../styles/app.css';
import '../styles/hljs.css';
import { createAppRouter } from './router';
import { installStaleChunkReload } from './staleChunk';

installStaleChunkReload();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={createAppRouter()} />
  </StrictMode>,
);
```

`site/src/test/renderApp.tsx`

```tsx
// Render the whole app (layout + lazy pages) at a path, with an in-memory router.
import { render } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { routes } from '../app/router';

export function renderApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return { router, ...render(<RouterProvider router={router} />) };
}
```

Run: `npm test -w site -- src/app/Layout.test.tsx`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  5 passed (5)
```

**Step 4: Проверить сборку и dev-сервер**

Run: `npm run typecheck -w site && npm run lint -w site`
Expected: PASS

Run: `npm run build -w site`
Expected: PASS — по чанку на каждую карточку и конспект
```text
✓ built in 732ms
```

Вручную: `npm run dev`, откройте http://localhost:5173. Должны быть боковая панель с 17 неделями, заглушки страниц, справка по `?`, свёртка панели.

**Step 5: Commit**

```bash
git add site/src/app/staleChunk.ts site/src/app/RouteError.tsx site/src/app/Sidebar.tsx site/src/app/Banners.tsx site/src/app/HotkeysHelp.tsx site/src/app/Layout.tsx site/src/app/router.tsx site/src/app/main.tsx site/src/test/renderApp.tsx site/src/app/Layout.test.tsx site/src/features/today/TodayPage.tsx site/src/features/roadmap/RoadmapPage.tsx site/src/features/week/WeekPage.tsx site/src/features/problems/ProblemsPage.tsx site/src/features/problem/ProblemPage.tsx site/src/features/patterns/PatternsPage.tsx site/src/features/patterns/PatternPage.tsx site/src/features/checkpoints/CheckpointPage.tsx site/src/features/settings/SettingsPage.tsx
git commit -m "feat(app): shell, hash router, sidebar and page stubs"
```

### Task 20: Страница «Сегодня» (FR-003)

**Files:**
- Create: `site/src/features/today/TodayPage.test.tsx`
- Modify: `site/src/features/today/TodayPage.tsx (заменить заглушку)`

Что делать сегодня — по тому, где сегодня в плане: до старта, в неделе, в перерыве, после. В resolve-only неделе выводятся правила дня (BR-006). Ниже — ближайшая КТ, полоса недели и прогресс по фазам.

**Step 1: Написать падающие тесты**

`site/src/features/today/TodayPage.test.tsx`

```tsx
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '../../test/renderApp';

/** Fake only Date, so lazy chunks and promises still resolve. 09:00 UTC = 10:00 in Warsaw. */
function at(day: string) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${day}T09:00:00Z`));
}

describe('TodayPage', () => {
  afterEach(() => vi.useRealTimers());

  it('shows the week and the problem of the day', async () => {
    at('2027-01-04');
    renderApp('/');
    expect(await screen.findByRole('heading', { level: 1, name: /^W1 · / })).toBeInTheDocument();
    const tasks = screen.getByRole('region', { name: 'Задачи на сегодня' });
    expect(tasks).toHaveTextContent('Pair With Target Sum');
    expect(screen.getByRole('region', { name: 'Ближайшая КТ' })).toHaveTextContent('КТ 1');
  });

  it('on a holiday points to the next workday', async () => {
    at('2027-01-06');
    renderApp('/');
    const tasks = await screen.findByRole('region', { name: 'Задачи на сегодня' });
    expect(tasks).toHaveTextContent('Сегодня задач нет — праздник.');
    expect(tasks).toHaveTextContent('Ближайший рабочий день — чт, 7 января');
    expect(tasks).toHaveTextContent('w01-03');
  });

  it('before the start counts the days', async () => {
    at('2026-12-10');
    renderApp('/');
    expect(await screen.findByText(/План начинается пн, 14 декабря, через 4 дня/)).toBeInTheDocument();
  });

  it('during the winter break shows the next week', async () => {
    at('2026-12-28');
    renderApp('/');
    expect(await screen.findByText(/Перерыв в плане\. Дальше — W1/)).toBeInTheDocument();
  });

  it('after the plan offers the pool', async () => {
    at('2027-05-03');
    renderApp('/');
    expect(await screen.findByRole('link', { name: 'задачи из пула' })).toBeInTheDocument();
  });
});
```

Run: `npm test -w site -- src/features/today/TodayPage.test.tsx`
Expected: FAIL
```text
TestingLibraryElementError: Unable to find role="heading" and name `/^W1 · /`
Tests  5 failed (5)
```

**Step 2: Реализовать страницу**

`site/src/features/today/TodayPage.tsx` — заменить заглушку целиком

```tsx
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { phaseTitle, planProblems, roadmap } from '../../content';
import type { ISODate, Week } from '../../content/types';
import { dayKey, daysBetween, isHoliday, nextWorkday, positionOf, weekDays, type Position } from '../../domain/calendar';
import { tally, tallyBy } from '../../domain/metrics';
import { problemsOn, problemsOfWeek } from '../../domain/selectors';
import type { Status } from '../../domain/types';
import { statusOf } from '../../progress/schema';
import { useProgress } from '../../progress/store';
import { StatusDot } from '../../ui/Badges';
import { formatDay, formatShort, plural } from '../../ui/format';
import { useToday } from '../../ui/hooks';
import { DAY_LABEL } from '../../ui/labels';
import { ProgressBar } from '../../ui/Nav';
import { ProblemRow } from '../../ui/ProblemRow';

type StatusFn = (id: string) => Status;

function Rows({ date, status }: { date: ISODate; status: StatusFn }) {
  return (
    <>
      {problemsOn(planProblems, date).map((p) => (
        <ProblemRow key={p.id} item={p} status={status(p.id)} />
      ))}
    </>
  );
}

function DayRule({ week, date }: { week: Week; date: ISODate }) {
  const key = dayKey(date);
  return <p>Только перерешивание. {key && week.day_rules ? week.day_rules[key] : 'Сегодня выходной.'}</p>;
}

/** FR-003: what to do today, by where today falls in the plan. */
function TodayTasks({ pos, today, status }: { pos: Position; today: ISODate; status: StatusFn }): ReactNode {
  switch (pos.kind) {
    case 'before':
      return (
        <>
          <p>
            План начинается {formatDay(pos.week.start)}, через {pos.daysLeft} {plural(pos.daysLeft, 'день', 'дня', 'дней')}.
            Задачи первой недели:
          </p>
          {problemsOfWeek(planProblems, pos.week.id).map((p) => (
            <ProblemRow key={p.id} item={p} status={status(p.id)} />
          ))}
        </>
      );
    case 'break':
      return (
        <>
          <p>
            Перерыв в плане. Дальше — {pos.next.id} «{pos.next.topic}», с {formatDay(pos.next.start)}.
          </p>
          <Rows date={pos.next.workdays[0]} status={status} />
        </>
      );
    case 'after':
      return (
        <p>
          План пройден. Для поддержания формы — <Link to="/problems?scope=pool-1,pool-2,pool-3">задачи из пула</Link>.
        </p>
      );
    case 'in': {
      if (pos.week.mode === 'resolve-only') return <DayRule week={pos.week} date={today} />;
      if (problemsOn(planProblems, today).length) return <Rows date={today} status={status} />;
      const next = nextWorkday(roadmap, today);
      return (
        <>
          <p>Сегодня задач нет{isHoliday(roadmap, today) ? ' — праздник' : ''}.</p>
          {next && (
            <>
              <p>Ближайший рабочий день — {formatDay(next)}:</p>
              <Rows date={next} status={status} />
            </>
          )}
        </>
      );
    }
  }
}

function WeekStrip({ week, status }: { week: Week; status: StatusFn }) {
  return (
    <ol className="weekstrip">
      {weekDays(roadmap, week).map((d) => {
        const key = dayKey(d.date);
        return (
          <li key={d.date} className={d.holiday ? 'is-off' : undefined}>
            <span>{key ? DAY_LABEL[key] : ''} {formatShort(d.date)}</span>
            {d.holiday ? (
              <span className="muted">праздник</span>
            ) : (
              problemsOn(planProblems, d.date).map((p) => <StatusDot key={p.id} status={status(p.id)} />)
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default function TodayPage() {
  const today = useToday();
  const progress = useProgress();
  const status: StatusFn = (id) => statusOf(progress, id);
  const pos = positionOf(roadmap, today);
  const week = pos.kind === 'in' ? pos.week : null;
  const nextCheckpoint = roadmap.checkpoints.find((c) => c.date !== null && c.date >= today);
  const total = tally(planProblems, status);
  const byPhase = tallyBy(planProblems, (p) => p.phase, status);

  return (
    <section className="page">
      <header className="page__head">
        <p className="eyebrow">
          {formatDay(today)}
          {week && ` · Фаза ${week.phase} «${phaseTitle(week.phase)}»`}
        </p>
        <h1>{week ? `${week.id} · ${week.topic}` : 'Сегодня'}</h1>
      </header>
      <div className="grid-2">
        <section className="panel" aria-labelledby="today-tasks">
          <h2 id="today-tasks">Задачи на сегодня</h2>
          <TodayTasks pos={pos} today={today} status={status} />
        </section>
        <section className="panel" aria-labelledby="today-checkpoint">
          <h2 id="today-checkpoint">Ближайшая КТ</h2>
          {nextCheckpoint?.date ? (
            <p>
              <Link to={`/checkpoints/${nextCheckpoint.id}`}>{nextCheckpoint.title}</Link>
              <br />
              <span className="muted">
                {formatDay(nextCheckpoint.date)} · {nextCheckpoint.date === today
                  ? 'сегодня'
                  : `через ${daysBetween(today, nextCheckpoint.date)} ${plural(daysBetween(today, nextCheckpoint.date), 'день', 'дня', 'дней')}`}
              </span>
            </p>
          ) : (
            <p className="muted">Все КТ с датой уже прошли.</p>
          )}
        </section>
        {week && week.mode === 'new' && (
          <section className="panel" aria-labelledby="today-week">
            <h2 id="today-week">Неделя</h2>
            <WeekStrip week={week} status={status} />
            <Link to={`/weeks/${week.id}`}>Вся неделя {week.id}</Link>
          </section>
        )}
        <section className="panel" aria-labelledby="today-progress">
          <h2 id="today-progress">Прогресс</h2>
          <p>{total.done} / {total.total} задач плана с попыткой</p>
          {roadmap.phases.map((ph) => {
            const t = byPhase.get(String(ph.id)) ?? { done: 0, total: 0 };
            return (
              <div key={ph.id} className="phase-bar">
                <span>{ph.title}</span>
                <ProgressBar done={t.done} total={t.total} label={`Фаза ${ph.id}: ${t.done} из ${t.total}`} />
              </div>
            );
          })}
        </section>
      </div>
      {week && week.resolve_hint.length > 0 && (
        <p className="muted">
          Повтор по графику (из плана, для справки):{' '}
          {week.resolve_hint.map((id, i) => (
            <span key={id}>
              {i > 0 && ', '}
              <Link to={`/problems/${id}`}>{id}</Link>
            </span>
          ))}
        </p>
      )}
    </section>
  );
}
```

Run: `npm test -w site -- src/features/today/TodayPage.test.tsx`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  5 passed (5)
```

Run: `npm run typecheck -w site && npm run lint -w site`
Expected: PASS

**Step 3: Commit**

```bash
git add site/src/features/today/TodayPage.tsx site/src/features/today/TodayPage.test.tsx
git commit -m "feat(today): today page with plan position, week strip and progress"
```

### Task 21: Роадмап (FR-001)

**Files:**
- Create: `site/src/features/roadmap/RoadmapPage.test.tsx`
- Modify: `site/src/features/roadmap/RoadmapPage.tsx (заменить заглушку)`

Наверху полоса из 17 недель с долей задач, к которым была попытка. Ниже — фазы со строками недель; текущая неделя отмечена `aria-current="date"`.

**Step 1: Написать падающие тесты**

`site/src/features/roadmap/RoadmapPage.test.tsx`

```tsx
import { act, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { progressActions } from '../../progress/store';
import { renderApp } from '../../test/renderApp';

describe('RoadmapPage', () => {
  afterEach(() => vi.useRealTimers());

  it('shows 17 weeks in the strip and 4 phases', async () => {
    renderApp('/roadmap');
    const strip = await screen.findByRole('list', { name: 'Недели: доля задач с попыткой' });
    expect(within(strip).getAllByRole('link')).toHaveLength(17);
    expect(within(screen.getByRole('main')).getAllByRole('heading', { level: 2 })).toHaveLength(4);
  });

  it('marks the current week and links checkpoints', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2027-01-12T09:00:00Z'));
    renderApp('/roadmap');
    await screen.findByRole('heading', { name: 'Роадмап' });
    const current = document.querySelector('[aria-current="date"]');
    expect(current).toHaveTextContent('W2');
    expect(screen.getByRole('link', { name: 'КТ 1 — фундамент' })).toHaveAttribute('href', '/checkpoints/KT1');
  });

  it('counts attempts per week', async () => {
    renderApp('/roadmap');
    await screen.findByRole('heading', { name: 'Роадмап' });
    act(() => progressActions.setOutcome('w01-01', 'clean', 'solo'));
    expect(screen.getByText('1/3 задач')).toBeInTheDocument();
  });
});
```

Run: `npm test -w site -- src/features/roadmap/RoadmapPage.test.tsx`
Expected: FAIL
```text
TestingLibraryElementError: Unable to find role="list" and name "Недели: доля задач с попыткой"
Tests  3 failed (3)
```

**Step 2: Реализовать страницу**

`site/src/features/roadmap/RoadmapPage.tsx` — заменить заглушку целиком

```tsx
import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { checkpointById, planProblems, roadmap, weekById } from '../../content';
import { positionOf } from '../../domain/calendar';
import { tallyBy } from '../../domain/metrics';
import { statusOf } from '../../progress/schema';
import { useProgress } from '../../progress/store';
import { formatRange } from '../../ui/format';
import { useToday } from '../../ui/hooks';
import { MODE_LABEL } from '../../ui/labels';

/** FR-001: phases and weeks; a 17-segment strip filled by the share of attempted problems. */
export default function RoadmapPage() {
  const progress = useProgress();
  const pos = positionOf(roadmap, useToday());
  const current = pos.kind === 'in' ? pos.week.id : null;
  const byWeek = tallyBy(planProblems, (p) => p.week, (id) => statusOf(progress, id));

  return (
    <section className="page">
      <h1>Роадмап</h1>
      <ol className="strip" aria-label="Недели: доля задач с попыткой">
        {roadmap.weeks.map((w) => {
          const t = byWeek.get(w.id) ?? { done: 0, total: 0 };
          const fill = t.total ? Math.round((t.done / t.total) * 100) : 0;
          return (
            <li key={w.id}>
              <Link
                to={`/weeks/${w.id}`}
                className={w.id === current ? 'strip__seg is-current' : 'strip__seg'}
                style={{ '--fill': `${fill}%` } as CSSProperties}
                title={`${w.id}: ${t.done} из ${t.total}`}
              >
                {w.id}
              </Link>
            </li>
          );
        })}
      </ol>
      {roadmap.phases.map((phase) => (
        <section key={phase.id} className="phase" aria-labelledby={`phase-${phase.id}`}>
          <h2 id={`phase-${phase.id}`}>Фаза {phase.id} · {phase.title}</h2>
          <ul className="weeks">
            {phase.weeks.map((id) => {
              const w = weekById.get(id)!;
              const t = byWeek.get(id) ?? { done: 0, total: 0 };
              const cp = w.checkpoint ? checkpointById.get(w.checkpoint) : undefined;
              return (
                <li key={id} className={id === current ? 'week-row is-current' : 'week-row'} aria-current={id === current ? 'date' : undefined}>
                  <Link to={`/weeks/${id}`} className="week-row__id">{id}</Link>
                  <span className="muted">{formatRange(w.start, w.end)}</span>
                  <span className="week-row__topic">{w.topic}</span>
                  <span>{w.problems.length ? `${t.done}/${t.total} задач` : MODE_LABEL[w.mode]}</span>
                  {cp && <Link to={`/checkpoints/${cp.id}`} className="tag">{cp.title}</Link>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </section>
  );
}
```

Run: `npm test -w site -- src/features/roadmap/RoadmapPage.test.tsx`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  3 passed (3)
```

Run: `npm run typecheck -w site && npm run lint -w site`
Expected: PASS

**Step 3: Commit**

```bash
git add site/src/features/roadmap/RoadmapPage.tsx site/src/features/roadmap/RoadmapPage.test.tsx
git commit -m "feat(roadmap): phases, weeks strip and checkpoints"
```

### Task 22: Страница недели (FR-002)

**Files:**
- Create: `site/src/features/week/WeekPage.test.tsx`
- Modify: `site/src/features/week/WeekPage.tsx (заменить заглушку)`

Слева дни недели с задачами, праздники серые. Справа теория, разминка с пометкой «не входит в план» (BR-007) и ресурсы; общий URL BFE выводится текстом.

**Step 1: Написать падающие тесты**

`site/src/features/week/WeekPage.test.tsx`

```tsx
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../test/renderApp';

describe('WeekPage', () => {
  it('shows days with the holiday, problems and resources of W1', async () => {
    renderApp('/weeks/W1');
    expect(await screen.findByRole('heading', { level: 1, name: /^W1 · / })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'ср, 6 января · праздник' })).toBeInTheDocument();
    const days = screen.getByRole('region', { name: 'По дням' });
    expect(within(days).getAllByText(/^w01-0\d$/)).toHaveLength(3);
    expect(screen.getByRole('heading', { name: 'Разминка' })).toBeInTheDocument();
    expect(screen.getByText('Не входит в счёт задач плана.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Хэш-таблицы' })).toHaveAttribute('href', '/patterns/hash-map');
    expect(screen.getByRole('link', { name: '‹ W0' })).toBeInTheDocument();
  });

  it('shows day rules for a resolve-only week', async () => {
    renderApp('/weeks/W15');
    expect(await screen.findByText(/смешанный прогон/)).toBeInTheDocument();
    expect(screen.getByText('Пн')).toBeInTheDocument();
  });

  it('says so for an unknown week', async () => {
    renderApp('/weeks/W99');
    expect(await screen.findByRole('heading', { name: 'Неделя не найдена' })).toBeInTheDocument();
  });
});
```

Run: `npm test -w site -- src/features/week/WeekPage.test.tsx`
Expected: FAIL
```text
TestingLibraryElementError: Unable to find role="heading" and name `/^W1 · /`
Tests  3 failed (3)
```

**Step 2: Реализовать страницу**

`site/src/features/week/WeekPage.tsx` — заменить заглушку целиком

```tsx
import { Link, useParams } from 'react-router';
import { checkpointById, hasTheory, phaseTitle, planProblems, roadmap, weekById } from '../../content';
import type { Resource } from '../../content/types';
import { weekDays, type DayKey } from '../../domain/calendar';
import { problemsOfWeek } from '../../domain/selectors';
import { statusOf } from '../../progress/schema';
import { useProgress } from '../../progress/store';
import { ExternalLink } from '../../ui/Badges';
import { formatDay, formatRange } from '../../ui/format';
import { DAY_LABEL, MODE_LABEL } from '../../ui/labels';
import { Breadcrumbs, NotFound, PrevNext } from '../../ui/Nav';
import { ProblemRow } from '../../ui/ProblemRow';

/** A resource without a real URL (null or the generic BFE page) is plain text, not a dead-looking link. */
const GENERIC_URLS = new Set(['https://bigfrontend.dev/problem']);

function ResourceItem({ r }: { r: Resource }) {
  const label = r.timecode ? `${r.title} — ${r.timecode}` : r.title;
  const extra = [r.minutes && `~${r.minutes} мин`, r.note].filter(Boolean).join('; ');
  return (
    <li>
      {r.url && !GENERIC_URLS.has(r.url) ? <ExternalLink href={r.url}>{label}</ExternalLink> : <span>{label}</span>}
      {extra && <span className="muted"> — {extra}</span>}
    </li>
  );
}

function Resources({ title, items, note }: { title: string; items: Resource[]; note?: string }) {
  if (!items.length) return null;
  return (
    <section className="panel">
      <h2>{title}</h2>
      {note && <p className="muted">{note}</p>}
      <ul>{items.map((r) => <ResourceItem key={`${r.title}${r.timecode ?? ''}`} r={r} />)}</ul>
    </section>
  );
}

/** FR-002: everything about one week. */
export default function WeekPage() {
  const { weekId = '' } = useParams();
  const progress = useProgress();
  const week = weekById.get(weekId);
  if (!week) return <NotFound title="Неделя не найдена" />;

  const i = roadmap.weeks.indexOf(week);
  const prev = roadmap.weeks[i - 1];
  const next = roadmap.weeks[i + 1];
  const items = problemsOfWeek(planProblems, week.id);
  const conspectuses = roadmap.patterns.filter((p) => p.week === week.id && hasTheory(p.id));
  const checkpoint = week.checkpoint ? checkpointById.get(week.checkpoint) : undefined;

  return (
    <section className="page">
      <Breadcrumbs items={[{ label: 'Роадмап', to: '/roadmap' }, { label: `Фаза ${week.phase} · ${phaseTitle(week.phase)}` }, { label: week.id }]} />
      <header className="page__head">
        <h1>{week.id} · {week.topic}</h1>
        <p className="muted">
          {formatRange(week.start, week.end)} · {MODE_LABEL[week.mode]} · рабочих дней: {week.workdays.length}
        </p>
        <PrevNext
          prev={prev ? { to: `/weeks/${prev.id}`, label: prev.id } : null}
          next={next ? { to: `/weeks/${next.id}`, label: next.id } : null}
        />
      </header>
      <div className="split">
        <section aria-labelledby="week-days">
          <h2 id="week-days">По дням</h2>
          {week.mode === 'resolve-only' && week.day_rules ? (
            <dl className="day-rules">
              {(Object.keys(DAY_LABEL) as DayKey[]).map((k) => (
                <div key={k}>
                  <dt>{DAY_LABEL[k]}</dt>
                  <dd>{week.day_rules![k]}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <ol className="days">
              {weekDays(roadmap, week).map((d) => (
                <li key={d.date} className={d.holiday ? 'day is-off' : 'day'}>
                  <h3>{formatDay(d.date)}{d.holiday && ' · праздник'}</h3>
                  {items.filter((p) => p.date === d.date).map((p) => (
                    <ProblemRow key={p.id} item={p} status={statusOf(progress, p.id)} />
                  ))}
                </li>
              ))}
            </ol>
          )}
          {week.resolve_hint.length > 0 && (
            <p className="muted">
              Повтор по графику (из плана): {week.resolve_hint.map((id, n) => (
                <span key={id}>{n > 0 && ', '}<Link to={`/problems/${id}`}>{id}</Link></span>
              ))}
            </p>
          )}
        </section>
        <aside className="stack">
          <Resources title="Теория" items={week.theory} />
          {conspectuses.length > 0 && (
            <section className="panel">
              <h2>Конспекты</h2>
              <ul>{conspectuses.map((p) => <li key={p.id}><Link to={`/patterns/${p.id}`}>{p.title}</Link></li>)}</ul>
            </section>
          )}
          <Resources title="Реализация с нуля" items={week.implement} />
          <Resources title="Разминка" items={week.warmups} note="Не входит в счёт задач плана." />
          {week.js_notes.length > 0 && (
            <section className="panel">
              <h2>Важно для JS</h2>
              <ul>{week.js_notes.map((n) => <li key={n}>{n}</li>)}</ul>
            </section>
          )}
          {week.group && (
            <section className="panel">
              <h2>Групповой созвон</h2>
              <p>{week.group}</p>
            </section>
          )}
          {checkpoint && (
            <section className="panel">
              <h2>Контрольная точка</h2>
              <Link to={`/checkpoints/${checkpoint.id}`}>{checkpoint.title}</Link>
            </section>
          )}
        </aside>
      </div>
    </section>
  );
}
```

Run: `npm test -w site -- src/features/week/WeekPage.test.tsx`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  3 passed (3)
```

Run: `npm run typecheck -w site && npm run lint -w site`
Expected: PASS

**Step 3: Commit**

```bash
git add site/src/features/week/WeekPage.tsx site/src/features/week/WeekPage.test.tsx
git commit -m "feat(week): week page with days, theory and resources"
```

### Task 23: Список задач (FR-006–008)

**Files:**
- Create: `site/src/features/problems/FilterBar.tsx`
- Create: `site/src/features/problems/ProblemsPage.test.tsx`
- Modify: `site/src/features/problems/ProblemsPage.tsx (заменить заглушку)`

Фильтры и сортировка хранятся в URL. Поиск идёт и по названию оригинала; `/` фокусирует поле поиска. Пустое состояние со сбросом фильтров. Задачи без карточки помечены «карточка готовится».

**Step 1: Написать падающие тесты**

`site/src/features/problems/ProblemsPage.test.tsx`

```tsx
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../test/renderApp';

const bodyRows = () => screen.getAllByRole('row').slice(1); // minus the header row
const group = (legend: string) => screen.getByRole('group', { name: legend });

describe('ProblemsPage', () => {
  it('lists all 85 problems', async () => {
    renderApp('/problems');
    expect(await screen.findByText('Показано 85 из 85')).toBeInTheDocument();
    expect(bodyRows()).toHaveLength(85);
  });

  it('filters by week chip and keeps the filter in the URL', async () => {
    const { router } = renderApp('/problems');
    await screen.findByText('Показано 85 из 85');
    await userEvent.click(within(group('Неделя')).getByRole('button', { name: 'W1' }));
    expect(bodyRows()).toHaveLength(3);
    expect(router.state.location.search).toBe('?week=W1');
  });

  it('restores filters from the URL and searches the original title', async () => {
    renderApp('/problems?q=two%20sum');
    expect(await screen.findByText('Показано 1 из 85')).toBeInTheDocument();
    expect(within(screen.getByRole('table')).getByRole('link', { name: 'Pair With Target Sum' })).toBeInTheDocument();
  });

  it('shows an empty state with a reset button', async () => {
    renderApp('/problems?week=W15'); // resolve-only week: no problems
    expect(await screen.findByText('Ничего не найдено.')).toBeInTheDocument();
    const [, emptyStateReset] = screen.getAllByRole('button', { name: 'Сбросить фильтры' });
    await userEvent.click(emptyStateReset);
    expect(await screen.findByText('Показано 85 из 85')).toBeInTheDocument();
  });

  it('marks problems without a card', async () => {
    renderApp('/problems?card=0&week=W5');
    expect(await screen.findByText('Показано 5 из 85')).toBeInTheDocument();
    expect(screen.getAllByText('карточка готовится')).toHaveLength(5);
  });
});
```

Run: `npm test -w site -- src/features/problems/ProblemsPage.test.tsx`
Expected: FAIL
```text
TestingLibraryElementError: Unable to find an element with the text: Показано 85 из 85. This could be because the text is broken up by multiple elements. In this case, you can provide a function for your text matcher to make your matcher more flexible.
Tests  5 failed (5)
```

**Step 2: Реализовать страницу**

`site/src/features/problems/FilterBar.tsx`

```tsx
import type { RefObject } from 'react';
import { patternTitle, roadmap } from '../../content';
import { DEFAULT_FILTERS, DIFFICULTIES, FORMATS, SCOPES, type ProblemFilters } from '../../domain/selectors';
import { STATUSES } from '../../domain/types';
import { FORMAT_LABEL, SCOPE_LABEL, STATUS_LABEL } from '../../ui/labels';

interface Option { value: string; label: string }

function ChipGroup({ legend, options, selected, onChange }: {
  legend: string; options: Option[]; selected: string[]; onChange: (next: string[]) => void;
}) {
  return (
    <fieldset className="chips">
      <legend>{legend}</legend>
      {options.map((o) => {
        const on = selected.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            className="chip"
            aria-pressed={on}
            onClick={() => onChange(on ? selected.filter((v) => v !== o.value) : [...selected, o.value])}
          >
            {o.label}
          </button>
        );
      })}
    </fieldset>
  );
}

/** Tri-state yes / no / any as two chips. */
function YesNo({ legend, value, onChange }: { legend: string; value: boolean | null; onChange: (v: boolean | null) => void }) {
  return (
    <fieldset className="chips">
      <legend>{legend}</legend>
      <button type="button" className="chip" aria-pressed={value === true} onClick={() => onChange(value === true ? null : true)}>да</button>
      <button type="button" className="chip" aria-pressed={value === false} onClick={() => onChange(value === false ? null : false)}>нет</button>
    </fieldset>
  );
}

const opts = (values: readonly string[], label: (v: string) => string = (v) => v): Option[] =>
  values.map((value) => ({ value, label: label(value) }));

export function FilterBar({ filters, onChange, searchRef }: {
  filters: ProblemFilters;
  onChange: (patch: Partial<ProblemFilters>) => void;
  searchRef: RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className="filters">
      <label className="search">
        <span>Поиск</span>
        <input
          ref={searchRef}
          type="search"
          value={filters.q}
          placeholder="название, оригинал или id"
          onChange={(e) => onChange({ q: e.target.value })}
        />
      </label>
      <ChipGroup legend="Фаза" options={opts(['1', '2', '3', '4'])} selected={filters.phase} onChange={(phase) => onChange({ phase })} />
      <ChipGroup legend="Неделя" options={opts(roadmap.weeks.map((w) => w.id))} selected={filters.week} onChange={(week) => onChange({ week })} />
      <ChipGroup legend="Паттерн" options={opts(roadmap.patterns.map((p) => p.id), patternTitle)} selected={filters.pattern} onChange={(pattern) => onChange({ pattern })} />
      <ChipGroup legend="Формат" options={opts(FORMATS, (v) => FORMAT_LABEL[v as keyof typeof FORMAT_LABEL])} selected={filters.format} onChange={(v) => onChange({ format: v as ProblemFilters['format'] })} />
      <ChipGroup legend="Сложность" options={opts(DIFFICULTIES)} selected={filters.difficulty} onChange={(v) => onChange({ difficulty: v as ProblemFilters['difficulty'] })} />
      <ChipGroup legend="Статус" options={opts(STATUSES, (v) => STATUS_LABEL[v as keyof typeof STATUS_LABEL])} selected={filters.status} onChange={(v) => onChange({ status: v as ProblemFilters['status'] })} />
      <ChipGroup legend="План / пул" options={opts(SCOPES, (v) => SCOPE_LABEL[v as keyof typeof SCOPE_LABEL])} selected={filters.scope} onChange={(v) => onChange({ scope: v as ProblemFilters['scope'] })} />
      <YesNo legend="Grind 75" value={filters.grind75} onChange={(grind75) => onChange({ grind75 })} />
      <YesNo legend="Есть карточка" value={filters.card} onChange={(card) => onChange({ card })} />
      <button type="button" className="btn" onClick={() => onChange({ ...DEFAULT_FILTERS, sort: filters.sort, desc: filters.desc })}>
        Сбросить фильтры
      </button>
    </div>
  );
}
```

`site/src/features/problems/ProblemsPage.tsx` — заменить заглушку целиком

```tsx
import { useEffect, useRef } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { patternTitle, problems, roadmap } from '../../content';
import {
  DEFAULT_FILTERS, filterProblems, filtersToParams, parseFilters, sortProblems,
  type ProblemFilters, type SortKey,
} from '../../domain/selectors';
import { statusOf } from '../../progress/schema';
import { useProgress } from '../../progress/store';
import { DifficultyBadge, ExternalLink, FormatBadge, StatusDot } from '../../ui/Badges';
import { formatShort } from '../../ui/format';
import { useHotkey } from '../../ui/hooks';
import { FilterBar } from './FilterBar';

const KNOWN = { weeks: roadmap.weeks.map((w) => w.id), patterns: roadmap.patterns.map((p) => p.id) };

function SortHeader({ label, sortKey, filters, onChange }: {
  label: string; sortKey: SortKey; filters: ProblemFilters; onChange: (patch: Partial<ProblemFilters>) => void;
}) {
  const active = filters.sort === sortKey;
  return (
    <th aria-sort={active ? (filters.desc ? 'descending' : 'ascending') : 'none'}>
      <button type="button" className="th-sort" onClick={() => onChange({ sort: sortKey, desc: active ? !filters.desc : false })}>
        {label}{active ? (filters.desc ? ' ↓' : ' ↑') : ''}
      </button>
    </th>
  );
}

/** FR-007, FR-008: every plan and pool problem; filter state lives in the URL. */
export default function ProblemsPage() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const progress = useProgress();
  const searchRef = useRef<HTMLInputElement>(null);
  const status = (id: string) => statusOf(progress, id);
  const filters = parseFilters(params, KNOWN);
  const rows = sortProblems(filterProblems(problems, filters, status), filters.sort, filters.desc);
  const update = (patch: Partial<ProblemFilters>) => setParams(filtersToParams({ ...filters, ...patch }), { replace: true });

  useEffect(() => {
    if ((location.state as { focusSearch?: boolean } | null)?.focusSearch) searchRef.current?.focus();
  }, [location.state]);
  useHotkey('/', () => searchRef.current?.focus());

  return (
    <section className="page page--wide">
      <h1>Задачи</h1>
      <FilterBar filters={filters} onChange={update} searchRef={searchRef} />
      <p className="muted" role="status">Показано {rows.length} из {problems.length}</p>
      {rows.length === 0 ? (
        <div className="empty">
          <p>Ничего не найдено.</p>
          <button type="button" className="btn" onClick={() => update(DEFAULT_FILTERS)}>Сбросить фильтры</button>
        </div>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th><span className="sr-only">Статус</span></th>
              <SortHeader label="ID" sortKey="id" filters={filters} onChange={update} />
              <th>Задача</th>
              <SortHeader label="Сложность" sortKey="difficulty" filters={filters} onChange={update} />
              <SortHeader label="Неделя" sortKey="week" filters={filters} onChange={update} />
              <SortHeader label="Дата" sortKey="date" filters={filters} onChange={update} />
              <th>Формат</th>
              <th>Паттерны</th>
              <th>G75</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td><StatusDot status={status(p.id)} /></td>
                <td className="mono">{p.id}</td>
                <td>
                  <Link to={`/problems/${p.id}`}>{p.title ?? p.source.title}</Link>
                  <div className="muted small">
                    <ExternalLink href={p.source.url}>{p.source.title} · {p.source.site}</ExternalLink>
                    {!p.hasCard && <span className="tag">карточка готовится</span>}
                  </div>
                </td>
                <td><DifficultyBadge difficulty={p.source.difficulty} /></td>
                <td>{p.week ?? `пул ${p.poolLevel}`}</td>
                <td>{p.date ? formatShort(p.date) : '—'}</td>
                <td>{p.format ? <FormatBadge format={p.format} /> : '—'}</td>
                <td className="small">{p.patterns.map(patternTitle).join(', ')}</td>
                <td>{p.grind75 ? 'да' : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
```

Run: `npm test -w site -- src/features/problems/ProblemsPage.test.tsx`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  5 passed (5)
```

Run: `npm run typecheck -w site && npm run lint -w site`
Expected: PASS

**Step 3: Commit**

```bash
git add site/src/features/problems/FilterBar.tsx site/src/features/problems/ProblemsPage.tsx site/src/features/problems/ProblemsPage.test.tsx
git commit -m "feat(problems): filterable, sortable problem table synced to the URL"
```

### Task 24: Карточка задачи (FR-009–012)

**Files:**
- Create: `site/src/features/problem/Reveal.tsx`
- Create: `site/src/features/problem/OutcomePanel.tsx`
- Create: `site/src/features/problem/ProblemPage.test.tsx`
- Modify: `site/src/features/problem/ProblemPage.tsx (заменить заглушку)`

На карточке:
- подсказки открываются по одной и запоминаются;
- решение спрятано;
- панель «Попытка» с журналом и отменой (BR-003: групповая задача не бывает «чисто»);
- оглавление;
- хоткеи j/k/h/s.

Для задачи без карточки — заглушка со ссылкой на оригинал, статус ставить можно. `ProblemView` получает `key`, чтобы состояние не протекало между задачами.

**Step 1: Написать падающие тесты**

`site/src/features/problem/ProblemPage.test.tsx`

```tsx
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { STORAGE_KEY } from '../../progress/store';
import { renderApp } from '../../test/renderApp';

const open = async (path: string, title: string) => {
  const result = renderApp(path);
  await screen.findByRole('heading', { level: 1, name: title });
  return result;
};
const outcome = () => screen.getByRole('region', { name: 'Попытка' });

describe('ProblemPage: card', () => {
  it('renders the statement and the signature', async () => {
    await open('/problems/w01-01', 'Pair With Target Sum');
    expect(screen.getByText(/pairWithTargetSum\(nums: number\[\], target: number\)/)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Условие' })).toHaveTextContent('hiking app');
    expect(screen.getByRole('navigation', { name: 'Оглавление' })).toBeInTheDocument();
  });

  it('opens hints one by one and remembers them', async () => {
    await open('/problems/w01-01', 'Pair With Target Sum');
    const hints = screen.getByRole('region', { name: 'Подсказки' });
    expect(within(hints).queryByText('Подсказка 1 · направление')).not.toBeInTheDocument();
    await userEvent.click(within(hints).getByRole('button', { name: 'Открыть подсказку 1 из 3' }));
    expect(within(hints).getByText('Подсказка 1 · направление')).toBeInTheDocument();
    expect(within(hints).getByRole('button', { name: 'Открыть подсказку 2 из 3' })).toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY)).toContain('"hints":1');
  });

  it('hides the solution until asked', async () => {
    await open('/problems/w01-01', 'Pair With Target Sum');
    const solution = screen.getByRole('region', { name: 'Решение' });
    expect(within(solution).queryByText(/Полный перебор/)).not.toBeInTheDocument();
    await userEvent.click(within(solution).getByRole('button', { name: 'Показать решение' }));
    expect(within(solution).getByText(/Полный перебор/)).toBeInTheDocument();
  });

  it('renders a class problem', async () => {
    await open('/problems/w02-04', 'Level Ledger');
    expect(document.querySelector('.signature')).toHaveTextContent('new LevelLedger(changes: number[])');
  });
});

describe('ProblemPage: attempts', () => {
  it('records an outcome, shows history and undoes it', async () => {
    await open('/problems/w01-01', 'Pair With Target Sum');
    await userEvent.click(within(outcome()).getByRole('button', { name: 'С подсказкой' }));
    expect(within(outcome()).getByText('с подсказкой', { selector: '.badge' })).toBeInTheDocument();
    expect(within(outcome()).getAllByRole('listitem')).toHaveLength(1);
    await userEvent.click(within(outcome()).getByRole('button', { name: 'Отменить последнюю отметку' }));
    expect(within(outcome()).getByText('не начата', { selector: '.badge' })).toBeInTheDocument();
  });

  it('does not allow "clean" for a group problem (BR-003)', async () => {
    await open('/problems/w01-02', 'Tile Rearrangement Check');
    expect(within(outcome()).getByRole('button', { name: 'Чисто' })).toBeDisabled();
    expect(within(outcome()).getByText('Групповая задача: статус не выше «с подсказкой».')).toBeInTheDocument();
  });

  it('warns about "clean" after opening a hint today', async () => {
    await open('/problems/w01-01', 'Pair With Target Sum');
    await userEvent.click(screen.getByRole('button', { name: 'Открыть подсказку 1 из 3' }));
    expect(within(outcome()).getByText(/«чисто» здесь вряд ли честно/)).toBeInTheDocument();
  });
});

describe('ProblemPage: other states', () => {
  it('shows a placeholder for a problem without a card, and still allows a status', async () => {
    await open('/problems/w05-01', 'Contains Duplicate II');
    expect(screen.getByRole('heading', { name: 'Карточка готовится' })).toBeInTheDocument();
    expect(within(outcome()).getByRole('button', { name: 'Не решил' })).toBeEnabled();
  });

  it('says so for an unknown id', async () => {
    renderApp('/problems/zzz');
    expect(await screen.findByRole('heading', { name: 'Задача не найдена' })).toBeInTheDocument();
  });

  it('goes to the next problem with j', async () => {
    await open('/problems/w01-01', 'Pair With Target Sum');
    fireEvent.keyDown(window, { key: 'j' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Tile Rearrangement Check' })).toBeInTheDocument();
  });
});
```

Run: `npm test -w site -- src/features/problem/ProblemPage.test.tsx`
Expected: FAIL
```text
TestingLibraryElementError: Unable to find role="heading" and name "Pair With Target Sum"
Tests  10 failed (10)
```

**Step 2: Реализовать страницу**

`site/src/features/problem/Reveal.tsx`

```tsx
import type { ReactNode } from 'react';
import type { ProblemCard } from '../../content/types';
import { Html } from '../../ui/Html';

/** BR-004: hints open strictly one by one. `opened` comes from progress, so it survives a reload. */
export function HintsStepper({ hints, opened, onOpenNext }: {
  hints: ProblemCard['hints']; opened: number; onOpenNext: () => void;
}) {
  return (
    <div className="hints">
      <ol>
        {hints.slice(0, opened).map((h) => (
          <li key={h.label} className="hint">
            <p className="hint__label">{h.label}</p>
            <Html html={h.html} />
          </li>
        ))}
      </ol>
      {opened < hints.length ? (
        <button type="button" className="btn" onClick={onOpenNext}>
          Открыть подсказку {opened + 1} из {hints.length}
        </button>
      ) : (
        <p className="muted">Все подсказки открыты.</p>
      )}
    </div>
  );
}

/** The solution is hidden until an explicit action (FR-010). */
export function SolutionSpoiler({ opened, onOpen, children }: { opened: boolean; onOpen: () => void; children: ReactNode }) {
  if (!opened) {
    return (
      <div className="spoiler">
        <p className="muted">Решение скрыто. Откройте его после своей попытки.</p>
        <button type="button" className="btn" onClick={onOpen}>Показать решение</button>
      </div>
    );
  }
  return <div className="solution">{children}</div>;
}

export function FollowUps({ items }: { items: ProblemCard['followUps'] }) {
  return (
    <div className="followups">
      {items.map((f) => (
        <details key={f.question} className="followup">
          <summary>{f.question}</summary>
          <Html html={f.html} />
        </details>
      ))}
    </div>
  );
}
```

`site/src/features/problem/OutcomePanel.tsx`

```tsx
import { useState } from 'react';
import type { ProblemIndexItem } from '../../content/types';
import type { Outcome, Status } from '../../domain/types';
import { NOTE_MAX } from '../../progress/schema';
import { progressActions, useProblemProgress } from '../../progress/store';
import { StatusBadge } from '../../ui/Badges';
import { formatStamp } from '../../ui/format';
import { useToday } from '../../ui/hooks';
import { OUTCOME_BUTTON, STATUS_LABEL } from '../../ui/labels';

const OUTCOMES: Outcome[] = ['clean', 'hint', 'unsolved'];

/** FR-012: every change of status is an attempt; undo protects from misclicks; BR-003 caps group problems. */
export function OutcomePanel({ item }: { item: ProblemIndexItem }) {
  const pp = useProblemProgress(item.id);
  const today = useToday();
  const [note, setNote] = useState(pp?.note ?? '');
  const attempts = pp?.attempts ?? [];
  const status: Status = attempts[attempts.length - 1]?.outcome ?? 'todo';
  const groupCap = item.format === 'group';
  const revealedToday = pp?.reveal?.date === today && (pp.reveal.hints > 0 || pp.reveal.solution);

  return (
    <section className="panel outcome" aria-labelledby="outcome-title">
      <h2 id="outcome-title">Попытка</h2>
      <p>Статус: <StatusBadge status={status} /></p>
      <div className="outcome__buttons" role="group" aria-label="Исход попытки">
        {OUTCOMES.map((o) => {
          const capped = o === 'clean' && groupCap;
          return (
            <button
              key={o}
              type="button"
              className="btn"
              aria-pressed={status === o}
              disabled={capped}
              title={capped ? 'Групповую задачу нельзя отметить «чисто»' : undefined}
              onClick={() => progressActions.setOutcome(item.id, o, item.format)}
            >
              {OUTCOME_BUTTON[o]}
            </button>
          );
        })}
      </div>
      {groupCap && <p className="muted small">Групповая задача: статус не выше «с подсказкой».</p>}
      {revealedToday && !groupCap && (
        <p className="warn small">Сегодня открывались подсказки или решение — «чисто» здесь вряд ли честно.</p>
      )}
      {attempts.length > 0 && (
        <>
          <button type="button" className="btn btn--link" onClick={() => progressActions.undoLastAttempt(item.id)}>
            Отменить последнюю отметку
          </button>
          <h3>История</h3>
          <ol className="history">
            {attempts.slice(-5).reverse().map((a) => (
              <li key={a.at}>{formatStamp(a.at)} — {STATUS_LABEL[a.outcome]}</li>
            ))}
          </ol>
        </>
      )}
      <label className="note">
        <span>Заметка</span>
        <textarea
          rows={3}
          value={note}
          maxLength={NOTE_MAX}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => progressActions.setNote(item.id, note)}
        />
      </label>
    </section>
  );
}
```

`site/src/features/problem/ProblemPage.tsx` — заменить заглушку целиком

```tsx
import type { ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import { patternTitle, phaseTitle, problemById, problems } from '../../content';
import { useProblemCard } from '../../content/hooks';
import type { ProblemCard, ProblemIndexItem } from '../../content/types';
import { neighbours } from '../../domain/selectors';
import type { Reveal } from '../../progress/schema';
import { progressActions, useProblemProgress } from '../../progress/store';
import { DifficultyBadge, ExternalLink, FormatBadge, PatternChip } from '../../ui/Badges';
import { CodeBlock } from '../../ui/CodeBlock';
import { formatDay } from '../../ui/format';
import { useHotkey } from '../../ui/hooks';
import { Html } from '../../ui/Html';
import { Breadcrumbs, NotFound, PrevNext, type Crumb } from '../../ui/Nav';
import { SectionToc, type TocItem } from '../../ui/SectionToc';
import { Timer } from '../../ui/Timer';
import { OutcomePanel } from './OutcomePanel';
import { FollowUps, HintsStepper, SolutionSpoiler } from './Reveal';

const TOC: TocItem[] = [
  { id: 'sec-statement', title: 'Условие' },
  { id: 'sec-examples', title: 'Примеры' },
  { id: 'sec-constraints', title: 'Ограничения' },
  { id: 'sec-starter', title: 'Стартовый код' },
  { id: 'sec-hints', title: 'Подсказки' },
  { id: 'sec-solution', title: 'Решение' },
  { id: 'sec-followups', title: 'Follow-ups' },
  { id: 'sec-checklist', title: 'Чек-лист перерешивания' },
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="card-section" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>{title}</h2>
      {children}
    </section>
  );
}

function CardBody({ card, id, reveal }: { card: ProblemCard; id: string; reveal: Reveal | null }) {
  return (
    <>
      <pre className="signature"><code>{card.frontmatter.signature}</code></pre>
      <Section id="sec-statement" title="Условие"><Html html={card.html.statement} /></Section>
      <Section id="sec-examples" title="Примеры"><Html html={card.html.examples} /></Section>
      <Section id="sec-constraints" title="Ограничения"><Html html={card.html.constraints} /></Section>
      <Section id="sec-starter" title="Стартовый код"><CodeBlock code={card.starter} html={card.starterHtml} /></Section>
      <Section id="sec-hints" title="Подсказки">
        <HintsStepper hints={card.hints} opened={reveal?.hints ?? 0} onOpenNext={() => progressActions.openNextHint(id)} />
      </Section>
      <Section id="sec-solution" title="Решение">
        <SolutionSpoiler opened={reveal?.solution ?? false} onOpen={() => progressActions.openSolution(id)}>
          <Html html={card.html.solution} />
          <h3>Почему работает</h3>
          <Html html={card.html.whyItWorks} />
          <h3>Сложность</h3>
          <Html html={card.html.complexity} />
          <h3>Частые ошибки</h3>
          <Html html={card.html.commonMistakes} />
        </SolutionSpoiler>
        {reveal && (
          <button type="button" className="btn btn--link" onClick={() => progressActions.resetReveal(id)}>
            Скрыть подсказки и решение снова
          </button>
        )}
      </Section>
      <Section id="sec-followups" title="Follow-ups"><FollowUps items={card.followUps} /></Section>
      <Section id="sec-checklist" title="Чек-лист перерешивания"><Html html={card.html.checklist} /></Section>
    </>
  );
}

function crumbsFor(item: ProblemIndexItem): Crumb[] {
  if (item.kind === 'pool') {
    return [{ label: 'Задачи', to: '/problems' }, { label: `Пул ${item.poolLevel}`, to: `/problems?scope=pool-${item.poolLevel}` }, { label: item.id }];
  }
  return [
    { label: `Фаза ${item.phase} · ${phaseTitle(item.phase ?? 0)}`, to: '/roadmap' },
    { label: item.week ?? '', to: `/weeks/${item.week}` },
    { label: item.id },
  ];
}

function ProblemView({ item }: { item: ProblemIndexItem }) {
  const card = useProblemCard(item.id); // suspends while the chunk loads
  const pp = useProblemProgress(item.id);
  const navigate = useNavigate();
  const { prev, next } = neighbours(problems, item.id);

  useHotkey('j', () => next && navigate(`/problems/${next.id}`));
  useHotkey('k', () => prev && navigate(`/problems/${prev.id}`));
  useHotkey('h', () => progressActions.openNextHint(item.id), card !== null);
  useHotkey('s', () => {
    if (window.confirm('Показать решение?')) progressActions.openSolution(item.id);
  }, card !== null);

  const title = card?.frontmatter.title ?? item.title ?? item.source.title;
  return (
    <div className="problem">
      <article className="problem__main">
        <Breadcrumbs items={crumbsFor(item)} />
        <PrevNext
          prev={prev ? { to: `/problems/${prev.id}`, label: prev.id } : null}
          next={next ? { to: `/problems/${next.id}`, label: next.id } : null}
        />
        <header className="page__head">
          <h1>{title}</h1>
          <p className="meta">
            <ExternalLink href={item.source.url}>{item.source.title} · {item.source.site}</ExternalLink>{' '}
            <DifficultyBadge difficulty={item.source.difficulty} />{' '}
            {item.format && <FormatBadge format={item.format} />}{' '}
            {item.timer_minutes && <span className="muted">{item.timer_minutes} мин</span>}{' '}
            {item.date && <span className="muted">{formatDay(item.date)}</span>}
          </p>
          <p className="chips-inline">
            {item.patterns.map((p) => <PatternChip key={p} id={p} title={patternTitle(p)} />)}
            {card && card.frontmatter.prerequisites.length > 0 && (
              <span className="muted small"> пререквизиты: {card.frontmatter.prerequisites.map(patternTitle).join(', ')}</span>
            )}
          </p>
        </header>
        {card ? (
          <CardBody card={card} id={item.id} reveal={pp?.reveal ?? null} />
        ) : (
          <section className="panel">
            <h2>Карточка готовится</h2>
            <p>Условие, подсказки и разбор появятся позже. Пока решайте на оригинале:</p>
            <ExternalLink href={item.source.url}>{item.source.title} ({item.source.site})</ExternalLink>
          </section>
        )}
      </article>
      <aside className="problem__aside">
        {card && <SectionToc items={TOC} />}
        {item.timer_minutes && (
          <section className="panel">
            <h2>Таймер</h2>
            <Timer minutes={item.timer_minutes} hotkey />
          </section>
        )}
        <OutcomePanel item={item} />
      </aside>
    </div>
  );
}

/** FR-009 – FR-012. Keyed by id, so the timer and the note reset when moving to another problem. */
export default function ProblemPage() {
  const { id = '' } = useParams();
  const item = problemById.get(id);
  if (!item) return <NotFound title="Задача не найдена" />;
  return <ProblemView key={item.id} item={item} />;
}
```

Run: `npm test -w site -- src/features/problem/ProblemPage.test.tsx`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  10 passed (10)
```

Run: `npm run typecheck -w site && npm run lint -w site`
Expected: PASS

**Step 3: Commit**

```bash
git add site/src/features/problem/Reveal.tsx site/src/features/problem/OutcomePanel.tsx site/src/features/problem/ProblemPage.tsx site/src/features/problem/ProblemPage.test.tsx
git commit -m "feat(problem): problem card with hints, solution, outcomes and hotkeys"
```

### Task 25: Паттерны: граф и конспект (FR-004–005)

**Files:**
- Create: `site/src/features/patterns/PatternGraph.tsx`
- Create: `site/src/features/patterns/patterns.test.tsx`
- Modify: `site/src/features/patterns/PatternsPage.tsx (заменить заглушку)`
- Modify: `site/src/features/patterns/PatternPage.tsx (заменить заглушку)`

SVG-граф: узлы — ссылки с клавиатурной навигацией, при наведении подсвечиваются связи. Страница паттерна: пререквизиты, что паттерн открывает, конспект с оглавлением и все задачи с этим паттерном.

**Step 1: Написать падающие тесты**

`site/src/features/patterns/patterns.test.tsx`

```tsx
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../test/renderApp';

describe('PatternsPage', () => {
  it('draws 17 nodes, marks missing conspectuses and navigates on click', async () => {
    const { router } = renderApp('/patterns');
    await screen.findByRole('heading', { name: 'Карта паттернов' });
    expect(screen.getAllByRole('link', { name: /./ }).filter((el) => el.tagName === 'g')).toHaveLength(17);
    expect(screen.getByRole('link', { name: 'Скользящее окно (конспект готовится)' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Хэш-таблицы' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/patterns/hash-map')); // lazy page loads first
  });
});

describe('PatternPage', () => {
  it('shows the conspectus with toc, prerequisites, unlocks and problems', async () => {
    renderApp('/patterns/hash-map');
    expect(await screen.findByRole('heading', { level: 1, name: 'Хэш-таблицы' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Как узнать по условию' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Как узнать по условию' })).toBeInTheDocument(); // toc entry
    expect(screen.getByRole('link', { name: 'Скользящее окно' })).toHaveAttribute('href', '/patterns/sliding-window');
    expect(screen.getByRole('heading', { name: /^Все задачи с паттерном/ })).toBeInTheDocument();
  });

  it('shows a placeholder when there is no conspectus yet', async () => {
    renderApp('/patterns/dp');
    expect(await screen.findByRole('heading', { name: 'Конспект готовится' })).toBeInTheDocument();
  });

  it('says so for an unknown pattern', async () => {
    renderApp('/patterns/nope');
    expect(await screen.findByRole('heading', { name: 'Паттерн не найден' })).toBeInTheDocument();
  });
});
```

Run: `npm test -w site -- src/features/patterns/patterns.test.tsx`
Expected: FAIL
```text
TestingLibraryElementError: Unable to find role="heading" and name "Карта паттернов"
Tests  4 failed (4)
```

**Step 2: Реализовать страницу**

`site/src/features/patterns/PatternGraph.tsx`

```tsx
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { LAYOUT, edgePath, related, type PatternLayout } from '../../domain/patternLayout';

const truncate = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** FR-004: SVG map. Hover or focus highlights direct prerequisites and what the node unlocks. */
export function PatternGraph({ layout, hasTheory }: { layout: PatternLayout; hasTheory: (id: string) => boolean }) {
  const [hover, setHover] = useState<string | null>(null);
  const navigate = useNavigate();
  const lit = hover ? related(hover, layout.edges) : null;
  const byId = new Map(layout.nodes.map((n) => [n.id, n]));

  return (
    <svg
      className="graph"
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      width={layout.width}
      role="group"
      aria-label={`Карта паттернов: ${layout.nodes.length} узлов`}
    >
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" />
        </marker>
      </defs>
      {layout.rows.map((r) => (
        <text key={r.week} className="graph__week" x={LAYOUT.pad} y={r.y + LAYOUT.nodeH / 2} dominantBaseline="middle">
          {r.week}
        </text>
      ))}
      {layout.edges.map((e) => {
        const from = byId.get(e.from)!;
        const to = byId.get(e.to)!;
        const on = hover !== null && (e.from === hover || e.to === hover);
        const faint = !on && (hover !== null || from.kind === 'foundation');
        return (
          <path
            key={`${e.from}->${e.to}`}
            d={edgePath(from, to)}
            className={`graph__edge${on ? ' is-on' : ''}${faint ? ' is-faint' : ''}`}
            markerEnd="url(#arrow)"
          />
        );
      })}
      {layout.nodes.map((n) => {
        const ready = n.kind === 'foundation' || hasTheory(n.id);
        const dim = lit !== null && !lit.has(n.id);
        return (
          <g
            key={n.id}
            className={`graph__node${dim ? ' is-dim' : ''}${n.kind === 'foundation' ? ' is-foundation' : ''}`}
            transform={`translate(${n.x},${n.y})`}
            role="link"
            tabIndex={0}
            aria-label={ready ? n.title : `${n.title} (конспект готовится)`}
            onMouseEnter={() => setHover(n.id)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(n.id)}
            onBlur={() => setHover(null)}
            onClick={() => navigate(`/patterns/${n.id}`)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') navigate(`/patterns/${n.id}`);
            }}
          >
            <title>{n.title}</title>
            <rect width={LAYOUT.nodeW} height={LAYOUT.nodeH} rx={8} className={ready ? undefined : 'is-dashed'} />
            <text x={12} y={LAYOUT.nodeH / 2} dominantBaseline="middle">{truncate(n.title, 42)}</text>
          </g>
        );
      })}
    </svg>
  );
}
```

`site/src/features/patterns/PatternsPage.tsx` — заменить заглушку целиком

```tsx
import { hasTheory, roadmap } from '../../content';
import { layoutPatterns } from '../../domain/patternLayout';
import { PatternGraph } from './PatternGraph';

const layout = layoutPatterns(roadmap.patterns);

export default function PatternsPage() {
  return (
    <section className="page">
      <h1>Карта паттернов</h1>
      <p className="muted">
        Строки — недели, стрелки — «нужно знать до». Пунктир — конспекта пока нет. Наведите на узел, чтобы подсветить связи.
      </p>
      <PatternGraph layout={layout} hasTheory={hasTheory} />
    </section>
  );
}
```

`site/src/features/patterns/PatternPage.tsx` — заменить заглушку целиком

```tsx
import { useParams } from 'react-router';
import { patternById, problems, roadmap } from '../../content';
import { useTheory } from '../../content/hooks';
import type { PatternNode } from '../../content/types';
import { sortProblems } from '../../domain/selectors';
import { statusOf } from '../../progress/schema';
import { useProgress } from '../../progress/store';
import { PatternChip } from '../../ui/Badges';
import { Html } from '../../ui/Html';
import { Breadcrumbs, NotFound } from '../../ui/Nav';
import { ProblemRow } from '../../ui/ProblemRow';
import { SectionToc } from '../../ui/SectionToc';

function Chips({ title, ids }: { title: string; ids: string[] }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {ids.length ? (
        <p className="chips-inline">
          {ids.map((id) => <PatternChip key={id} id={id} title={patternById.get(id)?.title ?? id} />)}
        </p>
      ) : (
        <p className="muted">Нет</p>
      )}
    </section>
  );
}

function PatternView({ node }: { node: PatternNode }) {
  const doc = useTheory(node.id); // suspends while the chunk loads
  const progress = useProgress();
  const unlocks = roadmap.patterns.filter((p) => p.prerequisites.includes(node.id)).map((p) => p.id);
  // Anchor problems are listed inside the conspectus itself ("## Опорные задачи"), so only the full list is added here.
  const all = sortProblems(problems.filter((p) => p.patterns.includes(node.id)), 'date');

  return (
    <div className="with-toc">
      <article className="page">
        <Breadcrumbs items={[{ label: 'Паттерны', to: '/patterns' }, { label: node.title }]} />
        <h1>{node.title}</h1>
        <p className="muted">{node.week} · {node.kind === 'foundation' ? 'основа' : 'паттерн'}</p>
        <div className="grid-2">
          <Chips title="Пререквизиты" ids={node.prerequisites} />
          <Chips title="Открывает" ids={unlocks} />
        </div>
        {doc ? (
          <Html html={doc.html} className="theory" />
        ) : (
          <section className="panel">
            <h2>{node.kind === 'foundation' ? 'Отдельного конспекта нет' : 'Конспект готовится'}</h2>
            <p className="muted">Материалы недели — на странице недели {node.week}.</p>
          </section>
        )}
        <section>
          <h2>Все задачи с паттерном ({all.length})</h2>
          {all.map((p) => <ProblemRow key={p.id} item={p} status={statusOf(progress, p.id)} />)}
        </section>
      </article>
      {doc && (
        <aside className="toc-col">
          <SectionToc items={doc.toc} />
        </aside>
      )}
    </div>
  );
}

/** FR-005 */
export default function PatternPage() {
  const { id = '' } = useParams();
  const node = patternById.get(id);
  if (!node) return <NotFound title="Паттерн не найден" />;
  return <PatternView key={node.id} node={node} />;
}
```

Run: `npm test -w site -- src/features/patterns/patterns.test.tsx`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  4 passed (4)
```

Run: `npm run typecheck -w site && npm run lint -w site`
Expected: PASS

**Step 3: Commit**

```bash
git add site/src/features/patterns/PatternGraph.tsx site/src/features/patterns/PatternsPage.tsx site/src/features/patterns/PatternPage.tsx site/src/features/patterns/patterns.test.tsx
git commit -m "feat(patterns): pattern graph and theory pages"
```

### Task 26: Контрольная точка (FR-014)

**Files:**
- Create: `site/src/features/checkpoints/CheckpointPage.test.tsx`
- Modify: `site/src/features/checkpoints/CheckpointPage.tsx (заменить заглушку)`

Критерий «попытки по задачам до КТ» считается автоматически, остальные отмечаются вручную и сохраняются в прогрессе.

**Step 1: Написать падающие тесты**

`site/src/features/checkpoints/CheckpointPage.test.tsx`

```tsx
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { STORAGE_KEY } from '../../progress/store';
import { renderApp } from '../../test/renderApp';

describe('CheckpointPage', () => {
  it('counts attempted problems and leaves other auto metrics pending', async () => {
    renderApp('/checkpoints/KT1');
    expect(await screen.findByRole('heading', { level: 1, name: 'КТ 1 — фундамент' })).toBeInTheDocument();
    expect(screen.getByText('пока 0 из 15')).toBeInTheDocument();
    expect(screen.getAllByText('будет посчитано позже').length).toBeGreaterThan(0);
    expect(screen.getByText(/W5 становится повторной неделей/)).toBeInTheDocument();
  });

  it('ticks a manual criterion and stores it', async () => {
    renderApp('/checkpoints/start');
    const box = (await screen.findAllByRole('checkbox'))[0];
    await userEvent.click(box);
    expect(box).toBeChecked();
    expect(localStorage.getItem(STORAGE_KEY)).toContain('"start.tracker":true');
  });

  it('says so for an unknown checkpoint', async () => {
    renderApp('/checkpoints/KT9');
    expect(await screen.findByRole('heading', { name: 'Контрольная точка не найдена' })).toBeInTheDocument();
  });
});
```

Run: `npm test -w site -- src/features/checkpoints/CheckpointPage.test.tsx`
Expected: FAIL
```text
TestingLibraryElementError: Unable to find role="heading" and name "КТ 1 — фундамент"
Tests  3 failed (3)
```

**Step 2: Реализовать страницу**

`site/src/features/checkpoints/CheckpointPage.tsx` — заменить заглушку целиком

```tsx
import { Link, useParams } from 'react-router';
import { checkpointById, planProblems } from '../../content';
import type { Criterion } from '../../content/types';
import { evaluateCriterion, type CriterionResult } from '../../domain/metrics';
import { statusOf } from '../../progress/schema';
import { progressActions, useProgress } from '../../progress/store';
import { formatDay } from '../../ui/format';
import { Breadcrumbs, NotFound } from '../../ui/Nav';

function State({ c, result, onToggle }: { c: Criterion; result: CriterionResult; onToggle: () => void }) {
  switch (result.state) {
    case 'open':
    case 'pass':
      if (c.source === 'manual') {
        return (
          <label>
            <input type="checkbox" checked={result.state === 'pass'} onChange={onToggle} /> {result.state === 'pass' ? 'выполнено' : 'отметить'}
          </label>
        );
      }
      return <span className="ok">выполнено{result.state === 'pass' && result.value !== undefined ? ` (${result.value})` : ''}</span>;
    case 'below':
      return <span>пока {result.value} из {c.value}</span>;
    case 'pending':
      return <span className="muted">будет посчитано позже</span>;
  }
}

/** FR-014: criteria with thresholds; manual ones are ticked by hand, problemsAttempted is counted. */
export default function CheckpointPage() {
  const { id = '' } = useParams();
  const progress = useProgress();
  const cp = checkpointById.get(id);
  if (!cp) return <NotFound title="Контрольная точка не найдена" />;
  const status = (pid: string) => statusOf(progress, pid);

  return (
    <section className="page">
      <Breadcrumbs items={[{ label: 'Роадмап', to: '/roadmap' }, { label: cp.title }]} />
      <h1>{cp.title}</h1>
      <p className="muted">
        {cp.date ? formatDay(cp.date) : 'дата не задана'}
        {cp.week && <> · <Link to={`/weeks/${cp.week}`}>{cp.week}</Link></>}
      </p>
      {cp.boss && (
        <section className="panel">
          <h2>Уровень-босс</h2>
          <p>{cp.boss}</p>
        </section>
      )}
      <table className="table">
        <caption>Критерии — обязательны все</caption>
        <thead>
          <tr><th>Критерий</th><th>Порог</th><th>Цель</th><th>Источник</th><th>Состояние</th></tr>
        </thead>
        <tbody>
          {cp.criteria.map((c) => {
            const key = `${cp.id}.${c.id}`;
            const result = evaluateCriterion(c, {
              checkpointWeek: cp.week, planItems: planProblems, statusOf: status, ticked: progress.criteria[key] === true,
            });
            return (
              <tr key={c.id}>
                <td>{c.text}</td>
                <td>{c.value !== undefined ? `${c.op ?? '>='} ${c.value}` : '—'}</td>
                <td>{c.target ?? '—'}</td>
                <td>{c.source === 'manual' ? 'вручную' : 'авто'}</td>
                <td><State c={c} result={result} onToggle={() => progressActions.toggleCriterion(key)} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <section className="panel">
        <h2>Если не пройдена</h2>
        <p>{cp.on_fail}</p>
      </section>
    </section>
  );
}
```

Run: `npm test -w site -- src/features/checkpoints/CheckpointPage.test.tsx`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  3 passed (3)
```

Run: `npm run typecheck -w site && npm run lint -w site`
Expected: PASS

**Step 3: Commit**

```bash
git add site/src/features/checkpoints/CheckpointPage.tsx site/src/features/checkpoints/CheckpointPage.test.tsx
git commit -m "feat(checkpoints): checkpoint page with auto and manual criteria"
```

### Task 27: Настройки: экспорт, импорт, сброс, тема (FR-013)

**Files:**
- Create: `site/src/features/settings/SettingsPage.test.tsx`
- Modify: `site/src/features/settings/SettingsPage.tsx (заменить заглушку)`

Импорт сначала показывает, что будет заменено. Сброс требует ввести «сбросить». Тема: системная, светлая или тёмная.

**Step 1: Написать падающие тесты**

`site/src/features/settings/SettingsPage.test.tsx`

```tsx
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { setOutcome } from '../../progress/actions';
import { exportProgress } from '../../progress/io';
import { emptyProgress, statusOf } from '../../progress/schema';
import { progressActions, progressStore } from '../../progress/store';
import { renderApp } from '../../test/renderApp';

const clock = { now: new Date('2027-01-04T09:00:00.000Z'), today: '2027-01-04' };
const file = (text: string) => new File([text], 'p.json', { type: 'application/json' });
const fileInput = () => screen.getByLabelText('Файл прогресса');

describe('SettingsPage', () => {
  it('rejects a broken file and keeps current data', async () => {
    progressActions.setOutcome('w01-01', 'hint', 'solo');
    renderApp('/settings');
    await userEvent.upload(await screen.findByLabelText('Файл прогресса'), file('not json'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Это не JSON-файл.');
    expect(statusOf(progressStore.getState().progress, 'w01-01')).toBe('hint');
  });

  it('previews an import and replaces progress on confirm', async () => {
    const incoming = setOutcome(emptyProgress(clock.now), 'w02-01', 'clean', 'solo', clock);
    renderApp('/settings');
    await screen.findByRole('heading', { name: 'Настройки' });
    await userEvent.upload(fileInput(), file(exportProgress(incoming).json));
    expect(await screen.findByText(/В файле отметки по 1 задача/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Заменить' }));
    expect(statusOf(progressStore.getState().progress, 'w02-01')).toBe('clean');
    expect(screen.getByRole('status')).toHaveTextContent('Прогресс загружен.');
  });

  it('resets only after typing the confirmation word', async () => {
    progressActions.setOutcome('w01-01', 'hint', 'solo');
    renderApp('/settings');
    const button = await screen.findByRole('button', { name: 'Сбросить прогресс' });
    expect(button).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/введите «сбросить»/), 'сбросить');
    await userEvent.click(button);
    expect(progressStore.getState().progress.problems).toEqual({});
  });
});
```

Run: `npm test -w site -- src/features/settings/SettingsPage.test.tsx`
Expected: FAIL
```text
TestingLibraryElementError: Unable to find a label with the text of: Файл прогресса
Tests  3 failed (3)
```

**Step 2: Реализовать страницу**

`site/src/features/settings/SettingsPage.tsx` — заменить заглушку целиком

```tsx
import { useState, type ChangeEvent } from 'react';
import { problems } from '../../content';
import { exportProgress, parseImport, type ImportResult } from '../../progress/io';
import { settingsStore, useSettings, type Theme } from '../../progress/settings';
import { progressActions, useProgress } from '../../progress/store';
import { formatStamp, plural } from '../../ui/format';
import { downloadText } from '../../ui/hooks';

const KNOWN_IDS = new Set(problems.map((p) => p.id));
const THEMES: [Theme, string][] = [['system', 'как в системе'], ['light', 'светлая'], ['dark', 'тёмная']];
const problemsWord = (n: number) => `${n} ${plural(n, 'задача', 'задачи', 'задач')}`;

/** FR-013 + theme (NFR-008). */
export default function SettingsPage() {
  const progress = useProgress();
  const settings = useSettings();
  const [pending, setPending] = useState<Extract<ImportResult, { ok: true }> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmText, setConfirmText] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const result = parseImport(await file.text(), KNOWN_IDS);
    setMessage(null);
    if (result.ok) {
      setPending(result);
      setError(null);
    } else {
      setPending(null);
      setError(result.error);
    }
  }

  const count = Object.keys(progress.problems).length;
  return (
    <section className="page">
      <h1>Настройки</h1>

      <section className="panel" aria-labelledby="export-h">
        <h2 id="export-h">Экспорт</h2>
        <p>Отметки по {problemsWord(count)}, обновлено {formatStamp(progress.updatedAt)}.</p>
        <button
          type="button"
          className="btn"
          onClick={() => {
            const { filename, json } = exportProgress(progress);
            downloadText(filename, json);
          }}
        >
          Скачать прогресс (JSON)
        </button>
      </section>

      <section className="panel" aria-labelledby="import-h">
        <h2 id="import-h">Импорт</h2>
        <label className="field">
          <span>Файл прогресса</span>
          <input type="file" accept="application/json,.json" onChange={onFile} />
        </label>
        {error && <p role="alert" className="error">{error}</p>}
        {pending && (
          <div className="confirm">
            <p>
              В файле отметки по {problemsWord(pending.problems)}, обновлён {formatStamp(pending.updatedAt)}.
              {pending.dropped.length > 0 && ` Неизвестные задачи будут пропущены: ${pending.dropped.join(', ')}.`}
              {' '}Текущие отметки будут заменены.
            </p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                progressActions.replace(pending.progress);
                setPending(null);
                setMessage('Прогресс загружен.');
              }}
            >
              Заменить
            </button>{' '}
            <button type="button" className="btn btn--link" onClick={() => setPending(null)}>Отмена</button>
          </div>
        )}
      </section>

      <section className="panel" aria-labelledby="reset-h">
        <h2 id="reset-h">Сброс</h2>
        <label className="field">
          <span>Чтобы сбросить все отметки, введите «сбросить»</span>
          <input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
        </label>
        <button
          type="button"
          className="btn btn--danger"
          disabled={confirmText.trim().toLowerCase() !== 'сбросить'}
          onClick={() => {
            progressActions.reset();
            setConfirmText('');
            setMessage('Прогресс сброшен.');
          }}
        >
          Сбросить прогресс
        </button>
      </section>

      <section className="panel" aria-labelledby="theme-h">
        <h2 id="theme-h">Тема</h2>
        <fieldset className="radios">
          <legend className="sr-only">Тема</legend>
          {THEMES.map(([value, label]) => (
            <label key={value}>
              <input
                type="radio"
                name="theme"
                value={value}
                checked={settings.theme === value}
                onChange={() => settingsStore.set({ theme: value })}
              />{' '}
              {label}
            </label>
          ))}
        </fieldset>
      </section>

      {message && <p role="status">{message}</p>}
    </section>
  );
}
```

Run: `npm test -w site -- src/features/settings/SettingsPage.test.tsx`
Expected: PASS
```text
Test Files  1 passed (1)
Tests  3 passed (3)
```

Run: `npm run typecheck -w site && npm run lint -w site`
Expected: PASS

**Step 3: Commit**

```bash
git add site/src/features/settings/SettingsPage.tsx site/src/features/settings/SettingsPage.test.tsx
git commit -m "feat(settings): export, import with preview, reset and theme"
```

### Task 28: Бюджет начального JS (NFR-002)

**Files:**
- Create: `site/scripts/check-bundle.mjs`

Скрипт суммирует gzip-размер entry-скрипта и `modulepreload` из `dist/index.html` и падает, если сумма больше 200 KB.

**Step 1: Создать скрипт**

`site/scripts/check-bundle.mjs`

```js
#!/usr/bin/env node
// NFR-001: the JavaScript loaded before first paint (entry + modulepreload) must stay under the gzip budget.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = 200;
const dist = path.resolve(import.meta.dirname, '../dist');
const html = readFileSync(path.join(dist, 'index.html'), 'utf8');

const refs = [
  ...html.matchAll(/<script[^>]+type="module"[^>]+src="([^"]+)"/g),
  ...html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+)"/g),
].map((m) => m[1].slice(m[1].indexOf('assets/'))); // drop the GitHub Pages base path

if (refs.length === 0) {
  console.error('check-bundle: no module scripts found in dist/index.html');
  process.exit(1);
}

let total = 0;
for (const ref of refs) {
  const kb = gzipSync(readFileSync(path.join(dist, ref))).length / 1024;
  total += kb;
  console.log(`${ref.padEnd(40)} ${kb.toFixed(1)} KB gzip`);
}
console.log(`initial JS: ${total.toFixed(1)} KB gzip (budget ${BUDGET_KB} KB)`);
if (total > BUDGET_KB) {
  console.error('check-bundle: over budget');
  process.exit(1);
}
```

**Step 2: Полный прогон юнит-тестов, сборка и проверка бюджета**

Run: `npm test -w site`
Expected: PASS
```text
Test Files  23 passed (23)
Tests  159 passed (159)
```

Run: `npm run build -w site && npm run check:bundle -w site`
Expected: PASS
```text
initial JS: 117.6 KB gzip (budget 200 KB)
```

**Step 3: Commit**

```bash
git add site/scripts/check-bundle.mjs
git commit -m "build(site): enforce the initial JS budget"
```

### Task 29: E2E: Playwright

**Files:**
- Create: `site/playwright.config.ts`
- Create: `site/e2e/smoke.spec.ts`

Smoke-сценарии на собранном сайте (`vite preview`, тот же base path, что на Pages). Окно 1440×900, часы зафиксированы на понедельник W1. Сценарии:
- Сегодня → задача → подсказка → «С подсказкой» → перезагрузка;
- прямая ссылка на `w02-04`;
- экспорт → сброс → импорт;
- переход j/k;
- на 1280 px у графа нет горизонтальной прокрутки.

Прогон идёт в Chromium, Firefox и WebKit.

**Step 1: Создать конфиг и сценарии**

`site/playwright.config.ts`

```ts
import { defineConfig, devices } from '@playwright/test';

// Same base path rule as vite.config.ts, so e2e runs against exactly what Pages will serve.
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1];
const base = repo ? `/${repo}/` : '/';
const PORT = 4173;
const desktop = { viewport: { width: 1440, height: 900 } };

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}${base}`,
    locale: 'ru-RU',
    timezoneId: 'Europe/Warsaw',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...desktop } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], ...desktop } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], ...desktop } },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}${base}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
```

`site/e2e/smoke.spec.ts`

```ts
import { expect, test, type Page } from '@playwright/test';

// Monday of W1: the plan has problems on this day.
const PLAN_DAY = new Date('2027-01-04T09:00:00+01:00');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(PLAN_DAY);
});

const h1 = (page: Page) => page.getByRole('heading', { level: 1 });
const attempt = (page: Page) => page.getByRole('region', { name: 'Попытка' });

test('today → problem → hint → outcome survives a reload', async ({ page }) => {
  await page.goto('./');
  await expect(h1(page)).toContainText('W1');
  await page.getByRole('region', { name: 'Задачи на сегодня' }).getByRole('link').first().click();
  await expect(h1(page)).toHaveText('Pair With Target Sum');

  await page.getByRole('button', { name: 'Открыть подсказку 1 из 3' }).click();
  await attempt(page).getByRole('button', { name: 'С подсказкой' }).click();
  await page.reload();

  await expect(attempt(page).locator('.badge', { hasText: 'с подсказкой' })).toBeVisible();
  await expect(page.getByText('Подсказка 1 · направление')).toBeVisible();
});

test('a deep link opens the problem directly', async ({ page }) => {
  await page.goto('#/problems/w02-04');
  await expect(h1(page)).toHaveText('Level Ledger');
  await expect(page.locator('.signature')).toContainText('new LevelLedger(changes: number[])');
});

test('export → reset → import restores progress', async ({ page }) => {
  await page.goto('#/problems/w01-01');
  await attempt(page).getByRole('button', { name: 'Не решил' }).click();

  await page.goto('#/settings');
  await expect(page.getByText('Отметки по 1 задача')).toBeVisible();
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Скачать прогресс (JSON)' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('gprep-progress-2027-01-04.json');
  const file = await download.path();

  await page.getByLabel('Чтобы сбросить все отметки, введите «сбросить»').fill('сбросить');
  await page.getByRole('button', { name: 'Сбросить прогресс' }).click();
  await expect(page.getByText('Отметки по 0 задач')).toBeVisible();

  await page.getByLabel('Файл прогресса').setInputFiles(file);
  await page.getByRole('button', { name: 'Заменить' }).click();
  await expect(page.getByRole('status')).toHaveText('Прогресс загружен.');
  await expect(page.getByText('Отметки по 1 задача')).toBeVisible();
});

test('j and k walk through problems in plan order', async ({ page }) => {
  await page.goto('#/problems/w01-01');
  await expect(h1(page)).toHaveText('Pair With Target Sum');
  await page.keyboard.press('j');
  await expect(h1(page)).toHaveText('Tile Rearrangement Check');
  await page.keyboard.press('k');
  await expect(h1(page)).toHaveText('Pair With Target Sum');
});

test.describe('at 1280 px', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('the pattern graph fits without horizontal scroll (NFR-003)', async ({ page }) => {
    await page.goto('#/patterns');
    await expect(page.getByRole('group', { name: /^Карта паттернов/ })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBe(0);
  });
});
```

**Step 2: Поставить браузеры и запустить**

Run: `cd site && npx playwright install chromium firefox webkit`
Expected: PASS (при первом запуске скачивает браузеры)

Run: `npm run e2e -w site`
Expected: PASS
```text
15 passed (21.2s)
```

**Step 3: Commit**

```bash
git add site/playwright.config.ts site/e2e/smoke.spec.ts
git commit -m "test(e2e): smoke flows on three engines"
```

### Task 30: Lighthouse CI (NFR-001, NFR-005)

**Files:**
- Create: `site/lighthouserc.cjs`

Desktop-пресет на четырёх страницах: Performance ≥ 0.9, Accessibility ≥ 0.95. В CI используется Chrome раннера. Локально, если Chrome не установлен, укажите Chromium из Playwright через `CHROME_PATH`, как в команде ниже.

**Step 1: Создать конфиг**

`site/lighthouserc.cjs`

```js
// NFR-001/NFR-005: desktop Lighthouse gates on the built site, served exactly as Pages will serve it.
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1];
const base = `http://localhost:4174${repo ? `/${repo}/` : '/'}`;

module.exports = {
  ci: {
    collect: {
      startServerCommand: 'npm run preview -- --port 4174 --strictPort',
      startServerReadyPattern: 'Local',
      url: [base, `${base}#/problems`, `${base}#/problems/w01-01`, `${base}#/patterns`],
      numberOfRuns: 1,
      settings: { preset: 'desktop' },
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.9 }],
        'categories:accessibility': ['error', { minScore: 0.95 }],
      },
    },
    upload: { target: 'filesystem', outputDir: '.lighthouseci' },
  },
};
```

**Step 2: Запустить на собранном сайте**

Run: `cd site && CHROME_PATH="$(node -p "require('playwright-core').chromium.executablePath()")" npm run lhci`
Expected: PASS — ни одного провала assertions
```text
All results processed!
```

**Step 3: Commit**

```bash
git add site/lighthouserc.cjs
git commit -m "ci(site): Lighthouse desktop gates"
```

### Task 31: CI/деплой и README

**Files:**
- Create: `.github/workflows/deploy.yml`
- Modify: `README.md`

Один job с гейтами в порядке ADR-009. Деплой только из `main`; на pull request гейты идут, деплоя нет. При падении отчёты Playwright и Lighthouse загружаются как артефакт.

**Step 1: Создать workflow**

`.github/workflows/deploy.yml`

```yaml
# ADR-009: every gate runs before Pages gets a new version; PRs run the gates without deploying.
name: Check and deploy

on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: pages-${{ github.ref }}
  cancel-in-progress: true

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - name: Content tools self-test
        run: npm run test:lib -w tools
      - name: Content verify (cards, tests, perf)
        run: npm run verify -w tools
      - run: npm run lint -w site
      - run: npm run typecheck -w site
      - run: npm test -w site
      - run: npm run build -w site
      - run: npm run check:bundle -w site
      - name: Install Playwright browsers
        run: npx playwright install --with-deps chromium firefox webkit
        working-directory: site
      - run: npm run e2e -w site
      - name: Lighthouse (desktop, uses the runner's preinstalled Chrome)
        run: npm run lhci -w site
      - uses: actions/upload-artifact@v7
        if: failure()
        with:
          name: reports
          path: |
            site/playwright-report
            site/.lighthouseci
          retention-days: 7
      - uses: actions/upload-pages-artifact@v5
        if: github.event_name != 'pull_request' && github.ref == 'refs/heads/main'
        with:
          path: site/dist

  deploy:
    needs: check
    if: github.event_name != 'pull_request' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    permissions:
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v5
```

**Step 2: Переписать README**

`README.md` — заменить файл целиком

````markdown
# Google L5 prep

Контент для подготовки к алгоритмическим интервью Google L5 и статический сайт для его просмотра (GitHub Pages).

```
content/
  schema.ts            # TypeScript-контракт: frontmatter, tests.json, roadmap.json
  roadmap.json         # недели, дни, порядок, паттерны, КТ, пул; правки аудита помечены полем audit
  lib/                 # heap.js, structures.js, serialize.js — общие модули решений
  problems/<id>-<slug>/{problem.md, starter.js, solution.js, tests.json}
  theory/<pattern-id>.md
  booklets/Wxx.md      # генерируются из карточек
tools/                 # runner, testgen, verify, build-roadmap, build-booklets, test-lib
site/
  build/               # Vite-плагин: компилирует content/ в индекс и HTML при сборке
  src/                 # app → features → ui; domain (чистые функции), progress (localStorage), content
  e2e/                 # Playwright
specs/, tasks/         # архитектура и задачи
```

## Требования

Node 24 (`.nvmrc`). `npm install` в корне ставит зависимости `tools` и `site` (npm workspaces).

## Сайт

```
npm run dev                     # http://localhost:5173, правки content/ перезагружают страницу
npm run check                   # то же, что CI до e2e: самотесты, verify, lint, typecheck, тесты, сборка, бюджет
npm run e2e -w site             # Playwright; один раз: cd site && npx playwright install
npm run lhci -w site            # Lighthouse после сборки; без Chrome задайте CHROME_PATH
```

Деплой — push в `main`: GitHub Actions прогоняет гейты и публикует `site/dist` на Pages. В настройках репозитория: Settings → Pages → Source: **GitHub Actions**.

Прогресс хранится в localStorage браузера. Чтобы перенести его в другой браузер, экспортируйте и импортируйте JSON в «Настройках».

## Контент

```
npm run test:lib -w tools       # самотесты lib/ и runner
npm run build:roadmap -w tools  # собрать и проверить roadmap.json
npm run verify -w tools         # линтер карточек + тесты + перф-проверка (node tools/verify.mjs [--fix-verified] [id-prefix])
npm run build:booklets -w tools # сборники (node tools/build-booklets.mjs [W0 W1 ...])
```

Сайт падает при сборке, если карточка расходится с `roadmap.json` или ссылается на несуществующую задачу либо конспект.

Для будущего редактора кода: стартовые файлы пишутся без импортов. Раннер должен положить `ListNode`, `TreeNode`, `GraphNode` (и при желании `MinHeap`) в глобальную область воркера до `import()` кода пользователя. Кнопка Run запускает кейсы с `example: true`, Submit — все. Перф-кейс помечен `perf: true` и имеет `timeLimitMs`; синхронный цикл изнутри не прервать, поэтому воркер снаружи завершаем по таймауту.
````

**Step 3: Финальная проверка всех гейтов**

Run: `npm run check`
Expected: PASS
```text
24/24 items clean
Tests  159 passed (159)
initial JS: 117.6 KB gzip (budget 200 KB)
```

**Step 4: Commit**

```bash
git add .github/workflows/deploy.yml README.md
git commit -m "ci: check and deploy to GitHub Pages"
```

**Step 5: Убедиться, что всё закоммичено**

Run: `git status --short`
Expected: PASS

**Публикация (вручную, после одобрения):** создайте репозиторий на GitHub; в Settings → Pages выберите Source: **GitHub Actions**; затем `git remote add origin <url>` и `git push -u origin main`. Первый прогон workflow займёт несколько минут: браузеры Playwright и Lighthouse. Сайт появится по адресу `https://<owner>.github.io/<repo>/`. Base path берётся из `GITHUB_REPOSITORY`, менять в коде ничего не нужно.

## Критерии готовности

- [ ] `npm run check` зелёный; `npm run e2e -w site` — 15 passed; Lighthouse без провалов.
- [ ] В браузере: Сегодня, Роадмап, Неделя, Задачи (фильтры в URL), Карточка (подсказки, решение, попытки, j/k/h/s/t), Паттерны, КТ, Настройки (экспорт → сброс → импорт).
- [ ] На 1024 px всё цело, ниже — горизонтальная прокрутка; на 1280 px граф без прокрутки.
- [ ] Workflow на `main` прошёл, сайт открывается на Pages, прямая ссылка `#/problems/w02-04` работает.
