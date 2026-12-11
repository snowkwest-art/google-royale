# Google L5 prep

деплой - https://snowkwest-art.github.io/google-royale/

Контент для подготовки к алгоритмическим интервью Google L5 и статический сайт для его просмотра (GitHub Pages).

```
content/
  schema.ts            # TypeScript-контракт: frontmatter, tests.json, roadmap.json
  roadmap.json         # недели, дни, порядок, паттерны, КТ, пул; правки аудита помечены полем audit
  lib/                 # heap.js, structures.js, serialize.js — общие модули решений
  problems/<id>-<slug>/{problem.md, starter.js, solution.js, tests.json}
  ladder/<id>-<slug>/problem.md     # необязательные ступени (генерируются из tools/ladder-src)
  theory/<pattern-id>.md
  booklets/Wxx.md      # генерируются из карточек
  system-design/       # отдельный скоуп (TASK-005): plan.json (W0–W14) и cards/<id>-<slug>/design.md
tools/                 # runner, testgen, verify, build-roadmap, build-booklets, build-ladder, test-lib
  ladder-src/          # исходники ступеней: условие, эталон, кейсы, независимая проверка check()
site/
  build/               # Vite-плагин: компилирует content/ в индекс и HTML при сборке
  src/                 # app → features → ui; domain (чистые функции), progress (localStorage), content
  e2e/                 # Playwright
specs/, tasks/         # архитектура и задачи
```

## Требования

Node 24 (`.nvmrc`). `npm install` в корне ставит зависимости `tools` и `site` (npm workspaces).

Сборке, dev-серверу и тестам сайта нужен Chromium от Playwright: схемы mermaid из карточек system design рисуются в SVG при сборке (ADR-010). Один раз: `cd site && npx playwright install chromium`. Готовые SVG кешируются в `site/node_modules/.cache/gprep-diagrams`, повторная сборка браузер не запускает.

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
npm run build:booklets -w tools # сборники (node tools/build-booklets.mjs [W0 W1 ... | pattern ...])
npm run build:ladder -w tools   # content/ladder из tools/ladder-src (node tools/build-ladder.mjs [pattern ...])
```

System design (`content/system-design/`) — отдельный план, не входит в 62 задачи, КТ и метрики. Карточки кладутся как есть (раскладка архива: распаковать поверх). Схемы пишутся блоком ` ```mermaid `, картинки руками не нужны; подписи со скобками берите в кавычки (`A -->|"f(x)"| B`), иначе mermaid их не разберёт и сборка упадёт с id карточки и номером схемы. Темы недель W0–W5 и их названия — в `plan.json`.

Ступени (`roadmap.json` → `ladders`, `ladder_rules`) — необязательные задачи внутри паттерна: разогрев → лёгкие → вход в medium. Не входят в 62 задачи плана, не влияют на КТ и не перерешиваются. На сайте все уровни открыты, «Пропустить» ведёт к следующей ступени и ничего не отмечает. Править ступени в `tools/ladder-src`, не в `content/ladder`. `starter.js` у карточки необязателен: без него блок стартового кода не показывается. Лесенки есть у всех паттернов фазы 1, для W5–W10 они добавляются пакетами по неделям вместе с конспектом и карточками плана (TASK-004). В фазе 3 (W11–W14) лесенок нет: там смешанные задачи на таймер и перерешивание; решение пересматривается на КТ 2.

Сайт падает при сборке, если карточка расходится с `roadmap.json` или ссылается на несуществующую задачу либо конспект.

Для будущего редактора кода: стартовые файлы пишутся без импортов. Раннер должен положить `ListNode`, `TreeNode`, `GraphNode` (и при желании `MinHeap`) в глобальную область воркера до `import()` кода пользователя. Кнопка Run запускает кейсы с `example: true`, Submit — все. Перф-кейс помечен `perf: true` и имеет `timeLimitMs`; синхронный цикл изнутри не прервать, поэтому воркер снаружи завершаем по таймауту.
