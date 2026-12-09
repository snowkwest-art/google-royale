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

Необязательные задачи внутри паттерна: 82 карточки в `content/ladder/` для 8 паттернов, уровни 0 «Разогрев», 1 «Лёгкие», 2 «Вход в medium». Генерируются `tools/build-ladder.mjs` из `tools/ladder-src/` (условие, эталон, кейсы, независимая проверка `check()`); править только исходники.

- **Модель.** Ступень — `ProblemIndexItem` с `kind: 'ladder'` и `level`. Маршрут тот же (`/problems/:id`), исходы те же. Метрики, «Сегодня», недели и КТ считают только `planProblems`, поэтому ступени в них не попадают сами собой; перерешивание для них не планируется.
- **Правила (решение владельца).** Все уровни открыты сразу (`ladder_rules.levels[].opens = 'сразу'`). «Пропустить» ведёт к следующей ступени того же паттерна, после последней — на страницу паттерна, и ничего не отмечает.
- **Карточка.** Секции по `LADDER_SECTIONS`, без Follow-ups и Re-solve checklist. `starter.js` необязателен для любой карточки: без него блок стартового кода не показывается. Свои разминки — `source.site: Original`, `url: null`, на сайте подпись «своя задача».
- **Где видно.** Страница паттерна (блок «Ступени по желанию»), «Задачи» (фильтр «ступени», вместо недели — уровень), карточка «Ступени» на «Сегодня» для паттернов фокус-недели. Ссылки `ladder-<pattern>.md` в конспектах переписываются на `#/problems?scope=ladder&pattern=<id>`.
- **Сборка.** Один замороженный unified-процессор на весь прогон вместо нового на каждую карточку: компиляция контента 6.2 → 2.0 с.

#### 12. Дизайн-система «Полевой журнал» (TASK-002, 2026-12-09)

Подробности — `specs/frontend-design-spec.md`. Архитектурно важное:

- **Шрифты самохостятся** через `@fontsource` (Golos Text, Source Serif 4, JetBrains Mono) в `styles/fonts.css`: правило «без шрифтов с CDN» (раздел 1) сохраняется. Стили: `fonts.css`, `tokens.css`, `app.css`, `hljs.css`.
- **Маршрут из 17 недель.** `features/roadmap/routeModel.ts` — общие данные для «Сегодня», «Роадмапа» и боковой панели (станции, фазы, «вы здесь», счёт по неделям); отрисовка — `ui/Route.tsx` (`Route`, `MiniRoute`). Иконки — `ui/Icon.tsx`.
- **Ленивые страницы.** `page()` в `app/router.tsx` бросает ошибку, если чанк пришёл без `default export` (так dev-сервер однажды отдал пустой модуль), — показывается `RouteError`, а не пустая страница. `HydrateFallback: PageSkeleton` на маршруте страниц: при первой загрузке боковая панель видна сразу.
