# Architecture

Живая спецификация архитектуры. Каждая задача добавляет раздел `### [TASK-N] Название (дата)`. Разделы не переписываются задним числом: если решение меняется, новая задача добавляет ADR со ссылкой «заменяет ADR-…».

Навык `architect` ориентирован на NestJS (Controller / Service / Repository). У этого проекта нет бэкенда, поэтому слои ниже — их аналог для статического SPA. Правила те же: зависимости идут только сверху вниз, логика отделена от представления и от хранилища.

---

### [TASK-001] Сайт подготовки к интервью Google L5 (2026-12-08)

Источники: `tasks/TASK-001/requirements-analyst-requirements.md`, `tasks/TASK-001/brainstorming-design.md`.

#### 1. Контекст системы

```
                 сборка (Node 24, CI)                                  браузер (десктоп)
┌──────────────┐   ┌───────────────────────────┐   ┌──────────────┐   ┌───────────────────────────┐
│ content/     │──▶│ site/build/content-plugin │──▶│ dist/        │──▶│ SPA (React)               │
│ roadmap.json │   │  • parseProblemMd()       │   │ index.html   │   │  • virtual:content-index  │
│ problems/*   │   │    из tools/verify.mjs    │   │ assets/*.js  │   │    в начальном чанке      │
│ theory/*     │   │  • markdown → HTML        │   │ (хеш в имени)│   │  • карточки и конспекты — │
│ schema.ts    │   │  • crossCheck с roadmap   │   └──────┬───────┘   │    ленивые чанки          │
└──────┬───────┘   └───────────────────────────┘          │           │  • прогресс: localStorage │
       │           ┌───────────────────────────┐          │           └───────────────────────────┘
       └──────────▶│ tools/verify.mjs,         │   GitHub Pages
                   │ test-lib.mjs (гейты CI)   │   (статический хостинг, без сервера)
                   └───────────────────────────┘
```

- **Источник истины — `content/`.** Сайт контент не создаёт и не меняет. Контракт данных задаёт `content/schema.ts`.
- **Внешних интеграций в рантайме нет**: ни API, ни аналитики, ни шрифтов с CDN. Внешние ссылки (LeetCode, YouTube, TIH) — это обычные `<a target="_blank">`.
- **Состояние пользователя** живёт только в его браузере (`localStorage`), между устройствами переносится файлом экспорта (BR-009).

#### 2. Размещение кода

`artifacts/` становится корнем git-репозитория. Структура — npm workspaces:

```
/                         # корень репозитория (бывший artifacts/)
├── package.json          # { "private": true, "workspaces": ["tools", "site"] }, общий lockfile
├── .gitattributes        # * text=auto eol=lf  (ADR-006)
├── .nvmrc                # 22
├── content/              # данные; не workspace, только { "type": "module" }
├── tools/                # workspace: verify, build-roadmap, build-booklets, runner, testgen
├── site/                 # workspace: приложение
│   ├── vite.config.ts
│   ├── build/            # только Node: content-core.mjs, content-plugin.mjs (+ тесты)
│   ├── src/
│   │   ├── app/          # main.tsx, router.tsx, Layout, ErrorBoundary, провайдеры
│   │   ├── features/     # today, roadmap, week, problems, problem, patterns, checkpoints, settings
│   │   ├── ui/           # Html, CodeBlock, Badge, Timer, Sidebar, Breadcrumbs, PrevNext, Hotkeys…
│   │   ├── content/      # типы ProblemCard/TheoryDoc/ProblemIndexItem, хуки загрузки, объявления virtual-модулей
│   │   ├── progress/     # store, schema, migrate, io (экспорт/импорт)
│   │   ├── domain/       # calendar, selectors, metrics — чистые функции
│   │   └── styles/
│   └── e2e/
└── .github/workflows/deploy.yml
```

**Куда класть новый код:**

```
Новая функциональность
  ├── Экран или блок экрана, привязанный к маршруту? → features/<feature>/
  ├── Переиспользуемый визуальный компонент без знания домена? → ui/
  ├── Вычисление над данными (даты, фильтры, метрики, очередь повторов)? → domain/  (чистая функция + unit-тест)
  ├── Чтение или запись прогресса пользователя? → progress/
  ├── Доступ к скомпилированному контенту? → content/
  └── Обработка markdown, frontmatter, проверки контента? → site/build/  (только Node, не в бандл)
```

#### 3. Слои и правила зависимостей

```
┌──────────────────────────────────────────────────────────────┐
│ app/          маршруты, каркас, error boundary               │  ≈ Controller
├──────────────────────────────────────────────────────────────┤
│ features/*    страницы и блоки фич                           │  ≈ Presentation
│ ui/           общие компоненты (без домена)                  │
├──────────────────────────────────────────────────────────────┤
│ progress/  content/   хуки и store: состояние и загрузка     │  ≈ Service
├──────────────────────────────────────────────────────────────┤
│ domain/       чистые функции, без React и без браузерных API │  ≈ Domain logic
├──────────────────────────────────────────────────────────────┤
│ localStorage (progress/store) · virtual-модули (content/)    │  ≈ Repository
└──────────────────────────────────────────────────────────────┘
```

```
✅ РАЗРЕШЕНО
app → features → ui
features → progress, content, domain
progress, content → domain
любой слой → content/schema.ts (только типы и константы)

❌ ЗАПРЕЩЕНО
ui → features | progress | content         (ui получает данные пропсами)
domain → React | window | localStorage      (исключение: Intl)
features/A → features/B                     (общее выносится в ui/ или domain/)
src/** → site/build/**                      (build-код живёт только в Node; в клиент попадает через virtual-модули)
доступ к localStorage вне progress/store.ts
dangerouslySetInnerHTML вне ui/Html.tsx
```

Правила проверяются в CI через ESLint: `import/no-restricted-paths` для слоёв и `no-restricted-syntax` для `dangerouslySetInnerHTML` и `localStorage`.

#### 4. Архитектурные решения (ADR)

**ADR-001. SPA на Vite + React 19 + TypeScript, только статика.**
- Контекст: GitHub Pages, бэкенда нет (NFR-001), только десктоп (NFR-003).
- Решение: SPA, сборка Vite, `base` из имени репозитория: `process.env.GITHUB_REPOSITORY` в CI, `/` локально. SSR и SSG не используются: SEO не нужен, а hash-роутинг (ADR-003) с SSG всё равно несовместим.
- Последствия: один `index.html`, все маршруты рендерит клиент. Lighthouse-бюджет держится за счёт ленивых чанков.

**ADR-002. Контент компилируется при сборке Vite-плагином, а не через `public/data/*.json`.** Заменяет вариант конвейера из требований; подтверждено пользователем 2026-12-08.
- Контекст: в требованиях скрипт писал JSON с markdown в `public/data`, клиент рендерил его через react-markdown. Минусы: +60–80 KB gzip в клиенте; файлы без хеша, а GitHub Pages кеширует на 10 минут, поэтому после деплоя возможна пара «новый JS + старый JSON»; для dev нужен отдельный watch.
- Решение: `site/build/content-plugin.mjs` — тонкая Vite-обёртка над чистыми функциями `content-core.mjs`.
  - `virtual:content-index` — роадмап без `audit`, `ProblemIndexItem[]` (85), список id конспектов. Входит в начальный чанк.
  - `*.md?card` и `*.md?theory` — по ленивому чанку на карточку и конспект через `import.meta.glob`.
  - Markdown превращается в HTML через unified: remark-gfm, rehype-highlight, rehype-sanitize. `<details>` из Hints и Follow-ups выносятся в массивы данных.
  - `crossCheck` сверяет frontmatter с `roadmap.json`, порядок секций, число подсказок и цели внутренних ссылок. Любое нарушение роняет `vite build`, в dev показывает оверлей.
- Связность: плагин импортирует `parseProblemMd()` из `tools/verify.mjs`. Это публичный контракт `tools/`: сигнатуру нельзя менять без правки `content-core`. Импорт безопасен: `main()` защищён проверкой `process.argv[1]` (строка 227). Тест плагина на реальном `content/` ловит расхождение.
- Vite: корень проекта — `site/`, контент лежит выше, поэтому `server.fs.allow: ['..']`. `tsconfig` включает `../content/schema.ts`.
- Последствия: любая правка контента требует пересборки (её делает CI на push); клиенту не нужны YAML, markdown-движок и highlight.js; сырой HTML попадает в DOM только через `ui/Html`.

**ADR-003. Hash-роутинг (`createHashRouter`).**
- Контекст: GitHub Pages не умеет отдавать `index.html` на любой путь; ссылки в HTML контента должны работать без перехвата кликов.
- Решение: маршруты `#/…`; страницы подгружаются через `lazy` в маршрутах. Ссылки `../problems/<dir>/problem.md` и `../theory/<id>.md` плагин переписывает в `#/problems/<id>` и `#/patterns/<id>`.
- Последствие, которое нужно соблюдать: **внутристраничные якоря `href="#id"` запрещены** — они ломают маршрут. Оглавление (`SectionToc`) прокручивает к секции через `element.scrollIntoView()`, у заголовков id с префиксом `sec-`. Плагин падает, если в контенте встречается ссылка `](#…)`. Сейчас таких ссылок нет, это проверено.
- Путь отступления: при переходе на «чистые» URL (`BrowserRouter`) нужны копия `index.html` в `404.html`, перехват кликов по `<a>` внутри `ui/Html` и смена шаблона переписывания ссылок в `content-core`. Роутинг затрагивают только `app/router.tsx` и `content-core`.

**ADR-004. Прогресс — журнал попыток в localStorage, статус вычисляется из журнала.**
- Контекст: FR-012 «каждая смена статуса — попытка» (подтверждено пользователем); фаза 2 строит очередь перерешивания (FR-102) и метрики КТ (FR-103) по истории.
- Решение:
  - Схема `ProgressV1` (`brainstorming-design.md`, «Data Model»), один ключ `gprep.progress`. Настройки интерфейса лежат в отдельном ключе `gprep.settings` и в экспорт не входят.
  - `status(id)` = исход последней попытки, иначе `todo`. Повтор того же исхода новую запись не создаёт; `undoLastAttempt` удаляет последнюю.
  - Store свой: `getSnapshot` / `subscribe` + `useSyncExternalStore`, снимки неизменяемые (каждое действие возвращает новый объект), селекторы мемоизированы.
  - **Граница атомарности**: одно действие — одна синхронная запись всего снимка. Частичных записей нет.
  - Между вкладками синхронизация через событие `storage`; при конфликте выигрывает последняя запись. Для одного пользователя этого достаточно.
  - BR-003 (`group` не выше `hint`) проверяется в `setOutcome`, а не только в UI.
  - Версионирование: `version` + цепочка `migrations[n]`; гард `isProgressV1` без zod.
  - Записи прогресса по id, которых больше нет в контенте, **не удаляются** из хранилища (контент могут переименовать) — только не показываются. При импорте неизвестные id отбрасываются с предупреждением.
- Отказы: битые данные копируются в `gprep.progress.corrupt-<ts>`, приложение стартует с пустым прогрессом; если `localStorage` недоступен, прогресс живёт в памяти и висит баннер.
- Последствия: формат экспорта `{ app: 'gprep', version, exportedAt, progress }` — публичный контракт: менять его можно только через миграцию.

**ADR-005. npm workspaces: `tools` и `site`, один lockfile.**
- Контекст: `site/build` импортирует `tools/verify.mjs`, а тот — пакет `yaml`. При двух независимых `package.json` сборка сайта зависит от того, выполнен ли `npm install` в `tools/`.
- Решение: корневой `package.json` с `workspaces: ["tools", "site"]`, общий `node_modules` и один `npm ci` в CI. `content/` остаётся папкой данных, а не пакетом.
- Последствия: команды запускаются из корня (`npm run build -w site`, `npm run verify -w tools`).

**ADR-006. Окончания строк: LF везде, плюс нормализация при разборе.**
- Контекст: на машине разработчика в системном git-конфиге стоит `core.autocrlf=true` (`C:/Program Files/Git/etc/gitconfig`). `parseProblemMd()` ищет frontmatter регуляркой `^---\n…\n---\n`. После первого клона на Windows файлы получат CRLF, и `verify.mjs` вместе с плагином упадут локально, хотя в CI на Linux всё будет зелёным.
- Решение: `.gitattributes` со строкой `* text=auto eol=lf` в первом же коммите; `content-core` дополнительно делает `text.replace(/\r\n/g, '\n')` до вызова `parseProblemMd`. Тест: карточка с CRLF разбирается так же, как с LF.
- Последствия: в `tools/verify.mjs` стоит добавить такую же нормализацию, но это отдельная правка контент-инструментов.

**ADR-007. Деплой: GitHub Actions → GitHub Pages.**
- Порядок job: `npm ci` → `test-lib.mjs` → `verify.mjs` → `vitest run` → `vite build` (внутри `crossCheck`) → Playwright на `vite preview` → Lighthouse CI → `actions/upload-pages-artifact` → `actions/deploy-pages`. Источник Pages — «GitHub Actions». Node 24 (`.nvmrc`).
- Кеш и обновления: ассеты с хешем кешируются надолго, `index.html` — по правилам Pages (около 10 минут). Если пользователь держит вкладку открытой во время деплоя, ленивый чанк со старым хешем вернёт 404. Тогда обработчик `vite:preloadError` один раз перезагружает страницу (флаг в `sessionStorage`), а повторная ошибка показывает error boundary «Сайт обновился или нет сети».
- Гейты: падение любого шага означает, что деплоя нет; бюджет начального JS ≤ 200 KB gzip проверяется в CI.

**ADR-008. Безопасность рендера HTML.**
- HTML строится только из файлов репозитория, при сборке проходит `rehype-sanitize`; в рантайме вставляется только в `ui/Html` (правило ESLint).
- Пользовательский ввод (заметки, импорт) рендерится как текст, никогда как HTML.
- Внешние ссылки получают `rel="noopener noreferrer"` при сборке.
- В `index.html` задаётся CSP через meta (`default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'`): внешних скриптов нет, так что строгая политика бесплатна.

**ADR-009. Даты без библиотек.**
- Все даты плана — строки ISO `YYYY-MM-DD` в поясе Europe/Warsaw (BR-001). «Сегодня» вычисляется через `Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw' })`, арифметика — через UTC-полночь этих строк. `Date` с локальным поясом браузера в `domain/` запрещён.
- `useToday()` пересчитывает дату раз в минуту и по `visibilitychange`.
- Тесты гоняются при `TZ=America/Los_Angeles` и `TZ=Asia/Tokyo`.

#### 5. Сущности и связи

| Сущность | Где живёт | Ключевые поля | Связи |
|---|---|---|---|
| `Roadmap` | `virtual:content-index` | version, timezone, holidays | 1 → * `Phase`, `Week`, `PatternNode`, `Checkpoint`; 1 → `ResolveRules`; 1 → пул |
| `Week` | в `Roadmap` | id, phase, start, end, workdays, mode | 1 → * `PlannedProblem`; 0..1 → `Checkpoint` |
| `ProblemIndexItem` | `virtual:content-index` | id, kind (plan/pool), source, week, date, format, patterns, hasCard | 0..1 → `ProblemCard` (по id); * → * `PatternNode` (первый паттерн основной, BR-005) |
| `ProblemCard` | ленивый чанк `?card` | frontmatter, html-секции, hints[3], followUps, starter, toc | 1 → 1 `ProblemIndexItem` |
| `PatternNode` | в `Roadmap` | id, kind, week, prerequisites | * → * `PatternNode` (DAG пререквизитов); 0..1 → `TheoryDoc` |
| `TheoryDoc` | ленивый чанк `?theory` | frontmatter (anchor_problems, unlocks), html, toc | 1 → 1 `PatternNode` |
| `Checkpoint` | в `Roadmap` | id, date, boss, criteria[], on_fail | 0..1 → `Week` |
| `ProgressV1` | `localStorage` | version, problems{attempts[], reveal, note}, criteria, updatedAt | слабая ссылка по `ProblemId` и `${CheckpointId}.${criterionId}` (без каскадного удаления) |

#### 6. Безопасность

| Вопрос | Ответ |
|---|---|
| Аутентификация | Не нужна: контент публичный (подтверждено), бэкенда нет |
| Авторизация | Нет ролей. Каждый пользователь видит только свой прогресс в своём браузере |
| Валидация ввода | Импорт — строгий гард и миграции; заметка до 500 символов; query-параметры фильтров проверяются по белому списку значений |
| Rate limiting | Не применимо |
| Аудит | Журнал попыток — пользовательская история, не аудит |
| Шифрование | Не нужно: в прогрессе нет персональных данных; HTTPS даёт Pages |
| XSS | ADR-008: санитайзер при сборке, единственная точка вставки HTML, CSP |

#### 7. Производительность и масштаб

| Аспект | Оценка и решение |
|---|---|
| Начальный JS | React + роутер + приложение + индекс ≈ 90–120 KB gzip; бюджет 200 KB (NFR-002) |
| Рост контента | 62 + 23 карточки по 5–15 KB и 15 конспектов — каждая в своём чанке; индекс растёт до ≈ 30 KB. Масштабируется линейно, на начальную загрузку не влияет |
| Время сборки | unified на ≈ 100 файлов — секунды. При заметном росте кешировать результат по хешу файла в `content-core` |
| Хранилище | Прогресс за 17 недель < 100 KB при лимите `localStorage` около 5 MB |
| Рендер | Таблица из 85 строк без виртуализации; граф паттернов из 17 узлов на SVG без библиотек |
| Горизонтальное масштабирование | Не применимо: статика на CDN Pages |

#### 8. Точки расширения (фаза 2)

- **Run / Submit (FR-101).** Новый тип модулей `?tests` в том же плагине отдаёт `tests.json` после `resolve()` генераторов. `tools/runner.js` работает в Web Worker (`new Worker(new URL(…), { type: 'module' })`), классы из `content/lib` кладутся в глобальную область воркера. Worker завершается по `timeLimitMs` снаружи. Код живёт в `features/problem/runner/`, результат пишется в журнал как попытка. Схема `ProgressV1` расширяется через миграцию до v2.
- **Очередь перерешивания (FR-102)** — чистая функция `domain/resolveQueue(attempts, resolve_rules, today)`: несколько попыток за день сводятся к последней попытке дня.
- **Метрики КТ (FR-103)** — `domain/metrics.ts` по формулам из `progress-model.md`, когда документ появится.
- **Режим `timed` (FR-104)** — флаг в `features/problem`, без изменений архитектуры.

#### 9. Риски и открытые вопросы

| Риск / вопрос | Влияние | Что делать |
|---|---|---|
| ~~Имя репозитория не выбрано~~ | `base` в Vite и URL сайта | Решено: `base` берётся из `GITHUB_REPOSITORY` в Actions, локально `/` |
| Нет `progress-model.md` | Авто-метрики КТ, кроме `problemsAttempted`, не считаются | Фаза 2; схема журнала уже достаточна |
| Сигнатура `parseProblemMd` — неявный контракт между `tools/` и `site/` | Правка в `tools/` ломает сборку сайта | Тест плагина на реальном контенте в CI (ADR-002) |
| 13 ресурсов без конкретного URL | Ссылки выглядят битыми | Выводятся текстом; исправлять в `build-roadmap.mjs` |
| Конфликт записей при двух открытых вкладках | Последняя запись затирает предыдущую | Приемлемо для одного пользователя; событие `storage` уменьшает окно |

#### 10. Уточнения при планировании (2026-12-08)

Найдены при прототипировании плана (`tasks/TASK-001/writing-plans-plan.md`); план целиком проверен прогоном с нуля.

- **Версии.** React 19.3 (`use()` для чанков карточек, `useEffectEvent`), react-router 8.5, Vite 8, Vitest 5, TypeScript `~6.0.3` (typescript-eslint 8.75 не поддерживает TS ≥ 6.1), Node 24: react-router 8 и jsdom 31 требуют ≥ 22.22.
- **Стили.** Глобальные stylesheet'ы вместо CSS Modules (`tokens.css`, `app.css`, `hljs.css`; с TASK-002 ещё `fonts.css`, см. раздел 12).
- **Граф паттернов.** Недели идут строками, а не колонками; ширина ≤ 950 px, на 1280 px без прокрутки (проверяет e2e).
- **`NODE_ENV`.** `.claude/settings.json` задаёт `NODE_ENV=development`, из-за чего `vite build` собирал dev-React (176 KB gzip вместо 118). `vite.config.ts` при `build` ставит `production`.
- **Эффекты React.** В Chromium `window.scrollTo` возвращает Promise. Эффект с телом-выражением отдаёт его React как функцию очистки, и навигация падает. Правило: у эффектов всегда тело `{ … }`. Регрессионный тест есть в `app/Layout.test.tsx`.
- **Хоткеи.** `useHotkey` подписывается в `useLayoutEffect`, а не в `useEffect`. Пассивные эффекты в WebKit выполнялись позже отрисовки, и на новой задаче клавиша `k` попадала в слушатель предыдущей страницы.
- **ESLint.** Плагин `import-x` (`createNodeResolver`). `ui/` и `domain/` могут импортировать `content/types.ts`, но не runtime-модули контента (`index`, `loaders`, `hooks`). `build/` импортирует типы из `src/content/types.ts`, обратное направление запрещено.
- **Vitest.** Два проекта: `build` (node, потому что `tools/verify.mjs` с shebang) и `app` (jsdom).
- **Доступность.** Цели клика ≥ 24 px (WCAG 2.5.8) в боковой панели и таблице, контраст комментариев в подсветке ≥ 4.5:1. С ними Lighthouse даёт Accessibility = 1.0 и Performance = 1.0 на четырёх страницах.
- **Бюджет.** Начальный JS 117.6 KB gzip при бюджете 200 KB (после TASK-002 — 128.1 KB).

#### 11. Ступени по желанию (2026-12-09)

Необязательные задачи внутри паттерна: карточки в `content/ladder/`, по лесенке на паттерн (все паттерны фазы 1; W5–W10 добавляются пакетами, в фазе 3 лесенок нет — TASK-004), уровни 0 «Разогрев», 1 «Лёгкие», 2 «Вход в medium». Генерируются `tools/build-ladder.mjs` из `tools/ladder-src/` (условие, эталон, кейсы, независимая проверка `check()`); править только исходники.

- **Модель.** Ступень — `ProblemIndexItem` с `kind: 'ladder'` и `level`. Маршрут тот же (`/problems/:id`), исходы те же. Метрики, «Сегодня», недели и КТ считают только `planProblems`, поэтому ступени в них не попадают сами собой; перерешивание для них не планируется.
- **Правила (решение владельца).** Все уровни открыты сразу (`ladder_rules.levels[].opens = 'сразу'`). «Пропустить» ведёт к следующей ступени того же паттерна, после последней — на страницу паттерна, и ничего не отмечает.
- **Карточка.** Секции по `LADDER_SECTIONS`, без Follow-ups и Re-solve checklist. `starter.js` необязателен для любой карточки: без него блок стартового кода не показывается. Свои разминки — `source.site: Original`, `url: null`, на сайте подпись «своя задача».
- **Где видно.** Страница паттерна (блок «Ступени по желанию»), «Задачи» (фильтр «ступени», вместо недели — уровень), карточка «Ступени» на «Сегодня» для паттернов фокус-недели; с TASK-003 — календарь (дни недели, полоса недели, «Эта неделя») и таблица роадмапа как «доп.», см. §13. Предложенный день ступени — не дата плана. Ссылки `ladder-<pattern>.md` в конспектах переписываются на `#/problems?scope=ladder&pattern=<id>`.
- **Сборка.** Один замороженный unified-процессор на весь прогон вместо нового на каждую карточку: компиляция контента 6.2 → 2.0 с.

#### 12. Дизайн-система «Полевой журнал» (TASK-002, 2026-12-09)

Подробности — `specs/frontend-design-spec.md`. Архитектурно важное:

- **Шрифты самохостятся** через `@fontsource` (Golos Text, Source Serif 4, JetBrains Mono) в `styles/fonts.css`: правило «без шрифтов с CDN» (раздел 1) сохраняется. Стили: `fonts.css`, `tokens.css`, `app.css`, `hljs.css`.
- **Маршрут из 17 недель.** `features/roadmap/routeModel.ts` — общие данные для «Сегодня», «Роадмапа» и боковой панели (станции, фазы, «вы здесь», счёт по неделям); отрисовка — `ui/Route.tsx` (`Route`, `MiniRoute`). Иконки — `ui/Icon.tsx`.
- **Ленивые страницы.** `page()` в `app/router.tsx` бросает ошибку, если чанк пришёл без `default export` (так dev-сервер однажды отдал пустой модуль), — показывается `RouteError`, а не пустая страница. `HydrateFallback: PageSkeleton` на маршруте страниц: при первой загрузке боковая панель видна сразу.

#### 13. [TASK-003] Дополнительные задачи в календаре и роадмапе, выделение главных (2026-12-09)

Дизайн — `tasks/TASK-003/brainstorming-design.md` (решения владельца Q1–Q4 подтверждены). Ступени появляются в днях недели как «доп.», задачи плана получают выделение. Данные, прогресс и метрики не меняются.

**Размещение кода**

| Что | Где | Почему |
|---|---|---|
| Правило «предложенного дня» | `domain/extras.ts`: `buildExtrasSchedule(roadmap, plan, ladder)` → `{ byDay: ReadonlyMap<ISODate, ProblemIndexItem[]>, unscheduled: ProblemIndexItem[] }`; `extrasOn(schedule, date)`, `extrasOfWeek(schedule, week)` | чистая функция без runtime-контента (правило `domain/ is pure`); тестируется на фикстуре и на реальных данных |
| Экземпляр раскладки | `content/index.ts`: `export const extrasSchedule = buildExtrasSchedule(roadmap, planProblems, ladderProblems)` | нужен четырём местам (неделя, «Сегодня», панель, роадмап); строится один раз при импорте, как `ladderProblems`. `content → domain` разрешено, цикла нет: `domain` берёт из `content` только типы |
| Счёт «доп. n/m» по неделям | `features/roadmap/routeModel.ts` возвращает `extrasByWeek: Map<weekId, Tally>` рядом с `byWeek` | одна точка для роадмапа и панели; `ui/Route` (маршрут, мини-маршрут) не меняется — он только про план |
| Строка задачи | `ui/ProblemRow`: `variant?: 'main' \| 'extra'` и `note?: string` (подпись уровня). Без `variant` — прежняя разметка | `ui/` не импортирует runtime-контент, поэтому `ladderLevelTitle(level)` вычисляет вызывающая фича и передаёт в `note` |
| Сводка времени дня | `ui/format.ts`: `formatMinutes(min)` → `~1 ч 50 мин` | общий формат, без данных |

**Правило дня** (детерминированное, без ручных дат): неделя узла паттерна → `workdays` (праздники уже исключены); якорь — день первой задачи плана с `patterns[0] === P`, иначе `workdays[0]`; уровень L → `workdays[min(i_якоря + L, last)]`. Неделя `resolve-only` или паттерн без недели → `unscheduled`. На текущих данных все ступени разложены, максимум 8 в день (пт 29.01); инвариант «≤ 8 в день» проверяет тест, распределение сверено с таблицами дизайнов TASK-003 и TASK-004. У паттерна без задач плана в своей неделе (matrix в W0) якорь — первый рабочий день.

**Ключевые решения**

- **Предложенный день не пишется в индекс.** У ступеней остаются `week: null`, `date: null`: `date` у плана управляет выборками дня, перерешиванием и соседями `j/k`; смешивать нельзя. Раскладка — производные данные рядом с индексом.
- **Инварианты, а не runtime-предупреждения.** `unscheduled` пуст и все ступени разложены — проверяет unit-тест на реальном `roadmap.json` в CI; `console.warn` в рантайме не добавляем (YAGNI).
- **План неприкосновенен.** `planProblems`, `problemsOn`, `problemsOfWeek`, `tally`/`countByStatus` плана, станции маршрута и КТ считают по-прежнему 62 задачи; тест фиксирует `routeModel(...).stations[].total`.
- **Блок «Дополнительно» не сворачивается** (Q4): `section.extras` с заголовком уровнем ниже дня, без `details` и без состояния — нечего хранить в настройках.
- **Различие «главная / доп.» не только цветом:** скрытый текст «главная» у `prow--main`, видимый тег «доп.» у `prow--extra`. Новых цветов нет.

**Безопасность.** Новых входных данных, хранилищ и внешних запросов нет; CSP не меняется; строки из своего контента рендерятся React как текст.

**Производительность.** Раскладка — O(n) по ступеням (меньше 200) при импорте модуля, доли миллисекунды; индекс со ступенями уже в начальном бандле, новых чанков нет. Бюджет начального JS (200 KB gzip) не затрагивается заметно.

**Тесты.** `domain/extras.test.ts` (фикстура: паттерн без задач плана, нехватка дней, `resolve-only`; реальные данные: все разложены, не больше 8 в день, дни ⊂ `workdays`, L0 = якорь, снимок распределения, план = 62); компонентные — неделя, роадмап, «Сегодня», панель, регрессия `ProblemRow` без `variant`.


#### 14. [TASK-005] Режим решения: редактор, Run / Submit, свои тесты (2026-12-10)

Дизайн — `tasks/TASK-005/brainstorming-design.md` (решения владельца D1–D5). Отдельный маршрут `#/problems/:id/solve` с раскладкой как на LeetCode: условие | CodeMirror 6 без подсказок + панель тестов. Код пользователя исполняется в Web Worker через `tools/runner.js`, хранится в `gprep.code` отдельно от `starter.js`. Режим есть только у карточек с `tests.json`.

Архитектурная проверка дизайна нашла три расхождения с §3 и ADR-004. Они закрыты решениями ниже, остальное в дизайне согласуется с архитектурой.

**ADR-010. Run / Submit не пишет в журнал попыток. Заменяет §8 «Run / Submit (FR-101)» в части записи результата.**
- Контекст: §8 предполагал запись результата как попытки и миграцию `ProgressV1` → v2. Владелец решил иначе (D1): исход ставит человек, иначе ломается честность «чисто» после подсказок и правило групповых задач (BR-003).
- Решение: последний Submit хранится в `gprep.code` (`lastSubmit`) и только показывается рядом с `OutcomePanel`. `ProgressV1`, его `version` и миграции не меняются.
- Последствия: прогресс и метрики КТ не зависят от раннера; ложный TLE в медленном браузере не портит журнал.

**ADR-011. `tests.json` идёт в клиент сырым, генераторы `$gen` раскрываются в воркере. Заменяет §8 в части `?tests` и `resolve()` при сборке.**
- Контекст: перф-кейс на 2·10^5 элементов после `resolve()` весит сотни KB на задачу.
- Решение: `import.meta.glob('../../../content/{problems,ladder}/*/tests.json', { import: 'default' })` — родной JSON-импорт Vite, один ленивый чанк на задачу (1–5 KB). Эталон для своих кейсов — `solution.js?raw`, тоже лениво. Новый тип модулей в `content-plugin` не нужен.
- Признак наличия тестов `hasTests` считается в `content-core` при сборке и кладётся в индекс, чтобы кнопку «Решать здесь» показать без загрузки чанка. Сборка падает, если у карточки есть `tests.json`, но нет `starter.js` или `solution.js`.

**ADR-012. Второе хранилище в `localStorage` через общий адаптер. Уточняет ADR-004.**
- Контекст: ADR-004 и ESLint разрешают `localStorage` только в `progress/store.ts`. Код пользователя (D5) — отдельный ключ `gprep.code`: он на порядок тяжелее журнала и пишется с дебаунсом при наборе.
- Решение: доступ к `localStorage` (проверка доступности, `getItem`/`setItem`, копия порчи в `<key>.corrupt-<ts>`, событие `storage`) выносится из `store.ts` в `progress/storage.ts`. Это единственный файл, которому ESLint разрешает `localStorage`. `store.ts` (`gprep.progress`, `gprep.settings`) и новый `codeStore.ts` (`gprep.code`) работают через него. Модель хранилища у обоих одна: `getSnapshot` / `subscribe` + `useSyncExternalStore`, неизменяемые снимки, гард, данные в памяти при недоступном `localStorage`.
- Рефакторинг `store.ts` чистый, без изменения поведения: существующие тесты `store.test.tsx` должны пройти без правок.

**Размещение кода**

| Что | Где | Почему |
|---|---|---|
| Страница режима решения | `features/problem/solve/` (`SolvePage`, `StatementPane`, `EditorPane`, `TestsPanel`, `SplitPane`), ленивый маршрут `problems/:id/solve` | §3 запрещает `features/A → features/B`, а режиму нужны `OutcomePanel`, `Reveal`, `HintsStepper` страницы задачи. Это та же фича «задача», вторая страница. Отдельная `features/solve` потребовала бы выносить `OutcomePanel` в `ui/`, а он читает `progress/store` (`ui` → `progress` запрещено). Ленивость чанка от папки не зависит: граница чанка — `import()` маршрута |
| Обёртка CodeMirror | `features/problem/solve/editor/` (`CodeEditor.tsx`, `extensions.ts`, `theme.ts`) | единственное место, где импортируется `@codemirror/*`; закрытый список расширений без подсказок (D4) |
| Раннер | `features/problem/solve/runner/` (`client.ts`, `worker.ts`, `protocol.ts`, `execute.ts`) | `execute.ts` — чистое ядро прогона без Worker API, его гоняют тесты в Node; `worker.ts` — тонкая обёртка над ним |
| Разбор своих кейсов, хеш стартового кода | `domain/customCases.ts`, `domain/starterHash.ts` | чистые функции |
| Код пользователя | `progress/codeSchema.ts`, `progress/codeStore.ts` (через `progress/storage.ts`, ADR-012) | слой состояния, как прогресс |
| Экспорт и импорт | `progress/io.ts`: необязательное поле `code` в `ExportFile` | обратно совместимо в обе стороны, `version` не растёт |
| Ленивые загрузчики тестов и эталона | `content/loaders.ts`: `testsLoaders`, `referenceLoaders` | рядом с `cardLoaders`, тот же приём `byId` |
| `hasTests`, правило «`tests.json` → `starter.js` и `solution.js`» | `site/build/content-core.ts` | данные индекса считаются при сборке |
| Покейсовый прогон | `tools/runner.js`: `export function runCase()`, `runTests()` вызывает его в цикле | чистый рефакторинг; `test-lib.mjs` сравнивает отчёты до и после на всех `tests.json` |

**Правила зависимостей (новые зоны ESLint)**

```
✅ features/problem/solve/runner/** → tools/runner.js, tools/testgen.js, content/lib/**
❌ src/** (кроме features/problem/solve/runner/**) → tools/**
❌ src/** (кроме features/problem/solve/editor/**) → @codemirror/*      (no-restricted-imports)
❌ features/problem/ProblemPage.tsx → features/problem/solve/**  статически (только через маршрут), иначе CodeMirror попадёт в чанк страницы чтения
❌ доступ к localStorage вне progress/storage.ts                    (заменяет «вне progress/store.ts»)
```

Стоит заодно добавить в ESLint зону `features/A → features/B`: правило из §3 сейчас в CI не проверяется (в `eslint.config.js` его нет).

Типы для `tools/runner.js` и `testgen.js`: `.d.ts` рядом с файлами (`tools/runner.d.ts`), `allowJs` в `site/tsconfig.json` уже включён. `server.fs.allow: ['..']` в `vite.config.ts` уже пускает dev-сервер в `tools/` и `content/`.

**Исполнение кода и изоляция**

- Воркер: `new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })`, свежий на каждый запуск, `terminate()` снаружи по сторожу (perf: `timeLimitMs` × 4, остальные 2 с, весь прогон 20 с). Не использовать `?worker&inline`: inline-воркер — это `blob:`/`data:` в документе, его режет `script-src 'self'`.
- Код пользователя внутри воркера — `import(blob:)`. Meta-CSP документа (`script-src 'self'`) на воркер, загруженный по своему URL, не распространяется (CSP3: политика воркера — из заголовков его ответа, а Pages и `vite preview` их не шлют). Это **главный технический риск**: поведение движков проверяется e2e в Chromium, Firefox и WebKit первым же шагом реализации, до UI. Запасной путь — `script-src 'self' blob:` в meta-CSP (ослабляет документ; принимается, только если e2e покажет блокировку). `eval` / `new Function` не используются.
- Воркер не видит DOM, `localStorage` и cookies. Вывод, значения кейсов и `console.log` рендерятся только как текст; ADR-008 не меняется.
- Чужой код может прийти только через импорт файла. Он попадает в редактор и не запускается сам.

**Стартовый код и код пользователя (D5)**

`card.starter` приходит из чанка карточки и замораживается в `content/loaders.ts`. В `gprep.code` хранятся только `draft`, `accepted`, свои кейсы и `lastSubmit`; запись создаётся первой правкой. `starterHash` (FNV-1a от текста с нормализованным EOL, ADR-006) рядом с черновиком обнаруживает смену стартового кода и включает неразрушающую плашку. В экспорт стартовый код не попадает никогда — это проверяет тест по всем `starter.js`.

**Безопасность**

| Вопрос | Ответ |
|---|---|
| Исполнение кода | Только код пользователя, в его браузере, в воркере без DOM и хранилища; зависание обрывается `terminate()` |
| Валидация ввода | Свои кейсы: JSON по полю на параметр, число аргументов по сигнатуре, ≤ 20 кейсов × 20 KB. Импорт `code`: гард `isCodeV1`, неизвестные id отбрасываются |
| XSS | Без изменений (ADR-008): результаты и вывод только текстом |
| CSP | Без изменений, если e2e подтвердит `import(blob:)` в воркере; иначе — `blob:` в `script-src` отдельным решением с обоснованием |

**Производительность**

| Аспект | Решение |
|---|---|
| Начальный JS | Не растёт: CodeMirror, раннер и страница режима — ленивый чанк маршрута. Бюджет 200 KB gzip без изменений |
| Чанк режима решения | Новый бюджет ≤ 180 KB gzip в `check-bundle.mjs`, чанк ищется по манифесту Vite (`build.manifest: true`). Оценка 110–150 KB не измерена — замерить первой же сборкой |
| Lighthouse | `#/problems/w01-01` не меняется (страница чтения не тянет редактор); добавляется `#/problems/w01-01/solve`, Performance ≥ 0.9 |
| Хранилище | ≈ 85 задач × 1–5 KB кода ≈ до 0.5 MB в `gprep.code` при лимите около 5 MB; запись с дебаунсом 500 мс и на `pagehide` |
| Время перф-кейсов | `timeLimitMs` откалиброван в Node. Если e2e в Firefox или WebKit даст ложные TLE на эталоне, вводится множитель `browserSlack` в `client.ts` |

**Тесты (архитектурные инварианты)**

- паритет с инструментами: для каждой карточки с `tests.json` `execute(solution.js, 'submit')` даёт `passed === total`, а `starter.js` не проходит;
- `runTests` до и после выноса `runCase` даёт одинаковые отчёты;
- в чанке страницы чтения нет модулей `@codemirror/*` (по манифесту Vite);
- `store.test.tsx` проходит без правок после выноса `progress/storage.ts`;
- e2e CSP-проверка в трёх движках на `vite preview` — до UI.

**Риски**

| Риск | Влияние | Мера |
|---|---|---|
| Движок применит CSP документа к воркеру и запретит `import(blob:)` | Run/Submit не работает | e2e первым шагом; запасной путь — `blob:` в `script-src` |
| Ложные TLE в Firefox/WebKit | «Превышено время» на верном решении | e2e эталонов во всех движках, `browserSlack` |
| Правка `tools/runner.js` ломает сайт или `verify` | Расхождение вердиктов | `runner.js` общий для обоих; `test-lib.mjs` и тест паритета в CI |
| Рост чанка CodeMirror | Медленный вход в режим | бюджет 180 KB в CI, только нужные пакеты `@codemirror/*`, без `basicSetup` |
