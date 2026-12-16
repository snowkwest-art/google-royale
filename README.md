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
  system-design/       # отдельный скоуп (TASK-006): plan.json (W0–W14), cards/<id>-<slug>/design.md, theory/<sd-id>.md (TASK-007)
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

Сборке и тестам сайта нужен Chromium от Playwright: схемы mermaid из карточек system design рисуются в SVG при сборке (ADR-013). Один раз: `cd site && npx playwright install chromium`. Dev-сервер без Chromium не падает: схемы показываются кодом, в консоли предупреждение. Готовые SVG кешируются в `site/node_modules/.cache/gprep-diagrams` (лишние удаляются сами), повторная сборка браузер не запускает.

## Сайт

```
npm run dev                     # http://localhost:5173, правки content/ перезагружают страницу
npm run check                   # то же, что CI до e2e: самотесты, verify, lint, typecheck, тесты, сборка, бюджет
npm run e2e -w site             # Playwright (Chromium, Firefox, WebKit); один раз: cd site && npx playwright install chromium firefox webkit
npm run e2e -w site -- solve    # один файл; перед запуском остановите старый preview на порту 4173
npm test -w site -- src/domain/starterHash.test.ts   # один тест сайта (Vitest)
npm run lhci -w site            # Lighthouse после сборки; без Chrome задайте CHROME_PATH
```

Деплой — push в `main`: GitHub Actions прогоняет гейты параллельными job (`build` и `unit`, затем `e2e` и `lighthouse` на той же сборке) и публикует `site/dist` на Pages. В настройках репозитория: Settings → Pages → Source: **GitHub Actions**.

Прогресс хранится в localStorage браузера. Чтобы перенести его в другой браузер, экспортируйте и импортируйте JSON в «Настройках».

## Контент

```
npm run test:lib -w tools       # самотесты lib/ и runner
npm run build:roadmap -w tools  # собрать и проверить roadmap.json
npm run verify -w tools         # линтер карточек + тесты + перф-проверка (node tools/verify.mjs [--fix-verified] [id-prefix])
npm run build:booklets -w tools # сборники (node tools/build-booklets.mjs [W0 W1 ... | pattern ...])
npm run build:ladder -w tools   # content/ladder из tools/ladder-src (node tools/build-ladder.mjs [pattern ...])
```

System design (`content/system-design/`) — отдельный план, не входит в 62 задачи, КТ и метрики. Карточки кладутся как есть (раскладка архива: распаковать поверх). Схемы пишутся блоком ` ```mermaid `, картинки руками не нужны; подписи со скобками берите в кавычки (`A -->|"f(x)"| B`), иначе mermaid их не разберёт и сборка упадёт с id карточки и номером схемы. Темы недель W0–W5 и их названия — в `plan.json`. Конспект темы — `content/system-design/theory/<sd-id>.md`: frontmatter `id`, `status: draft | ready`, `checked: ГГГГ-ММ-ДД`, H1 = название из `plan.json` и семь разделов H2 по скелету (`SD_TOPIC_SECTIONS` в `content/schema.ts`, подробно — `tasks/TASK-007/brainstorming-design.md`); сборка проверяет скелет и ссылки. Ссылки из конспекта: `./sd-x.md` (тема), `../cards/<папка>/design.md` (карточка), `../../base/<id>.md` («База»); из карточки на тему — `../../theory/sd-x.md`, из «Базы» — `../system-design/theory/sd-x.md` и `../system-design/cards/<папка>/design.md`. В узких колонках минут после тире стоит невидимый U+2060 (word joiner), чтобы «5–12» не разрывалось на две строки.

Ступени (`roadmap.json` → `ladders`, `ladder_rules`) — необязательные задачи внутри паттерна: разогрев → лёгкие → вход в medium. Не входят в 62 задачи плана, не влияют на КТ и не перерешиваются. На сайте все уровни открыты, «Пропустить» ведёт к следующей ступени и ничего не отмечает. Править ступени в `tools/ladder-src`, не в `content/ladder`. `starter.js` у карточки необязателен: без него блок стартового кода не показывается. Лесенки есть у всех паттернов фазы 1, для W5–W10 они добавляются пакетами по неделям вместе с конспектом и карточками плана (TASK-004). В фазе 3 (W11–W14) лесенок нет: там смешанные задачи на таймер и перерешивание; решение пересматривается на КТ 2.

Сайт падает при сборке, если карточка расходится с `roadmap.json` или ссылается на несуществующую задачу либо конспект.

### Режим решения

У карточек с `tests.json` (сейчас все 22 задачи плана и все 110 ступеней) на странице задачи есть кнопка «Решать здесь» (клавиша `e`), маршрут `#/problems/<id>/solve`. Слева условие, подсказки и разбор, справа редактор CodeMirror 6 и панель тестов. В редакторе нет подсказок и автодополнения: подсветка, отступы, парные скобки, поиск. **Run** (`Ctrl/Cmd+'`) запускает примеры карточки и ваши кейсы, **Submit** (`Ctrl/Cmd+Enter`) — все кейсы карточки, свои не трогает. Свой кейс без ожидаемого значения проверяется по эталону `solution.js`. Esc выходит из редактора (Tab ставит отступ).

Код выполняется в Web Worker: свежем на каждый запуск, через тот же `tools/runner.js`, что и `verify`. Зависание обрывается снаружи через `terminate()`: 2 с на кейс, `timeLimitMs × 4` на перф-кейс, 20 с на прогон.

Submit ничего не отмечает в журнале попыток. Результат виден рядом с кнопками исхода, «Чисто» подсвечивается как предложение (если Submit сегодня принят, подсказки не открывались, задача не групповая), исход ставите вы. Ваш код хранится в `localStorage` отдельно (ключ `gprep.code`), `starter.js` только читается: «Сбросить к стартовому коду» не трогает принятое решение, а смена стартового кода после начала решения показывает плашку и ничего не стирает. В экспорт («Настройки») код и свои кейсы попадают по галочке, стартовый код — никогда.

Для контента: стартовые файлы пишутся без импортов; `ListNode`, `TreeNode`, `GraphNode`, `MinHeap` раннер кладёт в глобальную область воркера до `import()` кода. Сборка падает, если у карточки есть `tests.json`, но нет `starter.js` или `solution.js`; как только все три файла есть, кнопка «Решать здесь» появляется сама. Тесты ступеней генерирует `tools/build-ladder.mjs` из `tools/ladder-src/*.mjs` (руками файлы в `content/ladder/` не правят). Объявление `io` в `tests.json` (типы в `content/schema.ts`) превращает JSON в структуры и обратно; помимо `list`, `tree`, `graph`, `cycleList`, `countedArray`, `atLeastPredicate`, `{treeNode}`, `{mutatedArg}`, `nodeVal` есть `guessApi` (число → функция `guess(x)` из бинарного поиска, лимит вызовов в `limits.calls`), `{withTail: k}` + `hidden` + результат `{sharedNode: k}` (два списка с общим хвостом: вернуть нужно первый общий узел, а не узел с тем же значением), результат `{sameNodes: k}` (результат состоит ровно из исходных объектов-узлов списка: ни переписанных `val`, ни новых `ListNode`; для `{sharedNode}` входные списки к тому же не должны меняться) и `{countWithPrefixOf: k}` (ответ `[k, первые k элементов аргумента]` для задач «на месте»). Когда верных ответов несколько и их немного, кейс содержит `expectedAnyOf` (раннер принимает любой из них). Режим сравнения `pattern` для случайных методов класса: `expected` — массив ответов, элемент `{"oneOf": [...]}` принимает любое из значений, а `"distinct": n` требует не меньше n разных значений на всех таких позициях (так ловится «`draw()` всегда возвращает первый элемент»). В форме своих кейсов скрытый аргумент (`hidden`, общий хвост) показан отдельным полем «общий хвост»; новый кейс начинается с пустого хвоста `[]`.
