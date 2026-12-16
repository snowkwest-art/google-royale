# TASK-008 · «Решать здесь» для всех ступеней лестниц

## Обзор

Сейчас в браузере решаются 22 задачи плана и только 16 из 110 ступеней лестниц (Big-O и Hash map, «legacy»). У остальных 94 ступеней есть только `problem.md`: нет кнопки «Решать здесь» и хоткея `e`. Владелец заметил это на трёх разминках matrix L0 (Grid Basics, Cross Stitch Total, Mirror Negative).

## Источник

Запрос владельца, 2026-12-14: «почему эти задачи я не могу решить сразу на сайте… заведи как задачу — вызови агентов». Задача была отложена решением D3 в TASK-005: `tasks/TASK-005/brainstorming-design.md`, разделы «Тесты для 75 ступеней нового формата» и таблица разведки.

## Что есть сейчас

- `tools/build-ladder.mjs` собирает ступени из `tools/ladder-src/<pattern>.mjs`.
  - Определения legacy-формата (с `tests`) выпускают `problem.md`, `starter.js`, `solution.js` и `tests.json`.
  - Определения нового формата выпускают только `problem.md`. Кейсы (`cases`), эталон (`code`) и независимая проверка (`check`) у них уже есть.
- Кнопка появляется сама. Сайт считает `hasTests` при сборке: есть `tests.json`, значит есть «Решать здесь». Сборка требует, чтобы рядом лежали `starter.js` и `solution.js`.
- Раннер — `tools/runner.js`, работает и в браузере (воркер), и в Node.
  - Поддерживает функции и классы (`class` + `ops`).
  - `io`: `list`, `cycleList`, `tree`, `graph`, `countedArray`, `atLeastPredicate`, `{treeNode}`, `mutatedArg`, `nodeVal`.
  - Сравнение: `exact`, `unordered`, `unordered-deep`, `float`, плюс `expectedAnyOf`.
  - Типы — `TestsFile` в `content/schema.ts`.
- Особые определения нового формата (17 мест):
  - `call` — linked-list ×9 (`listIn`, `listInOut` и свои), recursion ×2 (`treeIn`), binary-search ×1 (`pick`-колбэк), two-pointers ×2;
  - `validate` — two-pointers ×1 («сначала чётные, потом нечётные»: верных ответов много);
  - `showOutput` — linked-list ×1, two-pointers ×2;
  - два класса в новом формате: `LuckyDraw` (hash-map L2-3, есть случайность) и `StackFromQueue` (stack L1-2).

## Функциональные требования

1. **FR-001.** У каждой из 110 ступеней есть `tests.json`, `starter.js` и `solution.js`, и в UI есть «Решать здесь».
   - Приёмка: в индексе `hasTests` у 110 из 110 ступеней. Run и Submit эталона проходят все кейсы.
   - Приоритет: High.
2. **FR-002.** `starter.js` у ступеней нового формата строится из `fn`/`class`, `params` и `signature`: JSDoc с типами и пустое тело.
   - Если в `io` есть списки или деревья, в заголовке, как у legacy, комментарий о глобальных `ListNode` / `TreeNode`.
   - Приоритет: High.
3. **FR-003.** Кейсы в `tests.json` те же, что проверяет сборка. Каждый `expected` воспроизводит `check`, каждый вывод эталона проходит сравнение.
   - Кейсы без `expected` (с `validate`) переводятся в форму, которую раннер проверяет без JS из `tests.json`, например `expectedAnyOf` или новый именованный режим сравнения. Выбор нужно задокументировать.
   - Приоритет: High.
4. **FR-004.** Определения с `call` переводятся на декларативное `io`. Для двух своих `call` (binary-search `pick`, two-pointers) нужны новые `io`-типы или режимы раннера, которые работают в браузере.
   - Приоритет: High.
5. **FR-005.** Примеры в `problem.md` не меняются по смыслу. Сравнить `git diff content/ladder/*/problem.md`: допустимы только осознанные правки.
   - Приоритет: Medium.

## Нефункциональные требования

1. **NFR-001.** Чанк тестов одной ступени ≤ 5 KB (сырой JSON). Генераторы `$gen` допустимы.
2. **NFR-002.** Бюджеты бандла не растут: initial ≤ 200 KB gzip, solve ≤ 180 KB gzip. Тесты ступеней — ленивые чанки.
3. **NFR-003.** Проходят все проверки: `npm run check`, e2e chromium, LHCI.

## Бизнес-правила

- **BR-001.** Источник правды — `tools/ladder-src/*.mjs`. Файлы в `content/ladder/` только генерируются, руками их не правят.
- **BR-002.** Ступени остаются необязательными (`optional: true`). Submit не ставит статус (D1 из TASK-005).

## Разбиение (как делали)

| Шаг | Исполнитель | Что |
|---|---|---|
| 1 | агент `coder` | `build-ladder` выпускает `tests.json`/`starter.js`/`solution.js` для простых определений нового формата: без `call`/`validate`, `mutates` → `io.result.mutatedArg`, классы. Обновить тесты, golden раннера, README |
| 2 | агент `coder` | особые 17 мест: `call` → `io`, новые `io`/режимы раннера, `validate`, `LuckyDraw` |
| 3 | агент `code-reviewer` | ревью, отчёт `tasks/TASK-008/code-reviewer-report.md` |
| 4 | ведущий | полная проверка, коммит и пуш по запросу владельца |

## Открытые вопросы

- [ ] two-pointers `validate`: новый режим сравнения (проверка свойства) или `expectedAnyOf`. По умолчанию решает агент шага 2 и записывает выбор в отчёт.
- [ ] `LuckyDraw.getRandom`: как проверять случайный ответ (принадлежность множеству).
