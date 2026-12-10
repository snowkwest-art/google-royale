# Режим решения: редактор, Run / Submit, свои тесты — план реализации

**Task:** TASK-005

> **For Claude:** Use `using-git-worktrees` to create isolated workspace, then implement with `coder` skill.

**Goal:** добавить на сайт отдельный режим решения `#/problems/:id/solve` (условие | редактор CodeMirror 6 без подсказок + панель тестов), где код пользователя запускается в Web Worker на `tests.json` карточки и на своих кейсах, не трогая журнал попыток и не смешивая стартовый код с кодом пользователя.

**Architecture:** страница `features/problem/solve/` грузится ленивым маршрутом; раннер — тот же `tools/runner.js`, что в `verify`, с новым покейсовым `runCase()`; ядро прогона `execute.ts` чистое (без Worker API), `worker.ts` и сторож `client.ts` — тонкие обёртки. Код пользователя лежит в отдельном ключе `gprep.code` рядом с `starterHash`, весь доступ к `localStorage` идёт через новый `progress/storage.ts`. Submit ничего не пишет в `ProgressV1` (D1), только показывает последний результат рядом с кнопками исхода.

**Tech Stack:** Node 24, Vite 8 (module worker, `build.manifest`), React 19, TypeScript 6, React Router 8 (hash), CodeMirror 6 (`@codemirror/state`, `view`, `commands`, `language`, `lang-javascript`, `search`, `autocomplete` только ради `closeBrackets`, `@lezer/highlight`), Vitest + Testing Library, Playwright (Chromium, Firefox, WebKit), Lighthouse CI.

**Источники:** [specs/architect-architecture.md](../../specs/architect-architecture.md) §14 (ADR-010–012; при расхождении с дизайном верен §14), [brainstorming-design.md](brainstorming-design.md) (решения владельца D1–D5), `README.md`.

---

## Что нужно знать до начала

### Решения владельца, которые нельзя нарушать

| | Правило | Где проверяется |
|---|---|---|
| D1 | Submit не пишет попытку и не ставит статус. Результат хранится в `gprep.code.lastSubmit` и только показывается | Task 6, 16, 17 |
| D2 | Submit гоняет только кейсы карточки, свои кейсы только в Run | Task 9 |
| D3 | Режим решения только у карточек с `tests.json` (`hasTests` в индексе) | Task 3, 13, 17 |
| D4 | В редакторе нет автодополнения, линта, тултипов; нет `basicSetup` | Task 11, 19, 20 |
| D5 | `starter.js` и код пользователя не смешиваются; в экспорт идёт только код пользователя | Task 6, 7, 16 |

### Находки в коде, которые влияют на план (подробнее в конце, в разделе «Для владельца»)

1. **В рабочей копии лежат решения в `starter.js`.** У `content/problems/w00-01-best-single-flip/starter.js` и `w00-02-repeated-badge-scan/starter.js` незакоммиченные правки: владелец написал туда рабочие решения. Тест паритета (Task 9) требует, чтобы стартовый код карточки **не проходил** тесты. До Task 9 нужно решить судьбу этих правок (шаг 0 в Task 9).
2. **Не коммитить чужие правки.** В `git status` есть изменённые `specs/MANIFEST.md`, `specs/architect-architecture.md`, `tasks/.task-counter` и эти два `starter.js`. Везде ниже `git add` идёт по явным путям, никогда `git add -A` и `git add .`.
3. **`closeBrackets` живёт в `@codemirror/autocomplete`.** Пакет нужен только ради него. Проверено замером: даже без него `javascript()` тянет `baseTheme` автодополнения (строка `cm-tooltip-autocomplete` есть в бандле), поэтому проверка «модуля нет в бандле» по этой строке невозможна. Рабочий маркер самого расширения — `aria-autocomplete` (с `autocompletion()` он есть, без него нет). Так и проверяем (Task 19).
4. **CodeMirror весит около 148 KB gzip** (замер восьми пакетов без нашего кода). Режим решения целиком: 160.8 KB из бюджета 180 KB (замер на копии репозитория с применённым планом), запас около 19 KB. Если Task 19 покажет перерасход, остановиться и спросить владельца (убрать `search`, поднять бюджет).
5. **`features/A → features/B`.** Новая зона ESLint (§14) сразу ловит два существующих импорта: `patterns/PatternsPage.tsx` и `today/TodayPage.tsx` берут `../roadmap/routeModel`. В Task 18 файл вносится в исключение зоны; перенос модуля — решение владельца.
6. **Таблица «Specifications» в `specs/MANIFEST.md` испорчена** (строка `frontend-design-spec.md` затёрта текстом ADR-010–012, строка TASK-002 потеряла ссылку). Чинится в Task 21.

### Как устроен код, с которым работаем

- **Раннер.** `tools/runner.js` и `tools/testgen.js` — чистые ES-модули без Node API. `runTests(mod, tests, { only })` собирает отчёт целиком. Нам нужен покейсовый `runCase`. Реализация `runTests` после рефакторинга вызывает `runCase` в цикле, поведение не меняется.
- **Тесты карточки.** `content/{problems,ladder}/<id>-<slug>/tests.json`, типы `TestsFile` в `content/schema.ts`. Есть у 33 карточек (17 плана и 16 ступеней). У каждой из них есть `starter.js` и `solution.js` (проверено).
- **Контракт старого README для редактора:** стартовые файлы без импортов, `ListNode`, `TreeNode`, `GraphNode`, `MinHeap` кладутся в глобальную область воркера до `import()` кода. `solution.js` у `w03-02` импортирует `../../lib/structures.js`, поэтому перед использованием как эталона импорты вырезаются (`stripImports`).
- **Слои** (ESLint, `site/eslint.config.js`): `app → features → ui`, `features → progress / content / domain`, `domain` чистый, `ui` получает данные через props, `localStorage` только в одном файле. После Task 4 этот файл — `progress/storage.ts`.
- **Хоткеи.** `useHotkey` молчит при фокусе в `contenteditable` и при Ctrl/Meta/Alt, поэтому `j k h s e` не срабатывают при наборе кода, а Run и Submit обрабатываются своим слушателем (Task 15).
- **Тесты сайта.** Два проекта Vitest: `build` (Node, `build/**/*.test.ts`) и `app` (jsdom, `src/**/*.test.{ts,tsx}`, `src/test/setup.ts`). `setup.ts` после каждого теста сбрасывает хранилища и `localStorage`. Тест, которому нужен Node API (`fs`, `Buffer`, `data:`-импорт), называется `*.node.test.ts` и идёт в третий проект `node` (его добавляет Task 7): `setup.ts` рассчитан на jsdom и в Node-окружении падает.
- **Playwright** в `site/playwright.config.ts` уже содержит три проекта: `chromium`, `firefox`, `webkit`. Добавлять не нужно. `webServer` собирает сайт и поднимает `vite preview` на порту 4173 с `reuseExistingServer: !CI`: **перед запуском e2e убейте старый сервер на 4173** (`lsof -ti :4173 | xargs kill`), иначе тест пойдёт на устаревшую сборку.
- **Что проверено при написании плана.** Код новых файлов и правки существующих применены к копии репозитория: `tsc`, `eslint` (с зонами из Task 18), все три проекта Vitest (445 тестов, включая все прежние без правок), `vite build` и `check-bundle` (initial 132.4 KB, режим решения 160.8 KB) прошли. Паритет с `verify` дал 33 из 33 для эталонов. Это нашло и исправило в плане несколько ошибок (расширение `.tsx`, `userEvent.type` на JSON, золотой файл через JSON, проект `node`). **Не проверено:** e2e в Playwright (Task 1, 20; в среде, где писался план, не скачались Firefox и WebKit), Lighthouse, внешний вид (CSS).

### Команды

| Что | Команда | Ожидаемо |
|---|---|---|
| Самотесты `tools` | `npm run test:lib -w tools` | `N lib tests passed` |
| Линтер карточек, эталоны, перф | `npm run verify -w tools` | без `issues` |
| Один тест сайта | `npm test -w site -- src/domain/starterHash.test.ts` | PASS |
| Тесты сборки | `npm test -w site -- build/content-core.test.ts` | PASS |
| Все тесты сайта | `npm test -w site` | всё зелёное |
| ESLint, типы | `npm run lint -w site`, `npm run typecheck -w site` | без ошибок |
| Сборка и бюджет | `npm run build -w site && npm run check:bundle -w site` | `initial JS: … KB gzip (budget 200 KB)` и бюджет режима решения |
| e2e (один файл) | `npm run e2e -w site -- solve` | `N passed` по три проекта |
| Браузеры Playwright (один раз) | `cd site && npx playwright install chromium firefox webkit` | |
| Полная проверка до e2e | `npm run check` | всё зелёное |

### Порядок и коммиты

Каждая задача заканчивается коммитом. Сообщения в стиле репозитория (`feat(scope): …`, `test: …`, `fix(...)`) с суффиксом `(TASK-005)`. В сообщениях ничего про инструменты разработки.

---

## Task 1: Spike: `import(blob:)` в модульном воркере под CSP страницы

Главный технический риск (§14): meta-CSP `script-src 'self'` может запретить воркеру, загруженному из файла сборки, импортировать код пользователя по `blob:` URL. Проверяем **до любого UI**, в трёх движках, на `vite preview` с настоящим `index.html`. Спайк — временный код: удаляется в Task 20, когда полный e2e покрывает то же самое.

**Files:**
- Create: `site/src/features/problem/solve/runner/spike-worker.ts`
- Create: `site/src/features/problem/solve/runner/SpikePage.tsx`
- Modify: `site/src/app/router.tsx` (временный маршрут `__csp-spike`)
- Modify: `site/vite.config.ts` (`worker.format: 'es'`)
- Create: `site/e2e/csp-worker.spec.ts`

**Step 1: Воркер спайка**

`site/src/features/problem/solve/runner/spike-worker.ts`:

```ts
// TEMPORARY (TASK-005 spike, removed in Task 20): can a module worker import() a blob: URL under the page CSP?
const ctx = self as unknown as { onmessage: ((e: MessageEvent<string>) => void) | null; postMessage(m: string): void };

ctx.onmessage = async (e) => {
  const url = URL.createObjectURL(new Blob([e.data], { type: 'text/javascript' }));
  try {
    const mod = await import(/* @vite-ignore */ url);
    ctx.postMessage(`ok:${mod.answer()}`);
  } catch (err) {
    ctx.postMessage(`err:${String(err)}`);
  } finally {
    URL.revokeObjectURL(url);
  }
};
```

**Step 2: Страница спайка**

`site/src/features/problem/solve/runner/SpikePage.tsx`:

```tsx
// TEMPORARY (TASK-005 spike, removed in Task 20).
import { useState } from 'react';

export default function SpikePage() {
  const [out, setOut] = useState('');

  async function probe() {
    const lines: string[] = [];
    // Control: the page policy is really active in this engine, so eval is blocked.
    try {
      new Function('return 1')();
      lines.push('eval:allowed');
    } catch {
      lines.push('eval:blocked');
    }
    const worker = new Worker(new URL('./spike-worker.ts', import.meta.url), { type: 'module' });
    lines.push(
      await new Promise<string>((resolve) => {
        worker.onmessage = (e: MessageEvent<string>) => resolve(e.data);
        worker.onerror = (e) => resolve(`worker-error:${e.message}`);
        worker.postMessage('export const answer = () => 42;');
      }),
    );
    worker.terminate();
    setOut(lines.join(' '));
  }

  return (
    <section className="page">
      <h1 className="t-h1">CSP spike</h1>
      <button type="button" className="btn" onClick={() => void probe()}>Probe</button>
      <output aria-label="spike-result">{out}</output>
    </section>
  );
}
```

**Step 3: Временный маршрут и формат воркера**

В `site/src/app/router.tsx` в список `children` перед `{ path: '*', ... }` добавить:

```tsx
          { path: '__csp-spike', lazy: page(() => import('../features/problem/solve/runner/SpikePage')) }, // TEMPORARY, Task 20
```

В `site/vite.config.ts` внутри возвращаемого объекта добавить `worker`, рядом с `build`:

```ts
    // Module workers: the worker bundle may contain import() of a runtime blob: URL, which IIFE output cannot hold.
    worker: { format: 'es' as const },
```

**Step 4: Падающий e2e**

`site/e2e/csp-worker.spec.ts`:

```ts
import { expect, test } from '@playwright/test';

// TASK-005 spike: the worker file comes from 'self', the user's code arrives as a blob: module.
// The page CSP is a <meta> tag in index.html, so vite preview serves exactly what GitHub Pages serves.
test('a module worker imports user code from a blob: URL under the page CSP', async ({ page }) => {
  const cspMessages: string[] = [];
  page.on('console', (msg) => {
    if (/content[ -]security[ -]policy/i.test(msg.text())) cspMessages.push(msg.text());
  });
  await page.goto('#/__csp-spike');
  await page.getByRole('button', { name: 'Probe' }).click();
  // eval:blocked proves the policy is enforced here; ok:42 proves the worker still imported the blob module.
  await expect(page.getByLabel('spike-result')).toHaveText('eval:blocked ok:42');
  // Chromium and WebKit may report the blocked eval; nothing else (a blocked blob: would also be reported here).
  expect(cspMessages.filter((m) => !/eval/i.test(m))).toEqual([]);
});
```

**Step 5: Запустить и посмотреть результат**

Run:
```bash
cd /Users/vladyslavgorchakov/PrivateProjects/google-royale/site && npx playwright install chromium firefox webkit
lsof -ti :4173 | xargs kill 2>/dev/null; cd .. && npm run e2e -w site -- csp-worker
```
Expected (ветка A): `3 passed` (chromium, firefox, webkit).

**Step 6: Ветка B — если хотя бы один движок упал**

Упал с `err:` или `worker-error:` или с сообщением CSP про `blob:` — значит движок применил политику документа к воркеру.

1. Зафиксировать, какие движки и какое сообщение.
2. В `site/index.html` добавить `blob:` в `script-src`: `script-src 'self' blob:`. Перезапустить шаг 5.
3. **Остановиться и спросить владельца.** Это ослабление CSP (ADR-008), его принимает владелец, а не исполнитель. Остальные задачи плана не зависят от выбранной ветки, но решение нужно до мержа. Дополнительно спросить про альтернативу: исполнение через `data:`-модуль плюс `worker-src 'self'` (одна строка в `worker.ts` и `index.html`).
4. Не продолжать Task 2+ без ответа, если упали два и более движка.

**Step 7: Commit (ветка A)**

```bash
git add site/src/features/problem/solve/runner/spike-worker.ts site/src/features/problem/solve/runner/SpikePage.tsx site/src/app/router.tsx site/vite.config.ts site/e2e/csp-worker.spec.ts
git commit -m "test(e2e): module worker imports a blob: URL under the page CSP, three engines (TASK-005)"
```

---

## Task 2: `tools/runner.js`: `runCase()` и `evaluateCase()`, типы

Чистый рефакторинг: ничего не меняется в поведении `runTests`. Доказательство — «золотой» файл отчётов, снятый **до** рефакторинга.

**Files:**
- Create: `tools/fixtures/runner-golden.json` (генерируется шагом 2)
- Modify: `tools/test-lib.mjs`
- Modify: `tools/runner.js:130-187`
- Create: `tools/runner.d.ts`
- Create: `tools/testgen.d.ts`

**Step 1: Золотой тест (пока без `runCase`)**

В `tools/test-lib.mjs` изменить импорты в начале файла:

```js
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
```

и в конец файла, перед строкой `console.log(`\n${n} lib tests passed`);`, добавить:

```js
// ---------- runTests is unchanged by the runCase refactor (TASK-005) ----------
// Reports of the reference solution and of a stub that always answers null, for every card with tests.json,
// recorded before the refactor. `ms` is dropped; error texts are cut at the first colon so that the
// wording of engine errors cannot make the file machine-dependent. Regenerate: UPDATE_GOLDEN=1 node test-lib.mjs
const GOLDEN = path.join(path.dirname(new URL(import.meta.url).pathname), 'fixtures', 'runner-golden.json');
const CONTENT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'content');

const trimReport = (report) => ({
  passed: report.passed,
  total: report.total,
  cases: report.cases.map(({ ms, error, ...rest }) => ({ ...rest, error: error?.split(':')[0] })),
});

async function goldenReports() {
  const out = {};
  for (const folder of ['problems', 'ladder']) {
    for (const dir of readdirSync(path.join(CONTENT, folder)).sort()) {
      const base = path.join(CONTENT, folder, dir);
      if (!existsSync(path.join(base, 'tests.json'))) continue;
      const tests = JSON.parse(readFileSync(path.join(base, 'tests.json'), 'utf8'));
      const solution = await import(pathToFileURL(path.join(base, 'solution.js')).href);
      const name = tests.class ?? tests.function;
      const stub = tests.class ? { [name]: class {} } : { [name]: () => null };
      out[dir] = { solution: trimReport(runTests(solution, tests)), stub: trimReport(runTests(stub, tests)) };
    }
  }
  return out;
}

if (process.env.UPDATE_GOLDEN) {
  writeFileSync(GOLDEN, `${JSON.stringify(await goldenReports(), null, 1)}\n`);
  console.log('golden reports written');
} else {
  // Through JSON, like the file: `error: undefined` must equal an absent key.
  const actual = JSON.parse(JSON.stringify(await goldenReports()));
  const expected = JSON.parse(readFileSync(GOLDEN, 'utf8'));
  assert.deepEqual(actual, expected);
  n++;
  console.log(`✓ runTests reports match the golden file (${Object.keys(actual).length} cards)`);
}
```

Верхний уровень `await` в `.mjs` разрешён (Node 24).

**Step 2: Снять золото со старого раннера**

Run:
```bash
mkdir -p tools/fixtures && UPDATE_GOLDEN=1 node tools/test-lib.mjs | grep golden
```
Expected: строка `golden reports written`; файл `tools/fixtures/runner-golden.json` создан (33 записи, около 1000 строк). Затем:

Run: `npm run test:lib -w tools`
Expected: строка `✓ runTests reports match the golden file (33 cards)` и итог `14 lib tests passed` (13 прежних плюс золотой).

**Step 3: Тест на новый API (падает)**

В `tools/test-lib.mjs` изменить импорт: `import { compareValues, runTests } from './runner.js';` → `import { compareValues, evaluateCase, runCase, runTests, selectCases } from './runner.js';` и перед блоком «runTests is unchanged» добавить:

```js
test('runCase and evaluateCase work one case at a time', () => {
  const mod = { double: (x) => x * 2 };
  const tests = { function: 'double', compare: 'exact', cases: [
    { name: 'ok', example: true, args: [2], expected: 4 },
    { name: 'wrong', args: [2], expected: 5 },
    { name: 'slow', args: [1], expected: 2, timeLimitMs: -1 },
  ] };
  assert.deepEqual(evaluateCase(mod, tests, tests.cases[0]).got, 4);
  assert.equal(runCase(mod, tests, tests.cases[0]).ok, true);
  const wrong = runCase(mod, tests, tests.cases[1]);
  assert.equal(wrong.ok, false);
  assert.deepEqual([wrong.error, wrong.got, wrong.expected], ['Wrong answer', 4, 5]);
  assert.equal(runCase(mod, tests, tests.cases[2]).ok, false); // never throws, reports the time limit
  assert.match(runCase({}, tests, tests.cases[0]).error, /Function double is not exported/);
  assert.deepEqual(selectCases(tests.cases, 'examples').map((c) => c.name), ['ok']);
  // runTests is the same loop over runCase
  const report = runTests(mod, tests);
  assert.deepEqual(report.cases.map((c) => c.name), ['ok', 'wrong', 'slow']);
});
```

Run: `npm run test:lib -w tools`
Expected: FAIL, `SyntaxError: The requested module './runner.js' does not provide an export named 'evaluateCase'`.

**Step 4: Рефакторинг `tools/runner.js`**

Заменить блок от `function selectCases` до конца файла (строки 130–187) на:

```js
export function selectCases(cases, only) {
  if (only === 'perf') return cases.filter((c) => c.perf);
  if (only === 'examples') return cases.filter((c) => c.example);
  return cases;
}

function runFunctionCase(mod, tests, testCase) {
  const fn = mod[tests.function];
  if (typeof fn !== 'function') throw new Error(`Function ${tests.function} is not exported`);
  const io = tests.io ?? {};
  const args = decodeArgs(structuredClone(resolve(testCase.args)), io.args, testCase.limits);
  const t0 = now();
  const result = fn(...args);
  const ms = now() - t0;
  return { got: encodeResult(result, io.result, args, io.args), ms };
}

function runClassCase(mod, tests, testCase) {
  const Cls = mod[tests.class];
  if (typeof Cls !== 'function') throw new Error(`Class ${tests.class} is not exported`);
  const ops = resolve(testCase.ops);
  const allArgs = structuredClone(resolve(testCase.args));
  const out = [];
  let instance = null;
  const t0 = now();
  ops.forEach((op, i) => {
    if (i === 0) {
      instance = new Cls(...allArgs[0]);
      out.push(null);
    } else {
      const value = instance[op](...allArgs[i]);
      out.push(value === undefined ? null : value);
    }
  });
  return { got: out, ms: now() - t0 };
}

/** Run one case and return the encoded answer { got, ms }, without comparing. Throws on a runtime error. */
export function evaluateCase(mod, tests, testCase) {
  return tests.class ? runClassCase(mod, tests, testCase) : runFunctionCase(mod, tests, testCase);
}

/** Run one case against `expected` / `expectedAnyOf`. Never throws: an exception becomes entry.error. */
export function runCase(mod, tests, testCase) {
  const mode = testCase.compare ?? tests.compare ?? 'exact';
  const entry = { name: testCase.name, perf: Boolean(testCase.perf), ok: false, ms: 0 };
  try {
    const { got, ms } = evaluateCase(mod, tests, testCase);
    entry.ms = Math.round(ms * 100) / 100;
    const limit = testCase.timeLimitMs;
    if (!matches(got, testCase, mode)) {
      entry.error = 'Wrong answer';
      if (!testCase.perf) {
        entry.got = got;
        entry.expected = testCase.expectedAnyOf ?? testCase.expected;
      }
    } else if (limit && ms > limit) {
      entry.error = `Time limit exceeded: ${entry.ms} ms > ${limit} ms`;
    } else {
      entry.ok = true;
    }
  } catch (err) {
    entry.error = `${err?.name ?? 'Error'}: ${err?.message ?? err}`;
  }
  return entry;
}

export function runTests(mod, tests, { only = 'all' } = {}) {
  const cases = selectCases(tests.cases, only);
  const report = { passed: 0, total: cases.length, cases: [] };
  for (const testCase of cases) {
    const entry = runCase(mod, tests, testCase);
    if (entry.ok) report.passed++;
    report.cases.push(entry);
  }
  return report;
}
```

Также обновить комментарий в шапке файла: после строки `//   // -> { passed, total, cases: [...] }` добавить строку `//   const entry = runCase(userModule, testsJson, testsJson.cases[0]);  // one case at a time (the site watches each one)`.

**Step 5: Типы для сайта**

`tools/runner.d.ts`:

```ts
import type { CompareMode, TestsFile } from '../content/schema';

/** A case of tests.json, function or class flavour. */
export interface TestCase {
  name: string;
  example?: boolean;
  perf?: boolean;
  timeLimitMs?: number;
  compare?: CompareMode;
  limits?: { reads?: number; calls?: number };
  args: unknown[];
  ops?: string[];
  expected?: unknown;
  expectedAnyOf?: unknown[];
}

export interface CaseResult {
  name: string;
  perf: boolean;
  ok: boolean;
  ms: number;
  error?: string;
  got?: unknown;
  expected?: unknown;
}

export interface Report { passed: number; total: number; cases: CaseResult[] }
export type CaseFilter = 'all' | 'examples' | 'perf';

export function compareValues(got: unknown, expected: unknown, mode?: CompareMode): boolean;
export function selectCases<T extends TestCase>(cases: T[], only: CaseFilter): T[];
/** The encoded answer of one case, without comparing. Throws on a runtime error. */
export function evaluateCase(mod: Record<string, unknown>, tests: TestsFile, testCase: TestCase): { got: unknown; ms: number };
/** One case against its expected value. Never throws. */
export function runCase(mod: Record<string, unknown>, tests: TestsFile, testCase: TestCase): CaseResult;
export function runTests(mod: Record<string, unknown>, tests: TestsFile, options?: { only?: CaseFilter }): Report;
```

`tools/testgen.d.ts`:

```ts
/** Replace every { $gen } object with generated data. */
export function resolve(value: unknown): unknown;
export const generatorNames: string[];
```

**Step 6: Проверить**

Run: `npm run test:lib -w tools`
Expected: оба теста зелёные: `✓ runCase and evaluateCase work one case at a time` и `✓ runTests reports match the golden file (33 cards)`; итог `15 lib tests passed`. Не пересоздавайте `tools/fixtures/runner-golden.json` после рефакторинга: он должен остаться таким, каким снят со старого раннера, иначе тест ничего не доказывает.

Run: `npm run verify -w tools`
Expected: без `issues` (обе правки владельца в `starter.js` `verify` не ломают: он проверяет только, что функция экспортирована).

**Step 7: Commit**

```bash
git add tools/runner.js tools/runner.d.ts tools/testgen.d.ts tools/test-lib.mjs tools/fixtures/runner-golden.json
git commit -m "refactor(tools): runCase and evaluateCase extracted from runTests, golden reports (TASK-005)"
```

---

## Task 3: `hasTests` в индексе и правило сборки

Сборка падает, если у карточки есть `tests.json`, но нет `starter.js` или `solution.js`. Признак `hasTests` попадает в индекс, чтобы кнопку «Решать здесь» показать без загрузки чанка тестов (ADR-011).

**Files:**
- Modify: `site/src/content/types.ts:42-59` (поле `hasTests`, реэкспорт `TestsFile`)
- Modify: `site/build/content-core.ts:185-212` (`buildIndex`)
- Modify: `site/build/content-plugin.ts:30-50`
- Modify: `site/src/domain/fixtures.ts:9`
- Test: `site/build/content-core.test.ts`, `site/build/content-plugin.test.ts`

**Step 1: Падающие тесты**

В `site/build/content-plugin.test.ts`:

1. Тест `compiles a card whose starter.js is missing` (строки 57–61) ломается правилом, потому что у `w01-01` есть `tests.json`. Заменить его целиком:

```ts
  it('compiles a card without starter.js and tests.json', () => {
    const dir = fixture((d) => {
      rmSync(path.join(d, 'problems/w01-01-pair-with-target-sum/starter.js'));
      rmSync(path.join(d, 'problems/w01-01-pair-with-target-sum/tests.json'));
    });
    const card = [...compileAll(dir).cards.values()].find((c) => c.frontmatter.id === 'w01-01')!;
    expect(card.starter).toBeNull();
  });

  it.each(['starter.js', 'solution.js'])('fails when a card has tests.json but no %s', (file) => {
    const dir = fixture((d) => rmSync(path.join(d, 'problems/w01-01-pair-with-target-sum', file)));
    expect(() => compileAll(dir)).toThrow(/w01-01-pair-with-target-sum: tests\.json requires starter\.js and solution\.js/);
  });

  it('fails when tests.json disagrees with the frontmatter', () => {
    const dir = fixture((d) =>
      editFile(d, 'problems/w01-01-pair-with-target-sum/tests.json', (t) => t.replace('"function": "pairWithTargetSum"', '"function": "other"')),
    );
    expect(() => compileAll(dir)).toThrow(/w01-01: tests\.json function is "other", card says "pairWithTargetSum"/);
  });
```

2. В блоке `describe('compileAll on the real content'` добавить тест. Импорт `existsSync, readdirSync` из `node:fs` в верх файла (`import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';`):

```ts
  it('marks hasTests exactly for the cards that ship tests.json', () => {
    const withTests = ['problems', 'ladder'].flatMap((folder) =>
      readdirSync(path.join(CONTENT, folder)).filter((d) => existsSync(path.join(CONTENT, folder, d, 'tests.json'))),
    );
    expect(index.problems.filter((p) => p.hasTests)).toHaveLength(withTests.length);
    expect(withTests.length).toBeGreaterThanOrEqual(33);
    expect(index.problems.find((p) => p.id === 'w01-01')?.hasTests).toBe(true);
    expect(index.problems.find((p) => p.id === 'w05-01')?.hasTests).toBe(false); // no card at all
  });
```

В `site/build/content-core.test.ts` в тесте на `buildIndex` (около строки 172) расширить проверку и добавить `hasTests` в литерал на строке ~159. Найти строку `expect(item).toMatchObject({ title: 'Pair With Target Sum', hasCard: true, week: 'W1', phase: 1, format: 'solo' });` и сделать:

```ts
    expect(item).toMatchObject({ title: 'Pair With Target Sum', hasCard: true, hasTests: false, week: 'W1', phase: 1, format: 'solo' });
```

(`buildIndex` без третьего аргумента не знает о тестах, поэтому `false`.) Добавить рядом тест:

```ts
  it('sets hasTests from the ids passed in', () => {
    const [plan] = buildIndex(roadmap, cards, new Set(['w01-01'])).filter((p) => p.id === 'w01-01');
    expect(plan.hasTests).toBe(true);
  });
```

(Здесь `roadmap` и `cards` — те же переменные, что используются в соседнем тесте `takes the title from the card`; повторите их объявление из него.)

**Step 2: Убедиться, что падают**

Run: `npm test -w site -- build/content-core.test.ts build/content-plugin.test.ts`
Expected: FAIL (нет свойства `hasTests`, нет правила).

**Step 3: Реализация**

`site/src/content/types.ts`: в блок реэкспорта из `'../../../content/schema'` (второй `export type { ... }`) добавить `TestsFile, CompareMode`. В `ProblemIndexItem` после `hasCard: boolean;` добавить:

```ts
  hasTests: boolean;             // tests.json (with starter.js and solution.js) exists: the card has a solve mode
```

`site/build/content-core.ts`: в сигнатуре `buildIndex` добавить третий параметр и использовать его во всех трёх местах:

```ts
export function buildIndex(
  roadmap: SiteRoadmap,
  cards: Map<string, CardFrontmatter>,
  withTests: ReadonlySet<string> = new Set(),
): ProblemIndexItem[] {
```

В трёх литералах после `hasCard: …` дописать:
- plan: `hasCard: cards.has(p.id), hasTests: withTests.has(p.id), ...(p.note ? …`
- pool: `hasCard: cards.has(p.id), hasTests: withTests.has(p.id),`
- ladder: `hasCard: card !== undefined, hasTests: withTests.has(p.id),`

`site/build/content-plugin.ts`: в `compileAll` перед циклом `for (const [folder, kind]` добавить `const withTests = new Set<string>();`. Внутри цикла по `dir`, после вычисления `starter`, но до `try`, добавить чтение признака, а внутри `try` после `cards.set(...)` и `frontmatters.set(...)` — проверки. Итоговый блок цикла:

```ts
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
```

И заменить `const problems = buildIndex(roadmap, frontmatters);` на `const problems = buildIndex(roadmap, frontmatters, withTests);`.

Формулировка ошибки в тесте `w01-01: tests.json function is "other", card says "pairWithTargetSum"` совпадает с форматом `JSON.stringify` выше.

`site/src/domain/fixtures.ts`: в литерале `item()` после `hasCard: false,` дописать `hasTests: false,`.

**Step 4: Тесты и типы**

Run: `npm test -w site -- build/content-core.test.ts build/content-plugin.test.ts`
Expected: PASS.

Run: `npm run typecheck -w site`
Expected: без ошибок. Если `tsc` укажет на другие литералы `ProblemIndexItem` без `hasTests` (известные: `domain/fixtures.ts` исправлен; `build/content-core.test.ts` около строки 159), допишите `hasTests: false`.

Run: `npm test -w site`
Expected: всё зелёное (тесты страниц не зависят от `hasTests`).

**Step 5: Commit**

```bash
git add site/src/content/types.ts site/build/content-core.ts site/build/content-plugin.ts site/build/content-core.test.ts site/build/content-plugin.test.ts site/src/domain/fixtures.ts
git commit -m "feat(build): hasTests in the index; tests.json requires starter.js and solution.js (TASK-005)"
```

---

## Task 4: `progress/storage.ts`: единственный владелец `localStorage` (ADR-012)

Чистый рефакторинг. **Существующие тесты `store.test.tsx` и `settings.test.ts` (кроме импорта) не меняются.**

**Files:**
- Create: `site/src/progress/storage.ts`
- Create: `site/src/progress/storage.test.ts`
- Modify: `site/src/progress/store.ts`
- Modify: `site/src/progress/settings.ts:3`
- Modify: `site/eslint.config.js` (исключение правила)

**Step 1: Падающий тест**

`site/src/progress/storage.test.ts`:

```ts
import { describe, expect, it, vi } from 'vitest';
import { browserStorage, onStorageKey, readCorrupt, readRaw, setAsideCorrupt, tryWrite, type KeyValueStorage } from './storage';

class MemoryStorage implements KeyValueStorage {
  data = new Map<string, string>();
  failWrites = false;
  failReads = false;
  getItem(k: string) {
    if (this.failReads) throw new DOMException('denied', 'SecurityError');
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (this.failWrites) throw new DOMException('quota', 'QuotaExceededError');
    this.data.set(k, v);
  }
  removeItem(k: string) { this.data.delete(k); }
}

describe('readRaw', () => {
  it('tells missing, found and unavailable apart', () => {
    const s = new MemoryStorage();
    expect(readRaw(s, 'k')).toEqual({ kind: 'missing' });
    s.setItem('k', 'v');
    expect(readRaw(s, 'k')).toEqual({ kind: 'found', raw: 'v' });
    expect(readRaw(null, 'k')).toEqual({ kind: 'unavailable' });
    s.failReads = true;
    expect(readRaw(s, 'k')).toEqual({ kind: 'unavailable' });
  });
});

describe('tryWrite', () => {
  it('reports whether the value was saved', () => {
    const s = new MemoryStorage();
    expect(tryWrite(s, 'k', 'v')).toBe(true);
    s.failWrites = true;
    expect(tryWrite(s, 'k', 'w')).toBe(false);
    expect(s.data.get('k')).toBe('v');
  });
});

describe('setAsideCorrupt', () => {
  it('copies broken data to <key>.corrupt-<ts> and returns that key', () => {
    const s = new MemoryStorage();
    const key = setAsideCorrupt(s, 'gprep.x', '{oops', new Date('2027-01-04T09:00:00.000Z'));
    expect(key).toBe('gprep.x.corrupt-1799053200000');
    expect(readCorrupt(s, key)).toBe('{oops');
  });

  it('still returns the key when the copy cannot be written', () => {
    const s = new MemoryStorage();
    s.failWrites = true;
    expect(setAsideCorrupt(s, 'gprep.x', 'raw', new Date(5))).toBe('gprep.x.corrupt-5');
    expect(readCorrupt(s, 'gprep.x.corrupt-5')).toBeNull();
  });
});

describe('browserStorage', () => {
  it('returns a working localStorage in the browser', () => {
    const s = browserStorage();
    expect(s).not.toBeNull();
    s!.setItem('probe-test', '1');
    expect(s!.getItem('probe-test')).toBe('1');
    s!.removeItem('probe-test');
  });
});

describe('onStorageKey', () => {
  it('calls the handler only for its own key', () => {
    const handler = vi.fn();
    onStorageKey('gprep.mine', handler);
    window.dispatchEvent(new StorageEvent('storage', { key: 'gprep.other' }));
    expect(handler).not.toHaveBeenCalled();
    window.dispatchEvent(new StorageEvent('storage', { key: 'gprep.mine' }));
    expect(handler).toHaveBeenCalledTimes(1);
  });
});
```

Run: `npm test -w site -- src/progress/storage.test.ts`
Expected: FAIL (`Failed to resolve import "./storage"`).

**Step 2: `storage.ts`**

`site/src/progress/storage.ts`:

```ts
// The only module that touches localStorage (ADR-004, refined by ADR-012). Stores get a KeyValueStorage from here
// and never see `window.localStorage` themselves.

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** ok; memory = nothing is saved (storage unavailable or full); recovered = stored data was broken and set aside. */
export type Health = 'ok' | 'memory' | 'recovered';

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

export type RawRead = { kind: 'unavailable' } | { kind: 'missing' } | { kind: 'found'; raw: string };

export function readRaw(storage: KeyValueStorage | null, key: string): RawRead {
  if (!storage) return { kind: 'unavailable' };
  try {
    const raw = storage.getItem(key);
    return raw === null ? { kind: 'missing' } : { kind: 'found', raw };
  } catch {
    return { kind: 'unavailable' };
  }
}

/** true = saved; false = the quota is full or the storage refused. */
export function tryWrite(storage: KeyValueStorage, key: string, value: string): boolean {
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** Keep the raw data so the user can download it, then the caller starts clean (NFR-006). Returns the copy's key. */
export function setAsideCorrupt(storage: KeyValueStorage | null, key: string, raw: string, now: Date): string {
  const corruptKey = `${key}.corrupt-${now.getTime()}`;
  if (storage) tryWrite(storage, corruptKey, raw);
  return corruptKey;
}

export function readCorrupt(storage: KeyValueStorage | null, corruptKey: string): string | null {
  const read = readRaw(storage, corruptKey);
  return read.kind === 'found' ? read.raw : null;
}

/** Another tab wrote `key`: call `handler` (the store re-reads; last write wins). */
export function onStorageKey(key: string, handler: () => void): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('storage', (e) => {
    if (e.key === key) handler();
  });
}
```

**Step 3: `store.ts` работает через `storage.ts`**

В `site/src/progress/store.ts`:

1. Заменить заголовок-комментарий и импорты. Первые строки файла становятся:

```ts
// Progress store (ADR-004): getState/subscribe + useSyncExternalStore. Storage access goes through storage.ts (ADR-012).
import { useSyncExternalStore } from 'react';
import type { Format } from '../content/types';
import { todayISO } from '../domain/calendar';
import type { Outcome, Status } from '../domain/types';
import * as actions from './actions';
import { migrate } from './io';
import { emptyProgress, statusOf, type ProblemProgress, type ProgressV1 } from './schema';
import {
  browserStorage, onStorageKey, readCorrupt, readRaw, setAsideCorrupt, tryWrite,
  type Health, type KeyValueStorage,
} from './storage';

export type { Health, KeyValueStorage } from './storage';

export const STORAGE_KEY = 'gprep.progress';
```

2. Удалить из файла интерфейс `KeyValueStorage`, тип `Health` (определения), функцию `browserStorage` и блок `if (typeof window !== 'undefined') { window.addEventListener('storage', …) }`.

3. Заменить тело `load()` и `commit()`:

```ts
  function load(): StoreState {
    const fresh = (health: Health, corruptKey: string | null = null): StoreState =>
      ({ progress: emptyProgress(now()), health, corruptKey });
    const read = readRaw(storage, STORAGE_KEY);
    if (read.kind === 'unavailable') return fresh('memory');
    if (read.kind === 'missing') return fresh('ok');
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(read.raw);
    } catch {
      // broken JSON: handled below like any invalid data
    }
    const progress = migrate(parsed);
    if (progress) return { progress, health: 'ok', corruptKey: null };
    return fresh('recovered', setAsideCorrupt(storage, STORAGE_KEY, read.raw, now()));
  }
```

```ts
  function commit(progress: ProgressV1) {
    let health = state.health;
    if (storage) {
      if (tryWrite(storage, STORAGE_KEY, JSON.stringify(progress))) {
        if (health === 'memory') health = 'ok'; // the quota freed up: everything in memory is saved now
      } else {
        health = 'memory';
      }
    }
    state = { ...state, progress, health };
    emit();
  }
```

и метод `corruptRaw`:

```ts
    corruptRaw(): string | null {
      return state.corruptKey ? readCorrupt(storage, state.corruptKey) : null;
    },
```

4. После строки `export const progressStore = createProgressStore(...)` добавить: `onStorageKey(STORAGE_KEY, () => progressStore.reloadFromStorage());`

`site/src/progress/settings.ts` строка 3: `import { browserStorage, type KeyValueStorage } from './store';` → `import { browserStorage, type KeyValueStorage } from './storage';`

**Step 4: ESLint: правило переезжает в `storage.ts`**

В `site/eslint.config.js` заменить два сообщения `'Only progress/store.ts touches localStorage (ADR-004)'` на `'Only progress/storage.ts touches localStorage (ADR-004, ADR-012)'` и строку исключения:

```js
  { files: ['src/ui/Html.tsx', 'src/progress/storage.ts'], rules: { 'no-restricted-syntax': 'off' } },
```

**Step 5: Проверить**

Run: `npm test -w site -- src/progress`
Expected: PASS, включая `store.test.tsx` и `settings.test.ts` без правок.

Run: `npm run lint -w site && npm run typecheck -w site`
Expected: чисто.

Проверка, что правило действительно переехало (временный файл, затем удалить):

```bash
printf "export const x = window.localStorage.getItem('a');\n" > site/src/progress/tmp-probe.ts
npm run lint -w site; rm site/src/progress/tmp-probe.ts
```
Expected: ошибка `Only progress/storage.ts touches localStorage (ADR-004, ADR-012)` на `tmp-probe.ts`, и **нет** ошибок на `store.ts`.

Run: `npm test -w site`
Expected: всё зелёное.

**Step 6: Commit**

```bash
git add site/src/progress/storage.ts site/src/progress/storage.test.ts site/src/progress/store.ts site/src/progress/settings.ts site/eslint.config.js
git commit -m "refactor(progress): localStorage access moves to progress/storage.ts (TASK-005)"
```

---

## Task 5: `domain/starterHash.ts`, `domain/customCases.ts`, тип `Verdict`

Чистые функции.

**Files:**
- Modify: `site/src/domain/types.ts` (тип `Verdict`)
- Create: `site/src/domain/starterHash.ts`, `site/src/domain/starterHash.test.ts`
- Create: `site/src/domain/customCases.ts`, `site/src/domain/customCases.test.ts`

**Step 1: Тесты хеша**

`site/src/domain/starterHash.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { starterHash } from './starterHash';

describe('starterHash', () => {
  it('is FNV-1a 32 bit in hex (reference vectors)', () => {
    expect(starterHash('')).toBe('811c9dc5');
    expect(starterHash('a')).toBe('e40c292c');
    expect(starterHash('foobar')).toBe('bf9cf968');
  });

  it('gives CRLF, lone CR and LF the same value (ADR-006)', () => {
    expect(starterHash('a\r\nb\rc')).toBe(starterHash('a\nb\nc'));
  });

  it('changes when the code changes', () => {
    expect(starterHash('export function f(a) {}')).not.toBe(starterHash('export function f(a, b) {}'));
  });
});
```

Run: `npm test -w site -- src/domain/starterHash.test.ts`
Expected: FAIL (нет модуля).

**Step 2: Реализация хеша и типа**

`site/src/domain/starterHash.ts`:

```ts
/** FNV-1a (32 bit, hex) of the starter code with normalised line endings (ADR-006). Detects a changed starter. */
export function starterHash(text: string): string {
  const s = text.replace(/\r\n?/g, '\n');
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
```

В `site/src/domain/types.ts` дописать в конец:

```ts
/** Result of a Submit or a Run (TASK-005). Kept next to the code, never in the attempt journal (ADR-010). */
export type Verdict = 'accepted' | 'wrong' | 'tle' | 'runtime' | 'compile';
export const VERDICTS: readonly Verdict[] = ['accepted', 'wrong', 'tle', 'runtime', 'compile'];
```

Run: `npm test -w site -- src/domain/starterHash.test.ts`
Expected: PASS.

**Step 3: Тесты своих кейсов**

`site/src/domain/customCases.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  MAX_CASE_CHARS, caseToFields, copyFromCard, nextCustomName, parseCustomCase, parseSignature, type CaseFields,
} from './customCases';

const fn = (args: string[], expected = '', name = 'Мой 1'): CaseFields => ({ kind: 'function', name, args, expected });

describe('parseSignature', () => {
  it('splits parameters and the return type', () => {
    expect(parseSignature('pairWithTargetSum(nums: number[], target: number): [number, number]')).toEqual({
      name: 'pairWithTargetSum', isClass: false, returns: '[number, number]',
      params: [{ name: 'nums', type: 'number[]' }, { name: 'target', type: 'number' }],
    });
  });

  it('keeps commas inside generics, tuples and callbacks together', () => {
    const p = parseSignature('f(m: Map<string, number>, cb: (x: number) => boolean, t: [number, number]): void')!;
    expect(p.params.map((x) => x.name)).toEqual(['m', 'cb', 't']);
    expect(p.params[1].type).toBe('(x: number) => boolean');
  });

  it('reads the constructor of a class signature', () => {
    expect(parseSignature('new LevelLedger(changes: number[])')).toMatchObject({ name: 'LevelLedger', isClass: true });
    expect(parseSignature('new LuckyDraw(); add(id: number): boolean; draw(): number')).toMatchObject({ name: 'LuckyDraw', isClass: true, params: [] });
  });

  it('returns null for text that is not a signature', () => {
    expect(parseSignature('hello')).toBeNull();
  });
});

describe('parseCustomCase: functions', () => {
  it('parses every argument as JSON; empty expected means "ask the reference"', () => {
    expect(parseCustomCase(fn(['[1, 2]', '3']), 2)).toEqual({ ok: true, value: { name: 'Мой 1', args: [[1, 2], 3] } });
  });

  it('keeps expected when given', () => {
    expect(parseCustomCase(fn(['[1]', '1'], '[0]'), 2)).toEqual({ ok: true, value: { name: 'Мой 1', args: [[1], 1], expected: [0] } });
  });

  it('reports broken JSON per field', () => {
    const r = parseCustomCase(fn(['[1,', ''], '{'), 2);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.errors.map((e) => e.field)).toEqual(['expected', 'arg0', 'arg1']);
  });

  it('requires the argument count of the signature', () => {
    const r = parseCustomCase(fn(['[1]']), 2);
    expect(!r.ok && r.errors[0]).toEqual({ field: 'args', message: 'Нужно аргументов: 2.' });
  });

  it('requires a name', () => {
    const r = parseCustomCase(fn(['1'], '', '  '), 1);
    expect(!r.ok && r.errors[0].field).toBe('name');
  });

  it('rejects a case over the size limit', () => {
    const r = parseCustomCase(fn([JSON.stringify('x'.repeat(MAX_CASE_CHARS))]), 1);
    expect(!r.ok && r.errors[0].field).toBe('size');
  });
});

describe('parseCustomCase: classes', () => {
  const cls = (ops: string, args: string, expected = ''): CaseFields => ({ kind: 'class', name: 'c', ops, args, expected });

  it('parses ops, args and expected', () => {
    expect(parseCustomCase(cls('["A","get"]', '[[1],[2]]', '[null, 3]'), 0)).toEqual({
      ok: true, value: { name: 'c', ops: ['A', 'get'], args: [[1], [2]], expected: [null, 3] },
    });
  });

  it('requires one argument list per operation and an expected array of the same length', () => {
    expect(parseCustomCase(cls('["A","get"]', '[[1]]'), 0).ok).toBe(false);
    const r = parseCustomCase(cls('["A","get"]', '[[1],[2]]', '[null]'), 0);
    expect(!r.ok && r.errors[0].field).toBe('expected');
  });

  it('requires ops to be a non-empty array of strings', () => {
    expect(parseCustomCase(cls('[]', '[]'), 0).ok).toBe(false);
    expect(parseCustomCase(cls('[1]', '[[]]'), 0).ok).toBe(false);
  });
});

describe('fields <-> case', () => {
  it('round-trips a function case', () => {
    const fields = caseToFields({ name: 'a', args: [[1], 'x'], expected: 2 });
    expect(fields).toEqual({ kind: 'function', name: 'a', args: ['[1]', '"x"'], expected: '2' });
    expect(parseCustomCase(fields, 2)).toEqual({ ok: true, value: { name: 'a', args: [[1], 'x'], expected: 2 } });
  });

  it('copies a card example under a new name', () => {
    expect(copyFromCard({ name: 'example-basic', args: [[8, 3], 9], expected: [0, 1] }, 'Мой 2')).toEqual({
      kind: 'function', name: 'Мой 2', args: ['[8,3]', '9'], expected: '[0,1]',
    });
    expect(copyFromCard({ name: 'e', ops: ['A', 'f'], args: [[1], []], expected: [null, 2] }, 'Мой 1')).toMatchObject({ kind: 'class', ops: '["A","f"]' });
  });
});

describe('nextCustomName', () => {
  it('uses length + 1 and skips taken numbers', () => {
    expect(nextCustomName([])).toBe('Мой 1');
    expect(nextCustomName(['Мой 1'])).toBe('Мой 2');
    expect(nextCustomName(['Мой 1', 'Мой 3'])).toBe('Мой 4');
  });
});
```

Run: `npm test -w site -- src/domain/customCases.test.ts`
Expected: FAIL (нет модуля).

**Step 4: Реализация**

`site/src/domain/customCases.ts`:

```ts
// Own test cases for the solve mode (TASK-005): turning what the user typed into a case.
// Pure functions. The shape is the same as a case in tests.json, so one runner handles both.

export const MAX_CUSTOM_CASES = 20;
export const MAX_CASE_CHARS = 20_000;

export interface FunctionCustomCase { name: string; args: unknown[]; expected?: unknown }
export interface ClassCustomCase { name: string; ops: string[]; args: unknown[][]; expected?: unknown[] }
export type CustomCase = FunctionCustomCase | ClassCustomCase;

export interface Param { name: string; type: string }
export interface ParsedSignature { name: string; params: Param[]; returns: string | null; isClass: boolean }

/** What the form holds: one JSON string per field. */
export type CaseFields =
  | { kind: 'function'; name: string; args: string[]; expected: string }
  | { kind: 'class'; name: string; ops: string; args: string; expected: string };

export interface FieldError { field: string; message: string }
export type Parsed = { ok: true; value: CustomCase } | { ok: false; errors: FieldError[] };

/** Split on commas that are not inside (), [], {} or <>. `=>` does not close an angle bracket. */
function splitTopLevel(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if ('([{<'.includes(ch)) depth++;
    else if (')]}>'.includes(ch) && !(ch === '>' && text[i - 1] === '=')) depth--;
    if (ch === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

const toParam = (p: string): Param => {
  const colon = p.indexOf(':');
  return colon < 0 ? { name: p.trim(), type: '' } : { name: p.slice(0, colon).trim(), type: p.slice(colon + 1).trim() };
};

/**
 * `pairWithTargetSum(nums: number[], target: number): [number, number]` (a function),
 * `new LevelLedger(changes: number[])` or `new LuckyDraw(); add(id: number): boolean` (a class: constructor only).
 */
export function parseSignature(signature: string): ParsedSignature | null {
  const cls = signature.trim().match(/^new\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/);
  if (cls) return { name: cls[1], params: splitTopLevel(cls[2]).map(toParam), returns: null, isClass: true };
  const fn = signature.trim().match(/^([A-Za-z_$][\w$]*)\s*\((.*)\)\s*(?::\s*(.+))?$/s);
  if (!fn) return null;
  return { name: fn[1], params: splitTopLevel(fn[2]).map(toParam), returns: fn[3]?.trim() ?? null, isClass: false };
}

export const nextCustomName = (existing: string[]): string => {
  let n = existing.length + 1;
  while (existing.includes(`Мой ${n}`)) n++;
  return `Мой ${n}`;
};

type Json = { ok: true; value: unknown } | { ok: false; message: string };
function readJson(text: string): Json {
  if (text.trim() === '') return { ok: false, message: 'Пусто. Введите значение в формате JSON.' };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, message: 'Не JSON. Строки в двойных кавычках, массивы в квадратных скобках.' };
  }
}

const sizeOf = (f: CaseFields) =>
  f.name.length + f.expected.length + (f.kind === 'function' ? f.args.reduce((n, a) => n + a.length, 0) : f.ops.length + f.args.length);

/** `paramCount` is the number of arguments of the function (from its signature); ignored for classes. */
export function parseCustomCase(fields: CaseFields, paramCount: number): Parsed {
  const errors: FieldError[] = [];
  const name = fields.name.trim();
  if (!name) errors.push({ field: 'name', message: 'Дайте кейсу имя.' });
  if (sizeOf(fields) > MAX_CASE_CHARS) errors.push({ field: 'size', message: `Кейс больше ${MAX_CASE_CHARS / 1000} KB.` });
  if (errors.length) return { ok: false, errors };

  let expected: unknown;
  if (fields.expected.trim() !== '') {
    const e = readJson(fields.expected);
    if (e.ok) expected = e.value;
    else errors.push({ field: 'expected', message: e.message });
  }

  if (fields.kind === 'function') {
    if (fields.args.length !== paramCount) {
      return { ok: false, errors: [{ field: 'args', message: `Нужно аргументов: ${paramCount}.` }] };
    }
    const args = fields.args.map((text, i) => {
      const a = readJson(text);
      if (!a.ok) errors.push({ field: `arg${i}`, message: a.message });
      return a.ok ? a.value : null;
    });
    if (errors.length) return { ok: false, errors };
    return { ok: true, value: expected === undefined ? { name, args } : { name, args, expected } };
  }

  const ops = readJson(fields.ops);
  const args = readJson(fields.args);
  if (!ops.ok) errors.push({ field: 'ops', message: ops.message });
  else if (!Array.isArray(ops.value) || ops.value.length === 0 || !ops.value.every((o) => typeof o === 'string')) {
    errors.push({ field: 'ops', message: 'Нужен непустой массив строк: конструктор и вызовы методов.' });
  }
  if (!args.ok) errors.push({ field: 'args', message: args.message });
  else if (!Array.isArray(args.value) || !args.value.every(Array.isArray)) {
    errors.push({ field: 'args', message: 'Нужен массив массивов: по одному на каждую операцию.' });
  }
  if (errors.length) return { ok: false, errors };
  const opList = (ops as { value: string[] }).value;
  const argList = (args as { value: unknown[][] }).value;
  if (opList.length !== argList.length) {
    return { ok: false, errors: [{ field: 'args', message: `Операций ${opList.length}, а списков аргументов ${argList.length}.` }] };
  }
  if (expected !== undefined && (!Array.isArray(expected) || expected.length !== opList.length)) {
    return { ok: false, errors: [{ field: 'expected', message: `Нужен массив длиной ${opList.length}: ответ на каждую операцию (null для конструктора).` }] };
  }
  return {
    ok: true,
    value: expected === undefined ? { name, ops: opList, args: argList } : { name, ops: opList, args: argList, expected: expected as unknown[] },
  };
}

/** The inverse of parseCustomCase: how a saved case is shown in the form. */
export function caseToFields(c: CustomCase): CaseFields {
  const expected = c.expected === undefined ? '' : JSON.stringify(c.expected);
  if ('ops' in c) return { kind: 'class', name: c.name, ops: JSON.stringify(c.ops), args: JSON.stringify(c.args), expected };
  return { kind: 'function', name: c.name, args: c.args.map((a) => JSON.stringify(a)), expected };
}

/** A card case (tests.json) as form fields: "copy an example into my cases". */
export function copyFromCard(c: { name: string; args: unknown[]; ops?: string[]; expected?: unknown }, newName: string): CaseFields {
  return caseToFields(
    c.ops
      ? { name: newName, ops: c.ops, args: c.args as unknown[][], expected: c.expected as unknown[] | undefined }
      : { name: newName, args: c.args, expected: c.expected },
  );
}
```

**Step 5: Проверить**

Run: `npm test -w site -- src/domain`
Expected: PASS (включая существующие тесты `domain`).

Run: `npm run lint -w site && npm run typecheck -w site`
Expected: чисто.

**Step 6: Commit**

```bash
git add site/src/domain/types.ts site/src/domain/starterHash.ts site/src/domain/starterHash.test.ts site/src/domain/customCases.ts site/src/domain/customCases.test.ts
git commit -m "feat(domain): starter hash and own test case parsing (TASK-005)"
```

---

## Task 6: Хранилище кода: `codeSchema.ts`, `codeActions.ts`, `codeStore.ts`

Ключ `gprep.code` (ADR-012), модель хранилища та же, что у прогресса. Запись создаётся первой правкой; сброс к стартовому коду оставляет `accepted` и `custom`, поэтому `draft` бывает `null` (уточнение к дизайну: в дизайне `draft: string`, но «сбросить, не трогая принятое» без `null` невыразимо).

**Files:**
- Create: `site/src/progress/codeSchema.ts`, `site/src/progress/codeSchema.test.ts`
- Create: `site/src/progress/codeActions.ts`, `site/src/progress/codeActions.test.ts`
- Create: `site/src/progress/codeStore.ts`, `site/src/progress/codeStore.test.tsx`
- Modify: `site/src/test/setup.ts`

**Step 1: Схема и гард (тест)**

`site/src/progress/codeSchema.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { DRAFT_MAX, emptyCode, isCodeV1, isEmptyRecord, type CodeV1, type ProblemCode } from './codeSchema';

const NOW = new Date('2027-01-04T09:00:00.000Z');
const record = (patch: Partial<ProblemCode> = {}): ProblemCode => ({
  draft: 'export function f() {}', draftAt: NOW.toISOString(), starterHash: 'abcd1234', custom: [], ...patch,
});
const code = (problems: Record<string, ProblemCode>): CodeV1 => ({ version: 1, problems, updatedAt: NOW.toISOString() });

describe('isCodeV1', () => {
  it('accepts an empty file and a full record', () => {
    expect(isCodeV1(emptyCode(NOW))).toBe(true);
    expect(isCodeV1(code({
      'w01-01': record({
        accepted: { code: 'x', at: NOW.toISOString(), starterHash: 'abcd1234' },
        custom: [{ name: 'Мой 1', args: [[1], 2], expected: 3 }, { name: 'c', ops: ['A'], args: [[]], expected: [null] }],
        lastSubmit: { at: NOW.toISOString(), date: '2027-01-04', passed: 3, total: 10, verdict: 'wrong' },
      }),
    }))).toBe(true);
  });

  it('accepts draft: null (reset to the starter keeps the rest)', () => {
    expect(isCodeV1(code({ 'w01-01': record({ draft: null }) }))).toBe(true);
  });

  it.each([
    ['not an object', 5],
    ['wrong version', { ...emptyCode(NOW), version: 2 }],
    ['draft is a number', code({ a: record({ draft: 5 as unknown as string }) })],
    ['draft too long', code({ a: record({ draft: 'x'.repeat(DRAFT_MAX + 1) }) })],
    ['unknown verdict', code({ a: record({ lastSubmit: { at: 'x', date: '2027-01-04', passed: 1, total: 2, verdict: 'ok' as never } }) })],
    ['accepted with a broken timestamp', code({ a: record({ accepted: { code: 'x', at: 'yesterday', starterHash: 'h' } }) })],
    ['bad date', code({ a: record({ lastSubmit: { at: 'x', date: 'today', passed: 1, total: 2, verdict: 'wrong' } }) })],
    ['more than 20 custom cases', code({ a: record({ custom: Array.from({ length: 21 }, (_, i) => ({ name: `c${i}`, args: [] })) }) })],
    ['custom case without args', code({ a: record({ custom: [{ name: 'x' } as never] }) })],
    ['class case with non-string ops', code({ a: record({ custom: [{ name: 'x', ops: [1], args: [[]] } as never] }) })],
  ])('rejects %s', (_name, value) => {
    expect(isCodeV1(value)).toBe(false);
  });
});

describe('isEmptyRecord', () => {
  it('is true only when nothing of the user is left', () => {
    expect(isEmptyRecord(record({ draft: null }))).toBe(true);
    expect(isEmptyRecord(record())).toBe(false);
    expect(isEmptyRecord(record({ draft: null, custom: [{ name: 'a', args: [] }] }))).toBe(false);
  });
});
```

Run: `npm test -w site -- src/progress/codeSchema.test.ts`
Expected: FAIL (нет модуля).

`site/src/progress/codeSchema.ts`:

```ts
// What the user wrote (TASK-005, D5): drafts, the last accepted solution, own test cases, the last Submit.
// Key gprep.code, separate from the progress journal (ADR-012). The starter code is never stored here.
import type { ISODate } from '../content/types';
import { MAX_CUSTOM_CASES, type CustomCase } from '../domain/customCases';
import { VERDICTS, type Verdict } from '../domain/types';

export const CODE_VERSION = 1;
export const DRAFT_MAX = 100_000;

export interface Accepted { code: string; at: string; starterHash: string }
export interface LastSubmit { at: string; date: ISODate; passed: number; total: number; verdict: Verdict }

export interface ProblemCode {
  /** The user's code; null = none (a reset to the starter, or only own cases so far). The editor then shows the starter. */
  draft: string | null;
  draftAt: string;
  /** Hash of the starter the draft was started from; a different hash today means the starter changed. */
  starterHash: string;
  accepted?: Accepted;
  custom: CustomCase[];
  lastSubmit?: LastSubmit;
}

export interface CodeV1 { version: 1; problems: Record<string, ProblemCode>; updatedAt: string }

export const emptyCode = (now: Date = new Date()): CodeV1 => ({ version: 1, problems: {}, updatedAt: now.toISOString() });

export const isEmptyRecord = (p: ProblemCode): boolean =>
  p.draft === null && !p.accepted && p.custom.length === 0 && !p.lastSubmit;

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isDate = (x: unknown) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
const isCount = (x: unknown) => typeof x === 'number' && Number.isInteger(x) && x >= 0;
/** A timestamp the page will format: a garbage string would crash the formatter, so the guard refuses it. */
const isIso = (x: unknown) => typeof x === 'string' && !Number.isNaN(Date.parse(x));

function isCustomCase(x: unknown): x is CustomCase {
  if (!isObject(x) || typeof x.name !== 'string' || !Array.isArray(x.args)) return false;
  if ('ops' in x) {
    return Array.isArray(x.ops) && x.ops.every((o) => typeof o === 'string') &&
      x.args.every(Array.isArray) && (x.expected === undefined || Array.isArray(x.expected));
  }
  return true;
}

function isAccepted(x: unknown): x is Accepted {
  return isObject(x) && typeof x.code === 'string' && x.code.length <= DRAFT_MAX && isIso(x.at) && typeof x.starterHash === 'string';
}

function isLastSubmit(x: unknown): x is LastSubmit {
  return isObject(x) && isIso(x.at) && isDate(x.date) && isCount(x.passed) && isCount(x.total) &&
    VERDICTS.includes(x.verdict as Verdict);
}

function isProblemCode(x: unknown): x is ProblemCode {
  return isObject(x) &&
    (x.draft === null || (typeof x.draft === 'string' && x.draft.length <= DRAFT_MAX)) &&
    typeof x.draftAt === 'string' && typeof x.starterHash === 'string' &&
    (x.accepted === undefined || isAccepted(x.accepted)) &&
    Array.isArray(x.custom) && x.custom.length <= MAX_CUSTOM_CASES && x.custom.every(isCustomCase) &&
    (x.lastSubmit === undefined || isLastSubmit(x.lastSubmit));
}

/** Hand-written guard, like isProgressV1: the schema is small (ADR-004). */
export function isCodeV1(x: unknown): x is CodeV1 {
  return isObject(x) && x.version === CODE_VERSION && typeof x.updatedAt === 'string' &&
    isObject(x.problems) && Object.values(x.problems).every(isProblemCode);
}
```

Run: `npm test -w site -- src/progress/codeSchema.test.ts`
Expected: PASS.

**Step 2: Чистые действия (тест, затем код)**

`site/src/progress/codeActions.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  acknowledgeStarter, clearDraft, recordSubmit, restoreDraft, setCustom, setDraft,
} from './codeActions';
import { emptyCode, type LastSubmit } from './codeSchema';

const T0 = new Date('2027-01-04T09:00:00.000Z');
const T1 = new Date('2027-01-04T09:05:00.000Z');
const submit = (verdict: LastSubmit['verdict'], passed = 10): LastSubmit =>
  ({ at: T1.toISOString(), date: '2027-01-04', passed, total: 10, verdict });

describe('setDraft', () => {
  it('creates the record on the first edit with the hash of the starter it started from', () => {
    const next = setDraft(emptyCode(T0), 'w01-01', 'code 1', 'hash-a', T0);
    expect(next.problems['w01-01']).toEqual({ draft: 'code 1', draftAt: T0.toISOString(), starterHash: 'hash-a', custom: [] });
  });

  it('keeps the original starter hash while editing, so a changed starter stays detectable', () => {
    let c = setDraft(emptyCode(T0), 'w01-01', 'code 1', 'hash-a', T0);
    c = setDraft(c, 'w01-01', 'code 2', 'hash-b', T1);
    expect(c.problems['w01-01']).toMatchObject({ draft: 'code 2', starterHash: 'hash-a', draftAt: T1.toISOString() });
  });

  it('takes the current hash when starting again after a reset', () => {
    let c = setDraft(emptyCode(T0), 'w01-01', 'code 1', 'hash-a', T0);
    c = clearDraft(c, 'w01-01', T1);
    c = setDraft(c, 'w01-01', 'fresh', 'hash-b', T1);
    expect(c.problems['w01-01'].starterHash).toBe('hash-b');
  });
});

describe('clearDraft / restoreDraft', () => {
  it('reset removes the draft but keeps accepted and custom cases', () => {
    let c = setDraft(emptyCode(T0), 'w01-01', 'mine', 'h', T0);
    c = setCustom(c, 'w01-01', [{ name: 'Мой 1', args: [1] }], 'h', T0);
    c = recordSubmit(c, 'w01-01', submit('accepted'), { code: 'mine', at: T1.toISOString(), starterHash: 'h' }, T1);
    const cleared = clearDraft(c, 'w01-01', T1);
    expect(cleared.problems['w01-01']).toMatchObject({ draft: null, custom: [{ name: 'Мой 1', args: [1] }], accepted: { code: 'mine' } });
  });

  it('drops the record when nothing is left', () => {
    const c = clearDraft(setDraft(emptyCode(T0), 'w01-01', 'mine', 'h', T0), 'w01-01', T1);
    expect(c.problems['w01-01']).toBeUndefined();
  });

  it('undo puts the draft back, even into a record that was dropped', () => {
    const before = setDraft(emptyCode(T0), 'w01-01', 'mine', 'h', T0);
    const cleared = clearDraft(before, 'w01-01', T1);
    const restored = restoreDraft(cleared, 'w01-01', { draft: 'mine', starterHash: 'h' }, T1);
    expect(restored.problems['w01-01']).toMatchObject({ draft: 'mine', starterHash: 'h' });
  });
});

describe('acknowledgeStarter', () => {
  it('stores the new hash so the banner stops showing', () => {
    let c = setDraft(emptyCode(T0), 'w01-01', 'mine', 'old', T0);
    c = acknowledgeStarter(c, 'w01-01', 'new', T1);
    expect(c.problems['w01-01'].starterHash).toBe('new');
    expect(c.problems['w01-01'].draft).toBe('mine');
  });
});

describe('setCustom', () => {
  it('creates a record with no draft, and removes it again when the cases are deleted', () => {
    let c = setCustom(emptyCode(T0), 'w01-01', [{ name: 'Мой 1', args: [1] }], 'h', T0);
    expect(c.problems['w01-01']).toMatchObject({ draft: null, custom: [{ name: 'Мой 1', args: [1] }] });
    c = setCustom(c, 'w01-01', [], 'h', T1);
    expect(c.problems['w01-01']).toBeUndefined();
  });

  it('keeps at most 20 cases', () => {
    const many = Array.from({ length: 25 }, (_, i) => ({ name: `c${i}`, args: [] as unknown[] }));
    expect(setCustom(emptyCode(T0), 'a', many, 'h', T0).problems.a.custom).toHaveLength(20);
  });
});

describe('recordSubmit', () => {
  it('stores the last submit and replaces accepted only on success', () => {
    let c = recordSubmit(emptyCode(T0), 'w01-01', submit('accepted'), { code: 'v1', at: T0.toISOString(), starterHash: 'h' }, T0);
    expect(c.problems['w01-01'].accepted?.code).toBe('v1');
    c = recordSubmit(c, 'w01-01', submit('wrong', 3), null, T1);
    expect(c.problems['w01-01'].lastSubmit).toMatchObject({ verdict: 'wrong', passed: 3 });
    expect(c.problems['w01-01'].accepted?.code).toBe('v1');
  });
});
```

Run: `npm test -w site -- src/progress/codeActions.test.ts` → FAIL (нет модуля).

`site/src/progress/codeActions.ts`:

```ts
// Pure state transitions of gprep.code, like progress/actions.ts. Nothing here touches the clock or storage.
import { MAX_CUSTOM_CASES, type CustomCase } from '../domain/customCases';
import { isEmptyRecord, type Accepted, type CodeV1, type LastSubmit, type ProblemCode } from './codeSchema';

function put(code: CodeV1, id: string, record: ProblemCode, now: Date): CodeV1 {
  const problems = { ...code.problems };
  if (isEmptyRecord(record)) delete problems[id];
  else problems[id] = record;
  return { ...code, problems, updatedAt: now.toISOString() };
}

const blank = (starterHash: string, now: Date): ProblemCode => ({ draft: null, draftAt: now.toISOString(), starterHash, custom: [] });

/**
 * One edit. The starter hash is remembered only when the draft starts (first edit, or the first one after a reset):
 * later edits keep it, otherwise the "starter changed" notice could never show.
 */
export function setDraft(code: CodeV1, id: string, text: string, starterHash: string, now: Date): CodeV1 {
  const prev = code.problems[id];
  const record: ProblemCode = {
    ...(prev ?? blank(starterHash, now)),
    draft: text,
    draftAt: now.toISOString(),
    starterHash: prev && prev.draft !== null ? prev.starterHash : starterHash,
  };
  return put(code, id, record, now);
}

/** "Reset to the starter": the draft goes, the accepted solution and own cases stay. */
export function clearDraft(code: CodeV1, id: string, now: Date): CodeV1 {
  const prev = code.problems[id];
  return prev ? put(code, id, { ...prev, draft: null }, now) : code;
}

/** Undo of a reset. */
export function restoreDraft(code: CodeV1, id: string, prev: { draft: string; starterHash: string }, now: Date): CodeV1 {
  const record = code.problems[id] ?? blank(prev.starterHash, now);
  return put(code, id, { ...record, draft: prev.draft, starterHash: prev.starterHash, draftAt: now.toISOString() }, now);
}

/** "Hide" on the starter-changed notice. */
export function acknowledgeStarter(code: CodeV1, id: string, starterHash: string, now: Date): CodeV1 {
  const prev = code.problems[id];
  return prev ? put(code, id, { ...prev, starterHash }, now) : code;
}

export function setCustom(code: CodeV1, id: string, cases: CustomCase[], starterHash: string, now: Date): CodeV1 {
  const record = { ...(code.problems[id] ?? blank(starterHash, now)), custom: cases.slice(0, MAX_CUSTOM_CASES) };
  return put(code, id, record, now);
}

/** ADR-010: the result of a Submit lives here, not in the attempt journal. `accepted` is replaced only by a success. */
export function recordSubmit(code: CodeV1, id: string, submit: LastSubmit, accepted: Accepted | null, now: Date): CodeV1 {
  const record = { ...(code.problems[id] ?? blank(accepted?.starterHash ?? '', now)), lastSubmit: submit };
  if (accepted) record.accepted = accepted;
  return put(code, id, record, now);
}
```

Run: `npm test -w site -- src/progress/codeActions.test.ts`
Expected: PASS.

**Step 3: Хранилище (тест)**

`site/src/progress/codeStore.test.tsx`:

```ts
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyCode, type CodeV1 } from './codeSchema';
import { CODE_KEY, SAVE_DELAY_MS, createCodeStore, useProblemCode, codeActions } from './codeStore';
import type { KeyValueStorage } from './storage';

class MemoryStorage implements KeyValueStorage {
  data = new Map<string, string>();
  failWrites = false;
  writes = 0;
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) {
    if (this.failWrites) throw new DOMException('quota', 'QuotaExceededError');
    this.writes++;
    this.data.set(k, v);
  }
  removeItem(k: string) { this.data.delete(k); }
}

const NOW = new Date('2027-01-04T09:00:00.000Z');
const now = () => NOW;
const stored: CodeV1 = {
  version: 1, updatedAt: NOW.toISOString(),
  problems: { 'w01-01': { draft: 'mine', draftAt: NOW.toISOString(), starterHash: 'h', custom: [] } },
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('createCodeStore: loading', () => {
  it('starts empty when nothing is stored', () => {
    expect(createCodeStore(new MemoryStorage(), now).getState()).toEqual({ code: emptyCode(NOW), health: 'ok', corruptKey: null });
  });

  it('loads valid stored data', () => {
    const s = new MemoryStorage();
    s.setItem(CODE_KEY, JSON.stringify(stored));
    expect(createCodeStore(s, now).getState().code).toEqual(stored);
  });

  it.each([['broken JSON', '{oops'], ['a record that fails the guard', JSON.stringify({ ...stored, problems: { a: { draft: 5 } } })]])(
    'sets aside %s and starts clean',
    (_name, raw) => {
      const s = new MemoryStorage();
      s.data.set(CODE_KEY, raw);
      const store = createCodeStore(s, now);
      const key = `${CODE_KEY}.corrupt-${NOW.getTime()}`;
      expect(store.getState()).toEqual({ code: emptyCode(NOW), health: 'recovered', corruptKey: key });
      expect(store.corruptRaw()).toBe(raw);
    },
  );

  it('works in memory without storage', () => {
    expect(createCodeStore(null, now).getState().health).toBe('memory');
  });
});

describe('createCodeStore: saving', () => {
  it('updates in memory at once and writes after the debounce', () => {
    const s = new MemoryStorage();
    const store = createCodeStore(s, now);
    store.update((c) => ({ ...c, problems: stored.problems }));
    expect(store.getState().code.problems['w01-01'].draft).toBe('mine');
    expect(s.writes).toBe(0);
    vi.advanceTimersByTime(SAVE_DELAY_MS - 1);
    expect(s.writes).toBe(0);
    vi.advanceTimersByTime(1);
    expect(s.writes).toBe(1);
  });

  it('writes a burst of edits once', () => {
    const s = new MemoryStorage();
    const store = createCodeStore(s, now);
    for (let i = 0; i < 5; i++) store.update((c) => ({ ...c, updatedAt: String(i) }));
    vi.advanceTimersByTime(SAVE_DELAY_MS * 2);
    expect(s.writes).toBe(1);
    expect(JSON.parse(s.data.get(CODE_KEY)!).updatedAt).toBe('4');
  });

  it('flush() writes immediately (pagehide, leaving the page)', () => {
    const s = new MemoryStorage();
    const store = createCodeStore(s, now);
    store.update((c) => ({ ...c, updatedAt: 'x' }));
    store.flush();
    expect(s.writes).toBe(1);
    vi.advanceTimersByTime(SAVE_DELAY_MS * 2);
    expect(s.writes).toBe(1);
  });

  it('immediate updates skip the debounce', () => {
    const s = new MemoryStorage();
    const store = createCodeStore(s, now);
    store.update((c) => ({ ...c, updatedAt: 'y' }), { immediate: true });
    expect(s.writes).toBe(1);
  });

  it('keeps the data in memory when the quota is full, and recovers when it frees up', () => {
    const s = new MemoryStorage();
    s.failWrites = true;
    const store = createCodeStore(s, now);
    store.update((c) => ({ ...c, problems: stored.problems }), { immediate: true });
    expect(store.getState().health).toBe('memory');
    expect(store.getState().code.problems['w01-01']).toBeDefined();
    s.failWrites = false;
    store.update((c) => ({ ...c, updatedAt: 'z' }), { immediate: true });
    expect(store.getState().health).toBe('ok');
  });

  it('re-reads after another tab wrote, unless own edits are pending', () => {
    const s = new MemoryStorage();
    const store = createCodeStore(s, now);
    s.data.set(CODE_KEY, JSON.stringify(stored));
    store.reloadFromStorage();
    expect(store.getState().code).toEqual(stored);
    store.update((c) => ({ ...c, updatedAt: 'mine' }));
    s.data.set(CODE_KEY, JSON.stringify({ ...stored, updatedAt: 'theirs' }));
    store.reloadFromStorage();
    expect(store.getState().code.updatedAt).toBe('mine');
  });
});

describe('useProblemCode', () => {
  it('re-renders when the draft changes', () => {
    vi.useRealTimers();
    function Probe() {
      return <p>{useProblemCode('w01-01')?.draft ?? 'none'}</p>;
    }
    render(<Probe />);
    expect(screen.getByText('none')).toBeInTheDocument();
    act(() => codeActions.setDraft('w01-01', 'typed', 'h'));
    expect(screen.getByText('typed')).toBeInTheDocument();
  });
});
```

Run: `npm test -w site -- src/progress/codeStore.test.tsx` → FAIL (нет модуля).

**Step 4: Реализация хранилища**

`site/src/progress/codeStore.ts`:

```ts
// gprep.code (TASK-005, ADR-012): the user's code. Same model as store.ts: getState/subscribe + useSyncExternalStore,
// immutable snapshots, a guard, in-memory data when storage is unavailable. Writes are debounced: typing is frequent.
import { useSyncExternalStore } from 'react';
import type { CustomCase } from '../domain/customCases';
import * as a from './codeActions';
import { emptyCode, isCodeV1, type Accepted, type CodeV1, type LastSubmit, type ProblemCode } from './codeSchema';
import { browserStorage, onStorageKey, readCorrupt, readRaw, setAsideCorrupt, tryWrite, type Health, type KeyValueStorage } from './storage';

export const CODE_KEY = 'gprep.code';
export const SAVE_DELAY_MS = 500;

export interface CodeState { code: CodeV1; health: Health; corruptKey: string | null }

export function createCodeStore(storage: KeyValueStorage | null, now: () => Date = () => new Date()) {
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let dirty = false;

  function load(): CodeState {
    const fresh = (health: Health, corruptKey: string | null = null): CodeState => ({ code: emptyCode(now()), health, corruptKey });
    const read = readRaw(storage, CODE_KEY);
    if (read.kind === 'unavailable') return fresh('memory');
    if (read.kind === 'missing') return fresh('ok');
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(read.raw);
    } catch {
      // handled below like any invalid data
    }
    if (isCodeV1(parsed)) return { code: parsed, health: 'ok', corruptKey: null };
    return fresh('recovered', setAsideCorrupt(storage, CODE_KEY, read.raw, now()));
  }

  let state = load();
  const emit = () => listeners.forEach((l) => l());

  /** Write the snapshot now. */
  function flush() {
    clearTimeout(timer);
    timer = undefined;
    if (!dirty) return;
    dirty = false;
    if (!storage) return;
    const saved = tryWrite(storage, CODE_KEY, JSON.stringify(state.code));
    const health: Health = saved ? (state.health === 'memory' ? 'ok' : state.health) : 'memory';
    if (health !== state.health) {
      state = { ...state, health };
      emit();
    }
  }

  function commit(code: CodeV1, immediate: boolean) {
    state = { ...state, code };
    dirty = true;
    emit();
    clearTimeout(timer);
    if (immediate) flush();
    else timer = setTimeout(flush, SAVE_DELAY_MS);
  }

  return {
    getState: (): CodeState => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    update(fn: (c: CodeV1) => CodeV1, { immediate = false }: { immediate?: boolean } = {}) {
      const next = fn(state.code);
      if (next !== state.code) commit(next, immediate);
    },
    replace(code: CodeV1) {
      commit(code, true);
    },
    flush,
    /** Another tab wrote the key. Own unsaved edits win; so does memory when writes fail. */
    reloadFromStorage() {
      if (dirty || state.health === 'memory') return;
      state = load();
      emit();
    },
    dismissRecovered() {
      if (state.health !== 'recovered') return;
      state = { ...state, health: 'ok' };
      emit();
    },
    corruptRaw: (): string | null => (state.corruptKey ? readCorrupt(storage, state.corruptKey) : null),
  };
}

export type CodeStore = ReturnType<typeof createCodeStore>;

export const codeStore = createCodeStore(typeof window === 'undefined' ? null : browserStorage());

if (typeof window !== 'undefined') {
  onStorageKey(CODE_KEY, () => codeStore.reloadFromStorage());
  window.addEventListener('pagehide', () => codeStore.flush());
}

// ---------- hooks ----------

export const useCodeState = (): CodeState => useSyncExternalStore(codeStore.subscribe, codeStore.getState);

export function useProblemCode(id: string): ProblemCode | null {
  return useSyncExternalStore(codeStore.subscribe, () => codeStore.getState().code.problems[id] ?? null);
}

// ---------- actions bound to the app clock ----------

export const codeActions = {
  setDraft: (id: string, text: string, starterHash: string) =>
    codeStore.update((c) => a.setDraft(c, id, text, starterHash, new Date())),
  clearDraft: (id: string) => codeStore.update((c) => a.clearDraft(c, id, new Date()), { immediate: true }),
  restoreDraft: (id: string, prev: { draft: string; starterHash: string }) =>
    codeStore.update((c) => a.restoreDraft(c, id, prev, new Date()), { immediate: true }),
  acknowledgeStarter: (id: string, starterHash: string) =>
    codeStore.update((c) => a.acknowledgeStarter(c, id, starterHash, new Date()), { immediate: true }),
  setCustom: (id: string, cases: CustomCase[], starterHash: string) =>
    codeStore.update((c) => a.setCustom(c, id, cases, starterHash, new Date())),
  recordSubmit: (id: string, submit: LastSubmit, accepted: Accepted | null) =>
    codeStore.update((c) => a.recordSubmit(c, id, submit, accepted, new Date()), { immediate: true }),
  replace: (code: CodeV1) => codeStore.replace(code),
  reset: () => codeStore.replace(emptyCode()),
};
```

**Step 5: Сброс между тестами**

В `site/src/test/setup.ts` добавить импорт `import { codeStore } from '../progress/codeStore';`, `import { emptyCode } from '../progress/codeSchema';` и в `afterEach`, перед `localStorage.clear();`:

```ts
  codeStore.replace(emptyCode());
```

**Step 6: Проверить**

Run: `npm test -w site -- src/progress`
Expected: PASS.

Run: `npm run lint -w site && npm run typecheck -w site`
Expected: чисто.

**Step 7: Commit**

```bash
git add site/src/progress/codeSchema.ts site/src/progress/codeSchema.test.ts site/src/progress/codeActions.ts site/src/progress/codeActions.test.ts site/src/progress/codeStore.ts site/src/progress/codeStore.test.tsx site/src/test/setup.ts
git commit -m "feat(progress): gprep.code store with debounced saving (TASK-005)"
```

---

## Task 7: Экспорт и импорт кода, настройка раскладки, баннеры

Поле `code` в файле экспорта необязательное и обратно совместимо: старые файлы читаются, у новых `version` не растёт. Существующие тесты `io.test.ts` не меняются: поля результата импорта добавляются только когда в файле есть `code`.

**Files:**
- Modify: `site/vitest.config.ts` (проект `node`)
- Modify: `site/src/progress/io.ts`
- Modify: `site/src/progress/io.test.ts`
- Create: `site/src/progress/io.code.node.test.ts`
- Modify: `site/src/progress/settings.ts`, `site/src/progress/settings.test.ts`, `site/src/test/setup.ts`
- Modify: `site/src/features/settings/SettingsPage.tsx`, `site/src/features/settings/SettingsPage.test.tsx`
- Modify: `site/src/app/Banners.tsx`
- Create: `site/src/app/Banners.code.test.tsx`

**Step 1: Тесты `io`**

В конец `site/src/progress/io.test.ts` дописать (импорты `emptyCode`, `CodeV1` добавьте наверх: `import { emptyCode, type CodeV1 } from './codeSchema';`):

```ts
describe('code in the export file (TASK-005, D5)', () => {
  const NOW = new Date('2027-01-12T08:00:00.000Z');
  const mine = (draft: string | null = 'export function f() {}'): CodeV1 => ({
    ...emptyCode(NOW),
    problems: { 'w01-01': { draft, draftAt: NOW.toISOString(), starterHash: 'h', custom: [{ name: 'Мой 1', args: [1] }] } },
  });
  const known = new Set(['w01-01']);

  it('has no code field unless code is passed and not empty', () => {
    expect('code' in JSON.parse(exportProgress(emptyProgress(NOW), NOW).json)).toBe(false);
    expect('code' in JSON.parse(exportProgress(emptyProgress(NOW), NOW, emptyCode(NOW)).json)).toBe(false);
    expect(JSON.parse(exportProgress(emptyProgress(NOW), NOW, mine()).json).code.problems['w01-01'].draft).toBe('export function f() {}');
  });

  it('leaves out records that hold nothing of the user', () => {
    const code = { ...mine(null), problems: { a: { draft: null, draftAt: 'x', starterHash: 'h', custom: [] } } };
    expect('code' in JSON.parse(exportProgress(emptyProgress(NOW), NOW, code).json)).toBe(false);
  });

  it('imports code, dropping unknown ids', () => {
    const code = mine();
    code.problems.ghost = { ...code.problems['w01-01'] };
    const result = parseImport(exportProgress(emptyProgress(NOW), NOW, code).json, known);
    expect(result.ok && result.codeProblems).toBe(1);
    expect(result.ok && result.codeDropped).toEqual(['ghost']);
    expect(result.ok && Object.keys(result.code!.problems)).toEqual(['w01-01']);
  });

  it('imports a file without code exactly as before', () => {
    const result = parseImport(exportProgress(emptyProgress(NOW), NOW).json, known);
    expect(result.ok && 'code' in result).toBe(false);
  });

  it('skips code that fails the guard but keeps the progress', () => {
    const file = JSON.parse(exportProgress(emptyProgress(NOW), NOW).json);
    file.code = { version: 1, updatedAt: 'x', problems: { a: { draft: 5 } } };
    const result = parseImport(JSON.stringify(file), known);
    expect(result.ok && result.codeInvalid).toBe(true);
    expect(result.ok && result.code).toBeUndefined();
  });
});
```

(`emptyProgress` уже импортируется в этом файле; если нет, добавьте из `./schema`.)

`site/src/progress/io.code.node.test.ts` — структурная гарантия D5 (в экспорт не попадает стартовый код):

```ts
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { emptyCode } from './codeSchema';
import { exportProgress } from './io';
import { emptyProgress } from './schema';

const CONTENT = path.resolve(__dirname, '../../../content');
const starters = ['problems', 'ladder'].flatMap((folder) =>
  readdirSync(path.join(CONTENT, folder))
    .filter((d) => existsSync(path.join(CONTENT, folder, d, 'starter.js')))
    .map((d) => ({ id: d, text: readFileSync(path.join(CONTENT, folder, d, 'starter.js'), 'utf8') })),
);

describe('export never contains a starter.js (D5)', () => {
  it('holds for every starter of the repository', () => {
    const NOW = new Date('2027-01-12T08:00:00.000Z');
    const code = emptyCode(NOW);
    for (const [i, s] of starters.entries()) {
      // The user wrote their own code; the starter is not copied anywhere by the exporter.
      code.problems[`p${i}`] = { draft: `export const mine${i} = ${i};`, draftAt: NOW.toISOString(), starterHash: 'h', custom: [] };
      expect(s.text.trim().length).toBeGreaterThan(20);
    }
    const json = exportProgress(emptyProgress(NOW), NOW, code).json;
    for (const s of starters) expect(json).not.toContain(s.text.trim());
    const keys = new Set(Object.values(JSON.parse(json).code.problems).flatMap((r) => Object.keys(r as object)));
    expect([...keys].sort()).toEqual(['custom', 'draft', 'draftAt', 'starterHash']);
  });
});
```

Run: `npm test -w site -- src/progress/io`
Expected: FAIL (нет `codeProblems`, сигнатура `exportProgress`).

**Step 1a: Третий проект Vitest для Node-тестов**

`setup.ts` обращается к `window` и `HTMLDialogElement`, поэтому тесты, которым нужны `fs` или `Buffer` в Node-окружении, не могут жить в проекте `app`. Замените `site/vitest.config.ts` целиком:

```ts
import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default defineConfig((env) => mergeConfig(viteConfig(env), {
  test: {
    projects: [
      { extends: true, test: { name: 'build', environment: 'node', include: ['build/**/*.test.ts'] } },
      // Tests that read the repository or need Node APIs: *.node.test.ts (TASK-005).
      { extends: true, test: { name: 'node', environment: 'node', include: ['src/**/*.node.test.ts'], testTimeout: 60_000 } },
      {
        extends: true,
        test: {
          name: 'app', environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'], exclude: [...configDefaults.exclude, 'src/**/*.node.test.ts'],
          setupFiles: ['./src/test/setup.ts'], testTimeout: 15_000,
        },
      },
    ],
  },
}));
```

**Step 2: Реализация `io.ts`**

В `site/src/progress/io.ts`:

1. Импорт: `import { isCodeV1, isEmptyRecord, type CodeV1 } from './codeSchema';`
2. `ExportFile`:

```ts
export interface ExportFile {
  app: 'gprep'; version: number; exportedAt: string; progress: ProgressV1;
  /** Optional (TASK-005, D5): the user's code and own cases only. The starter code never goes in. */
  code?: CodeV1;
}
```
3. `exportProgress`:

```ts
const withoutEmpty = (code: CodeV1): CodeV1 =>
  ({ ...code, problems: Object.fromEntries(Object.entries(code.problems).filter(([, r]) => !isEmptyRecord(r))) });

export function exportProgress(p: ProgressV1, now: Date = new Date(), code: CodeV1 | null = null): { filename: string; json: string } {
  const file: ExportFile = { app: 'gprep', version: CURRENT_VERSION, exportedAt: now.toISOString(), progress: p };
  const kept = code ? withoutEmpty(code) : null;
  if (kept && Object.keys(kept.problems).length > 0) file.code = kept;
  return { filename: `gprep-progress-${todayISO(now)}.json`, json: JSON.stringify(file, null, 2) };
}
```
4. `ImportResult` и конец `parseImport`:

```ts
export type ImportResult =
  | {
      ok: true; progress: ProgressV1; dropped: string[]; problems: number; updatedAt: string;
      /** Present only when the file has a `code` field that passed the guard and has known problems. */
      code?: CodeV1; codeProblems?: number; codeDropped?: string[];
      /** The file has a `code` field that failed the guard: skipped, progress is still imported. */
      codeInvalid?: true;
    }
  | { ok: false; error: string };
```

Заменить финальный `return { ok: true, progress: {...progress, problems}, dropped, problems: ..., updatedAt }` на:

```ts
  const result = {
    ok: true as const,
    progress: { ...progress, problems },
    dropped,
    problems: Object.keys(problems).length,
    updatedAt: progress.updatedAt,
  };
  const rawCode = (file as { code?: unknown }).code;
  if (rawCode === undefined) return result;
  if (!isCodeV1(rawCode)) return { ...result, codeInvalid: true };
  const kept = Object.entries(rawCode.problems).filter(([id, r]) => knownIds.has(id) && !isEmptyRecord(r));
  const codeDropped = Object.keys(rawCode.problems).filter((id) => !knownIds.has(id));
  if (kept.length === 0) return { ...result, codeProblems: 0, codeDropped };
  return { ...result, code: { ...rawCode, problems: Object.fromEntries(kept) }, codeProblems: kept.length, codeDropped };
```

Run: `npm test -w site -- src/progress/io`
Expected: PASS (старые тесты `toEqual` проходят: ключей `code*` нет).

**Step 3: `solveSplit` в настройках**

`site/src/progress/settings.ts`:

```ts
import { browserStorage, type KeyValueStorage } from './storage';

export type Theme = 'system' | 'light' | 'dark';
export interface Settings {
  theme: Theme;
  sidebarCollapsed: boolean;
  weeksOpen: boolean;
  /** Solve mode: [width share of the statement pane, height share of the tests panel] (TASK-005). */
  solveSplit: [number, number];
}

export const SETTINGS_KEY = 'gprep.settings';
export const DEFAULT_SETTINGS: Settings = { theme: 'system', sidebarCollapsed: false, weeksOpen: true, solveSplit: [0.42, 0.35] };

const share = (v: unknown, fallback: number) => (typeof v === 'number' && v >= 0.1 && v <= 0.9 ? v : fallback);

function parse(raw: string | null): Settings {
  try {
    const x = JSON.parse(raw ?? '{}') as Partial<Settings> & { solveSplit?: unknown };
    const split = Array.isArray(x.solveSplit) ? x.solveSplit : [];
    return {
      theme: x.theme === 'light' || x.theme === 'dark' ? x.theme : 'system',
      sidebarCollapsed: x.sidebarCollapsed === true,
      weeksOpen: x.weeksOpen !== false,
      solveSplit: [share(split[0], DEFAULT_SETTINGS.solveSplit[0]), share(split[1], DEFAULT_SETTINGS.solveSplit[1])],
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}
```

(остальной код файла без изменений). В `settings.test.ts` в тесте `saves a patch` оба `toEqual({ theme: 'dark', sidebarCollapsed: false, weeksOpen: true })` дополнить `, solveSplit: [0.42, 0.35]` и добавить:

```ts
  it('keeps a valid split and repairs a broken one', () => {
    expect(createSettingsStore(storage('{"solveSplit":[0.5,0.3]}')).getState().solveSplit).toEqual([0.5, 0.3]);
    expect(createSettingsStore(storage('{"solveSplit":[5,"x"]}')).getState().solveSplit).toEqual([0.42, 0.35]);
    expect(createSettingsStore(storage('{"solveSplit":7}')).getState().solveSplit).toEqual([0.42, 0.35]);
  });
```

В `site/src/test/setup.ts` сброс настроек: `settingsStore.set({ theme: 'system', sidebarCollapsed: false, weeksOpen: true, solveSplit: [0.42, 0.35] });`

**Step 4: Галочка в «Настройках»**

В `SettingsPage.tsx`:

1. Импорты: `import { codeActions, useCodeState } from '../../progress/codeStore';`
2. В компоненте после `const settings = useSettings();`:

```tsx
  const { code } = useCodeState();
  const [includeCode, setIncludeCode] = useState(true);
  const codeCount = Object.keys(code.problems).length;
```
3. Блок «Экспорт»: после абзаца `<p>Отметки по …</p>` вставить

```tsx
        <label className="check">
          <input type="checkbox" checked={includeCode} onChange={(e) => setIncludeCode(e.target.checked)} />
          <span>Включить мой код и свои тесты ({problemsWord(codeCount)})</span>
        </label>
```
и кнопку заменить на `const { filename, json } = exportProgress(progress, new Date(), includeCode ? code : null);`.
4. В подтверждении импорта после текста `Неизвестные задачи…` и перед `{' '}Текущие отметки будут заменены.` добавить

```tsx
              {pending.code && ` Код и свои тесты по ${problemsWord(pending.codeProblems ?? 0)} заменят текущие. Код из файла не запускается сам: он откроется в редакторе, запускаете его вы.`}
              {pending.codeInvalid && ' Код в файле не прошёл проверку и будет пропущен.'}
```
5. В обработчик «Заменить» после `progressActions.replace(pending.progress);` добавить `if (pending.code) codeActions.replace(pending.code);`.

В `SettingsPage.test.tsx` добавить тесты (импорты `codeActions`, `codeStore` из `../../progress/codeStore`, `emptyCode` из `../../progress/codeSchema`):

```tsx
  it('exports my code by default and leaves it out when the box is cleared', async () => {
    codeActions.setDraft('w01-01', 'export const mine = 1;', 'h');
    const urls: Blob[] = [];
    URL.createObjectURL = vi.fn((b: Blob) => { urls.push(b); return 'blob:x'; });
    URL.revokeObjectURL = vi.fn();
    renderApp('/settings');
    const box = await screen.findByLabelText(/Включить мой код и свои тесты/);
    expect(box).toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: 'Скачать прогресс (JSON)' }));
    expect(await urls[0].text()).toContain('export const mine = 1;');
    await userEvent.click(box);
    await userEvent.click(screen.getByRole('button', { name: 'Скачать прогресс (JSON)' }));
    expect(await urls[1].text()).not.toContain('export const mine');
  });

  it('replaces my code on import, after the confirmation text mentions it', async () => {
    const incoming = { ...emptyCode(), problems: { 'w01-01': { draft: 'export const imported = 1;', draftAt: 'x', starterHash: 'h', custom: [] } } };
    renderApp('/settings');
    await screen.findByRole('heading', { name: 'Настройки' });
    await userEvent.upload(fileInput(), file(exportProgress(emptyProgress(clock.now), clock.now, incoming).json));
    expect(await screen.findByText(/Код и свои тесты по 1 задача заменят текущие/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Заменить' }));
    expect(codeStore.getState().code.problems['w01-01'].draft).toBe('export const imported = 1;');
  });
```

В импортах файла теста добавить `vi` из `vitest`.

**Step 5: Баннеры хранилища кода**

Заменить `site/src/app/Banners.tsx` целиком:

```tsx
import { codeStore, useCodeState } from '../progress/codeStore';
import { progressStore, useStoreState } from '../progress/store';
import { downloadText } from '../ui/hooks';

/** Storage problems are always visible (NFR-006, design "Error Handling"). */
export function Banners() {
  const { health } = useStoreState();
  const code = useCodeState();
  return (
    <>
      {health === 'memory' && (
        <div className="banner" role="alert">
          Отметки не сохранятся: браузер не даёт писать в localStorage. Экспорт в настройках работает.
        </div>
      )}
      {health === 'recovered' && (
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
      )}
      {/* One banner is enough when nothing is saved at all. */}
      {code.health === 'memory' && health !== 'memory' && (
        <div className="banner" role="alert">
          Код не сохранится: в localStorage нет места или он недоступен. Скачайте прогресс с кодом в настройках.
        </div>
      )}
      {code.health === 'recovered' && (
        <div className="banner" role="alert">
          Сохранённый код был повреждён, начат чистый.{' '}
          <button
            type="button"
            className="btn btn--small"
            onClick={() => downloadText('gprep-code-corrupt.json', codeStore.corruptRaw() ?? '')}
          >
            Скачать повреждённые данные
          </button>{' '}
          <button type="button" className="btn btn--small" onClick={() => codeStore.dismissRecovered()}>
            Закрыть
          </button>
        </div>
      )}
    </>
  );
}
```

`site/src/app/Banners.code.test.tsx`:

```tsx
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { codeActions } from '../progress/codeStore';
import { Banners } from './Banners';

afterEach(() => vi.restoreAllMocks());

describe('Banners: code storage', () => {
  it('stays quiet while code saves fine', () => {
    render(<Banners />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('warns when the code cannot be written', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });
    render(<Banners />);
    act(() => codeActions.recordSubmit('w01-01', { at: 'x', date: '2027-01-04', passed: 1, total: 2, verdict: 'wrong' }, null));
    expect(screen.getByRole('alert')).toHaveTextContent('Код не сохранится');
  });
});
```

**Step 6: Проверить**

Run: `npm test -w site -- src/progress src/app src/features/settings`
Expected: PASS.

Run: `npm run lint -w site && npm run typecheck -w site`
Expected: чисто.

**Step 7: Commit**

```bash
git add site/vitest.config.ts site/src/progress/io.ts site/src/progress/io.test.ts site/src/progress/io.code.node.test.ts site/src/progress/settings.ts site/src/progress/settings.test.ts site/src/test/setup.ts site/src/features/settings/SettingsPage.tsx site/src/features/settings/SettingsPage.test.tsx site/src/app/Banners.tsx site/src/app/Banners.code.test.tsx
git commit -m "feat(settings): export and import my code, split setting, code storage banners (TASK-005)"
```

---

## Task 8: `content/loaders.ts`: `testsLoaders`, `referenceLoaders`, заморозка карточки

ADR-011: `tests.json` идёт в клиент сырым (родной JSON-импорт Vite, один ленивый чанк на задачу), эталон — `solution.js?raw`, тоже лениво. `card.starter` — строка, а у строки `Object.freeze` бесполезен, поэтому замораживается **объект карточки** (уточнение к §14): после этого `card.starter = '…'` бросает `TypeError`.

**Files:**
- Modify: `site/src/content/loaders.ts`
- Create: `site/src/content/loaders.test.ts`

**Step 1: Падающий тест**

`site/src/content/loaders.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { problems } from './index';
import { cardLoaders, referenceLoaders, testsLoaders } from './loaders';

const withTests = problems.filter((p) => p.hasTests).map((p) => p.id);

describe('testsLoaders / referenceLoaders', () => {
  it('have a loader for exactly the cards the index marks hasTests', () => {
    expect(withTests.length).toBeGreaterThanOrEqual(33);
    expect([...testsLoaders.keys()].sort()).toEqual([...withTests].sort());
    expect([...referenceLoaders.keys()].sort()).toEqual([...withTests].sort());
  });

  it('load raw tests.json (generators are not expanded) and the reference source', async () => {
    const tests = await testsLoaders.get('w01-01')!();
    expect(tests).toMatchObject({ function: 'pairWithTargetSum' });
    expect(JSON.stringify(tests)).toContain('"$gen"');
    expect(await referenceLoaders.get('w01-01')!()).toContain('export function pairWithTargetSum');
  });

  it('find ladder cards by their short id', () => {
    expect(testsLoaders.has('hash-map-l1-1')).toBe(true);
  });
});

describe('cardLoaders', () => {
  it('hand out a frozen card: nothing can overwrite the starter code (D5)', async () => {
    const card = await cardLoaders.get('w01-01')!();
    expect(Object.isFrozen(card)).toBe(true);
    expect(card.starter).toContain('pairWithTargetSum');
    expect(() => {
      (card as { starter: string | null }).starter = 'changed';
    }).toThrow(TypeError);
  });
});
```

Run: `npm test -w site -- src/content/loaders.test.ts`
Expected: FAIL (`testsLoaders` не экспортируется).

**Step 2: Реализация**

Заменить `site/src/content/loaders.ts` целиком:

```ts
// Lazy loaders: one chunk per card, per theory doc, and (TASK-005) per tests.json and per reference solution.
import type { ProblemCard, TestsFile, TheoryDoc } from './types';

const cardModules = import.meta.glob<ProblemCard>('../../../content/problems/*/problem.md', {
  query: '?card',
  import: 'default',
});
const ladderModules = import.meta.glob<ProblemCard>('../../../content/ladder/*/problem.md', {
  query: '?card',
  import: 'default',
});
const theoryModules = import.meta.glob<TheoryDoc>('../../../content/theory/*.md', {
  query: '?theory',
  import: 'default',
});
// ADR-011: tests.json comes raw (with $gen generators, expanded inside the worker): a perf case after resolve() is hundreds of KB.
const testsModules = import.meta.glob<TestsFile>('../../../content/{problems,ladder}/*/tests.json', { import: 'default' });
// The reference solution answers own cases that have no expected value.
const referenceModules = import.meta.glob<string>('../../../content/{problems,ladder}/*/solution.js', {
  query: '?raw',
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

/** problems/w01-01-pair-… -> w01-01; ladder/big-o-l0-1-min-max-sum -> big-o-l0-1 (the shortest prefix ending in -l<level>-<order>). */
const cardIdOf = (p: string) =>
  p.match(/problems\/((?:w\d{2}|pool)-\d{2})-/)?.[1] ?? p.match(/ladder\/(.+?-l\d-\d+)-/)?.[1];

/** The starter code of a card is read-only for the whole app: only the content author changes it (D5). */
const frozen = <T extends object>(load: () => Promise<T>) => async (): Promise<Readonly<T>> => Object.freeze(await load());

export const cardLoaders = new Map(
  [...byId({ ...cardModules, ...ladderModules }, cardIdOf)].map(([id, load]) => [id, frozen(load)] as const),
);
export const theoryLoaders = byId(theoryModules, (p) => p.match(/theory\/([a-z0-9-]+)\.md$/)?.[1]);
export const testsLoaders = byId(testsModules, cardIdOf);
export const referenceLoaders = byId(referenceModules, cardIdOf);
```

**Step 3: Проверить**

Run: `npm test -w site -- src/content/loaders.test.ts`
Expected: PASS.

Run: `npm run typecheck -w site && npm test -w site`
Expected: чисто, всё зелёное (карточки теперь `Readonly<ProblemCard>`; если `tsc` ругнётся на присвоение типа в `content/hooks.ts` — `use(cached(...))` возвращает `Readonly<ProblemCard>`, что совместимо с `ProblemCard | null` по чтению; при ошибке приведите тип возврата `useProblemCard` к `Readonly<ProblemCard> | null` и поправьте сигнатуры, где он принимается).

**Step 4: Commit**

```bash
git add site/src/content/loaders.ts site/src/content/loaders.test.ts
git commit -m "feat(content): lazy loaders for tests.json and reference solutions, frozen cards (TASK-005)"
```

---

## Task 9: Раннер: `protocol.ts`, `verdict.ts`, `execute.ts` и паритет с инструментами

Чистое ядро прогона, без Worker API. Код ниже прогнан в Node на всех 33 карточках: эталон проходит `submit` 33 из 33, стартовый код не проходит (кроме двух правок владельца, см. шаг 0).

**Files:**
- Create: `site/src/features/problem/solve/runner/protocol.ts`
- Create: `site/src/features/problem/solve/runner/verdict.ts`, `verdict.test.ts`
- Create: `site/src/features/problem/solve/runner/execute.ts`, `execute.node.test.ts`
- Create: `site/src/features/problem/solve/runner/testkit.ts` (только для тестов)
- Create: `site/src/features/problem/solve/runner/parity.node.test.ts`

**Step 0: Решить судьбу правок владельца в `starter.js`**

> **Решено владельцем 2026-12-10:** стартовый код `w00-01` и `w00-02` откачен, рабочая копия чистая; шаг 0 не нужен, если `git status` не показывает правок в `content/**/starter.js`. `closeBrackets` остаётся (D4 не нарушает). Исключение зоны `features/A → features/B` для `roadmap/routeModel.ts` принято.

Паритет проверяет, что **закоммиченный** стартовый код карточки не решает задачу. У `w00-01` и `w00-02` в рабочей копии лежат готовые решения. Это ровно та ситуация, которую D5 запрещает (код пользователя в `starter.js`).

Остановитесь и попросите владельца выбрать (ничего не удаляйте без ответа):

1. **Рекомендуется:** сохранить его код, вернуть стартовые файлы:
   ```bash
   mkdir -p ~/gprep-my-code && cp content/problems/w00-01-best-single-flip/starter.js ~/gprep-my-code/w00-01.js && cp content/problems/w00-02-repeated-badge-scan/starter.js ~/gprep-my-code/w00-02.js
   git checkout -- content/problems/w00-01-best-single-flip/starter.js content/problems/w00-02-repeated-badge-scan/starter.js
   ```
   После Task 16 владелец вставит свой код в редактор режима решения, и он окажется в `gprep.code`.
2. Оставить правки в рабочей копии, но тогда тест паритета для этих двух карточек проверять по `git show HEAD:<путь>`; план этого не предусматривает, нужен отдельный шаг.

Дальше план исходит из варианта 1: `git status` не показывает изменений в `content/`.

**Step 1: Протокол**

`site/src/features/problem/solve/runner/protocol.ts`:

```ts
import type { TestsFile } from '../../../../content/types';
import type { CustomCase } from '../../../../domain/customCases';
import type { Verdict } from '../../../../domain/types';

export type RunMode = 'run' | 'submit';

/** What the page sends to the worker. `reference` is the solution.js source, only for custom cases without `expected`. */
export interface RunRequest {
  code: string;
  reference?: string;
  tests: TestsFile;
  mode: RunMode;
  custom: CustomCase[];
}

export interface PlannedCase {
  name: string;
  source: 'card' | 'custom';
  perf: boolean;
  timeLimitMs: number | null;
}

export interface CaseEntry {
  name: string;
  source: 'card' | 'custom';
  perf: boolean;
  ok: boolean;
  ms: number;
  error?: string;
  got?: unknown;
  expected?: unknown;
  /** Arguments as written in tests.json (not for perf cases: they are generated and huge). */
  input?: unknown;
  /** A custom case without `expected`: `expected` holds the reference answer. */
  vsReference?: boolean;
  /** The watchdog aborted the run on this case. */
  tle?: boolean;
  logs: string[];
  logsTruncated: boolean;
}

export type WorkerMessage =
  | { type: 'start' }
  | { type: 'load-error'; kind: 'syntax' | 'runtime'; message: string; line: number | null }
  | { type: 'case-start'; i: number }
  | { type: 'case'; i: number; entry: CaseEntry }
  | { type: 'done' };

export interface RunReport {
  status: 'done' | 'unavailable';
  mode: RunMode;
  verdict: Verdict | null;
  loadError: { kind: 'syntax' | 'runtime' | 'timeout'; message: string; line: number | null } | null;
  planned: PlannedCase[];
  /** One slot per planned case; null = never started (an earlier case hung, or the code did not load). */
  entries: (CaseEntry | null)[];
  passed: number;
  total: number;
  ms: number;
  at: string;
  message?: string;
}
```

**Step 2: Вердикты (тест, затем код)**

`verdict.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import type { CaseEntry } from './protocol';
import { verdictOf, verdictOfEntry } from './verdict';

const entry = (patch: Partial<CaseEntry> = {}): CaseEntry =>
  ({ name: 'c', source: 'card', perf: false, ok: true, ms: 1, logs: [], logsTruncated: false, ...patch });

describe('verdictOfEntry', () => {
  it.each([
    [{}, null],
    [{ ok: false, error: 'Wrong answer' }, 'wrong'],
    [{ ok: false, error: 'Time limit exceeded: 300 ms > 250 ms' }, 'tle'],
    [{ ok: false, tle: true, error: 'x' }, 'tle'],
    [{ ok: false, error: 'TypeError: x is not a function' }, 'runtime'],
  ])('%j -> %s', (patch, expected) => {
    expect(verdictOfEntry(entry(patch as Partial<CaseEntry>))).toBe(expected);
  });
});

describe('verdictOf', () => {
  it('is accepted when every case passed', () => {
    expect(verdictOf([entry(), entry()])).toBe('accepted');
  });

  it('is decided by the first failing case', () => {
    expect(verdictOf([entry(), entry({ ok: false, error: 'Wrong answer' }), entry({ ok: false, tle: true })])).toBe('wrong');
  });

  it('treats a case that never started as an aborted run', () => {
    expect(verdictOf([entry(), null])).toBe('tle');
  });
});
```

`verdict.ts`:

```ts
import type { Verdict } from '../../../../domain/types';
import type { CaseEntry } from './protocol';

/** Why one case failed; null when it passed. */
export function verdictOfEntry(entry: CaseEntry): Verdict | null {
  if (entry.ok) return null;
  if (entry.tle || entry.error?.startsWith('Time limit exceeded')) return 'tle';
  if (entry.error === 'Wrong answer') return 'wrong';
  return 'runtime';
}

/** The verdict of a whole run: the first failing case decides, like on LeetCode. */
export function verdictOf(entries: (CaseEntry | null)[]): Verdict {
  for (const entry of entries) {
    if (entry === null) return 'tle'; // a case that never started means the run was aborted
    const v = verdictOfEntry(entry);
    if (v) return v;
  }
  return 'accepted';
}
```

Run: `npm test -w site -- src/features/problem/solve/runner/verdict.test.ts`
Expected: PASS.

**Step 3: Тесты ядра (падают)**

`testkit.ts` (используется только тестами):

```ts
import type { TestsFile } from '../../../../content/types';
import type { CustomCase } from '../../../../domain/customCases';
import { execute } from './execute';
import type { CaseEntry, RunMode, WorkerMessage } from './protocol';

/** Node has no blob: imports; a data: URL does the same job for a test. */
export const importFromData = (source: string) =>
  import(/* @vite-ignore */ `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`) as Promise<Record<string, unknown>>;

export async function run(code: string, tests: TestsFile, mode: RunMode, custom: CustomCase[] = [], reference?: string) {
  const messages: WorkerMessage[] = [];
  await execute({ code, tests, mode, custom, reference }, { importModule: importFromData, post: (m) => messages.push(m) });
  return {
    messages,
    entries: messages.filter((m): m is Extract<WorkerMessage, { type: 'case' }> => m.type === 'case').map((m) => m.entry as CaseEntry),
    loadError: messages.find((m): m is Extract<WorkerMessage, { type: 'load-error' }> => m.type === 'load-error') ?? null,
  };
}
```

`execute.node.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import type { TestsFile } from '../../../../content/types';
import { explainError, planCases, stripImports } from './execute';
import { run } from './testkit';

const tests: TestsFile = {
  function: 'double', compare: 'exact',
  cases: [
    { name: 'ex-1', example: true, args: [2], expected: 4 },
    { name: 'ex-2', example: true, args: [0], expected: 0 },
    { name: 'hidden', args: [5], expected: 10 },
    { name: 'perf', perf: true, timeLimitMs: 250, args: [7], expected: 14 },
  ],
};
const good = 'export function double(x) { return x * 2; }';

describe('which cases run', () => {
  it('Run: examples and own cases. Submit: every card case and no own cases (D2)', () => {
    const own = [{ name: 'Мой 1', args: [3] }];
    expect(planCases(tests, 'run', own).map((c) => c.name)).toEqual(['ex-1', 'ex-2', 'Мой 1']);
    expect(planCases(tests, 'submit', own).map((c) => c.name)).toEqual(['ex-1', 'ex-2', 'hidden', 'perf']);
    expect(planCases(tests, 'submit', own).at(-1)).toMatchObject({ perf: true, timeLimitMs: 250, source: 'card' });
  });
});

describe('execute', () => {
  it('posts start, one case-start and case per case, then done', async () => {
    const { messages, entries } = await run(good, tests, 'submit');
    expect(messages.map((m) => m.type)).toEqual(['start', ...Array(4).fill(['case-start', 'case']).flat(), 'done']);
    expect(entries.map((e) => e.ok)).toEqual([true, true, true, true]);
    expect(entries[2].input).toEqual([5]);
    expect(entries[3].input).toBeUndefined(); // perf: generated, never echoed
  });

  it('reports a wrong answer with got and expected', async () => {
    const { entries } = await run('export function double(x) { return x + 1; }', tests, 'run');
    expect(entries[0]).toMatchObject({ ok: false, error: 'Wrong answer', got: 3, expected: 4 });
  });

  it('puts the shared classes in globals before importing the code (README contract)', async () => {
    const code = 'const probe = new ListNode(7);\nexport function double(x) { return probe.val * 0 + x * 2; }';
    const { entries, loadError } = await run(code, tests, 'run');
    expect(loadError).toBeNull();
    expect(entries.every((e) => e.ok)).toBe(true);
  });

  it('captures console output per case and cuts it at 200 lines', async () => {
    const code = 'export function double(x) { for (let i = 0; i < 300; i++) console.log("line", i); console.warn({ x }); return x * 2; }';
    const { entries } = await run(code, tests, 'run');
    expect(entries[0].logs).toHaveLength(200);
    expect(entries[0].logs[0]).toBe('line 0');
    expect(entries[0].logsTruncated).toBe(true);
    expect(entries[1].logs[0]).toBe('line 0'); // the buffer is per case
  });

  it('restores console after the run', async () => {
    const before = console.log;
    await run(good, tests, 'run');
    expect(console.log).toBe(before);
  });

  it('reports a syntax error as a load error and runs nothing', async () => {
    const { loadError, entries } = await run('export function double(x) { return ', tests, 'run');
    expect(loadError).toMatchObject({ kind: 'syntax' });
    expect(loadError?.message).toMatch(/SyntaxError/);
    expect(entries).toEqual([]);
  });

  it('reports a throw at the top level as a runtime load error', async () => {
    const { loadError } = await run('throw new Error("boom");', tests, 'run');
    expect(loadError).toMatchObject({ kind: 'runtime', message: 'Error: boom' });
  });

  it('explains a missing export', async () => {
    const { entries } = await run('function double(x) { return x * 2; }', tests, 'run');
    expect(entries[0].error).toBe('Функция double не экспортирована. Оставьте объявление с export, как в стартовом коде.');
    expect(entries[0].ok).toBe(false);
  });

  it('keeps going after an exception in one case', async () => {
    const code = 'export function double(x) { if (x === 2) throw new RangeError("deep"); return x * 2; }';
    const { entries } = await run(code, tests, 'run');
    expect(entries[0].error).toBe('RangeError: deep');
    expect(entries[1].ok).toBe(true);
  });

  it('turns an answer that cannot be sent into an error instead of killing the run', async () => {
    const { entries } = await run('export function double() { return () => 1; }', tests, 'run');
    expect(entries[0].ok).toBe(false);
    expect(entries[0].error).toMatch(/нельзя показать|Wrong answer/);
    expect(entries).toHaveLength(2);
  });
});

describe('own cases', () => {
  const reference = "import { ListNode } from '../../lib/structures.js';\nexport function double(x) { return x * 2; }";

  it('compare with expected when it is given', async () => {
    const { entries } = await run(good, tests, 'run', [{ name: 'Мой 1', args: [4], expected: 9 }]);
    expect(entries.at(-1)).toMatchObject({ source: 'custom', ok: false, error: 'Wrong answer', got: 8, expected: 9 });
  });

  it('ask the reference (imports stripped) when expected is empty', async () => {
    const { entries } = await run(good, tests, 'run', [{ name: 'Мой 1', args: [4] }], reference);
    expect(entries.at(-1)).toMatchObject({ source: 'custom', vsReference: true, ok: true, got: 8, expected: 8 });
    const wrong = await run('export function double(x) { return 0; }', tests, 'run', [{ name: 'Мой 1', args: [4] }], reference);
    expect(wrong.entries.at(-1)).toMatchObject({ vsReference: true, ok: false, error: 'Wrong answer', got: 0, expected: 8 });
  });

  it('say so when there is no reference', async () => {
    const { entries } = await run(good, tests, 'run', [{ name: 'Мой 1', args: [4] }]);
    expect(entries.at(-1)?.error).toMatch(/эталон недоступен/);
  });

  it('are not run by Submit', async () => {
    const { entries } = await run(good, tests, 'submit', [{ name: 'Мой 1', args: [4], expected: 999 }]);
    expect(entries.map((e) => e.name)).toEqual(['ex-1', 'ex-2', 'hidden', 'perf']);
  });

  it('work for class problems', async () => {
    const classTests: TestsFile = { class: 'Counter', compare: 'exact', cases: [{ name: 'e', example: true, ops: ['Counter', 'inc'], args: [[1], []], expected: [null, 2] }] };
    const code = 'export class Counter { constructor(n) { this.n = n; } inc() { return ++this.n; } }';
    const { entries } = await run(code, classTests, 'run', [{ name: 'Мой 1', ops: ['Counter', 'inc', 'inc'], args: [[5], [], []], expected: [null, 6, 7] }]);
    expect(entries.map((e) => e.ok)).toEqual([true, true]);
  });
});

describe('helpers', () => {
  it('stripImports removes single- and multi-line imports only', () => {
    const src = "import { A } from './a.js';\nimport {\n  B,\n  C,\n} from \"../b.js\"\nexport const x = 'import y from z';\n";
    expect(stripImports(src).trim()).toBe("export const x = 'import y from z';");
  });

  it('explainError keeps the prefixes that verdicts rely on', () => {
    expect(explainError('Wrong answer')).toBe('Wrong answer');
    expect(explainError('RangeError: Too many array reads: more than 100')).toMatch(/^RangeError: Too many array reads: more than 100\. .*O\(log n\)/);
  });
});
```

Run: `npm test -w site -- src/features/problem/solve/runner/execute.node.test.ts`
Expected: FAIL (нет `./execute`).

**Step 4: Реализация `execute.ts`**

`site/src/features/problem/solve/runner/execute.ts`:

```ts
// The pure core of a run: no Worker API, so the worker, the Node tests and the parity test run the same code.
import { MinHeap } from '../../../../../../content/lib/heap.js';
import { GraphNode, ListNode, TreeNode } from '../../../../../../content/lib/structures.js';
import { compareValues, evaluateCase, runCase, selectCases, type TestCase } from '../../../../../../tools/runner.js';
import type { TestsFile } from '../../../../content/types';
import type { CustomCase } from '../../../../domain/customCases';
import type { CaseEntry, PlannedCase, RunMode, RunRequest, WorkerMessage } from './protocol';

export interface ExecuteDeps {
  /** Turn module source into its exports. The worker uses a blob: URL, Node tests a data: URL. */
  importModule(source: string): Promise<Record<string, unknown>>;
  post(message: WorkerMessage): void;
}

const MAX_LOG_LINES = 200;
const MAX_LOG_CHARS = 16_000;

/** Reference solutions import the shared classes; in the worker they are globals instead (README). */
export function stripImports(source: string): string {
  return source.replace(/^[ \t]*import\s[^;]*?from\s*['"][^'"]+['"];?[ \t]*$/gm, '');
}

interface Job { planned: PlannedCase; testCase: TestCase }

function toTestCase(c: CustomCase): TestCase {
  const base = 'ops' in c ? { name: c.name, ops: c.ops, args: c.args } : { name: c.name, args: c.args };
  // `expected: undefined` would count as an expected value; the key must be absent for "ask the reference".
  return c.expected === undefined ? (base as TestCase) : ({ ...base, expected: c.expected } as TestCase);
}

function buildJobs(tests: TestsFile, mode: RunMode, custom: CustomCase[]): Job[] {
  const card = selectCases(tests.cases as TestCase[], mode === 'run' ? 'examples' : 'all').map((testCase): Job => ({
    planned: { name: testCase.name, source: 'card', perf: Boolean(testCase.perf), timeLimitMs: testCase.timeLimitMs ?? null },
    testCase,
  }));
  // D2: Submit runs the card's cases only; own cases are for Run.
  const own = mode === 'run'
    ? custom.map((c): Job => ({ planned: { name: c.name, source: 'custom', perf: false, timeLimitMs: null }, testCase: toTestCase(c) }))
    : [];
  return [...card, ...own];
}

/** The cases a run will execute, in order. The client uses it to label cases that never started. */
export const planCases = (tests: TestsFile, mode: RunMode, custom: CustomCase[]): PlannedCase[] =>
  buildJobs(tests, mode, custom).map((j) => j.planned);

const errorText = (err: unknown) => `${(err as Error)?.name ?? 'Error'}: ${(err as Error)?.message ?? err}`;
const round = (ms: number) => Math.round(ms * 100) / 100;

export function describeLoadError(err: unknown): { kind: 'syntax' | 'runtime'; message: string; line: number | null } {
  const e = err as { name?: string; message?: string; stack?: string; lineNumber?: number; line?: number } | null;
  const fromStack = e?.stack?.match(/(?:blob|data):\S*?:(\d+):\d+/)?.[1];
  const line = e?.lineNumber ?? e?.line ?? (fromStack ? Number(fromStack) : null);
  return {
    kind: e?.name === 'SyntaxError' ? 'syntax' : 'runtime',
    message: e?.message ? `${e.name}: ${e.message}` : String(err),
    line: typeof line === 'number' && line > 0 ? line : null,
  };
}

/** Friendlier text for the errors people hit most; the prefixes that verdicts rely on stay intact. */
export function explainError(error: string): string {
  const missing = error.match(/^Error: (Function|Class) (\S+) is not exported/);
  if (missing) {
    const what = missing[1] === 'Function' ? 'Функция' : 'Класс';
    return `${what} ${missing[2]} не экспортирована. Оставьте объявление с export, как в стартовом коде.`;
  }
  if (/Too many (array reads|calls)/.test(error)) return `${error}. Решение перебирает данные линейно; нужен O(log n).`;
  return error;
}

function runAgainstReference(mod: Record<string, unknown>, ref: Record<string, unknown> | null, tests: TestsFile, testCase: TestCase): CaseEntry {
  const mode = testCase.compare ?? tests.compare ?? 'exact';
  const entry: CaseEntry = {
    name: testCase.name, source: 'custom', perf: false, ok: false, ms: 0, vsReference: true, logs: [], logsTruncated: false,
  };
  if (!ref) {
    entry.error = 'Error: эталон недоступен, добавьте поле «Ожидается»';
    return entry;
  }
  try {
    entry.expected = evaluateCase(ref, tests, testCase).got;
  } catch (err) {
    entry.error = `Эталон не ответил: ${errorText(err)}`;
    return entry;
  }
  try {
    const { got, ms } = evaluateCase(mod, tests, testCase);
    entry.ms = round(ms);
    entry.got = got;
    entry.ok = compareValues(got, entry.expected, mode);
    if (!entry.ok) entry.error = 'Wrong answer';
  } catch (err) {
    entry.error = errorText(err);
  }
  return entry;
}

function captureConsole() {
  const methods = ['log', 'info', 'warn', 'error', 'debug'] as const;
  const target = console as unknown as Record<string, unknown>;
  const saved = methods.map((m) => [m, target[m]] as const);
  const lines: string[] = [];
  let chars = 0;
  let truncated = false;
  const show = (v: unknown) => {
    if (typeof v === 'string') return v;
    try {
      return JSON.stringify(v) ?? String(v);
    } catch {
      return String(v);
    }
  };
  for (const m of methods) {
    target[m] = (...args: unknown[]) => {
      if (lines.length >= MAX_LOG_LINES || chars >= MAX_LOG_CHARS) {
        truncated = true;
        return;
      }
      const line = args.map(show).join(' ');
      chars += line.length;
      lines.push(line);
    };
  }
  return {
    lines,
    isTruncated: () => truncated,
    restore() {
      for (const [m, fn] of saved) target[m] = fn;
    },
  };
}

/** postMessage cannot carry functions or cycles; one bad answer must not kill the whole run. */
function clonable(entry: CaseEntry): CaseEntry {
  try {
    structuredClone(entry);
    return entry;
  } catch {
    return { ...entry, ok: false, got: undefined, expected: undefined, error: 'Error: результат нельзя показать (функция или циклическая структура?)' };
  }
}

export async function execute(req: RunRequest, deps: ExecuteDeps): Promise<void> {
  deps.post({ type: 'start' });
  // README: the shared classes are globals, installed before the user's code is imported.
  Object.assign(globalThis, { ListNode, TreeNode, GraphNode, MinHeap });

  let mod: Record<string, unknown>;
  try {
    mod = await deps.importModule(req.code);
  } catch (err) {
    deps.post({ type: 'load-error', ...describeLoadError(err) });
    return;
  }

  const jobs = buildJobs(req.tests, req.mode, req.custom);
  let ref: Record<string, unknown> | null = null;
  const needsReference = jobs.some((j) => j.planned.source === 'custom' && !('expected' in j.testCase));
  if (needsReference && req.reference) {
    try {
      ref = await deps.importModule(stripImports(req.reference));
    } catch {
      ref = null;
    }
  }

  for (const [i, { planned, testCase }] of jobs.entries()) {
    deps.post({ type: 'case-start', i });
    const log = captureConsole();
    let entry: CaseEntry;
    try {
      entry = planned.source === 'custom' && !('expected' in testCase)
        ? runAgainstReference(mod, ref, req.tests, testCase)
        : { ...runCase(mod, req.tests, testCase), source: planned.source, logs: [], logsTruncated: false };
    } finally {
      log.restore();
    }
    entry.logs = log.lines;
    entry.logsTruncated = log.isTruncated();
    if (!planned.perf) entry.input = 'ops' in testCase ? { ops: testCase.ops, args: testCase.args } : testCase.args;
    if (entry.error) entry.error = explainError(entry.error);
    deps.post({ type: 'case', i, entry: clonable(entry) });
  }
  deps.post({ type: 'done' });
}
```

**Step 5: Паритет с инструментами**

`site/src/features/problem/solve/runner/parity.node.test.ts`:

```ts
// The same guarantee as `npm run verify`, but through the code the site runs: for every card with tests.json
// the reference solution is accepted and the starter code is not.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { TestsFile } from '../../../../content/types';
import { stripImports } from './execute';
import { run } from './testkit';
import { verdictOf } from './verdict';

const CONTENT = path.resolve(__dirname, '../../../../../../content');
const cards = ['problems', 'ladder'].flatMap((folder) =>
  readdirSync(path.join(CONTENT, folder))
    .filter((d) => existsSync(path.join(CONTENT, folder, d, 'tests.json')))
    .map((d) => ({ dir: d, base: path.join(CONTENT, folder, d) })),
);

describe('parity with tools/verify (every card with tests.json)', () => {
  it('finds all of them', () => {
    expect(cards.length).toBeGreaterThanOrEqual(33);
  });

  it.each(cards)('$dir: the solution is accepted, the starter is not', async ({ base }) => {
    const tests = JSON.parse(readFileSync(path.join(base, 'tests.json'), 'utf8')) as TestsFile;
    const solution = stripImports(readFileSync(path.join(base, 'solution.js'), 'utf8'));
    const starter = readFileSync(path.join(base, 'starter.js'), 'utf8');

    const good = await run(solution, tests, 'submit');
    expect(good.loadError).toBeNull();
    expect(good.entries.filter((e) => !e.ok).map((e) => `${e.name}: ${e.error}`)).toEqual([]);
    expect(verdictOf(good.entries)).toBe('accepted');

    const bad = await run(starter, tests, 'submit');
    expect(verdictOf(bad.entries)).not.toBe('accepted');
  }, 60_000);
});
```

**Step 6: Запустить**

Run: `npm test -w site -- src/features/problem/solve/runner`
Expected: PASS: `verdict.test.ts`, `execute.node.test.ts` и 33 строки паритета. Если паритет для `w00-01` или `w00-02` упал на «starter is not accepted», значит шаг 0 не выполнен.

Если в паритете эталон упал на перф-кейсе с `Time limit exceeded` (машина занята параллельными воркерами Vitest), перезапустите один файл: `npm test -w site -- src/features/problem/solve/runner/parity.node.test.ts`. Лимиты откалиброваны с запасом 25× к эталону в Node.

Run: `npm run lint -w site && npm run typecheck -w site`
Expected: чисто. (До Task 18 запрета на `tools/` в `src` ещё нет.)

**Step 7: Commit**

```bash
git add site/src/features/problem/solve/runner/protocol.ts site/src/features/problem/solve/runner/verdict.ts site/src/features/problem/solve/runner/verdict.test.ts site/src/features/problem/solve/runner/execute.ts site/src/features/problem/solve/runner/execute.node.test.ts site/src/features/problem/solve/runner/testkit.ts site/src/features/problem/solve/runner/parity.node.test.ts
git commit -m "feat(solve): pure run core with parity over all cards that have tests (TASK-005)"
```

---

## Task 10: Раннер: `worker.ts` и `client.ts` (сторож)

Воркер — тонкая обёртка над `execute`; клиент создаёт свежий воркер на каждый запуск и обрывает его `terminate()` по сторожу: `perf` — `timeLimitMs × 4` (как в `verify.mjs`), остальные кейсы — 2 с, загрузка кода — 2 с, весь прогон — 20 с. Логика клиента проверена в Node на фейковом воркере: зависший кейс обрывается за заданное время, предыдущие результаты сохраняются.

**Files:**
- Create: `site/src/features/problem/solve/runner/worker.ts`
- Create: `site/src/features/problem/solve/runner/client.ts`, `client.test.ts`

**Step 1: Тест клиента (падает)**

`client.test.ts` (реальные таймеры и маленькие пороги: импорт через `data:` идёт через настоящий цикл событий Node, фейковые таймеры тут не годятся):

```ts
import { describe, expect, it } from 'vitest';
import type { TestsFile } from '../../../../content/types';
import { WATCHDOG, buildReport, startRun, type WorkerLike } from './client';
import { execute } from './execute';
import type { RunRequest, WorkerMessage } from './protocol';
import { importFromData } from './testkit';

const tests: TestsFile = {
  function: 'double', compare: 'exact',
  cases: [
    { name: 'a', example: true, args: [1], expected: 2 },
    { name: 'b', example: true, args: [2], expected: 4 },
    { name: 'perf', perf: true, timeLimitMs: 50, args: [3], expected: 6 },
  ],
};
const good = 'export function double(x) { return x * 2; }';
const req = (mode: 'run' | 'submit' = 'submit', code = good): RunRequest => ({ code, tests, mode, custom: [] });
const FAST = { bootMs: 3000, loadMs: 150, caseMs: 150, perfFactor: 4, totalMs: 3000 };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A worker that runs `execute` for real, but may "hang" (go silent for good) when a given case starts. */
function fakeWorker(hangOn: number | null = null): WorkerLike & { dead: boolean } {
  const w: WorkerLike & { dead: boolean } = {
    dead: false, onmessage: null, onerror: null,
    terminate() { w.dead = true; },
    postMessage(request) {
      queueMicrotask(() => {
        void execute(request, {
          importModule: importFromData,
          post: (m: WorkerMessage) => {
            if (w.dead) return;
            w.onmessage?.({ data: m });
            if (m.type === 'case-start' && m.i === hangOn) w.dead = true;
          },
        });
      });
    },
  };
  return w;
}

describe('startRun', () => {
  it('collects a full run and terminates the worker', async () => {
    const w = fakeWorker();
    const report = await startRun(req(), { createWorker: () => w, watchdog: FAST }).result;
    expect(report).toMatchObject({ status: 'done', verdict: 'accepted', passed: 3, total: 3 });
    expect(w.dead).toBe(true);
  });

  it('aborts a hung plain case after caseMs and keeps the earlier results', async () => {
    const report = await startRun(req(), { createWorker: () => fakeWorker(1), watchdog: FAST }).result;
    expect(report.entries[0]?.ok).toBe(true);
    expect(report.entries[1]).toMatchObject({ ok: false, tle: true, name: 'b' });
    expect(report.entries[2]).toBeNull(); // never started
    expect(report.verdict).toBe('tle');
    expect(report.passed).toBe(1);
  });

  it('gives a perf case timeLimitMs x perfFactor, not the plain limit', async () => {
    const t0 = performance.now();
    const report = await startRun(req(), { createWorker: () => fakeWorker(2), watchdog: { ...FAST, caseMs: 1500 } }).result;
    const elapsed = performance.now() - t0;
    expect(report.entries[2]).toMatchObject({ tle: true, perf: true });
    expect(elapsed).toBeGreaterThanOrEqual(190); // 50 ms x 4
    expect(elapsed).toBeLessThan(1200); // well before the plain 1500 ms
  });

  it('aborts code that hangs while loading (a top-level loop)', async () => {
    const w = fakeWorker();
    w.postMessage = () => queueMicrotask(() => w.onmessage?.({ data: { type: 'start' } })); // starts, then never answers
    const report = await startRun(req(), { createWorker: () => w, watchdog: FAST }).result;
    expect(report).toMatchObject({ verdict: 'tle', loadError: { kind: 'timeout' } });
  });

  it('caps the whole run even when every case stays within its own limit', async () => {
    const w = fakeWorker();
    w.postMessage = () => queueMicrotask(() => {
      w.onmessage?.({ data: { type: 'start' } });
      let i = 0;
      const tick = () => {
        if (w.dead) return;
        w.onmessage?.({ data: { type: 'case-start', i: i++ % 3 } });
        setTimeout(tick, 60);
      };
      tick();
    });
    const t0 = performance.now();
    const report = await startRun(req(), { createWorker: () => w, watchdog: { ...FAST, totalMs: 400, loadMs: 5000 } }).result;
    expect(report.verdict).toBe('tle');
    expect(performance.now() - t0).toBeLessThan(1500);
  });

  it('reports the worker as unavailable when it cannot be created', async () => {
    const report = await startRun(req(), { createWorker: () => { throw new Error('no worker'); } }).result;
    expect(report).toMatchObject({ status: 'unavailable', message: 'Error: no worker' });
  });

  it('reports unavailable when the worker script fails before saying anything', async () => {
    const w = fakeWorker();
    w.postMessage = () => queueMicrotask(() => w.onerror?.({ message: 'blocked' }));
    const report = await startRun(req(), { createWorker: () => w, watchdog: FAST }).result;
    expect(report).toMatchObject({ status: 'unavailable', message: 'blocked' });
  });

  it('cancel() stops the worker and the result never settles', async () => {
    const w = fakeWorker(0);
    const handle = startRun(req(), { createWorker: () => w, watchdog: FAST });
    let settled = false;
    void handle.result.then(() => { settled = true; });
    handle.cancel();
    await sleep(400);
    expect(w.dead).toBe(true);
    expect(settled).toBe(false);
  });

  it('reports a syntax error from the worker', async () => {
    const report = await startRun(req('submit', 'export function ('), { createWorker: () => fakeWorker(), watchdog: FAST }).result;
    expect(report).toMatchObject({ verdict: 'compile', loadError: { kind: 'syntax' }, passed: 0, total: 3 });
  });

  it('has sane production limits', () => {
    expect(WATCHDOG).toEqual({ bootMs: 10_000, loadMs: 2_000, caseMs: 2_000, perfFactor: 4, totalMs: 20_000 });
  });
});

describe('buildReport', () => {
  it('maps a timeout while loading to tle and a runtime error to runtime', () => {
    const base = { mode: 'run' as const, planned: [], entries: [], ms: 1, at: 'x' };
    expect(buildReport({ ...base, loadError: { kind: 'timeout', message: '', line: null } }).verdict).toBe('tle');
    expect(buildReport({ ...base, loadError: { kind: 'runtime', message: '', line: null } }).verdict).toBe('runtime');
  });
});
```

Run: `npm test -w site -- src/features/problem/solve/runner/client.test.ts`
Expected: FAIL (нет `./client`).

**Step 2: `client.ts`**

`site/src/features/problem/solve/runner/client.ts`:

```ts
// Runs the user's code in a fresh module worker and watches it from outside: a synchronous loop cannot be
// interrupted from within, so the page calls terminate().
import type { Verdict } from '../../../../domain/types';
import { planCases } from './execute';
import type { CaseEntry, PlannedCase, RunMode, RunReport, RunRequest, WorkerMessage } from './protocol';
import { verdictOf } from './verdict';

export interface WorkerLike {
  postMessage(message: RunRequest): void;
  terminate(): void;
  onmessage: ((event: { data: WorkerMessage }) => void) | null;
  onerror: ((event: { message?: string }) => void) | null;
}

export interface Watchdog {
  /** From postMessage until the worker says anything: a worker that never starts means "unavailable". */
  bootMs: number;
  /** Importing the user's code (a top-level infinite loop shows up here). */
  loadMs: number;
  /** One non-perf case. */
  caseMs: number;
  /** A perf case may take timeLimitMs x perfFactor, as in tools/verify.mjs. */
  perfFactor: number;
  /** The whole run. */
  totalMs: number;
}

export const WATCHDOG: Watchdog = { bootMs: 10_000, loadMs: 2_000, caseMs: 2_000, perfFactor: 4, totalMs: 20_000 };

export interface RunHandle {
  result: Promise<RunReport>;
  /** Stop and forget: the result never settles. Used when the user leaves the page. */
  cancel(): void;
}

export interface StartOptions {
  createWorker?: () => WorkerLike;
  watchdog?: Partial<Watchdog>;
  now?: () => Date;
}

// The literal `new Worker(new URL(...), { type: 'module' })` is what Vite recognises and bundles.
// Not `?worker&inline`: an inline worker is a blob: script, which `script-src 'self'` blocks.
const createModuleWorker = (): WorkerLike =>
  new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }) as unknown as WorkerLike;

type LoadError = NonNullable<RunReport['loadError']>;

export function buildReport(input: {
  mode: RunMode; planned: PlannedCase[]; entries: (CaseEntry | null)[]; loadError: LoadError | null; ms: number; at: string;
}): RunReport {
  const { loadError, entries } = input;
  const verdict: Verdict = loadError
    ? ({ syntax: 'compile', runtime: 'runtime', timeout: 'tle' } as const)[loadError.kind]
    : verdictOf(entries);
  return {
    status: 'done', mode: input.mode, verdict, loadError, planned: input.planned, entries,
    passed: entries.filter((e) => e?.ok).length, total: input.planned.length, ms: input.ms, at: input.at,
  };
}

export function startRun(req: RunRequest, options: StartOptions = {}): RunHandle {
  const dog = { ...WATCHDOG, ...options.watchdog };
  const now = options.now ?? (() => new Date());
  const planned = planCases(req.tests, req.mode, req.custom);
  const entries: (CaseEntry | null)[] = planned.map(() => null);
  const started = performance.now();
  let loadError: LoadError | null = null;
  let current: number | null = null;
  let finished = false;
  let heard = false;
  let worker: WorkerLike | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let settle!: (report: RunReport) => void;
  const result = new Promise<RunReport>((resolve) => {
    settle = resolve;
  });

  const report = (extra: Partial<RunReport> = {}): RunReport => ({
    ...buildReport({ mode: req.mode, planned, entries, loadError, ms: Math.round(performance.now() - started), at: now().toISOString() }),
    ...extra,
  });
  const stop = () => {
    finished = true;
    clearTimeout(timer);
    clearTimeout(totalTimer);
    worker?.terminate();
  };
  const finish = (extra?: Partial<RunReport>) => {
    if (finished) return;
    stop();
    settle(report(extra));
  };
  const arm = (ms: number, onFire: () => void) => {
    clearTimeout(timer);
    timer = setTimeout(onFire, ms);
  };
  const abort = (why: string) => {
    if (current !== null) {
      const p = planned[current];
      entries[current] = {
        name: p.name, source: p.source, perf: p.perf, ok: false, ms: 0, tle: true, logs: [], logsTruncated: false,
        error: `Time limit exceeded: выполнение прервано (${why})`,
      };
    } else {
      loadError = { kind: 'timeout', message: `Код не загрузился: выполнение прервано (${why})`, line: null };
    }
    finish();
  };
  const caseLimit = (p: PlannedCase) => (p.perf ? (p.timeLimitMs ?? 1000) * dog.perfFactor : dog.caseMs);

  try {
    worker = (options.createWorker ?? createModuleWorker)();
  } catch (err) {
    finished = true;
    settle(report({ status: 'unavailable', message: String(err) }));
    return { result, cancel: () => undefined };
  }

  worker.onmessage = ({ data }) => {
    if (finished) return;
    heard = true;
    switch (data.type) {
      case 'start':
        arm(dog.loadMs, () => abort(`загрузка кода дольше ${dog.loadMs} мс`));
        break;
      case 'load-error':
        loadError = { kind: data.kind, message: data.message, line: data.line };
        finish();
        break;
      case 'case-start': {
        current = data.i;
        const limit = caseLimit(planned[data.i]);
        arm(limit, () => abort(`дольше ${limit} мс`));
        break;
      }
      case 'case':
        entries[data.i] = data.entry;
        current = null;
        clearTimeout(timer);
        break;
      case 'done':
        finish();
        break;
    }
  };
  worker.onerror = (event) => {
    // Before the first message the script itself failed to start (blocked, not found). Later errors are the user's.
    if (!heard) finish({ status: 'unavailable', message: event.message ?? 'worker error' });
  };
  arm(dog.bootMs, () => finish({ status: 'unavailable', message: 'воркер не ответил' }));
  const totalTimer = setTimeout(() => abort(`весь прогон дольше ${dog.totalMs} мс`), dog.totalMs);
  worker.postMessage(req);
  return { result, cancel: stop };
}
```

**Step 3: `worker.ts`**

`site/src/features/problem/solve/runner/worker.ts`:

```ts
// The worker: no DOM, no localStorage, no cookies. All the logic is in execute.ts; this file only wires messages.
import { execute } from './execute';
import type { RunRequest, WorkerMessage } from './protocol';

const ctx = self as unknown as {
  onmessage: ((e: MessageEvent<RunRequest>) => void) | null;
  postMessage(message: WorkerMessage): void;
};

/** The user's code arrives as text and becomes a module through a blob: URL (no eval, no new Function). */
async function importFromBlob(source: string): Promise<Record<string, unknown>> {
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
  try {
    return await import(/* @vite-ignore */ url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

ctx.onmessage = (e) => {
  void execute(e.data, { importModule: importFromBlob, post: (m) => ctx.postMessage(m) }).catch((err) => {
    ctx.postMessage({ type: 'load-error', kind: 'runtime', message: String(err), line: null });
  });
};
```

**Step 4: Проверить**

Run: `npm test -w site -- src/features/problem/solve/runner`
Expected: PASS (`client.test.ts`, `execute.node.test.ts`, `verdict.test.ts`, паритет).

Run: `npm run lint -w site && npm run typecheck -w site`
Expected: чисто.

Run: `npm run build -w site`
Expected: сборка проходит; рядом с чанками в `dist/assets/` пока нет `worker-*.js` для `client.ts`, потому что `client.ts` пока никто не импортирует (его подключает Task 15). Это нормально.

**Step 5: Commit**

```bash
git add site/src/features/problem/solve/runner/worker.ts site/src/features/problem/solve/runner/client.ts site/src/features/problem/solve/runner/client.test.ts
git commit -m "feat(solve): module worker and watchdog client (TASK-005)"
```

---

## Task 11: CodeMirror 6: пакеты, закрытый список расширений, обёртка

Единственное место, где импортируется `@codemirror/*`: `features/problem/solve/editor/`. Пакеты (версии актуальны на 2026-12-10, стиль репозитория — каретки `^`): `@codemirror/state`, `view`, `commands`, `language`, `lang-javascript`, `search`, `autocomplete` (нужен только ради `closeBrackets`, он живёт там), `@lezer/highlight`.

**Files:**
- Modify: `site/package.json`, `package-lock.json`
- Create: `site/src/features/problem/solve/editor/theme.ts`
- Create: `site/src/features/problem/solve/editor/extensions.ts`, `extensions.node.test.ts`
- Create: `site/src/features/problem/solve/editor/CodeEditor.tsx`, `CodeEditor.test.tsx`
- Modify: `site/src/test/setup.ts` (заглушки геометрии для jsdom)
- Create: `site/src/test/editor.ts`

**Step 1: Установить пакеты**

Run:
```bash
npm install -w site @codemirror/state@^6.7.6 @codemirror/view@^6.44.3 @codemirror/commands@^6.11.2 @codemirror/language@^6.13.1 @codemirror/lang-javascript@^6.2.5 @codemirror/search@^6.7.3 @codemirror/autocomplete@^6.20.4 @lezer/highlight@^1.2.5
```
Expected: `added N packages`, в `site/package.json` появились 8 записей в `dependencies`, обновился корневой `package-lock.json`. Не ставить `@codemirror/lint`, `@codemirror/language-server`, `codemirror` (мета-пакет с `basicSetup`): `@codemirror/lint` приходит транзитивно от `lang-javascript`, но в бандл не попадает (проверено замером: `cm-lintRange` в чанке нет).

**Step 2: Тест списка расширений (падает)**

`site/src/features/problem/solve/editor/extensions.node.test.ts`:

```ts
import { completionStatus } from '@codemirror/autocomplete';
import { EditorState } from '@codemirror/state';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { editorExtensions } from './extensions';

const dir = __dirname;
const source = (f: string) => readFileSync(path.join(dir, f), 'utf8');

describe('editor extensions: no hints of any kind (D4)', () => {
  it('has no autocompletion state: the completion machinery is not installed', () => {
    const state = EditorState.create({ doc: 'ret', extensions: editorExtensions() });
    expect(completionStatus(state)).toBeNull();
  });

  it.each(['extensions.ts', 'CodeEditor.tsx', 'theme.ts'])('%s never names a forbidden extension', (file) => {
    const text = source(file).replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const word of ['autocompletion', 'linter', 'lintGutter', 'hoverTooltip', 'basicSetup', 'minimalSetup', 'showTooltip', '@codemirror/lint']) {
      expect(text, `${file} mentions ${word}`).not.toContain(word);
    }
  });

  it('is the only place the app imports @codemirror/*', () => {
    expect(source('extensions.ts')).toContain("from '@codemirror/");
  });
});
```

Run: `npm test -w site -- src/features/problem/solve/editor/extensions.node.test.ts`
Expected: FAIL (нет `./extensions`).

**Step 3: Тема и расширения**

`theme.ts`:

```ts
import { HighlightStyle } from '@codemirror/language';
import { EditorView } from '@codemirror/view';
import { tags } from '@lezer/highlight';

// The editor reads the site's CSS variables (tokens.css), so both themes work with no extra code.
// style-src allows 'unsafe-inline' (index.html CSP), which is what CodeMirror's injected <style> needs.
export const gprepTheme = EditorView.theme({
  '&': { height: '100%', color: 'var(--ink)', backgroundColor: 'var(--paper-raised)', fontSize: '13.5px' },
  '&.cm-focused': { outline: '2px solid var(--pen)', outlineOffset: '-2px' },
  '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.55' },
  '.cm-content': { caretColor: 'var(--ink)', padding: '8px 0' },
  '.cm-cursor': { borderLeftColor: 'var(--ink)' },
  '.cm-gutters': { backgroundColor: 'var(--paper-sunken)', color: 'var(--ink-3)', border: 'none', borderRight: '1px solid var(--rule)' },
  '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--paper-sunken) 55%, transparent)' },
  '.cm-activeLineGutter': { backgroundColor: 'var(--paper-sunken)', color: 'var(--ink)' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': { backgroundColor: 'var(--pen-wash)' },
  '.cm-matchingBracket': { backgroundColor: 'var(--marker)', color: 'var(--marker-ink)', outline: 'none' },
  '.cm-run-error-line': { backgroundColor: 'color-mix(in srgb, var(--st-unsolved) 14%, transparent)' },
  '.cm-panels': { backgroundColor: 'var(--paper-sunken)', color: 'var(--ink)', borderColor: 'var(--rule)' },
  '.cm-searchMatch': { backgroundColor: 'var(--marker)' },
});

export const gprepHighlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.definitionKeyword, tags.moduleKeyword, tags.operatorKeyword], color: 'var(--hl-keyword)' },
  { tag: [tags.string, tags.regexp, tags.special(tags.string)], color: 'var(--hl-string)' },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: 'var(--hl-number)' },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: 'var(--hl-comment)', fontStyle: 'italic' },
  { tag: [tags.function(tags.variableName), tags.definition(tags.variableName), tags.className], color: 'var(--hl-title)', fontWeight: '600' },
  { tag: [tags.propertyName, tags.function(tags.propertyName)], color: 'var(--hl-attr)' },
]);
```

`extensions.ts`:

```ts
// The closed list of editor extensions (D4: no hints). Not basicSetup/minimalSetup: they bring autocompletion and lint.
// closeBrackets lives in @codemirror/autocomplete but is an edit, not a hint; only that one export is used.
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import { bracketMatching, indentOnInput, syntaxHighlighting } from '@codemirror/language';
import { search, searchKeymap } from '@codemirror/search';
import type { Extension } from '@codemirror/state';
import { drawSelection, highlightActiveLine, keymap, lineNumbers } from '@codemirror/view';
import { gprepHighlight, gprepTheme } from './theme';

export function editorExtensions(extra: Extension[] = []): Extension[] {
  return [
    lineNumbers(),
    highlightActiveLine(),
    drawSelection(),
    history(),
    indentOnInput(),
    bracketMatching(),
    closeBrackets(),
    syntaxHighlighting(gprepHighlight),
    javascript(),
    search({ top: true }),
    keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...searchKeymap, ...historyKeymap, indentWithTab]),
    gprepTheme,
    ...extra,
  ];
}
```

Run: `npm test -w site -- src/features/problem/solve/editor/extensions.node.test.ts`
Expected: PASS.

**Step 4: Заглушки jsdom для геометрии CodeMirror**

jsdom не реализует геометрию `Range`, на которой измеряет CodeMirror. В `site/src/test/setup.ts`, после строки `window.scrollTo = …`, добавить:

```ts
// CodeMirror measures text with Range geometry, which jsdom lacks.
const noRects = { length: 0, item: () => null, [Symbol.iterator]: function* () {} };
Range.prototype.getClientRects ??= (() => noRects) as unknown as Range['getClientRects'];
Range.prototype.getBoundingClientRect ??= () => new DOMRect();
```

`site/src/test/editor.ts` (помощники для тестов страниц):

```ts
import { EditorView } from '@codemirror/view';

export function editorView(): EditorView {
  const dom = document.querySelector<HTMLElement>('.cm-editor');
  const view = dom && EditorView.findFromDOM(dom);
  if (!view) throw new Error('no CodeMirror editor on the page');
  return view;
}
export const editorText = () => editorView().state.doc.toString();
/** Replace the whole document the way typing would (a user event, so onChange fires). */
export function typeInEditor(text: string) {
  const view = editorView();
  view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text }, userEvent: 'input.type' });
}
```

**Step 5: Тест обёртки (падает)**

`CodeEditor.test.tsx`:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { editorText, editorView, typeInEditor } from '../../../../test/editor';
import CodeEditor from './CodeEditor';

const props = () => ({ onChange: vi.fn(), onEscape: vi.fn(), ariaLabel: 'Код решения' });

describe('CodeEditor', () => {
  it('shows the value in an accessible textbox', () => {
    render(<CodeEditor value="const a = 1;" {...props()} />);
    expect(screen.getByRole('textbox', { name: 'Код решения' })).toBeInTheDocument();
    expect(editorText()).toBe('const a = 1;');
  });

  it('reports edits made by the user', () => {
    const p = props();
    render(<CodeEditor value="a" {...p} />);
    typeInEditor('ab');
    expect(p.onChange).toHaveBeenCalledWith('ab');
  });

  it('follows a new value from outside without reporting it back (reset, undo)', () => {
    const p = props();
    const { rerender } = render(<CodeEditor value="one" {...p} />);
    rerender(<CodeEditor value="two" {...p} />);
    expect(editorText()).toBe('two');
    expect(p.onChange).not.toHaveBeenCalled();
  });

  it('keeps Ctrl+Enter from inserting a blank line (Submit owns that key)', () => {
    render(<CodeEditor value="x" {...props()} />);
    fireEvent.keyDown(editorView().contentDOM, { key: 'Enter', ctrlKey: true });
    expect(editorText()).toBe('x');
  });

  it('Escape leaves the editor through onEscape', () => {
    const p = props();
    render(<CodeEditor value="x" {...p} />);
    fireEvent.keyDown(editorView().contentDOM, { key: 'Escape' });
    expect(p.onEscape).toHaveBeenCalled();
  });

  it('marks the line of a compile error', () => {
    const { container } = render(<CodeEditor value={'a\nb\nc'} errorLine={2} {...props()} />);
    expect(container.querySelectorAll('.cm-run-error-line')).toHaveLength(1);
    expect(container.querySelector('.cm-run-error-line')).toHaveTextContent('b');
  });

  it('shows no hint popups while typing (D4)', () => {
    const { container } = render(<CodeEditor value="" {...props()} />);
    typeInEditor('ret');
    typeInEditor('prices.');
    expect(container.querySelector('.cm-tooltip, .cm-tooltip-autocomplete, .cm-lintRange, .cm-diagnostic')).toBeNull();
  });
});
```

Run: `npm test -w site -- src/features/problem/solve/editor/CodeEditor.test.tsx`
Expected: FAIL (нет `./CodeEditor`).

**Step 6: `CodeEditor.tsx`**

```tsx
import { Annotation, Compartment, Prec } from '@codemirror/state';
import { Decoration, EditorView, keymap } from '@codemirror/view';
import { useEffect, useEffectEvent, useRef } from 'react';
import { editorExtensions } from './extensions';

export interface CodeEditorProps {
  value: string;
  onChange(text: string): void;
  /** Esc: hand the focus back to the page (otherwise Tab is trapped for indentation, WCAG 2.1.2). */
  onEscape(): void;
  ariaLabel: string;
  /** 1-based line of the last compile error, painted as a run result (not a lint mark). */
  errorLine?: number | null;
}

/** Changes that come from the `value` prop must not be reported back as edits. */
const external = Annotation.define<boolean>();
const errorLineSlot = new Compartment();

const errorLineExtension = (line: number | null | undefined) =>
  EditorView.decorations.of((view) => {
    if (!line || line < 1 || line > view.state.doc.lines) return Decoration.none;
    return Decoration.set([Decoration.line({ class: 'cm-run-error-line' }).range(view.state.doc.line(line).from)]);
  });

export default function CodeEditor({ value, onChange, onEscape, ariaLabel, errorLine }: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const change = useEffectEvent(onChange);
  const escape = useEffectEvent(onEscape);

  useEffect(() => {
    const v = new EditorView({
      parent: host.current!,
      doc: value,
      extensions: editorExtensions([
        // Run and Submit are handled by the page (Ctrl/Cmd + ' and Ctrl/Cmd + Enter, see useSolveHotkeys);
        // here Mod-Enter is only claimed so that the default "insert blank line" does not fire.
        Prec.highest(keymap.of([
          { key: 'Mod-Enter', run: () => true },
          { key: "Mod-'", run: () => true },
          { key: 'Escape', run: () => { escape(); return true; } },
        ])),
        EditorView.contentAttributes.of({ 'aria-label': ariaLabel, spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' }),
        errorLineSlot.of(errorLineExtension(errorLine)),
        EditorView.updateListener.of((u) => {
          if (u.docChanged && !u.transactions.some((t) => t.annotation(external))) change(u.state.doc.toString());
        }),
      ]),
    });
    view.current = v;
    return () => {
      v.destroy();
      view.current = null;
    };
    // The editor is created once; later props are applied by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const v = view.current;
    if (v && v.state.doc.toString() !== value) {
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value }, annotations: external.of(true) });
    }
  }, [value]);

  useEffect(() => {
    view.current?.dispatch({ effects: errorLineSlot.reconfigure(errorLineExtension(errorLine)) });
  }, [errorLine]);

  return <div ref={host} className="code-editor" />;
}
```

Run: `npm test -w site -- src/features/problem/solve/editor`
Expected: PASS. Если тест падает на `getClientRects`/`getBoundingClientRect is not a function`, проверьте заглушки в `setup.ts` (шаг 4); если на `elementFromPoint`, добавьте `document.elementFromPoint ??= () => null;` туда же.

Run: `npm run lint -w site && npm run typecheck -w site`
Expected: чисто. (`react-hooks/exhaustive-deps` для эффекта создания отключён строкой выше: редактор намеренно создаётся один раз.)

**Step 7: Commit**

```bash
git add site/package.json package-lock.json site/src/features/problem/solve/editor site/src/test/setup.ts site/src/test/editor.ts
git commit -m "feat(solve): CodeMirror 6 editor wrapper with a closed extension list, no hints (TASK-005)"
```

---

## Task 12: `SplitPane`: перетаскиваемый разделитель

Один компонент на оба разделителя (условие | правая часть, редактор | тесты). Мышь через pointer events, клавиатура через `role="separator"`.

**Files:**
- Create: `site/src/features/problem/solve/SplitPane.tsx`, `SplitPane.test.tsx`
- Modify: `site/src/styles/app.css` (в конец, блок режима решения)

**Step 1: Тест (падает)**

`SplitPane.test.tsx`:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SplitPane, clampRatio } from './SplitPane';

const setup = (orientation: 'horizontal' | 'vertical' = 'horizontal', ratio = 0.42) => {
  const onRatio = vi.fn();
  const onReset = vi.fn();
  render(
    <SplitPane orientation={orientation} ratio={ratio} min={0.25} max={0.7} onRatio={onRatio} onReset={onReset} label="Ширина условия"
      first={<p>левая</p>} second={<p>правая</p>} />,
  );
  return { onRatio, onReset, bar: screen.getByRole('separator', { name: 'Ширина условия' }) };
};

describe('clampRatio', () => {
  it('keeps the share inside the limits', () => {
    expect(clampRatio(0.1, 0.25, 0.7)).toBe(0.25);
    expect(clampRatio(0.9, 0.25, 0.7)).toBe(0.7);
    expect(clampRatio(0.5, 0.25, 0.7)).toBe(0.5);
  });
});

describe('SplitPane', () => {
  it('renders both panes and an accessible separator', () => {
    const { bar } = setup();
    expect(screen.getByText('левая')).toBeInTheDocument();
    expect(screen.getByText('правая')).toBeInTheDocument();
    expect(bar).toHaveAttribute('aria-orientation', 'vertical'); // side-by-side panes: the line between them is vertical
    expect(bar).toHaveAttribute('aria-valuenow', '42');
    expect(bar).toHaveAttribute('tabindex', '0');
  });

  it('moves by 2 % with the arrow keys that match the orientation', () => {
    const { bar, onRatio } = setup();
    fireEvent.keyDown(bar, { key: 'ArrowRight' });
    expect(onRatio).toHaveBeenLastCalledWith(0.44);
    fireEvent.keyDown(bar, { key: 'ArrowLeft' });
    expect(onRatio).toHaveBeenLastCalledWith(0.4);
    fireEvent.keyDown(bar, { key: 'ArrowDown' }); // not this orientation
    expect(onRatio).toHaveBeenCalledTimes(2);
  });

  it('uses Up and Down when the panes are stacked', () => {
    const { bar, onRatio } = setup('vertical');
    expect(bar).toHaveAttribute('aria-orientation', 'horizontal');
    fireEvent.keyDown(bar, { key: 'ArrowDown' });
    expect(onRatio).toHaveBeenLastCalledWith(0.44);
  });

  it('jumps to the limits with Home and End and never leaves them', () => {
    const { bar, onRatio } = setup('horizontal', 0.69);
    fireEvent.keyDown(bar, { key: 'ArrowRight' });
    expect(onRatio).toHaveBeenLastCalledWith(0.7);
    fireEvent.keyDown(bar, { key: 'Home' });
    expect(onRatio).toHaveBeenLastCalledWith(0.25);
    fireEvent.keyDown(bar, { key: 'End' });
    expect(onRatio).toHaveBeenLastCalledWith(0.7);
  });

  it('resets on a double click', () => {
    const { bar, onReset } = setup();
    fireEvent.doubleClick(bar);
    expect(onReset).toHaveBeenCalled();
  });
});
```

Run: `npm test -w site -- src/features/problem/solve/SplitPane.test.tsx`
Expected: FAIL (нет модуля).

**Step 2: Компонент**

`SplitPane.tsx`:

```tsx
import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';

const STEP = 0.02;
const round2 = (n: number) => Math.round(n * 100) / 100;

export const clampRatio = (r: number, min: number, max: number) => Math.min(max, Math.max(min, r));

export interface SplitPaneProps {
  /** horizontal: panes side by side; vertical: stacked. */
  orientation: 'horizontal' | 'vertical';
  /** Share (0..1) of the FIRST pane. */
  ratio: number;
  min: number;
  max: number;
  onRatio(ratio: number): void;
  onReset(): void;
  label: string;
  first: ReactNode;
  second: ReactNode;
}

/** Pointer events for the mouse; arrows, Home and End for the keyboard (WAI-ARIA window splitter). Double click resets. */
export function SplitPane({ orientation, ratio, min, max, onRatio, onReset, label, first, second }: SplitPaneProps) {
  const ref = useRef<HTMLDivElement>(null);
  const horizontal = orientation === 'horizontal';

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId) || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const r = horizontal ? (e.clientX - rect.left) / rect.width : (e.clientY - rect.top) / rect.height;
    if (Number.isFinite(r)) onRatio(clampRatio(r, min, max));
  };
  const onKey = (e: KeyboardEvent) => {
    const back = horizontal ? 'ArrowLeft' : 'ArrowUp';
    const forward = horizontal ? 'ArrowRight' : 'ArrowDown';
    if (e.key === back) onRatio(clampRatio(round2(ratio - STEP), min, max));
    else if (e.key === forward) onRatio(clampRatio(round2(ratio + STEP), min, max));
    else if (e.key === 'Home') onRatio(min);
    else if (e.key === 'End') onRatio(max);
    else return;
    e.preventDefault();
  };

  const tracks = `minmax(0, ${ratio}fr) 6px minmax(0, ${1 - ratio}fr)`;
  return (
    <div ref={ref} className={`sp sp--${orientation}`} style={horizontal ? { gridTemplateColumns: tracks } : { gridTemplateRows: tracks }}>
      <div className="sp__pane">{first}</div>
      <div
        role="separator"
        aria-orientation={horizontal ? 'vertical' : 'horizontal'}
        aria-label={label}
        aria-valuenow={Math.round(ratio * 100)}
        aria-valuemin={Math.round(min * 100)}
        aria-valuemax={Math.round(max * 100)}
        tabIndex={0}
        className="sp__bar"
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={onMove}
        onPointerUp={(e) => e.currentTarget.releasePointerCapture(e.pointerId)}
        onDoubleClick={onReset}
        onKeyDown={onKey}
      />
      <div className="sp__pane">{second}</div>
    </div>
  );
}
```

**Step 3: Стили разделителя**

В конец `site/src/styles/app.css` добавить:

```css

/* ===================================================================== solve mode (TASK-005) */
.sp { display: grid; min-width: 0; min-height: 0; }
.sp--horizontal { grid-template-rows: minmax(0, 1fr); }
.sp--vertical { grid-template-columns: minmax(0, 1fr); }
.sp__pane { min-width: 0; min-height: 0; overflow: auto; }
.sp__bar { background: var(--rule); touch-action: none; }
.sp--horizontal > .sp__bar { cursor: col-resize; }
.sp--vertical > .sp__bar { cursor: row-resize; }
.sp__bar:hover, .sp__bar:focus-visible { background: var(--pen); outline: none; }
```

**Step 4: Проверить**

Run: `npm test -w site -- src/features/problem/solve/SplitPane.test.tsx`
Expected: PASS.

**Step 5: Commit**

```bash
git add site/src/features/problem/solve/SplitPane.tsx site/src/features/problem/solve/SplitPane.test.tsx site/src/styles/app.css
git commit -m "feat(solve): draggable split pane with keyboard support (TASK-005)"
```

---

## Task 13: Маршрут `/solve`, полноширинная раскладка, `SolvePage`, `StatementPane`, редактор с черновиком

После этой задачи по `#/problems/w01-01/solve` уже открывается страница: слева условие с вкладками, справа редактор с копией стартового кода; запись в `gprep.code` появляется только после первой правки. Задачи без тестов уводятся на страницу чтения.

**Files:**
- Create: `site/src/features/problem/crumbs.ts`
- Modify: `site/src/features/problem/ProblemPage.tsx` (общие хелперы из `crumbs.ts`, `SolutionContent`)
- Modify: `site/src/features/problem/Reveal.tsx` (`SolutionContent`)
- Modify: `site/src/app/router.tsx`, `site/src/app/Layout.tsx`, `site/src/app/Layout.test.tsx`
- Create: `site/src/features/problem/solve/SolvePage.tsx`, `StatementPane.tsx`, `EditorPane.tsx`, `SolvePage.test.tsx`
- Modify: `site/src/styles/app.css`

**Step 1: Тесты (падают)**

`site/src/features/problem/solve/SolvePage.test.tsx`:

```tsx
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { problems } from '../../../content';
import { codeStore } from '../../../progress/codeStore';
import { settingsStore } from '../../../progress/settings';
import { renderApp } from '../../../test/renderApp';
import { editorText, typeInEditor } from '../../../test/editor';

const open = async (path: string) => {
  const result = renderApp(path);
  await screen.findByRole('heading', { level: 1, name: 'Pair With Target Sum' });
  await screen.findByRole('textbox', { name: 'Код решения' });
  return result;
};

describe('SolvePage: layout', () => {
  it('has the statement on the left and the editor with the starter code on the right', async () => {
    await open('/problems/w01-01/solve');
    expect(screen.getByRole('region', { name: 'Условие' })).toHaveTextContent('hiking app');
    expect(editorText()).toContain('export function pairWithTargetSum');
    expect(editorText()).toContain('// your code here');
  });

  it('is full width: the sidebar collapses for the page without touching the saved setting', async () => {
    await open('/problems/w01-01/solve');
    expect(document.querySelector('.shell')).toHaveClass('shell--collapsed');
    expect(document.querySelector('main')).toHaveClass('main--full');
    expect(settingsStore.getState().sidebarCollapsed).toBe(false);
  });

  it('moves the split from the keyboard and saves it in the settings', async () => {
    await open('/problems/w01-01/solve');
    const bar = screen.getByRole('separator', { name: 'Ширина условия' });
    fireEvent.keyDown(bar, { key: 'ArrowRight' });
    expect(settingsStore.getState().solveSplit[0]).toBeCloseTo(0.44);
    fireEvent.doubleClick(bar);
    expect(settingsStore.getState().solveSplit[0]).toBe(0.42);
  });

  it('walks to the next problem that has tests with j', async () => {
    const { router } = await open('/problems/w01-01/solve');
    fireEvent.keyDown(window, { key: 'j' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/problems/w01-02/solve'));
  });
});

describe('SolvePage: statement tabs', () => {
  it('opens hints one by one and keeps the solution hidden until asked', async () => {
    await open('/problems/w01-01/solve');
    await userEvent.click(screen.getByRole('tab', { name: 'Подсказки' }));
    await userEvent.click(screen.getByRole('button', { name: 'Открыть подсказку 1 из 3' }));
    expect(screen.getByText('Подсказка 1 · направление')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Разбор' }));
    expect(screen.queryByText(/Полный перебор/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Показать решение' }));
    expect(screen.getByText(/Полный перебор/)).toBeInTheDocument();
  });
});

describe('SolvePage: starter code and the user code (D5)', () => {
  it('writes nothing until the first edit', async () => {
    await open('/problems/w01-01/solve');
    expect(codeStore.getState().code.problems['w01-01']).toBeUndefined();
  });

  it('stores the first edit with the hash of the starter and never changes the starter', async () => {
    await open('/problems/w01-01/solve');
    typeInEditor('export function pairWithTargetSum() { return [0, 1]; }');
    const rec = codeStore.getState().code.problems['w01-01'];
    expect(rec.draft).toBe('export function pairWithTargetSum() { return [0, 1]; }');
    expect(rec.starterHash).toMatch(/^[0-9a-f]{8}$/);
    codeStore.flush();
    expect(localStorage.getItem('gprep.code')).toContain('return [0, 1]');
  });

  it('opens the saved draft instead of the starter', async () => {
    codeStore.update((c) => ({ ...c, problems: { 'w01-01': { draft: 'export const mine = 1;', draftAt: 'x', starterHash: 'whatever', custom: [] } } }));
    await open('/problems/w01-01/solve');
    expect(editorText()).toBe('export const mine = 1;');
  });
});

describe('SolvePage: routes', () => {
  it('sends a problem without tests back to the reading page', async () => {
    const noTests = problems.find((p) => p.hasCard && !p.hasTests)!;
    const { router } = renderApp(`/problems/${noTests.id}/solve`);
    await waitFor(() => expect(router.state.location.pathname).toBe(`/problems/${noTests.id}`));
  });

  it('says so for an unknown id', async () => {
    renderApp('/problems/nope-99/solve');
    expect(await screen.findByRole('heading', { name: 'Задача не найдена' })).toBeInTheDocument();
  });
});
```

В `site/src/app/Layout.test.tsx` дополнительных тестов не нужно: полноширинность покрыта тестом выше.

Run: `npm test -w site -- src/features/problem/solve/SolvePage.test.tsx`
Expected: FAIL (маршрута нет, `Failed to resolve import ./SolvePage`… или страница не найдена).

**Step 2: Вынести общие хелперы `ProblemPage` в `crumbs.ts`**

`site/src/features/problem/crumbs.ts`:

```ts
// Shared by the reading page and the solve page: the breadcrumbs and the prev/next targets.
import { patternTitle, phaseTitle } from '../../content';
import type { ProblemIndexItem } from '../../content/types';
import type { Crumb, NavTarget } from '../../ui/Nav';

export function crumbsFor(item: ProblemIndexItem): Crumb[] {
  if (item.kind === 'ladder') {
    const pattern = item.patterns[0];
    return [
      { label: 'Паттерны', to: '/patterns' },
      { label: patternTitle(pattern), to: `/patterns/${pattern}` },
      { label: item.id, mono: true },
    ];
  }
  if (item.kind === 'pool') {
    return [{ label: 'Задачи', to: '/problems' }, { label: `Пул ${item.poolLevel}`, to: `/problems?scope=pool-${item.poolLevel}` }, { label: item.id, mono: true }];
  }
  return [
    { label: `Фаза ${item.phase} · ${phaseTitle(item.phase ?? 0)}`, to: '/roadmap' },
    { label: item.week ?? '', to: `/weeks/${item.week}` },
    { label: item.id, mono: true },
  ];
}

/**
 * A neighbour in the prev/next bar. From the solve page a neighbour with tests opens in its solve mode,
 * one without tests on its reading page.
 */
export const target = (p: ProblemIndexItem | null, hotkey: string, from: ProblemIndexItem, fromSolve = false): NavTarget | null =>
  p && {
    to: fromSolve && p.hasTests ? `/problems/${p.id}/solve` : `/problems/${p.id}`,
    id: p.id,
    title: p.title ?? p.source.title,
    hotkey,
    crossing: p.week && from.week && p.week !== from.week ? p.week : undefined,
  };
```

В `ProblemPage.tsx` удалить локальные `crumbsFor` и `target`, добавить `import { crumbsFor, target } from './crumbs';`, убрать ставшие ненужными импорты (`phaseTitle`, типы `Crumb`, `NavTarget`; `tsc` с `noUnusedLocals` покажет точный список). Тесты `ProblemPage.test.tsx` не меняются.

В `Reveal.tsx` добавить (над `FollowUps`) компонент и импорт `Html` уже есть:

```tsx
/** The opened solution: approach, why it works, complexity, common mistakes. */
export function SolutionContent({ card }: { card: ProblemCard }) {
  return (
    <>
      <Html html={card.html.solution} />
      <h3>Почему работает</h3>
      <Html html={card.html.whyItWorks} />
      <h3>Сложность</h3>
      <Html html={card.html.complexity} />
      <h3>Частые ошибки</h3>
      <Html html={card.html.commonMistakes} />
    </>
  );
}
```

В `ProblemPage.tsx` в `CardBody` содержимое `<SolutionSpoiler …>` заменить на `<SolutionContent card={card} />` и поправить импорт: `import { FollowUps, HintsStepper, SolutionContent, SolutionSpoiler } from './Reveal';`.

**Step 3: Полноширинный маршрут**

`site/src/app/router.tsx`: после строки маршрута `problems/:id` добавить

```tsx
          { path: 'problems/:id/solve', handle: { layout: 'full' }, lazy: page(() => import('../features/problem/solve/SolvePage')) },
```

`site/src/app/Layout.tsx`:

```tsx
import { Outlet, useLocation, useMatches, useNavigate } from 'react-router';
```
В компоненте после `const [help, setHelp] = useState(false);`:

```tsx
  // A route with handle.layout === 'full' (the solve page) takes the whole width: the sidebar folds for the page only.
  const full = useMatches().some((m) => (m.handle as { layout?: string } | undefined)?.layout === 'full');
  const collapsed = settings.sidebarCollapsed || full;
```
и разметка: `<div className={collapsed ? 'shell shell--collapsed' : 'shell'}>` и `<main id="main" tabIndex={-1} className={full ? 'main main--full' : 'main'}>`.

**Step 4: `StatementPane`**

`site/src/features/problem/solve/StatementPane.tsx`:

```tsx
import { useState } from 'react';
import { Link } from 'react-router';
import { patternTitle } from '../../../content';
import type { ProblemCard, ProblemIndexItem } from '../../../content/types';
import { progressActions, useProblemProgress } from '../../../progress/store';
import { DifficultyBadge, PatternChip, SourceLink } from '../../../ui/Badges';
import { useHotkey } from '../../../ui/hooks';
import { Html } from '../../../ui/Html';
import { HintsStepper, SolutionContent, SolutionSpoiler } from '../Reveal';

type Tab = 'statement' | 'hints' | 'solution';
const TABS: [Tab, string][] = [['statement', 'Условие'], ['hints', 'Подсказки'], ['solution', 'Разбор']];

/** Left pane: the statement, hints and the write-up. Opening a hint or the solution counts exactly as on the reading page. */
export function StatementPane({ item, card }: { item: ProblemIndexItem; card: ProblemCard }) {
  const [tab, setTab] = useState<Tab>('statement');
  const [asking, setAsking] = useState(false);
  const reveal = useProblemProgress(item.id)?.reveal ?? null;

  useHotkey('h', () => {
    setTab('hints');
    progressActions.openNextHint(item.id);
  });
  useHotkey('s', () => {
    if (reveal?.solution) return;
    setTab('solution');
    setAsking(true);
  });

  return (
    <section className="stmt" aria-label="Условие">
      <header className="stmt__head">
        <h1 className="t-h2">{card.frontmatter.title}</h1>
        <p className="meta-line">
          <SourceLink source={item.source} />
          <DifficultyBadge difficulty={item.source.difficulty} />
          <Link to={`/problems/${item.id}`}>Полная карточка</Link>
        </p>
        <p className="chips-inline">
          {item.patterns.map((p) => <PatternChip key={p} id={p} title={patternTitle(p)} />)}
        </p>
      </header>
      <div role="tablist" aria-label="Разделы условия" className="tabs">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" role="tab" id={`stmt-tab-${id}`} aria-selected={tab === id} aria-controls="stmt-panel" className="tabs__tab" onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="stmt-panel" aria-labelledby={`stmt-tab-${tab}`} className="stmt__body">
        {tab === 'statement' && (
          <>
            <pre className="signature"><code>{card.frontmatter.signature}</code></pre>
            <Html html={card.html.statement} />
            <h2 className="t-label stmt__sub">Примеры</h2>
            <Html html={card.html.examples} />
            <h2 className="t-label stmt__sub">Ограничения</h2>
            <Html html={card.html.constraints} />
          </>
        )}
        {tab === 'hints' && (
          <HintsStepper hints={card.hints} opened={reveal?.hints ?? 0} onOpenNext={() => progressActions.openNextHint(item.id)} />
        )}
        {tab === 'solution' && (
          <SolutionSpoiler
            opened={reveal?.solution ?? false}
            onOpen={() => { progressActions.openSolution(item.id); setAsking(false); }}
            asking={asking}
            onCancel={() => setAsking(false)}
          >
            <SolutionContent card={card} />
          </SolutionSpoiler>
        )}
      </div>
    </section>
  );
}
```

**Step 5: Редактор с черновиком (первая версия)**

`site/src/features/problem/solve/EditorPane.tsx` (Run/Submit, тесты и панель инструментов добавятся в Task 14–16):

```tsx
import { lazy, Suspense, useMemo } from 'react';
import type { ProblemCard, ProblemIndexItem } from '../../../content/types';
import { starterHash } from '../../../domain/starterHash';
import { codeActions, useProblemCode } from '../../../progress/codeStore';

// CodeMirror is the heavy part: its own chunk inside the solve route's chunk.
const CodeEditor = lazy(() => import('./editor/CodeEditor'));

/** Right pane. The editor shows the user's draft, or a copy of the starter code until the first edit (D5). */
export function EditorPane({ item, card }: { item: ProblemIndexItem; card: ProblemCard }) {
  const starter = card.starter ?? '';
  const hash = useMemo(() => starterHash(starter), [starter]);
  const record = useProblemCode(item.id);
  const code = record?.draft ?? starter;

  return (
    <section className="ed" aria-label="Редактор">
      <div className="ed__code">
        <Suspense fallback={<p className="meta ed__loading">Загрузка редактора…</p>}>
          <CodeEditor
            value={code}
            ariaLabel="Код решения"
            onChange={(text) => codeActions.setDraft(item.id, text, hash)}
            onEscape={() => document.getElementById('main')?.focus()}
          />
        </Suspense>
      </div>
    </section>
  );
}
```

Замечание: `lazy` здесь вторая граница чанка внутри страницы: страница рисует условие, пока CodeMirror догружается. Бюджет Task 19 учитывает оба чанка: корни замыкания — `SolvePage.tsx` и `editor/CodeEditor.tsx`.

**Step 6: `SolvePage`**

`site/src/features/problem/solve/SolvePage.tsx`:

```tsx
import { Navigate, useNavigate, useParams } from 'react-router';
import { problemById, problems } from '../../../content';
import { useProblemCard } from '../../../content/hooks';
import type { ProblemIndexItem } from '../../../content/types';
import { neighbours } from '../../../domain/selectors';
import { settingsStore, useSettings } from '../../../progress/settings';
import { useHotkey } from '../../../ui/hooks';
import { ContextBar, NotFound } from '../../../ui/Nav';
import { crumbsFor, target } from '../crumbs';
import { EditorPane } from './EditorPane';
import { SplitPane } from './SplitPane';
import { StatementPane } from './StatementPane';

function SolveView({ item }: { item: ProblemIndexItem }) {
  const card = useProblemCard(item.id); // suspends while the chunk loads
  const settings = useSettings();
  const navigate = useNavigate();
  const { prev, next } = neighbours(problems, item.id);
  const go = (p: ProblemIndexItem | null) => p && navigate(p.hasTests ? `/problems/${p.id}/solve` : `/problems/${p.id}`);
  useHotkey('j', () => go(next));
  useHotkey('k', () => go(prev));

  // hasTests guarantees a starter (the build checks it); a card that failed to load falls back to the reading page.
  if (!card || card.starter === null) return <Navigate to={`/problems/${item.id}`} replace />;

  const [leftShare, testsShare] = settings.solveSplit;
  return (
    <div className="solve">
      <ContextBar crumbs={crumbsFor(item)} prev={target(prev, 'k', item, true)} next={target(next, 'j', item, true)} />
      <SplitPane
        orientation="horizontal"
        ratio={leftShare}
        min={0.25}
        max={0.7}
        label="Ширина условия"
        onRatio={(r) => settingsStore.set({ solveSplit: [r, testsShare] })}
        onReset={() => settingsStore.set({ solveSplit: [0.42, testsShare] })}
        first={<StatementPane item={item} card={card} />}
        second={<EditorPane item={item} card={card} />}
      />
    </div>
  );
}

/** #/problems/:id/solve. D3: only cards with tests.json have a solve mode; the rest go back to the reading page. */
export default function SolvePage() {
  const { id = '' } = useParams();
  const item = problemById.get(id);
  if (!item) return <NotFound title="Задача не найдена" />;
  if (!item.hasTests) return <Navigate to={`/problems/${id}`} replace />;
  return <SolveView key={item.id} item={item} />;
}
```

(Макет `.solve` держит `ContextBar` над сплитом: сплит занимает остаток высоты.)

**Step 7: Стили**

В конец `app.css` (после блока `.sp`):

```css
.main--full { padding: 0; height: 100vh; display: flex; flex-direction: column; overflow: hidden; }
.main--full .ctxbar { margin: 0; padding: 0 var(--s-4); flex: none; }
.solve { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.solve > .sp { flex: 1; }
.stmt { padding: var(--s-4) var(--s-5) var(--s-8); display: grid; gap: var(--s-3); align-content: start; }
.stmt__head h1 { margin: 0; }
.stmt__sub { margin: var(--s-4) 0 var(--s-1); }
.stmt__body { display: grid; gap: var(--s-2); }
.tabs { display: flex; gap: var(--s-1); border-bottom: 1px solid var(--rule); }
.tabs__tab { padding: 8px 12px; border: 0; border-bottom: 2px solid transparent; background: none; font: 500 14px var(--font-ui); color: var(--ink-2); cursor: pointer; }
.tabs__tab[aria-selected='true'] { color: var(--ink); border-bottom-color: var(--ink); }
.ed { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.ed__code { flex: 1; min-height: 0; }
.ed__loading { padding: var(--s-4); }
.code-editor { height: 100%; }
```

**Step 8: Проверить**

Run: `npm test -w site -- src/features/problem src/app`
Expected: PASS: новые `SolvePage.test.tsx` и прежние `ProblemPage.test.tsx`, `Layout.test.tsx`. Если тест про `j` не переходит, убедитесь, что у `w01-02` `hasTests === true` (все 17 карточек плана с тестами).

Run: `npm run lint -w site && npm run typecheck -w site`
Expected: чисто.

**Step 9: Commit**

```bash
git add site/src/features/problem/crumbs.ts site/src/features/problem/ProblemPage.tsx site/src/features/problem/Reveal.tsx site/src/app/router.tsx site/src/app/Layout.tsx site/src/features/problem/solve/SolvePage.tsx site/src/features/problem/solve/StatementPane.tsx site/src/features/problem/solve/EditorPane.tsx site/src/features/problem/solve/SolvePage.test.tsx site/src/styles/app.css
git commit -m "feat(solve): solve route with statement tabs and the editor bound to the draft (TASK-005)"
```

---

## Task 14: Свои кейсы и вкладка «Тесткейсы»

Чипы кейсов (примеры карточки только для чтения, потом свои), поля по параметрам сигнатуры, ошибки JSON прямо в полях, лимит 20 кейсов. Пока Run нет: вкладка «Результат» показывает подсказку.

**Files:**
- Create: `site/src/features/problem/solve/useCustomCases.ts`, `useTests.ts`
- Create: `site/src/features/problem/solve/TestsPanel.tsx`, `TestsPanel.test.tsx`
- Modify: `site/src/features/problem/solve/EditorPane.tsx`
- Modify: `site/src/styles/app.css`

**Step 1: Тест панели (падает)**

`TestsPanel.test.tsx` (через страницу целиком, как остальные тесты страниц):

```tsx
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { codeStore } from '../../../progress/codeStore';
import { renderApp } from '../../../test/renderApp';

const open = async () => {
  renderApp('/problems/w01-01/solve');
  await screen.findByRole('textbox', { name: 'Код решения' });
  return screen.findByRole('region', { name: 'Тесты' });
};
const field = (name: string) => screen.getByRole('textbox', { name });
// userEvent.type treats [ and { as key descriptors; the fields hold JSON, so set the value directly.
const fill = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });

describe('TestsPanel: cases tab', () => {
  it('lists the card examples first, read-only', async () => {
    const panel = await open();
    const chips = within(panel).getAllByRole('button', { name: /^(example|Мой)/ });
    expect(chips.map((c) => c.textContent)).toEqual(['example-basic', 'example-equal-values', 'example-two-items']);
    expect(field('Аргумент nums')).toHaveValue('[8,3,14,6]');
    expect(field('Аргумент nums')).toHaveAttribute('readonly');
  });

  it('adds an own case, one field per parameter, and saves it only when the JSON is valid', async () => {
    const panel = await open();
    await userEvent.click(within(panel).getByRole('button', { name: '+ Кейс' }));
    expect(within(panel).getByRole('button', { name: 'Мой 1' })).toBeInTheDocument();
    fill('Аргумент nums', '[1,2,3]');
    expect(await screen.findByText('Пусто. Введите значение в формате JSON.')).toBeInTheDocument(); // target is empty
    expect(codeStore.getState().code.problems['w01-01']).toBeUndefined();
    fill('Аргумент target', '5');
    expect(codeStore.getState().code.problems['w01-01'].custom).toEqual([{ name: 'Мой 1', args: [[1, 2, 3], 5] }]);
  });

  it('shows broken JSON in the field it belongs to', async () => {
    const panel = await open();
    await userEvent.click(within(panel).getByRole('button', { name: '+ Кейс' }));
    fill('Аргумент nums', '[1,');
    expect(field('Аргумент nums')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getAllByText(/Не JSON/).length).toBeGreaterThan(0);
  });

  it('copies an example into own cases', async () => {
    const panel = await open();
    await userEvent.click(within(panel).getByRole('button', { name: 'Скопировать пример в свои' }));
    expect(within(panel).getByRole('button', { name: 'Мой 1' })).toBeInTheDocument();
    expect(field('Аргумент nums')).toHaveValue('[8,3,14,6]');
    expect(field('Аргумент nums')).not.toHaveAttribute('readonly');
    expect(codeStore.getState().code.problems['w01-01'].custom[0]).toMatchObject({ name: 'Мой 1', args: [[8, 3, 14, 6], 9], expected: [1, 3] });
  });

  it('deletes an own case and the record disappears with the last one', async () => {
    const panel = await open();
    await userEvent.click(within(panel).getByRole('button', { name: '+ Кейс' }));
    fill('Аргумент nums', '[1]');
    fill('Аргумент target', '1');
    await userEvent.click(within(panel).getByRole('button', { name: 'Удалить' }));
    expect(within(panel).queryByRole('button', { name: 'Мой 1' })).not.toBeInTheDocument();
    expect(codeStore.getState().code.problems['w01-01']).toBeUndefined();
  });

  it('stops at 20 own cases', async () => {
    const panel = await open();
    const add = within(panel).getByRole('button', { name: '+ Кейс' });
    for (let i = 0; i < 20; i++) await userEvent.click(add);
    expect(add).toBeDisabled();
  });

  it('shows what each parameter is for the structure types (here: a plain array)', async () => {
    await open();
    expect(screen.getByText('number[]')).toBeInTheDocument();
  });
});
```

Run: `npm test -w site -- src/features/problem/solve/TestsPanel.test.tsx`
Expected: FAIL (нет региона «Тесты»).

**Step 2: Хуки**

`useTests.ts`:

```ts
import { useEffect, useState } from 'react';
import { testsLoaders } from '../../../content/loaders';
import type { TestsFile } from '../../../content/types';

/** The card's tests.json (a small lazy chunk); null until loaded. */
export function useTests(id: string): TestsFile | null {
  const [tests, setTests] = useState<TestsFile | null>(null);
  useEffect(() => {
    let alive = true;
    void testsLoaders.get(id)?.().then((t) => {
      if (alive) setTests(t);
    });
    return () => {
      alive = false;
    };
  }, [id]);
  return tests;
}
```

`useCustomCases.ts`:

```ts
import { useMemo, useState } from 'react';
import {
  MAX_CUSTOM_CASES, caseToFields, nextCustomName, parseCustomCase,
  type CaseFields, type CustomCase, type FieldError, type ParsedSignature,
} from '../../../domain/customCases';
import { codeActions, useProblemCode } from '../../../progress/codeStore';

const blank = (isClass: boolean, paramCount: number, name: string): CaseFields =>
  isClass
    ? { kind: 'class', name, ops: '', args: '', expected: '' }
    : { kind: 'function', name, args: Array.from({ length: paramCount }, () => ''), expected: '' };

/**
 * The form state of the user's own cases. A row is saved to gprep.code only while every row parses, so a half-typed
 * JSON never replaces a good saved case; Run stays disabled meanwhile (`invalid`).
 */
export function useCustomCases(id: string, starterHash: string, signature: ParsedSignature | null, isClass: boolean) {
  const saved = useProblemCode(id)?.custom;
  const [rows, setRows] = useState<CaseFields[]>(() => (saved ?? []).map(caseToFields));
  const paramCount = signature?.params.length ?? 0;
  const parsed = useMemo(() => rows.map((r) => parseCustomCase(r, paramCount)), [rows, paramCount]);
  const errors: FieldError[][] = parsed.map((p) => (p.ok ? [] : p.errors));
  const cases: CustomCase[] = parsed.flatMap((p) => (p.ok ? [p.value] : []));

  const commit = (next: CaseFields[]) => {
    setRows(next);
    const results = next.map((r) => parseCustomCase(r, paramCount));
    const ok = results.flatMap((r) => (r.ok ? [r.value] : []));
    if (ok.length === results.length) codeActions.setCustom(id, ok, starterHash);
  };

  return {
    rows, errors, cases,
    invalid: parsed.some((p) => !p.ok),
    canAdd: rows.length < MAX_CUSTOM_CASES,
    update: (i: number, fields: CaseFields) => commit(rows.map((r, j) => (j === i ? fields : r))),
    add: (fields?: CaseFields) => {
      if (rows.length >= MAX_CUSTOM_CASES) return;
      commit([...rows, fields ?? blank(isClass, paramCount, nextCustomName(rows.map((r) => r.name)))]);
    },
    remove: (i: number) => commit(rows.filter((_, j) => j !== i)),
    nextName: () => nextCustomName(rows.map((r) => r.name)),
  };
}

export type CustomCases = ReturnType<typeof useCustomCases>;
```

**Step 3: `TestsPanel`**

`TestsPanel.tsx`:

```tsx
import { useState, type ReactNode } from 'react';
import type { TestsFile } from '../../../content/types';
import { copyFromCard, type CaseFields, type ParsedSignature } from '../../../domain/customCases';
import type { CustomCases } from './useCustomCases';

export type PanelTab = 'cases' | 'result';

/** What to type for the structure types of tests.json; plain values show their TypeScript type instead. */
const IO_HINT: Record<string, string> = {
  list: 'массив значений списка, например [1,2,3]',
  tree: 'массив по уровням, null для пустых мест',
  cycleList: '[значения, индекс узла, куда ведёт хвост, или -1]',
  graph: 'список смежности',
  atLeastPredicate: 'число: первый «плохой» элемент',
  countedArray: 'массив',
};

interface Props {
  tab: PanelTab;
  onTab(tab: PanelTab): void;
  tests: TestsFile | null;
  signature: ParsedSignature | null;
  custom: CustomCases;
  result: ReactNode;
}

type Selected = { kind: 'example' | 'custom'; i: number };

function Field({ id, label, aria, hint, value, error, readOnly, rows = 1, onChange }: {
  id: string; label: string; aria?: string; hint?: string; value: string; error?: string; readOnly: boolean; rows?: number; onChange(v: string): void;
}) {
  return (
    <div className="tp__field">
      <label htmlFor={id} className="tp__label"><span className="mono">{label}</span>{hint && <span className="meta"> {hint}</span>}</label>
      <textarea
        id={id}
        aria-label={aria ?? `Аргумент ${label}`}
        className="mono"
        rows={rows}
        spellCheck={false}
        value={value}
        readOnly={readOnly}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && <p id={`${id}-err`} className="tp__err error t-small">{error}</p>}
    </div>
  );
}

const errorOf = (errors: { field: string; message: string }[], field: string) => errors.find((e) => e.field === field)?.message;

export function TestsPanel({ tab, onTab, tests, signature, custom, result }: Props) {
  const examples = (tests?.cases ?? []).filter((c) => c.example);
  const [selected, setSelected] = useState<Selected>({ kind: 'example', i: 0 });
  const isClass = tests !== null && 'class' in tests;

  const cur: { fields: CaseFields; readOnly: boolean; errors: { field: string; message: string }[] } | null =
    selected.kind === 'custom' && custom.rows[selected.i]
      ? { fields: custom.rows[selected.i], readOnly: false, errors: custom.errors[selected.i] }
      : examples[selected.i]
        ? { fields: copyFromCard(examples[selected.i] as Parameters<typeof copyFromCard>[0], examples[selected.i].name), readOnly: true, errors: [] }
        : null;

  const ioArgs = tests && 'io' in tests ? tests.io?.args : undefined;
  const hintFor = (i: number) => {
    const t = ioArgs?.[i];
    return (typeof t === 'string' && IO_HINT[t]) || signature?.params[i]?.type;
  };

  const addCase = (fields?: CaseFields) => {
    custom.add(fields);
    setSelected({ kind: 'custom', i: custom.rows.length });
  };

  return (
    <section className="tp" aria-label="Тесты">
      <div role="tablist" aria-label="Панель тестов" className="tabs">
        <button type="button" role="tab" aria-selected={tab === 'cases'} className="tabs__tab" onClick={() => onTab('cases')}>Тесткейсы</button>
        <button type="button" role="tab" aria-selected={tab === 'result'} className="tabs__tab" onClick={() => onTab('result')}>Результат</button>
      </div>

      {tab === 'cases' && (
        <div role="tabpanel" className="tp__body">
          <div className="tp__chips">
            {examples.map((c, i) => (
              <button key={c.name} type="button" className="chip" aria-pressed={selected.kind === 'example' && selected.i === i} onClick={() => setSelected({ kind: 'example', i })}>{c.name}</button>
            ))}
            {custom.rows.map((r, i) => (
              <button key={i} type="button" className={`chip chip--own${custom.errors[i].length ? ' is-bad' : ''}`} aria-pressed={selected.kind === 'custom' && selected.i === i} onClick={() => setSelected({ kind: 'custom', i })}>{r.name}</button>
            ))}
            <button type="button" className="btn btn--small" disabled={!custom.canAdd} onClick={() => addCase()}>+ Кейс</button>
          </div>

          {cur && (
            <div className="tp__form">
              {!cur.readOnly && (
                <div className="tp__field">
                  <label className="tp__label" htmlFor="tp-name">Имя кейса</label>
                  <input id="tp-name" value={cur.fields.name} aria-invalid={errorOf(cur.errors, 'name') ? true : undefined}
                    onChange={(e) => custom.update(selected.i, { ...cur.fields, name: e.target.value })} />
                  {errorOf(cur.errors, 'name') && <p className="tp__err error t-small">{errorOf(cur.errors, 'name')}</p>}
                </div>
              )}
              {cur.fields.kind === 'function' ? (
                (signature?.params ?? []).map((p, i) => {
                  const f = cur.fields as Extract<CaseFields, { kind: 'function' }>;
                  return (
                    <Field key={p.name} id={`tp-arg-${i}`} label={p.name} hint={hintFor(i)} value={f.args[i] ?? ''} readOnly={cur.readOnly}
                      error={errorOf(cur.errors, `arg${i}`)}
                      onChange={(v) => custom.update(selected.i, { ...f, args: f.args.map((a, j) => (j === i ? v : a)) })} />
                  );
                })
              ) : (
                <>
                  <Field id="tp-ops" label="операции" aria="Операции" hint="JSON: конструктор и вызовы методов" value={cur.fields.ops} readOnly={cur.readOnly}
                    error={errorOf(cur.errors, 'ops')} onChange={(v) => custom.update(selected.i, { ...(cur.fields as Extract<CaseFields, { kind: 'class' }>), ops: v })} />
                  <Field id="tp-cargs" label="аргументы" aria="Аргументы операций" hint="JSON: массив массивов" value={cur.fields.args} readOnly={cur.readOnly}
                    error={errorOf(cur.errors, 'args')} onChange={(v) => custom.update(selected.i, { ...(cur.fields as Extract<CaseFields, { kind: 'class' }>), args: v })} />
                </>
              )}
              <Field id="tp-expected" label="Ожидается" aria="Ожидается" hint={cur.readOnly ? undefined : 'необязательно: без него ответ даст эталон'}
                value={cur.fields.expected} readOnly={cur.readOnly} error={errorOf(cur.errors, 'expected')}
                onChange={(v) => custom.update(selected.i, { ...cur.fields, expected: v })} />
              <div className="tp__actions">
                {cur.readOnly ? (
                  <button type="button" className="btn btn--small" disabled={!custom.canAdd} onClick={() => addCase(copyFromCard(examples[selected.i] as Parameters<typeof copyFromCard>[0], custom.nextName()))}>
                    Скопировать пример в свои
                  </button>
                ) : (
                  <button type="button" className="btn btn--small btn--danger" onClick={() => { custom.remove(selected.i); setSelected({ kind: 'example', i: 0 }); }}>Удалить</button>
                )}
                {errorOf(cur.errors, 'size') && <span className="error t-small">{errorOf(cur.errors, 'size')}</span>}
                {isClass && <span className="meta t-small">Для класса: первая операция — конструктор, ответ на неё null.</span>}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'result' && <div role="tabpanel" className="tp__body">{result}</div>}
    </section>
  );
}
```

Поведение при добавлении: `custom.add()` вызывает `commit`, который делает `setRows`; индекс нового кейса — `custom.rows.length` до добавления (мы читаем его в том же обработчике, до обновления состояния). Для «Скопировать пример» новый ряд сразу валиден и пишется в хранилище.

**Step 4: Подключить к `EditorPane`**

Заменить `site/src/features/problem/solve/EditorPane.tsx` целиком:

```tsx
import { lazy, Suspense, useMemo, useState } from 'react';
import type { ProblemCard, ProblemIndexItem } from '../../../content/types';
import { parseSignature } from '../../../domain/customCases';
import { starterHash } from '../../../domain/starterHash';
import { codeActions, useProblemCode } from '../../../progress/codeStore';
import { SplitPane } from './SplitPane';
import { TestsPanel, type PanelTab } from './TestsPanel';
import { useCustomCases } from './useCustomCases';
import { useTests } from './useTests';

// CodeMirror is the heavy part: its own chunk inside the solve route's chunk.
const CodeEditor = lazy(() => import('./editor/CodeEditor'));

interface Props {
  item: ProblemIndexItem;
  card: ProblemCard;
  /** Share (0..1) of the height taken by the tests panel. */
  testsShare: number;
  onTestsShare(share: number): void;
}

/** Right pane. The editor shows the user's draft, or a copy of the starter code until the first edit (D5). */
export function EditorPane({ item, card, testsShare, onTestsShare }: Props) {
  const starter = card.starter ?? '';
  const hash = useMemo(() => starterHash(starter), [starter]);
  const record = useProblemCode(item.id);
  const code = record?.draft ?? starter;
  const signature = useMemo(() => parseSignature(card.frontmatter.signature), [card]);
  const isClass = 'class' in card.frontmatter && Boolean(card.frontmatter.class);
  const tests = useTests(item.id);
  const custom = useCustomCases(item.id, hash, signature, isClass);
  const [tab, setTab] = useState<PanelTab>('cases');

  return (
    <section className="ed" aria-label="Редактор">
      <SplitPane
        orientation="vertical"
        ratio={1 - testsShare}
        min={0.3}
        max={0.85}
        label="Высота панели тестов"
        onRatio={(r) => onTestsShare(1 - r)}
        onReset={() => onTestsShare(0.35)}
        first={
          <div className="ed__code">
            <Suspense fallback={<p className="meta ed__loading">Загрузка редактора…</p>}>
              <CodeEditor
                value={code}
                ariaLabel="Код решения"
                onChange={(text) => codeActions.setDraft(item.id, text, hash)}
                onEscape={() => document.getElementById('main')?.focus()}
              />
            </Suspense>
          </div>
        }
        second={
          <TestsPanel
            tab={tab}
            onTab={setTab}
            tests={tests}
            signature={signature}
            custom={custom}
            result={<p className="meta res__empty">Здесь появится результат Run и Submit.</p>}
          />
        }
      />
    </section>
  );
}
```

В `SolvePage.tsx` передать в `EditorPane`: `testsShare={testsShare}` и `onTestsShare={(s) => settingsStore.set({ solveSplit: [leftShare, s] })}`.

**Step 5: Стили**

В `app.css` добавить:

```css
.tp { display: flex; flex-direction: column; height: 100%; min-height: 0; background: var(--paper); }
.tp > .tabs { flex: none; padding: 0 var(--s-3); }
.tp__body { flex: 1; min-height: 0; overflow: auto; padding: var(--s-3); display: grid; gap: var(--s-3); align-content: start; }
.tp__chips { display: flex; flex-wrap: wrap; gap: var(--s-2); align-items: center; }
.chip { padding: 4px 10px; border: 1px solid var(--rule-strong); border-radius: var(--r-pill); background: var(--paper-raised); font: 500 12px var(--font-mono); cursor: pointer; }
.chip[aria-pressed='true'] { background: var(--ink); border-color: var(--ink); color: var(--paper); }
.chip--own { border-style: dashed; }
.chip.is-bad { border-color: var(--danger); color: var(--danger); }
.chip.is-bad[aria-pressed='true'] { background: var(--danger); color: var(--on-status); }
.tp__form { display: grid; gap: var(--s-3); }
.tp__field { display: grid; gap: 4px; }
.tp__label { font-size: 13px; }
.tp__field textarea, .tp__field input { width: 100%; padding: 6px 8px; border: 1px solid var(--rule-strong); border-radius: var(--r-sm); background: var(--paper-raised); color: var(--ink); font-size: 13px; resize: vertical; }
.tp__field textarea[readonly] { background: var(--paper-sunken); }
.tp__field [aria-invalid='true'] { border-color: var(--danger); }
.tp__actions { display: flex; flex-wrap: wrap; gap: var(--s-2); align-items: center; }
.res__empty { margin: 0; }
```

**Step 6: Проверить**

Run: `npm test -w site -- src/features/problem/solve`
Expected: PASS (`TestsPanel.test.tsx`, `SolvePage.test.tsx`, `SplitPane.test.tsx`, `editor`, `runner`).

Run: `npm run lint -w site && npm run typecheck -w site`
Expected: чисто.

**Step 7: Commit**

```bash
git add site/src/features/problem/solve/useCustomCases.ts site/src/features/problem/solve/useTests.ts site/src/features/problem/solve/TestsPanel.tsx site/src/features/problem/solve/TestsPanel.test.tsx site/src/features/problem/solve/EditorPane.tsx site/src/features/problem/solve/SolvePage.tsx site/src/styles/app.css
git commit -m "feat(solve): tests panel with own cases, one JSON field per parameter (TASK-005)"
```

---

## Task 15: Run и Submit: хук запуска, результат, хоткеи

Кнопки Run (примеры и свои кейсы) и Submit (все кейсы карточки, D2), вкладка «Результат», хоткеи `Ctrl/Cmd+'` и `Ctrl/Cmd+Enter`. Submit пишет только в `gprep.code` (D1): ни попытки, ни статуса.

**Files:**
- Modify: `site/src/ui/labels.ts` (подписи вердиктов)
- Create: `site/src/features/problem/solve/useRun.ts`, `useSolveHotkeys.ts`
- Create: `site/src/features/problem/solve/ResultView.tsx`
- Modify: `site/src/features/problem/solve/EditorPane.tsx`
- Create: `site/src/features/problem/solve/EditorPane.run.test.tsx`
- Modify: `site/src/test/setup.ts` (`isContentEditable` для jsdom)
- Modify: `site/src/styles/app.css`

**Step 1: Тесты (падают)**

В `site/src/test/setup.ts`, рядом с заглушками геометрии, добавить (jsdom не знает `isContentEditable`, а `useHotkey` проверяет именно его):

```ts
// jsdom has no isContentEditable; the page hotkeys use it to stay quiet while typing in the editor.
if (!('isContentEditable' in HTMLElement.prototype)) {
  Object.defineProperty(HTMLElement.prototype, 'isContentEditable', {
    configurable: true,
    get(this: HTMLElement) {
      const v = this.getAttribute('contenteditable');
      return v === '' || v === 'true';
    },
  });
}
```

`site/src/features/problem/solve/EditorPane.run.test.tsx`:

```tsx
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { codeStore } from '../../../progress/codeStore';
import { progressStore } from '../../../progress/store';
import { editorView, typeInEditor } from '../../../test/editor';
import { renderApp } from '../../../test/renderApp';
import { startRun } from './runner/client';
import type { CaseEntry, RunReport } from './runner/protocol';

vi.mock('./runner/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./runner/client')>()),
  startRun: vi.fn(),
}));

const entry = (patch: Partial<CaseEntry> = {}): CaseEntry =>
  ({ name: 'c1', source: 'card', perf: false, ok: true, ms: 1, logs: [], logsTruncated: false, ...patch });
const report = (patch: Partial<RunReport> = {}): RunReport => ({
  status: 'done', mode: 'submit', verdict: 'accepted', loadError: null,
  planned: [{ name: 'c1', source: 'card', perf: false, timeLimitMs: null }], entries: [entry()],
  passed: 1, total: 1, ms: 12, at: '2027-01-04T09:00:00.000Z', ...patch,
});
const answer = (r: RunReport) => vi.mocked(startRun).mockReturnValue({ result: Promise.resolve(r), cancel: vi.fn() });

const open = async () => {
  renderApp('/problems/w01-01/solve');
  await screen.findByRole('textbox', { name: 'Код решения' });
};
const clickSubmit = () => userEvent.click(screen.getByRole('button', { name: /^Submit/ }));
const clickRun = () => userEvent.click(screen.getByRole('button', { name: /^Run/ }));
// userEvent.type treats [ and { as key descriptors; the fields hold JSON, so set the value directly.
const fill = (name: string, value: string) => fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } });

beforeEach(() => {
  vi.mocked(startRun).mockReset();
  answer(report());
});

describe('Submit', () => {
  it('runs every card case, shows «Принято» and stores the result in gprep.code only (D1)', async () => {
    await open();
    typeInEditor('export function pairWithTargetSum() {}');
    await clickSubmit();
    expect(await screen.findByRole('heading', { name: 'Принято' })).toBeInTheDocument();
    expect(vi.mocked(startRun).mock.calls[0][0]).toMatchObject({ mode: 'submit', code: 'export function pairWithTargetSum() {}' });
    const rec = codeStore.getState().code.problems['w01-01'];
    expect(rec.lastSubmit).toMatchObject({ passed: 1, total: 1, verdict: 'accepted' });
    expect(rec.accepted?.code).toBe('export function pairWithTargetSum() {}');
    expect(progressStore.getState().progress.problems['w01-01']).toBeUndefined(); // no attempt, no status
  });

  it('keeps the previous accepted solution when a later Submit fails', async () => {
    await open();
    typeInEditor('v1');
    await clickSubmit();
    await screen.findByRole('heading', { name: 'Принято' });
    answer(report({ verdict: 'wrong', passed: 0, entries: [entry({ ok: false, error: 'Wrong answer', got: 1, expected: 2, input: [[1], 2] })] }));
    typeInEditor('v2');
    await clickSubmit();
    expect(await screen.findByRole('heading', { name: 'Неверный ответ' })).toBeInTheDocument();
    const rec = codeStore.getState().code.problems['w01-01'];
    expect(rec.lastSubmit?.verdict).toBe('wrong');
    expect(rec.accepted?.code).toBe('v1');
  });

  it('shows input, got and expected for a wrong answer', async () => {
    answer(report({ verdict: 'wrong', passed: 0, entries: [entry({ ok: false, error: 'Wrong answer', got: [0, 0], expected: [1, 3], input: [[8, 3, 14, 6], 9] })] }));
    await open();
    await clickSubmit();
    const result = await screen.findByRole('region', { name: 'Результат запуска' });
    expect(within(result).getByText('[[8,3,14,6],9]')).toBeInTheDocument();
    expect(within(result).getByText('[0,0]')).toBeInTheDocument();
    expect(within(result).getByText('[1,3]')).toBeInTheDocument();
  });

  it('is not recorded when the run could not start', async () => {
    answer(report({ status: 'unavailable', verdict: null, message: 'blocked', planned: [], entries: [], total: 0, passed: 0 }));
    await open();
    await clickSubmit();
    expect(await screen.findByRole('alert')).toHaveTextContent('Запуск кода недоступен в этом браузере');
    expect(codeStore.getState().code.problems['w01-01']).toBeUndefined();
    typeInEditor('still editable');
    expect(codeStore.getState().code.problems['w01-01'].draft).toBe('still editable');
  });
});

describe('Run', () => {
  it('runs with the own cases and loads the reference only when one has no expected value', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: '+ Кейс' }));
    fill('Аргумент nums', '[1,2,3]');
    fill('Аргумент target', '5');
    await clickRun();
    await waitFor(() => expect(startRun).toHaveBeenCalled());
    const req = vi.mocked(startRun).mock.calls[0][0];
    expect(req.mode).toBe('run');
    expect(req.custom).toEqual([{ name: 'Мой 1', args: [[1, 2, 3], 5] }]);
    expect(req.reference).toContain('export function pairWithTargetSum');
  });

  it('does not load the reference when every own case has an expected value', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: '+ Кейс' }));
    fill('Аргумент nums', '[1,2,3]');
    fill('Аргумент target', '5');
    fill('Ожидается', '[1,2]');
    await clickRun();
    await waitFor(() => expect(startRun).toHaveBeenCalled());
    expect(vi.mocked(startRun).mock.calls[0][0].reference).toBeUndefined();
  });

  it('is disabled while an own case has broken JSON, Submit is not', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: '+ Кейс' }));
    fill('Аргумент nums', '[1,');
    expect(screen.getByRole('button', { name: /^Run/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Submit/ })).toBeEnabled();
  });

  it('shows the reference answer for an own case without expected', async () => {
    answer(report({
      mode: 'run', verdict: 'wrong', passed: 0,
      planned: [{ name: 'Мой 1', source: 'custom', perf: false, timeLimitMs: null }],
      entries: [entry({ name: 'Мой 1', source: 'custom', ok: false, error: 'Wrong answer', vsReference: true, got: [0, 0], expected: [1, 2], input: [[1, 2, 3], 5] })],
    }));
    await open();
    await clickRun();
    const result = await screen.findByRole('region', { name: 'Результат запуска' });
    expect(within(result).getByText('Эталон')).toBeInTheDocument();
    expect(within(result).getByText('[1,2]')).toBeInTheDocument();
  });

  it('puts a compile error and its line in the result and on the editor', async () => {
    answer(report({ verdict: 'compile', loadError: { kind: 'syntax', message: 'SyntaxError: Unexpected token', line: 2 }, entries: [], passed: 0 }));
    await open();
    typeInEditor('line one\nline two');
    await clickRun();
    expect(await screen.findByRole('heading', { name: 'Ошибка компиляции' })).toBeInTheDocument();
    expect(screen.getByText('SyntaxError: Unexpected token')).toBeInTheDocument();
    expect(document.querySelector('.cm-run-error-line')).toHaveTextContent('line two');
  });

  it('shows the log output of a case', async () => {
    answer(report({ mode: 'run', entries: [entry({ logs: ['hello from the case'] })] }));
    await open();
    await clickRun();
    expect(await screen.findByText('hello from the case')).toBeInTheDocument();
  });
});

describe('hotkeys', () => {
  it("Ctrl+' runs and Ctrl+Enter submits, also from inside the editor", async () => {
    await open();
    fireEvent.keyDown(editorView().contentDOM, { key: "'", ctrlKey: true });
    await waitFor(() => expect(vi.mocked(startRun).mock.calls.at(-1)?.[0].mode).toBe('run'));
    fireEvent.keyDown(editorView().contentDOM, { key: 'Enter', ctrlKey: true });
    await waitFor(() => expect(vi.mocked(startRun).mock.calls.at(-1)?.[0].mode).toBe('submit'));
  });

  it('single-key hotkeys stay quiet while typing in the editor', async () => {
    await open();
    editorView().contentDOM.focus();
    fireEvent.keyDown(editorView().contentDOM, { key: 'j' });
    fireEvent.keyDown(editorView().contentDOM, { key: 'h' });
    expect(screen.queryByText('Подсказка 1 · направление')).not.toBeInTheDocument();
    expect(document.querySelector('.solve')).not.toBeNull(); // still on the solve page
  });

  it('Esc hands the focus to the Run button', async () => {
    await open();
    editorView().contentDOM.focus();
    fireEvent.keyDown(editorView().contentDOM, { key: 'Escape' });
    expect(screen.getByRole('button', { name: /^Run/ })).toHaveFocus();
  });
});
```

Run: `npm test -w site -- src/features/problem/solve/EditorPane.run.test.tsx`
Expected: FAIL (нет кнопок Run и Submit).

**Step 2: Подписи вердиктов**

В `site/src/ui/labels.ts` добавить импорт `import type { Outcome, Status, Verdict } from '../domain/types';` (заменив существующий импорт типов) и в конец файла:

```ts
export const VERDICT_LABEL: Record<Verdict, string> = {
  accepted: 'Принято', wrong: 'Неверный ответ', tle: 'Превышено время', runtime: 'Ошибка выполнения', compile: 'Ошибка компиляции',
};
export const VERDICT_SHORT: Record<Verdict, string> = {
  accepted: 'принято', wrong: 'неверный ответ', tle: 'превышено время', runtime: 'ошибка выполнения', compile: 'ошибка компиляции',
};
```

**Step 3: `useRun`**

`useRun.ts`:

```ts
import { useCallback, useEffect, useRef, useState } from 'react';
import { referenceLoaders, testsLoaders } from '../../../content/loaders';
import { todayISO } from '../../../domain/calendar';
import type { CustomCase } from '../../../domain/customCases';
import { codeActions, codeStore } from '../../../progress/codeStore';
import { startRun, type RunHandle } from './runner/client';
import type { RunMode, RunReport } from './runner/protocol';

interface RunState { running: RunMode | null; report: RunReport | null; ranCode: string | null }

const failed = (mode: RunMode, message: string): RunReport => ({
  status: 'unavailable', mode, verdict: null, loadError: null, planned: [], entries: [],
  passed: 0, total: 0, ms: 0, at: new Date().toISOString(), message,
});

/**
 * Run / Submit of one problem. A Submit goes to gprep.code (lastSubmit, accepted) and nowhere else:
 * the attempt journal is the person's to write (ADR-010, D1).
 */
export function useRun(id: string, starterHash: string) {
  const [state, setState] = useState<RunState>({ running: null, report: null, ranCode: null });
  const handle = useRef<RunHandle | null>(null);

  // Leaving the page: stop the worker and save the draft at once.
  useEffect(() => () => {
    handle.current?.cancel();
    codeStore.flush();
  }, []);

  const start = useCallback(async (mode: RunMode, code: string, custom: CustomCase[]) => {
    handle.current?.cancel();
    handle.current = null;
    setState((s) => ({ ...s, running: mode }));
    let report: RunReport;
    try {
      const tests = await testsLoaders.get(id)!();
      const needsReference = mode === 'run' && custom.some((c) => c.expected === undefined);
      const reference = needsReference ? await referenceLoaders.get(id)?.() : undefined;
      const run = startRun({ code, tests, mode, custom, reference });
      handle.current = run;
      report = await run.result;
      handle.current = null;
    } catch (err) {
      report = failed(mode, `не удалось загрузить тесты: ${String(err)}`);
    }
    setState({ running: null, report, ranCode: code });
    if (mode === 'submit' && report.status === 'done' && report.verdict) {
      codeActions.recordSubmit(
        id,
        { at: report.at, date: todayISO(), passed: report.passed, total: report.total, verdict: report.verdict },
        report.verdict === 'accepted' ? { code, at: report.at, starterHash } : null,
      );
    }
  }, [id, starterHash]);

  return { ...state, start };
}
```

`useSolveHotkeys.ts`:

```ts
import { useEffect, useEffectEvent } from 'react';

/**
 * Ctrl/Cmd + ' runs, Ctrl/Cmd + Enter submits. A page-level listener: useHotkey ignores Ctrl/Meta and
 * typing targets by design, and these two must also work from inside the editor.
 */
export function useSolveHotkeys({ onRun, onSubmit }: { onRun(): void; onSubmit(): void }) {
  const run = useEffectEvent(onRun);
  const submit = useEffectEvent(onSubmit);
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || document.querySelector('dialog[open]')) return;
      if (e.key === "'") {
        e.preventDefault();
        run();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        submit();
      }
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);
}
```

**Step 4: `ResultView`**

`ResultView.tsx`:

```tsx
import { VERDICT_LABEL } from '../../../ui/labels';
import type { CaseEntry, PlannedCase, RunMode, RunReport } from './runner/protocol';

const show = (v: unknown): string => {
  const text = JSON.stringify(v);
  if (text === undefined) return 'undefined';
  return text.length > 2000 ? `${text.slice(0, 2000)}…` : text;
};

/** Values, output and errors are shown as text only, never as HTML (ADR-008). */
function Block({ label, value }: { label: string; value: string }) {
  return (
    <div className="res__block">
      <span className="t-label">{label}</span>
      <pre className="res__pre">{value}</pre>
    </div>
  );
}

function Failure({ entry }: { entry: CaseEntry }) {
  if (entry.error !== 'Wrong answer') return <Block label="Ошибка" value={entry.error ?? 'Неизвестная ошибка'} />;
  if (entry.perf) return <p className="t-small">Неверный ответ на большом входе (данные не показываются).</p>;
  return (
    <>
      {entry.input !== undefined && <Block label="Ввод" value={show(entry.input)} />}
      <Block label="Получено" value={show(entry.got)} />
      <Block label={entry.vsReference ? 'Эталон' : 'Ожидается'} value={show(entry.expected)} />
    </>
  );
}

function CaseRow({ planned, entry }: { planned: PlannedCase; entry: CaseEntry | null }) {
  const state = entry === null ? 'не запускался' : entry.ok ? 'пройден' : 'не пройден';
  return (
    <li className={`case${entry && !entry.ok ? ' is-bad' : ''}`}>
      <p className="case__head">
        <span role="img" aria-label={state}>{entry === null ? '–' : entry.ok ? '✓' : '✗'}</span>
        <span className="mono">{planned.name}</span>
        {planned.perf && <span className="tag">perf</span>}
        {entry ? <span className="meta mono">{entry.ms} мс</span> : <span className="meta">не запускался</span>}
      </p>
      {entry && !entry.ok && <Failure entry={entry} />}
      {entry?.ok && entry.vsReference && <Block label="Эталон совпал" value={show(entry.expected)} />}
      {entry && entry.logs.length > 0 && (
        <details>
          <summary>Вывод ({entry.logs.length})</summary>
          <pre className="res__pre">{entry.logs.join('\n')}{entry.logsTruncated ? '\n…вывод обрезан' : ''}</pre>
        </details>
      )}
    </li>
  );
}

export function ResultView({ report, running }: { report: RunReport | null; running: RunMode | null }) {
  if (running) return <p role="status" className="meta res__empty">Выполняется {running === 'submit' ? 'Submit' : 'Run'}…</p>;
  if (!report) return <p className="meta res__empty">Run проверяет примеры и ваши кейсы, Submit — все кейсы карточки.</p>;
  if (report.status === 'unavailable') {
    return (
      <p role="alert" className="banner">
        Запуск кода недоступен в этом браузере. Редактор и сохранение работают.{report.message ? ` (${report.message})` : ''}
      </p>
    );
  }
  const verdict = report.verdict!;
  return (
    <div className="res" role="region" aria-label="Результат запуска">
      <h3 className={`verdict verdict--${verdict}`}>{VERDICT_LABEL[verdict]}</h3>
      <p className="mono t-small">{report.passed}/{report.total} · {report.ms} мс · {report.mode === 'submit' ? 'Submit' : 'Run'}</p>
      {report.loadError ? (
        <>
          <pre className="res__pre">{report.loadError.message}</pre>
          {report.loadError.line && <p className="t-small">Строка {report.loadError.line}</p>}
        </>
      ) : (
        <ol className="res__list">
          {report.planned.map((p, i) => <CaseRow key={i} planned={p} entry={report.entries[i] ?? null} />)}
        </ol>
      )}
    </div>
  );
}
```

**Step 5: Подключить к `EditorPane`**

В `EditorPane.tsx`:

1. Импорты: добавить `useRef`, `Kbd` (`import { Kbd } from '../../../ui/Badges';`), `ResultView`, `useRun`, `useSolveHotkeys`.
2. В теле, после `const [tab, setTab] = useState<PanelTab>('cases');`:

```tsx
  const { running, report, ranCode, start } = useRun(item.id, hash);
  const runButton = useRef<HTMLButtonElement>(null);
  const go = (mode: 'run' | 'submit') => {
    if (running || (mode === 'run' && custom.invalid)) return;
    setTab('result');
    void start(mode, code, custom.cases);
  };
  useSolveHotkeys({ onRun: () => go('run'), onSubmit: () => go('submit') });
  // The line of a syntax error is only meaningful for the code it was reported for.
  const errorLine = report?.loadError?.kind === 'syntax' && ranCode === code ? report.loadError.line : null;
```
3. В `CodeEditor` добавить пропсы `errorLine={errorLine}` и заменить `onEscape` на `() => runButton.current?.focus()`.
4. `result={<ResultView report={report} running={running} />}`.
5. Обернуть `SplitPane` в `<div className="ed__split">…</div>` и после него добавить панель запуска:

```tsx
      <div className="ed__run">
        <button ref={runButton} type="button" className="btn" disabled={running !== null || custom.invalid} aria-keyshortcuts="Control+' Meta+'" onClick={() => go('run')}>
          Run <Kbd>Ctrl + '</Kbd>
        </button>
        <span className="ed__submit">
          <button type="button" className="btn btn--primary" disabled={running !== null} aria-keyshortcuts="Control+Enter Meta+Enter" onClick={() => go('submit')}>
            Submit <Kbd>Ctrl + Enter</Kbd>
          </button>
          <span className="t-small meta">свои тесты не входят</span>
        </span>
        {custom.invalid && <span className="error t-small">Исправьте свой кейс, чтобы запустить Run</span>}
      </div>
```

**Step 6: Стили**

В `app.css`:

```css
.ed__split { flex: 1; min-height: 0; display: flex; }
.ed__split > .sp { flex: 1; }
.ed__run { flex: none; display: flex; align-items: center; gap: var(--s-3); padding: var(--s-2) var(--s-3); border-top: 1px solid var(--rule); background: var(--paper-raised); }
.ed__submit { display: inline-flex; align-items: baseline; gap: var(--s-2); margin-left: auto; }
.res { display: grid; gap: var(--s-2); }
.verdict { margin: 0; font: 700 20px/26px var(--font-ui); }
.verdict--accepted { color: var(--st-clean); }
.verdict--wrong, .verdict--runtime, .verdict--compile { color: var(--st-unsolved); }
.verdict--tle { color: var(--st-hint); }
.res__list { list-style: none; padding: 0; display: grid; gap: var(--s-2); }
.case { padding: var(--s-2) var(--s-3); border: 1px solid var(--rule); border-radius: var(--r-sm); background: var(--paper-raised); }
.case.is-bad { border-color: var(--st-unsolved); }
.case__head { display: flex; gap: var(--s-2); align-items: baseline; margin: 0; }
.res__block { display: grid; gap: 2px; margin-top: var(--s-2); }
.res__pre { margin: 0; padding: 6px 8px; border-radius: var(--r-sm); background: var(--paper-sunken); font-size: 12.5px; white-space: pre-wrap; overflow-wrap: anywhere; }
```

**Step 7: Проверить**

Run: `npm test -w site -- src/features/problem/solve`
Expected: PASS.

Run: `npm run lint -w site && npm run typecheck -w site`
Expected: чисто.

**Step 8: Commit**

```bash
git add site/src/ui/labels.ts site/src/features/problem/solve/useRun.ts site/src/features/problem/solve/useSolveHotkeys.ts site/src/features/problem/solve/ResultView.tsx site/src/features/problem/solve/EditorPane.tsx site/src/features/problem/solve/EditorPane.run.test.tsx site/src/test/setup.ts site/src/styles/app.css
git commit -m "feat(solve): Run and Submit with a result tab; Submit never touches the journal (TASK-005)"
```

---

## Task 16: Панель инструментов: сброс к стартовому коду с отменой, плашка смены стартера, «Прошлое решение», таймер и исход

D5 в действии: сброс удаляет только `draft` (принятое решение и свои кейсы остаются), смена стартового кода показывает неразрушающую плашку.

**Files:**
- Modify: `site/src/features/problem/OutcomePanel.tsx` (вариант `compact`)
- Create: `site/src/features/problem/solve/SolveToolbar.tsx`, `StarterNotice.tsx`
- Modify: `site/src/features/problem/solve/EditorPane.tsx`
- Create: `site/src/features/problem/solve/EditorPane.draft.test.tsx`
- Modify: `site/src/styles/app.css`

**Step 1: Тесты (падают)**

`site/src/features/problem/solve/EditorPane.draft.test.tsx`:

```tsx
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cardLoaders } from '../../../content/loaders';
import { starterHash } from '../../../domain/starterHash';
import { codeStore } from '../../../progress/codeStore';
import type { ProblemCode } from '../../../progress/codeSchema';
import { editorText } from '../../../test/editor';
import { renderApp } from '../../../test/renderApp';

let starter = '';
let hash = '';
beforeEach(async () => {
  starter = (await cardLoaders.get('w01-01')!()).starter!;
  hash = starterHash(starter);
});

const seed = (patch: Partial<ProblemCode>) =>
  codeStore.update((c) => ({
    ...c,
    problems: { 'w01-01': { draft: 'export const mine = 1;', draftAt: 'x', starterHash: hash, custom: [], ...patch } },
  }));
const open = async () => {
  renderApp('/problems/w01-01/solve');
  await screen.findByRole('textbox', { name: 'Код решения' });
};
const toolbar = () => screen.getByRole('toolbar', { name: 'Инструменты редактора' });

describe('reset to the starter code', () => {
  it('is disabled while there is no draft', async () => {
    await open();
    expect(within(toolbar()).getByRole('button', { name: 'Сбросить к стартовому коду' })).toBeDisabled();
  });

  it('asks, drops only the draft, keeps accepted and own cases, and can be undone', async () => {
    seed({
      accepted: { code: 'old accepted', at: '2027-01-04T09:00:00.000Z', starterHash: hash },
      custom: [{ name: 'Мой 1', args: [[1], 1] }],
    });
    await open();
    expect(editorText()).toBe('export const mine = 1;');
    await userEvent.click(within(toolbar()).getByRole('button', { name: 'Сбросить к стартовому коду' }));
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('Прошлое принятое решение сохранится'));
    expect(editorText()).toBe(starter);
    const rec = codeStore.getState().code.problems['w01-01'];
    expect(rec.draft).toBeNull();
    expect(rec.accepted?.code).toBe('old accepted');
    expect(rec.custom).toHaveLength(1);

    await userEvent.click(screen.getByRole('button', { name: 'Вернуть' }));
    expect(editorText()).toBe('export const mine = 1;');
    expect(codeStore.getState().code.problems['w01-01'].draft).toBe('export const mine = 1;');
  });

  it('does nothing when the confirmation is declined', async () => {
    seed({});
    vi.mocked(window.confirm).mockReturnValueOnce(false);
    await open();
    await userEvent.click(within(toolbar()).getByRole('button', { name: 'Сбросить к стартовому коду' }));
    expect(editorText()).toBe('export const mine = 1;');
  });
});

describe('the starter code changed after the draft was saved', () => {
  it('shows no notice when the hashes match', async () => {
    seed({});
    await open();
    expect(screen.queryByRole('status', { name: 'Стартовый код обновился' })).not.toBeInTheDocument();
  });

  it('keeps the draft untouched and shows a notice; "Скрыть" remembers the new hash', async () => {
    seed({ starterHash: 'old-hash' });
    await open();
    expect(editorText()).toBe('export const mine = 1;');
    const notice = await screen.findByRole('status', { name: 'Стартовый код обновился' });
    expect(notice).toHaveTextContent('Сигнатура или имя функции могли измениться');

    await userEvent.click(within(notice).getByRole('button', { name: 'Показать новый стартовый код' }));
    expect(within(notice).getByText(/export function pairWithTargetSum/)).toBeInTheDocument();

    await userEvent.click(within(notice).getByRole('button', { name: 'Скрыть' }));
    expect(screen.queryByRole('status', { name: 'Стартовый код обновился' })).not.toBeInTheDocument();
    expect(codeStore.getState().code.problems['w01-01']).toMatchObject({ starterHash: hash, draft: 'export const mine = 1;' });
  });

  it('can reset from the notice', async () => {
    seed({ starterHash: 'old-hash' });
    await open();
    const notice = await screen.findByRole('status', { name: 'Стартовый код обновился' });
    await userEvent.click(within(notice).getByRole('button', { name: 'Сбросить к стартовому коду' }));
    await waitFor(() => expect(editorText()).toBe(starter));
  });
});

describe('the last accepted solution', () => {
  it('is absent until something was accepted', async () => {
    await open();
    expect(screen.queryByText('Прошлое решение')).not.toBeInTheDocument();
  });

  it('opens read-only, and says when it was written for an older starter', async () => {
    seed({ accepted: { code: 'export const accepted = 42;', at: '2027-01-04T09:00:00.000Z', starterHash: 'older' } });
    await open();
    await userEvent.click(screen.getByText('Прошлое решение'));
    expect(screen.getByText('export const accepted = 42;')).toBeInTheDocument();
    expect(screen.getByText(/написано под прежнюю версию стартового кода/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Скопировать' })).toBeInTheDocument();
  });
});

describe('the toolbar', () => {
  it('has the outcome buttons and the timer next to the editor', async () => {
    await open();
    expect(within(toolbar()).getByRole('group', { name: 'Исход попытки' })).toBeInTheDocument();
    expect(within(toolbar()).getByRole('button', { name: /^Старт/ })).toBeInTheDocument();
  });
});
```

Run: `npm test -w site -- src/features/problem/solve/EditorPane.draft.test.tsx`
Expected: FAIL (нет панели инструментов).

**Step 2: Компактный `OutcomePanel`**

В `site/src/features/problem/OutcomePanel.tsx`:

1. Сигнатура: `export function OutcomePanel({ item, variant = 'rail' }: { item: ProblemIndexItem; variant?: 'rail' | 'compact' })` и `const compact = variant === 'compact';`.
2. Корневой тег: `<section className={`rail__block outcome${compact ? ' outcome--compact' : ''}`} aria-labelledby="outcome-title">`.
3. Блок «отмена последней отметки + история» и `<label className="note">…</label>` вынести в переменную перед `return` и показать либо как есть, либо под раскрывашкой:

```tsx
  const more = (
    <>
      {attempts.length > 0 && (
        <>
          <button type="button" className="btn btn--link" onClick={() => progressActions.undoLastAttempt(item.id)}>
            Отменить последнюю отметку
          </button>
          <h3 className="t-label rail__sub">История</h3>
          <ol className="history">
            {attempts.slice(-5).reverse().map((a) => (
              <li key={a.at}><StatusDot status={a.outcome} decorative /><span className="mono">{formatStamp(a.at)}</span> {STATUS_LABEL[a.outcome]}</li>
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
    </>
  );
```

и в разметке на месте этих двух блоков: `{compact ? <details className="outcome__more"><summary>История и заметка</summary>{more}</details> : more}`. Эффекты сохранения заметки остаются без изменений (хуки вызываются всегда).

**Step 3: `StarterNotice` и `SolveToolbar`**

`StarterNotice.tsx`:

```tsx
import { useState } from 'react';

/** Non-destructive: the draft stays as it is; the person decides what to do with the new starter (D5). */
export function StarterNotice({ starter, onReset, onHide }: { starter: string; onReset(): void; onHide(): void }) {
  const [shown, setShown] = useState(false);
  return (
    <div role="status" aria-label="Стартовый код обновился" className="ed__notice">
      <p>Стартовый код задачи обновился после того, как вы начали решать. Сигнатура или имя функции могли измениться.</p>
      <div className="ed__notice-actions">
        <button type="button" className="btn btn--small" onClick={() => setShown((s) => !s)}>Показать новый стартовый код</button>
        <button type="button" className="btn btn--small" onClick={onReset}>Сбросить к стартовому коду</button>
        <button type="button" className="btn btn--small btn--ghost" onClick={onHide}>Скрыть</button>
      </div>
      {shown && (
        <>
          <pre className="res__pre">{starter}</pre>
          <button type="button" className="btn btn--small" onClick={() => void navigator.clipboard?.writeText(starter)}>Скопировать</button>
        </>
      )}
    </div>
  );
}
```

`SolveToolbar.tsx`:

```tsx
import type { ProblemCard, ProblemIndexItem } from '../../../content/types';
import type { Accepted } from '../../../progress/codeSchema';
import { formatStamp } from '../../../ui/format';
import { Timer } from '../../../ui/Timer';
import { OutcomePanel } from '../OutcomePanel';

interface Props {
  item: ProblemIndexItem;
  card: ProblemCard;
  canReset: boolean;
  onReset(): void;
  undo: boolean;
  onUndo(): void;
  accepted: Accepted | undefined;
  starterHash: string;
}

/** Above the editor: the function, reset (with undo), the last accepted solution, the timer and the attempt outcome. */
export function SolveToolbar({ item, card, canReset, onReset, undo, onUndo, accepted, starterHash }: Props) {
  const name = 'function' in card.frontmatter && card.frontmatter.function ? card.frontmatter.function : card.frontmatter.class;
  return (
    <div role="toolbar" aria-label="Инструменты редактора" className="ed__bar">
      <div className="ed__bar-row">
        <code className="ed__fn">{name}</code>
        <button type="button" className="btn btn--small" disabled={!canReset} onClick={onReset}>Сбросить к стартовому коду</button>
        {undo && (
          <span role="status" className="t-small">
            Код сброшен · <button type="button" className="btn btn--link" onClick={onUndo}>Вернуть</button>
          </span>
        )}
        {accepted && (
          <details className="pop">
            <summary>Прошлое решение</summary>
            <div className="pop__body">
              <p className="t-small meta">
                Принято {formatStamp(accepted.at)}
                {accepted.starterHash !== starterHash && ' · написано под прежнюю версию стартового кода'}
              </p>
              <pre className="res__pre">{accepted.code}</pre>
              <button type="button" className="btn btn--small" onClick={() => void navigator.clipboard?.writeText(accepted.code)}>Скопировать</button>
            </div>
          </details>
        )}
        <span className="t-small meta ed__tip">Esc выходит из редактора, Tab ставит отступ</span>
      </div>
      <div className="ed__bar-row">
        {item.timer_minutes && <Timer minutes={item.timer_minutes} hotkey />}
        <OutcomePanel item={item} variant="compact" />
      </div>
    </div>
  );
}
```

**Step 4: Собрать в `EditorPane`**

В `EditorPane.tsx` добавить импорты `SolveToolbar`, `StarterNotice`, и состояние/обработчики:

```tsx
  const [undo, setUndo] = useState<{ draft: string; starterHash: string } | null>(null);
  const starterChanged = record !== null && record.draft !== null && record.starterHash !== hash;

  const reset = () => {
    if (record?.draft == null) return;
    if (!window.confirm('Заменить ваш код стартовым? Прошлое принятое решение сохранится.')) return;
    setUndo({ draft: record.draft, starterHash: record.starterHash });
    codeActions.clearDraft(item.id);
  };
  const restore = () => {
    if (!undo) return;
    codeActions.restoreDraft(item.id, undo);
    setUndo(null);
  };
```

Разметка секции: перед `<div className="ed__split">` вставить

```tsx
      <SolveToolbar
        item={item} card={card} canReset={record?.draft != null} onReset={reset}
        undo={undo !== null} onUndo={restore} accepted={record?.accepted} starterHash={hash}
      />
      {starterChanged && (
        <StarterNotice starter={starter} onReset={reset} onHide={() => codeActions.acknowledgeStarter(item.id, hash)} />
      )}
```

и в `onChange` редактора: `onChange={(text) => { setUndo(null); codeActions.setDraft(item.id, text, hash); }}` (новая правка после сброса отменяет «Вернуть», чтобы не затереть её).

**Step 5: Стили**

```css
.ed__bar { flex: none; display: grid; gap: var(--s-2); padding: var(--s-2) var(--s-3); border-bottom: 1px solid var(--rule); background: var(--paper-raised); }
.ed__bar-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-3); }
.ed__fn { font: 600 13px var(--font-mono); }
.ed__tip { margin-left: auto; }
.ed__notice { flex: none; padding: var(--s-2) var(--s-3); border-bottom: 1px solid var(--st-hint); background: color-mix(in srgb, var(--st-hint) 10%, var(--paper-raised)); display: grid; gap: var(--s-2); }
.ed__notice p { margin: 0; }
.ed__notice-actions { display: flex; flex-wrap: wrap; gap: var(--s-2); }
.pop { position: relative; }
.pop > summary { cursor: pointer; font-size: 13px; color: var(--pen); }
.pop__body { position: absolute; z-index: var(--z-pop); top: 100%; left: 0; width: min(520px, 80vw); max-height: 50vh; overflow: auto; margin-top: 4px; padding: var(--s-3); display: grid; gap: var(--s-2); border: 1px solid var(--rule); border-radius: var(--r-md); background: var(--paper-raised); box-shadow: var(--shadow-pop); }
.outcome--compact { padding: var(--s-2) var(--s-3); gap: var(--s-2); }
.outcome--compact .seg-out { grid-template-columns: repeat(3, auto); }
.outcome--compact .seg-out__btn { grid-auto-flow: column; padding: 4px 10px; }
.outcome__more > summary { cursor: pointer; font-size: 13px; color: var(--pen); }
.ed__bar .timer { grid-auto-flow: column; align-items: center; gap: var(--s-3); }
.ed__bar .timer__time { font-size: 20px; line-height: 24px; }
.ed__bar .timer__bar { display: none; }
```

**Step 6: Проверить**

Run: `npm test -w site -- src/features/problem`
Expected: PASS (включая прежние `ProblemPage.test.tsx`: обычный вариант `OutcomePanel` не изменился).

Run: `npm run lint -w site && npm run typecheck -w site`
Expected: чисто.

**Step 7: Commit**

```bash
git add site/src/features/problem/OutcomePanel.tsx site/src/features/problem/solve/SolveToolbar.tsx site/src/features/problem/solve/StarterNotice.tsx site/src/features/problem/solve/EditorPane.tsx site/src/features/problem/solve/EditorPane.draft.test.tsx site/src/styles/app.css
git commit -m "feat(solve): reset with undo, starter-changed notice, last accepted solution (TASK-005)"
```

---

## Task 17: Страница чтения: «Решать здесь», хоткей `e`, строка Submit и предложение «Чисто»

Кнопка и хоткей только при `hasTests`. Предложение «Чисто» подсвечивается при **всех** четырёх условиях D1: сегодняшний Submit «Принято», сегодня не открывались подсказки и разбор, задача не групповая (BR-003), статус ещё не «чисто». Нажимает кнопку человек.

**Files:**
- Create: `site/src/domain/submitHint.ts`, `submitHint.test.ts`
- Create: `site/src/features/problem/submitLine.ts`, `submitLine.test.ts`
- Modify: `site/src/features/problem/OutcomePanel.tsx`, `ProblemPage.tsx`, `ProblemPage.test.tsx`
- Modify: `site/src/app/HotkeysHelp.tsx`
- Modify: `site/src/styles/app.css`

**Step 1: Тесты чистых функций**

`site/src/domain/submitHint.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { suggestClean } from './submitHint';

const ok = {
  submit: { date: '2027-01-04', verdict: 'accepted' as const },
  today: '2027-01-04', revealedToday: false, format: 'solo' as const, status: 'todo' as const,
};

describe('suggestClean (D1: all four conditions)', () => {
  it('suggests after an accepted Submit today with nothing opened', () => {
    expect(suggestClean(ok)).toBe(true);
  });

  it.each([
    ['no submit', { submit: undefined }],
    ['submit from another day', { submit: { date: '2027-01-03', verdict: 'accepted' as const } }],
    ['submit not accepted', { submit: { date: '2027-01-04', verdict: 'wrong' as const } }],
    ['a hint or the solution was opened today', { revealedToday: true }],
    ['a group problem (BR-003)', { format: 'group' as const }],
    ['already clean', { status: 'clean' as const }],
  ])('does not suggest: %s', (_name, patch) => {
    expect(suggestClean({ ...ok, ...patch })).toBe(false);
  });

  it('still suggests a ladder step (no format) and a problem marked with a hint', () => {
    expect(suggestClean({ ...ok, format: null, status: 'hint' })).toBe(true);
  });
});
```

`site/src/features/problem/submitLine.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { submitLine } from './submitLine';

const base = { at: 'x', passed: 11, total: 11 };

describe('submitLine', () => {
  it('says "сегодня" for today and shows a tick for a pass', () => {
    expect(submitLine({ ...base, date: '2027-01-04', verdict: 'accepted' }, '2027-01-04')).toBe('Submit сегодня: 11/11 ✓');
  });

  it('names the verdict of a failure', () => {
    expect(submitLine({ ...base, passed: 8, date: '2027-01-04', verdict: 'tle' }, '2027-01-04')).toBe('Submit сегодня: 8/11, превышено время');
  });

  it('shows the date for an older Submit', () => {
    expect(submitLine({ ...base, date: '2027-01-03', verdict: 'wrong' }, '2027-01-04')).toMatch(/^Submit .+: 11\/11, неверный ответ$/);
    expect(submitLine({ ...base, date: '2027-01-03', verdict: 'wrong' }, '2027-01-04')).not.toContain('сегодня');
  });
});
```

Run: `npm test -w site -- src/domain/submitHint.test.ts src/features/problem/submitLine.test.ts`
Expected: FAIL (нет модулей `./submitHint` и `./submitLine`).

**Step 2: Тесты страницы (падают)**

В `site/src/features/problem/ProblemPage.test.tsx` добавить в конец (импорты: `codeActions` из `../../progress/codeStore`, `todayISO` из `../../domain/calendar`, `problems` из `../../content`, `progressStore` из `../../progress/store`):

```tsx
describe('ProblemPage: solve mode entry (TASK-005)', () => {
  it('offers «Решать здесь» and the e key only when the card has tests', async () => {
    const { router } = await open('/problems/w01-01', 'Pair With Target Sum');
    expect(screen.getByRole('link', { name: 'Решать здесь' })).toHaveAttribute('href', '#/problems/w01-01/solve');
    fireEvent.keyDown(window, { key: 'e' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/problems/w01-01/solve'));
  });

  it('has neither for a card without tests', async () => {
    const noTests = problems.find((p) => p.hasCard && !p.hasTests && p.kind === 'ladder')!;
    const { router } = renderApp(`/problems/${noTests.id}`);
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('link', { name: 'Решать здесь' })).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'e' });
    expect(router.state.location.pathname).toBe(`/problems/${noTests.id}`);
  });
});

describe('ProblemPage: last Submit (D1)', () => {
  const submit = (verdict: 'accepted' | 'wrong', passed = 10) =>
    codeActions.recordSubmit('w01-01', { at: 'x', date: todayISO(), passed, total: 10, verdict }, null);

  it('shows the line and suggests «Чисто» without setting anything', async () => {
    submit('accepted');
    await open('/problems/w01-01', 'Pair With Target Sum');
    expect(outcome()).toHaveTextContent('Submit сегодня: 10/10 ✓');
    expect(within(outcome()).getByRole('button', { name: 'Чисто' })).toHaveClass('is-suggested');
    expect(progressStore.getState().progress.problems['w01-01']).toBeUndefined();
  });

  it('shows a failed Submit without a suggestion', async () => {
    submit('wrong', 8);
    await open('/problems/w01-01', 'Pair With Target Sum');
    expect(outcome()).toHaveTextContent('Submit сегодня: 8/10, неверный ответ');
    expect(within(outcome()).getByRole('button', { name: 'Чисто' })).not.toHaveClass('is-suggested');
  });

  it('does not suggest after a hint was opened today', async () => {
    submit('accepted');
    progressActions.openNextHint('w01-01');
    await open('/problems/w01-01', 'Pair With Target Sum');
    expect(within(outcome()).getByRole('button', { name: 'Чисто' })).not.toHaveClass('is-suggested');
  });

  it('does not suggest for a group problem', async () => {
    const group = problems.find((p) => p.format === 'group' && p.hasTests)!;
    codeActions.recordSubmit(group.id, { at: 'x', date: todayISO(), passed: 5, total: 5, verdict: 'accepted' }, null);
    renderApp(`/problems/${group.id}`);
    await screen.findByRole('heading', { level: 1 });
    expect(within(outcome()).getByRole('button', { name: 'Чисто' })).not.toHaveClass('is-suggested');
  });

  it('does not suggest what is already marked clean', async () => {
    submit('accepted');
    progressActions.setOutcome('w01-01', 'clean', 'solo');
    await open('/problems/w01-01', 'Pair With Target Sum');
    expect(within(outcome()).getByRole('button', { name: 'Чисто' })).not.toHaveClass('is-suggested');
  });
});
```

(`progressActions` в файле уже импортируется или добавьте: `import { progressActions } from '../../progress/store';`. Если в плане нет задачи с `format === 'group'` и тестами, тест упадёт на `!`: тогда возьмите любую групповую из `problems.filter((p) => p.format === 'group')` и допишите `hasTests`-проверку; групповые задачи плана W3+ с `tests.json` есть, например w03-*.)

Run: `npm test -w site -- src/features/problem/ProblemPage.test.tsx`
Expected: FAIL (нет ссылки «Решать здесь», нет строки Submit).

**Step 3: Реализация**

`site/src/domain/submitHint.ts`:

```ts
import type { Format, ISODate } from '../content/types';
import type { Status, Verdict } from './types';

/**
 * D1: Submit never sets a status; at most it points at "Чисто". The person still presses the button, so the
 * honesty of "clean" after hints (and BR-003 for group problems) is not bypassed.
 */
export function suggestClean(a: {
  submit: { date: ISODate; verdict: Verdict } | undefined;
  today: ISODate;
  revealedToday: boolean;
  format: Format | null;
  status: Status;
}): boolean {
  return a.submit?.date === a.today && a.submit.verdict === 'accepted' &&
    !a.revealedToday && a.format !== 'group' && a.status !== 'clean';
}
```

`site/src/features/problem/submitLine.ts`:

```ts
import type { ISODate } from '../../content/types';
import type { LastSubmit } from '../../progress/codeSchema';
import { formatShort } from '../../ui/format';
import { VERDICT_SHORT } from '../../ui/labels';

/** «Submit сегодня: 11/11 ✓» or «Submit: 8/11, превышено время». Shown next to the outcome buttons, never written to the journal. */
export function submitLine(s: LastSubmit, today: ISODate): string {
  const when = s.date === today ? 'Submit сегодня' : `Submit ${formatShort(s.date)}`;
  return s.verdict === 'accepted' ? `${when}: ${s.passed}/${s.total} ✓` : `${when}: ${s.passed}/${s.total}, ${VERDICT_SHORT[s.verdict]}`;
}
```

`OutcomePanel.tsx`: импорты `import { useProblemCode } from '../../progress/codeStore';`, `import { suggestClean } from '../../domain/submitHint';`, `import { submitLine } from './submitLine';`. После вычисления `revealedToday`:

```tsx
  const submit = useProblemCode(item.id)?.lastSubmit;
  const suggested = suggestClean({ submit, today, revealedToday: Boolean(revealedToday), format: item.format, status });
```

Кнопка исхода: `className={`seg-out__btn seg-out__btn--${o}${o === 'clean' && suggested ? ' is-suggested' : ''}`}` и `title={capped ? '…' : o === 'clean' && suggested ? 'Предложено по Submit: решите сами и отметьте' : undefined}`.

После `<div className="seg-out" …>…</div>` добавить:

```tsx
      {submit && <p className="t-small submit-line">{submitLine(submit, today)}</p>}
      {suggested && <p className="t-small note-ok">Submit принят. Если решили сами, отметьте «Чисто».</p>}
```

`ProblemPage.tsx`: импорт `Link` из `react-router` (рядом с `useNavigate, useParams`) и `Kbd` из `../../ui/Badges` (уже импортируются `DifficultyBadge…`: добавьте `Kbd`). В `ProblemView` после `useHotkey('k', …)` добавить

```tsx
  useHotkey('e', () => navigate(`/problems/${item.id}/solve`), item.hasTests);
```

а в `<aside className="rail">` первым блоком:

```tsx
          {item.hasTests && (
            <section className="rail__block" aria-labelledby="solve-title">
              <h2 id="solve-title" className="t-label">Решать здесь</h2>
              <p className="t-small meta">Редактор, Run и Submit на тестах карточки <Kbd>e</Kbd></p>
              <Link className="btn btn--primary" to={`/problems/${item.id}/solve`}>Решать здесь</Link>
            </section>
          )}
```

`HotkeysHelp.tsx`: в массив `KEYS` после строки `['s', 'показать решение (с подтверждением на странице)'],` добавить

```ts
  ['e', 'решать задачу в редакторе (если у карточки есть тесты)'],
  ["Ctrl/⌘ + '", 'в режиме решения: Run'],
  ['Ctrl/⌘ + Enter', 'в режиме решения: Submit'],
```

а последнюю строку `['Esc', 'закрыть справку']` заменить на `['Esc', 'закрыть справку; в редакторе выйти из него (Tab ставит отступ)']`.

Стили:

```css
.seg-out__btn.is-suggested { outline: 2px dashed var(--st-clean); outline-offset: 2px; }
.submit-line { margin: 0; font-family: var(--font-mono); }
```

**Step 4: Проверить**

Run: `npm test -w site`
Expected: всё зелёное (в том числе прежние `ProblemPage`, `Layout`, `HotkeysHelp`-связанные тесты; если какой-то тест проверял точный список клавиш справки, обновите его на новый список).

Run: `npm run lint -w site && npm run typecheck -w site`
Expected: чисто.

**Step 5: Commit**

```bash
git add site/src/domain/submitHint.ts site/src/domain/submitHint.test.ts site/src/features/problem/submitLine.ts site/src/features/problem/submitLine.test.ts site/src/features/problem/OutcomePanel.tsx site/src/features/problem/ProblemPage.tsx site/src/features/problem/ProblemPage.test.tsx site/src/app/HotkeysHelp.tsx site/src/styles/app.css
git commit -m "feat(problem): solve entry button and hotkey, last Submit line, clean suggestion (TASK-005)"
```

---

## Task 18: Границы слоёв в ESLint (зоны §14 и `features/A → features/B`)

**Files:**
- Modify: `site/eslint.config.js`

**Step 1: Добавить зоны и правила импорта**

В `site/eslint.config.js` после объявления `zone` добавить:

```js
const FEATURES = ['checkpoints', 'patterns', 'problem', 'problems', 'roadmap', 'settings', 'today', 'week'];
// §3: features do not import each other. The rule was only on paper until TASK-005.
// roadmap/routeModel.ts is the one shared model (Today and Patterns read it); moving it is the owner's call.
const featureZones = FEATURES.map((f) => ({
  target: `./src/features/${f}`,
  from: FEATURES.filter((o) => o !== f).map((o) => `./src/features/${o}`),
  except: ['./routeModel.ts'],
  message: 'features do not import each other: share through ui/, domain/ or progress/ (§3)',
}));

const TOOLS = {
  group: ['**/tools/**'],
  message: 'tools/ is Node tooling; only features/problem/solve/runner/ imports runner.js and testgen.js (ADR-011)',
};
const CODEMIRROR = {
  group: ['@codemirror/*', '@lezer/*'],
  message: 'CodeMirror is imported only in features/problem/solve/editor/: one closed list of extensions, no hints (D4)',
};
const NOT_TESTS = ['src/**/*.test.{ts,tsx}', 'src/test/**'];
```

В массив `zones` внутри `import-x/no-restricted-paths` добавить (после существующих зон):

```js
          ...featureZones,
          // The reading page must not pull the solve mode (and CodeMirror) into its chunk: the route is the only way in.
          zone(
            [
              './src/features/problem/ProblemPage.tsx', './src/features/problem/OutcomePanel.tsx', './src/features/problem/Reveal.tsx',
              './src/features/problem/crumbs.ts', './src/features/problem/submitLine.ts',
            ],
            './src/features/problem/solve',
            'the reading page reaches the solve mode only through the route (otherwise CodeMirror lands in its chunk)',
          ),
```

После блока `{ files: ['src/ui/Html.tsx', 'src/progress/storage.ts'], … }` добавить три блока:

```js
  // tools/ and @codemirror are fenced into one folder each. Later blocks override earlier ones for the same files.
  { files: ['src/**/*.{ts,tsx}'], ignores: NOT_TESTS, rules: { 'no-restricted-imports': ['error', { patterns: [TOOLS, CODEMIRROR] }] } },
  { files: ['src/features/problem/solve/runner/**/*.{ts,tsx}'], ignores: NOT_TESTS, rules: { 'no-restricted-imports': ['error', { patterns: [CODEMIRROR] }] } },
  { files: ['src/features/problem/solve/editor/**/*.{ts,tsx}'], ignores: NOT_TESTS, rules: { 'no-restricted-imports': ['error', { patterns: [TOOLS] }] } },
```

**Step 2: Реальный код проходит**

Run: `npm run lint -w site`
Expected: без ошибок. Если появились нарушения зоны `features/A → features/B`, кроме `routeModel.ts`, остановитесь: это существующие нарушения, которых я не нашёл (при поиске были найдены только два, оба в `routeModel.ts`). Не переносите код молча, спросите владельца.

**Step 3: Зоны действительно срабатывают (пробы, затем откат)**

```bash
cd site
printf "import '../../../../tools/runner.js';\nexport {};\n" > src/features/today/probe-tools.ts
printf "import '@codemirror/state';\nexport {};\n" > src/ui/probe-cm.ts
printf "import '../week/WeekPage';\nexport {};\n" > src/features/patterns/probe-feature.ts
npx eslint src/features/today/probe-tools.ts src/ui/probe-cm.ts src/features/patterns/probe-feature.ts
rm src/features/today/probe-tools.ts src/ui/probe-cm.ts src/features/patterns/probe-feature.ts
cd ..
```
Expected: три ошибки: `tools/ is Node tooling…`, `CodeMirror is imported only in…`, `features do not import each other…`. Зону «читающая страница не тянет режим решения» проверьте отдельно: временно добавьте в `site/src/features/problem/ProblemPage.tsx` первой строкой `import './solve/SolvePage';`, запустите `npx eslint src/features/problem/ProblemPage.tsx` (ожидается `the reading page reaches the solve mode only through the route…`) и верните файл: `git checkout -- src/features/problem/ProblemPage.tsx`.

Run: `git status --short site/src`
Expected: пусто (все пробы удалены, файлы возвращены).

**Step 4: Commit**

```bash
git add site/eslint.config.js
git commit -m "build(lint): feature, tools and CodeMirror boundaries for the solve mode (TASK-005)"
```

---

## Task 19: Бюджет чанка режима решения, «CodeMirror только в нём», проверка «без подсказок», Lighthouse

**Files:**
- Modify: `site/vite.config.ts` (`build.manifest`)
- Modify: `site/scripts/check-bundle.mjs`
- Modify: `site/lighthouserc.cjs`

**Step 1: Манифест Vite**

В `site/vite.config.ts` строку `build:` заменить на:

```ts
    // Fonts stay files: an inlined data: font breaks the CSP (font-src falls back to 'self').
    // The manifest lets check-bundle.mjs find the solve chunks (TASK-005).
    build: { manifest: true, assetsInlineLimit: (file: string) => (file.endsWith('.woff2') ? false : undefined) },
```

Run: `npm run build -w site && ls site/dist/.vite/manifest.json && ls site/dist/assets | grep -c worker`
Expected: файл манифеста существует; число `worker-*.js` не меньше 1 (воркер раннера и воркер спайка).

**Step 2: Замер до правки скрипта**

Run:
```bash
node -e "
const m=JSON.parse(require('fs').readFileSync('site/dist/.vite/manifest.json','utf8'));
for (const k of Object.keys(m)) if (/solve\/(SolvePage|editor\/CodeEditor)/.test(k)) console.log(k, '->', m[k].file, 'imports:', (m[k].imports||[]).join(','));
"
```
Expected: две строки: `src/features/problem/solve/SolvePage.tsx` и `src/features/problem/solve/editor/CodeEditor.tsx` с файлами `assets/*.js`.

**Step 3: Скрипт проверки**

Заменить `site/scripts/check-bundle.mjs` целиком:

```js
#!/usr/bin/env node
// NFR-001: the JavaScript loaded before first paint (entry + modulepreload) must stay under the gzip budget.
// TASK-005: the solve mode (page + CodeMirror) has its own budget and must not leak into any other chunk.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = 200;
const SOLVE_BUDGET_KB = 180;
const dist = path.resolve(import.meta.dirname, '../dist');
const html = readFileSync(path.join(dist, 'index.html'), 'utf8');
const gzipKb = (file) => gzipSync(readFileSync(path.join(dist, file))).length / 1024;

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
  const kb = gzipKb(ref);
  total += kb;
  console.log(`${ref.padEnd(40)} ${kb.toFixed(1)} KB gzip`);
}
console.log(`initial JS: ${total.toFixed(1)} KB gzip (budget ${BUDGET_KB} KB)`);
let failed = total > BUDGET_KB;
if (failed) console.error('check-bundle: initial JS is over budget');

// ---- the solve mode ----
const manifest = JSON.parse(readFileSync(path.join(dist, '.vite/manifest.json'), 'utf8'));
const keyEnding = (suffix) => Object.keys(manifest).find((k) => k.endsWith(suffix));
const entryKey = Object.keys(manifest).find((k) => manifest[k].isEntry);
const roots = ['features/problem/solve/SolvePage.tsx', 'features/problem/solve/editor/CodeEditor.tsx'].map(keyEnding);
if (!entryKey || roots.some((k) => !k)) {
  console.error('check-bundle: the solve chunks are not in dist/.vite/manifest.json');
  process.exit(1);
}
const closure = (keys, seen = new Set()) => {
  for (const k of keys) {
    if (seen.has(k)) continue;
    seen.add(k);
    closure(manifest[k].imports ?? [], seen);
  }
  return seen;
};
const initial = closure([entryKey]);
// Static imports only: the per-problem chunks (cards, tests.json, solutions) are loaded on demand and cost nothing up front.
const solveFiles = new Set([...closure(roots)].filter((k) => !initial.has(k)).map((k) => manifest[k].file));
let solveTotal = 0;
for (const file of solveFiles) {
  const kb = gzipKb(file);
  solveTotal += kb;
  console.log(`  solve: ${file.padEnd(34)} ${kb.toFixed(1)} KB gzip`);
}
console.log(`solve mode JS: ${solveTotal.toFixed(1)} KB gzip (budget ${SOLVE_BUDGET_KB} KB)`);
if (solveTotal > SOLVE_BUDGET_KB) {
  console.error('check-bundle: the solve mode is over budget');
  failed = true;
}

const assets = readdirSync(path.join(dist, 'assets')).filter((f) => f.endsWith('.js')).map((f) => `assets/${f}`);
const text = (file) => readFileSync(path.join(dist, file), 'utf8');

// CodeMirror stays out of every other chunk (the reading page, the worker...). `cm-content` is a class name
// that @codemirror/view writes into its base theme, so it is a reliable marker of the library.
const CM = 'cm-content';
if (![...solveFiles].some((f) => text(f).includes(CM))) {
  console.error(`check-bundle: marker "${CM}" not found in the solve chunks: this check would pass vacuously`);
  failed = true;
}
const leaked = assets.filter((f) => !solveFiles.has(f) && text(f).includes(CM));
if (leaked.length) {
  console.error(`check-bundle: CodeMirror leaked into: ${leaked.join(', ')}`);
  failed = true;
}

// D4: no hints. The theme strings of autocomplete are in any build with javascript() (measured), so they cannot be
// the marker; `aria-autocomplete` is set only by autocompletion() itself (measured: 0 without it, 2 with it).
const HINTS = ['aria-autocomplete', 'cm-lintRange', 'cm-diagnostic', 'cm-tooltip-lint'];
const found = HINTS.filter((m) => [...solveFiles].some((f) => text(f).includes(m)));
if (found.length) {
  console.error(`check-bundle: hint machinery found in the solve chunks: ${found.join(', ')}`);
  failed = true;
}

for (const f of assets.filter((a) => /\/worker-/.test(a))) console.log(`  worker: ${f.padEnd(34)} ${gzipKb(f).toFixed(1)} KB gzip`);
if (failed) process.exit(1);
```

**Step 4: Запустить**

Run: `npm run build -w site && npm run check:bundle -w site`
Expected: `initial JS: 132.4 KB gzip (budget 200 KB)`, `solve mode JS: 160.8 KB gzip (budget 180 KB)` (CodeEditor-чанк около 144 KB, страница около 9 KB, общие куски около 8 KB), строка `worker: … 4.3 KB gzip` и ни одной строки `check-bundle:` с ошибкой. Числа сняты на копии репозитория с применёнными шагами плана; у вас они могут отличаться на килобайт.

**Если режим решения > 180 KB: остановиться и спросить владельца.** Варианты для обсуждения: убрать `@codemirror/search` (около 10 KB), поднять бюджет, заменить редактор (запасной вариант `textarea`). Не меняйте цифру бюджета сами.

**Если сработала проверка утечки:** значит где-то есть статический импорт режима решения из читающей страницы или общего чанка; найдите по `grep -rn "solve/" site/src --include=*.ts --include=*.tsx | grep -v "features/problem/solve/"`.

Проверка, что проверки не пустые (временно, затем откат): добавьте `autocompletion()` в `site/src/features/problem/solve/editor/extensions.ts` (импорт из `@codemirror/autocomplete`) и запустите `npm run build -w site && npm run check:bundle -w site`. Ожидается `check-bundle: hint machinery found in the solve chunks: aria-autocomplete` и ненулевой код выхода. Затем верните файл (`git checkout -- site/src/features/problem/solve/editor/extensions.ts`) и пересоберите.

**Step 5: Lighthouse**

В `site/lighthouserc.cjs` в `url` добавить режим решения:

```js
      url: [base, `${base}#/problems`, `${base}#/problems/w01-01`, `${base}#/problems/w01-01/solve`, `${base}#/patterns`],
```

Run (нужен Chrome; без него `CHROME_PATH`): `npm run build -w site && npm run lhci -w site`
Expected: `categories:performance` ≥ 0.9 и `categories:accessibility` ≥ 0.95 для всех пяти адресов. Для `/solve` оценку я не измерял. Если доступность ниже порога, откройте отчёт в `site/.lighthouseci` и исправьте найденное (вероятные места: подписи у полей панели тестов, контраст вердиктов, `aria-label` разделителя). Если падает производительность, проверьте, что CodeMirror не стал частью начального чанка (шаг 4).

**Step 6: Commit**

```bash
git add site/vite.config.ts site/scripts/check-bundle.mjs site/lighthouserc.cjs
git commit -m "build: solve mode bundle budget, CodeMirror and hint-machinery checks, Lighthouse URL (TASK-005)"
```

---

## Task 20: Полный e2e в трёх движках; удалить спайк

Сценарии из §14 и дизайна: решение эталоном, бесконечный цикл, свой кейс «Эталон», отсутствие подсказок. Спайк CSP из Task 1 удаляется: путь `import(blob:)` в воркере теперь проходит каждый из этих тестов в Chromium, Firefox и WebKit.

**Files:**
- Create: `site/e2e/solve.spec.ts`
- Delete: `site/e2e/csp-worker.spec.ts`, `site/src/features/problem/solve/runner/SpikePage.tsx`, `spike-worker.ts`
- Modify: `site/src/app/router.tsx` (убрать временный маршрут)

**Step 1: Сценарии**

`site/e2e/solve.spec.ts`:

```ts
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

// Monday of W1, as in smoke.spec.ts.
const PLAN_DAY = new Date('2027-01-04T09:00:00+01:00');
// `npm run e2e -w site` runs from site/.
const reference = readFileSync(path.resolve(process.cwd(), '../content/problems/w01-01-pair-with-target-sum/solution.js'), 'utf8');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(PLAN_DAY);
});

const editor = (page: Page) => page.getByRole('textbox', { name: 'Код решения' });
const submit = (page: Page) => page.getByRole('button', { name: /^Submit/ }).click();

/** insertText is one input event: no auto-closing brackets, no per-key handlers. */
async function setCode(page: Page, code: string) {
  await editor(page).click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(code);
}

test('the reference solution is accepted; the result shows on the reading page and the draft survives a reload', async ({ page }) => {
  await page.goto('#/problems/w01-01/solve');
  await setCode(page, reference);
  await submit(page);
  await expect(page.getByRole('heading', { name: 'Принято' })).toBeVisible({ timeout: 20_000 });

  await page.waitForTimeout(700); // the draft is saved 500 ms after the last edit
  await page.reload();
  await expect(editor(page)).toContainText('One pass with a value');

  await page.goto('#/problems/w01-01');
  const attempt = page.getByRole('region', { name: 'Попытка' });
  await expect(attempt).toContainText(/Submit сегодня: \d+\/\d+ ✓/);
  await expect(attempt.getByRole('button', { name: 'Чисто' })).toHaveClass(/is-suggested/);
  await expect(attempt.locator('.badge', { hasText: 'не начата' })).toBeVisible(); // Submit marked nothing (D1)
});

test('an infinite loop ends as «Превышено время» in under 10 s and the page stays responsive', async ({ page }) => {
  await page.goto('#/problems/w01-01/solve');
  await setCode(page, 'export function pairWithTargetSum(nums, target) { while (true) {} }');
  const started = Date.now();
  await submit(page);
  await expect(page.getByRole('heading', { name: 'Превышено время' })).toBeVisible({ timeout: 10_000 });
  expect(Date.now() - started).toBeLessThan(10_000);
  await page.getByRole('tab', { name: 'Тесткейсы' }).click(); // the page thread was never blocked
  await expect(page.getByRole('button', { name: '+ Кейс' })).toBeVisible();
});

test('an own case without an expected value is answered by the reference («Эталон»)', async ({ page }) => {
  await page.goto('#/problems/w01-01/solve');
  await page.getByRole('button', { name: '+ Кейс' }).click();
  await page.getByRole('textbox', { name: 'Аргумент nums' }).fill('[1,2,3]');
  await page.getByRole('textbox', { name: 'Аргумент target' }).fill('5');
  await page.getByRole('button', { name: /^Run/ }).click();
  const result = page.getByRole('region', { name: 'Результат запуска' });
  await expect(result).toContainText('Эталон', { timeout: 20_000 });
  await expect(result).toContainText('[1,2]'); // 2 + 3 at indices 1 and 2; the starter code answers nothing
});

test('the editor gives no hints, popups or lint marks (D4)', async ({ page }) => {
  await page.goto('#/problems/w01-01/solve');
  await editor(page).click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('const prices = [1];\nret');
  await page.keyboard.type('\ncons');
  await page.keyboard.type('\nprices.');
  await page.locator('.cm-content').getByText('prices').first().hover();
  await page.waitForTimeout(800);
  for (const selector of ['.cm-tooltip', '.cm-tooltip-autocomplete', '.cm-lintRange', '.cm-diagnostic']) {
    await expect(page.locator(selector)).toHaveCount(0);
  }
});

test('«Сбросить к стартовому коду» brings the starter back and keeps nothing of the draft in the editor', async ({ page }) => {
  await page.goto('#/problems/w01-01/solve');
  await setCode(page, 'export function pairWithTargetSum() { return [0, 1]; } // mine');
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'Сбросить к стартовому коду' }).click();
  await expect(editor(page)).toContainText('your code here');
  await expect(editor(page)).not.toContainText('// mine');
  await page.getByRole('button', { name: 'Вернуть' }).click();
  await expect(editor(page)).toContainText('// mine');
});
```

**Step 2: Запустить в трёх движках**

Run:
```bash
lsof -ti :4173 | xargs kill 2>/dev/null; npm run e2e -w site -- solve
```
Expected: `15 passed` (5 тестов × 3 проекта). Движки имеют разные особенности:

- **Ложный TLE на эталоне в Firefox или WebKit** (в отчёте «Превышено время» в первом тесте на перф-кейсе): лимиты откалиброваны в Node. Введите множитель `browserSlack` в `client.ts` (§14): в `startRun` умножайте `caseLimit` для perf на `dog.perfFactor * browserSlack`, а вердикт «время вышло» самого раннера (`ms > timeLimitMs`) не трогайте. Если нужно ослабить именно вердикт `runner.js`, остановитесь и спросите владельца: это уже расхождение с `verify`.
- **Тест «без подсказок» нашёл `.cm-tooltip`:** что-то из запрещённого попало в список расширений; смотрите `editor/extensions.ts`.
- **`insertText` не меняет редактор в WebKit:** замените `setCode` на `page.evaluate` с `EditorView.findFromDOM`; но сначала проверьте, что `await editor(page).click()` реально фокусирует `.cm-content`.

**Step 3: Убрать спайк**

```bash
git rm site/e2e/csp-worker.spec.ts site/src/features/problem/solve/runner/SpikePage.tsx site/src/features/problem/solve/runner/spike-worker.ts
```
и в `site/src/app/router.tsx` удалить строку маршрута `__csp-spike` (с комментарием `// TEMPORARY, Task 20`).

**Step 4: Весь e2e**

Run: `lsof -ti :4173 | xargs kill 2>/dev/null; npm run e2e -w site`
Expected: все тесты `smoke.spec.ts` и `solve.spec.ts` зелёные в `chromium`, `firefox`, `webkit`.

**Step 5: Commit**

```bash
git add site/e2e/solve.spec.ts site/src/app/router.tsx
git commit -m "test(e2e): solve mode in three engines, remove the CSP spike (TASK-005)"
```

---

## Task 21: Документация и финальная проверка

**Files:**
- Modify: `README.md`
- Modify: `specs/MANIFEST.md`
- Modify: `specs/architect-architecture.md` (раздел 14: уточнения при реализации)

**Step 1: README**

В `README.md` заменить абзац, который начинается словами `Для будущего редактора кода: стартовые файлы пишутся без импортов.` (последний абзац раздела «Контент»), на:

```markdown
### Режим решения

У карточек с `tests.json` (сейчас 17 задач плана и 16 ступеней) на странице задачи есть кнопка «Решать здесь» (клавиша `e`), маршрут `#/problems/<id>/solve`. Слева условие, подсказки и разбор, справа редактор CodeMirror 6 и панель тестов. В редакторе нет подсказок и автодополнения: подсветка, отступы, парные скобки, поиск. **Run** (`Ctrl/Cmd+'`) запускает примеры карточки и ваши кейсы, **Submit** (`Ctrl/Cmd+Enter`) — все кейсы карточки, свои не трогает. Свой кейс без ожидаемого значения проверяется по эталону `solution.js`. Esc выходит из редактора (Tab ставит отступ).

Код выполняется в Web Worker: свежем на каждый запуск, через тот же `tools/runner.js`, что и `verify`. Зависание обрывается снаружи через `terminate()`: 2 с на кейс, `timeLimitMs × 4` на перф-кейс, 20 с на прогон.

Submit ничего не отмечает в журнале попыток. Результат виден рядом с кнопками исхода, «Чисто» подсвечивается как предложение (если Submit сегодня принят, подсказки не открывались, задача не групповая), исход ставите вы. Ваш код хранится в `localStorage` отдельно (ключ `gprep.code`), `starter.js` только читается: «Сбросить к стартовому коду» не трогает принятое решение, а смена стартового кода после начала решения показывает плашку и ничего не стирает. В экспорт («Настройки») код и свои кейсы попадают по галочке, стартовый код — никогда.

Для контента: стартовые файлы пишутся без импортов; `ListNode`, `TreeNode`, `GraphNode`, `MinHeap` раннер кладёт в глобальную область воркера до `import()` кода. Сборка падает, если у карточки есть `tests.json`, но нет `starter.js` или `solution.js`; как только все три файла есть, кнопка «Решать здесь» появляется сама. Тесты для остальных ступеней — отдельная работа.
```

В блок команд раздела «Сайт» заменить строку про e2e на две:

```
npm run e2e -w site             # Playwright (Chromium, Firefox, WebKit); один раз: cd site && npx playwright install chromium firefox webkit
npm run e2e -w site -- solve    # один файл; перед запуском остановите старый preview на порту 4173
```

В тот же блок «Сайт» добавить строку `npm test -w site -- src/domain/starterHash.test.ts   # один тест сайта (Vitest)`.

**Step 2: `specs/MANIFEST.md`**

1. В таблице «Specifications» восстановить испорченные строки. Заменить фрагмент от строки `| [../tasks/TASK-001/writing-plans-plan.md]…` до строки `| [../tasks/TASK-002/frontend-design-audit.md]…` включительно на:

```markdown
| [../tasks/TASK-001/writing-plans-plan.md](../tasks/TASK-001/writing-plans-plan.md) | План реализации TASK-001 (31 задача, TDD) | 2026-12-08 |
| [../tasks/TASK-005/writing-plans-plan.md](../tasks/TASK-005/writing-plans-plan.md) | План реализации TASK-005: режим решения (21 задача, TDD) | 2026-12-10 |
| [frontend-design-spec.md](frontend-design-spec.md) | Дизайн-система «Полевой журнал»: токены, типографика, навигация, компоненты, экраны | 2026-12-09 (TASK-002, TASK-003) |
| [../tasks/TASK-002/frontend-design-audit.md](../tasks/TASK-002/frontend-design-audit.md) | Аудит дизайна: навигация, UX, визуальная система (35 находок) | 2026-12-09 |
```

2. В таблицу «Key Decisions» после последней строки добавить:

```markdown
| Run / Submit не пишет в журнал попыток; Submit только показывается рядом с исходом | ADR-010 | TASK-005 |
| `tests.json` идёт в клиент сырым, `$gen` раскрывается в воркере; `hasTests` в индексе | ADR-011 | TASK-005 |
| `localStorage` только через `progress/storage.ts`; код пользователя — отдельный ключ `gprep.code`, стартовый код в нём и в экспорте не хранится | ADR-012 | TASK-005 |
| Режим решения — вторая страница фичи `features/problem/solve/`, CodeMirror 6 без подсказок, код в Web Worker | architect-architecture.md §14 | TASK-005 |
```

3. Строку `TASK-005` в таблице «Tasks» заменить (только после зелёных шагов 4–5):

```markdown
| TASK-005 · Режим решения: редактор, Run / Submit, свои тесты | Реализовано | `tasks/TASK-005/brainstorming-design.md`, `tasks/TASK-005/writing-plans-plan.md`, `specs/architect-architecture.md` §14 |
```

**Step 3: Уточнения в §14**

В конец раздела 14 `specs/architect-architecture.md` (после таблицы «Риски») добавить:

```markdown

**Уточнения при реализации**

- `draft` в `ProblemCode` бывает `null`: «сбросить к стартовому коду, не трогая принятое решение и свои кейсы» иначе не выразить.
- `Object.freeze` применён к объекту карточки, а не к `card.starter`: строка и так неизменяема, а заморозка объекта запрещает присваивание `card.starter = …`.
- Путь из `runner/` к `tools/` — шесть уровней вверх, а не четыре (`../../../../../../tools/runner.js`).
- В `vitest.config.ts` добавлен проект `node` для `src/**/*.node.test.ts`: тестам, которые читают репозиторий (паритет раннера, экспорт, список расширений), нужен Node-окружение, а `setup.ts` рассчитан на jsdom.
- `tools/runner.js` экспортирует кроме `runCase` ещё `evaluateCase` и `selectCases`: свой кейс без `expected` берёт ответ эталона без сравнения.
- `closeBrackets` лежит в `@codemirror/autocomplete`; тема этого пакета попадает в бандл вместе с `javascript()`, поэтому «нет автодополнения» проверяется по `completionStatus(state) === null` и по маркеру `aria-autocomplete` в чанке (его ставит только `autocompletion()`).
- Вердикт запуска задаёт первый провалившийся кейс (как на LeetCode); обрыв по сторожу помечает кейс, на котором завис воркер, остальные «не запускались».
- `features/A → features/B` теперь проверяется ESLint; единственное исключение — `features/roadmap/routeModel.ts`, который читают «Сегодня» и «Паттерны».
```

**Step 4: Полная проверка**

Run: `npm run check`
Expected: все семь шагов зелёные: `test:lib`, `verify`, `lint`, `typecheck`, тесты сайта, сборка, `check:bundle` (с обоими бюджетами).

Run: `lsof -ti :4173 | xargs kill 2>/dev/null; npm run e2e -w site`
Expected: все тесты зелёные в трёх движках.

Run: `npm run lhci -w site`
Expected: пороги пройдены для пяти адресов (нужен Chrome).

Run: `git status --short`
Expected: изменённых и неотслеживаемых файлов нет, кроме тех, что принадлежат владельцу и не входят в план (`specs/architect-architecture.md` и `specs/MANIFEST.md` меняются этим планом, поэтому после коммита их быть не должно).

**Step 5: Commit**

```bash
git add README.md specs/MANIFEST.md specs/architect-architecture.md
git commit -m "docs: solve mode in README, manifest and architecture notes (TASK-005)"
```

---

## Для владельца: что найдено в коде и требует решения

| # | Находка | Где | Что делать |
|---|---|---|---|
| 1 | **Решения в `starter.js` в рабочей копии** (`w00-01`, `w00-02`). Тест паритета требует, чтобы стартовый код карточки не проходил тесты. Это ровно та смесь, которую запрещает D5 | `content/problems/w00-0{1,2}-*/starter.js` | Выбрать вариант в шаге 0 Task 9 (рекомендуется сохранить код и вернуть стартовые файлы, после Task 16 вставить код в редактор) |
| 2 | **`closeBrackets` живёт в `@codemirror/autocomplete`**, а §14 и дизайн говорят «без автодополнения». Замер: тема автодополнения попадает в бандл в любом случае (её тянет `javascript()`), поэтому проверка «модуля нет в бандле» невозможна | §14, дизайн «Состав расширений» | Принять как есть (проверка по `completionStatus` и маркеру `aria-autocomplete`) или отказаться от автозакрытия скобок |
| 3 | **Вес CodeMirror около 148 KB gzip** из 180 KB бюджета (замер без нашего кода) | §14, «Производительность» | Решить заранее, что делать при перерасходе: убрать `search` (около 10 KB) или поднять бюджет. План останавливается и спрашивает |
| 4 | **Зона `features/A → features/B` сразу находит два существующих нарушения**: `patterns` и `today` импортируют `roadmap/routeModel.ts` | `eslint.config.js`, §14 | Сейчас файл в исключении зоны. Перенести модель в нейтральное место (она зависит от `content` и `ui`, поэтому ни `domain`, ни `ui` не подходят) или оставить исключение |
| 5 | **Таблица «Specifications» в `specs/MANIFEST.md` испорчена**: строка `frontend-design-spec.md` затёрта текстом ADR-010–012 | `specs/MANIFEST.md` | Чинится в Task 21 |
| 6 | **Существующий тест «compiles a card whose starter.js is missing»** противоречит новому правилу сборки (у `w01-01` есть `tests.json`) | `site/build/content-plugin.test.ts` | Обновлён в Task 3, поведение «карточка без `starter.js` собирается» сохранено для карточек без `tests.json` |
| 7 | **`Object.freeze(card.starter)` из §14 бессмыслен**: `starter` — строка | §14 | Замораживается объект карточки (Task 8) |
| 8 | **`draft: string` в дизайне** не выражает «сбросили, но принятое решение осталось» | дизайн, `ProblemCode` | `draft: string \| null` (Task 6) |
| 9 | **README говорит «Run запускает только `example: true`»**, дизайн добавляет свои кейсы | README, дизайн | Реализован дизайн; абзац README переписан в Task 21 |
| 10 | **Узкие экраны (вкладки «Условие / Код / Тесты» ниже 1024 px) и доля 0.38 для 1024–1279 px не реализованы**: у сайта `min-width: 1024px` (NFR-003), дизайн сам называет это условным | дизайн, «Раскладка» | YAGNI, в план не вошло. Если нужно, отдельная задача |
| 11 | **Вердикт запуска = первый провалившийся кейс.** При зависании на кейсе N вердикт «Превышено время», если кейсы до N прошли, но «Неверный ответ», если провалился более ранний | `verdict.ts` | Принять (как на LeetCode) |
| 12 | **Оценки Lighthouse для `/solve` и доступности панели тестов не измерены** | Task 19 | Выясняется при первом запуске `lhci` |
| 13 | **Если в Firefox или WebKit эталон даст ложный TLE**, нужен `browserSlack` | §14, «Риски» | Описано в Task 20; расхождение вердикта с `verify` — решение владельца |
| 14 | **Спайк CSP (Task 1) решает судьбу CSP**: если упал хотя бы один движок, добавление `blob:` в `script-src` решает только владелец (ADR-008) | Task 1, шаг 6 | Остановка и вопрос |
