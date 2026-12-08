# Google L5 prep — content

```
content/
  schema.ts            # TypeScript-контракт: frontmatter, tests.json, roadmap.json
  roadmap.json         # недели, дни, порядок, паттерны, КТ, пул; правки аудита помечены полем audit
  lib/                 # heap.js, structures.js, serialize.js — общие модули решений
  problems/<id>-<slug>/{problem.md, starter.js, solution.js, tests.json}
  theory/<pattern-id>.md
  booklets/Wxx.md      # генерируются из карточек
tools/
  runner.js            # прогон tests.json; без Node API — можно запускать в Web Worker
  testgen.js           # генераторы $gen для больших тестов
  verify.mjs           # линтер карточек + тесты + проверка, что перебор падает на perf-тесте
  build-roadmap.mjs    # собирает и валидирует roadmap.json
  build-booklets.mjs   # собирает сборники
  test-lib.mjs         # самотесты lib/ и runner
```

Команды (из `tools/`, Node 18+):

```
npm install            # только пакет yaml для разбора frontmatter
node test-lib.mjs
node build-roadmap.mjs
node verify.mjs [--fix-verified] [id-prefix]
node build-booklets.mjs [W0 W1 ...]
```

Для сайта: стартовые файлы пишутся без импортов. Раннер должен положить `ListNode`, `TreeNode`, `GraphNode` (и при желании `MinHeap`) в глобальную область воркера до `import()` кода пользователя. Кнопка Run запускает кейсы с `example: true`, Submit — все. Перф-кейс помечен `perf: true` и имеет `timeLimitMs`; синхронный цикл изнутри не прервать, поэтому воркер снаружи завершаем по таймауту.
