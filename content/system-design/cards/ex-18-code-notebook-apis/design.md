---
id: ex-18
slug: code-notebook-apis
title: Browser Code Notebook APIs
week: extra
tier: extra
level: L2
timer: 45
evidence: B
evidence_note: отчёт SWE в Google на PracHub (технический скрининг, hard; обновлён в марте 2026); чисел нет — допущения наши
theory: [sd-network-api, sd-realtime, sd-backend-2, sd-backend-3, sd-security, sd-collab]
related:
  algorithms: [W3 очередь, W7 куча]
sources:
  - title: PracHub · Design executable notebook service APIs
    url: https://prachub.com/interview-questions/design-executable-notebook-service-apis
    used: требования и темы пересказаны своими словами
---

# Browser Code Notebook APIs

## Задача

### Prompt

> Design the APIs and backend for a browser-based collaborative code notebook. Besides editing cells together in real time, users upload their own Java JAR files, register an entry point by class and method name, and run it with arguments — either waiting for the result or in the background. They watch logs and results as they arrive, by polling or streaming, and can cancel a run. Define REST endpoints with request and response shapes, and design the execution service and the proxy that brings logs and results back to the browser. The code is untrusted: cover sandboxing, dependencies, resource limits and quotas, and scheduling.

### Requirements given

- Collaborative notebook editing (briefly; see w09-d1).
- Upload JARs; register entry points (fully qualified class and method).
- Execute with arguments: synchronous or asynchronous; fetch logs and results by polling or streaming; cancel.
- REST endpoints with schemas; an execution service and a streaming proxy.
- Untrusted code: sandboxing and isolation, dependency management (Maven coordinates, shading), resource limits and quotas, concurrency and scheduling.

### Out of scope

- Languages other than Java (follow-up).
- Billing.

### Как это может звучать в Google

Постановка из отчёта кандидата (доверие B); пересказана своими словами.

- *Design the APIs for an executable notebook service: upload JARs, register entry points, run sync or async, stream logs, cancel; then sandboxing and scheduling.* (PracHub, технический скрининг)
- *A user's code runs an infinite loop and prints 10 GB of logs. What stops it?*

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | кто пользователи, сколько запусков, лимиты, сеть из кода, зависимости | допущения |
| 5–15 | API | ресурсы: notebooks, artifacts, entrypoints, executions, logs; схемы; идемпотентность | эндпоинты |
| 15–22 | Архитектура | API-шлюз, сервис артефактов, планировщик, пул песочниц, хранилище логов, прокси | схема |
| 22–40 | Глубина | состояния и отмена, изоляция, зависимости, квоты и планирование, потоковые логи | машина состояний |
| 40–45 | Итог | метрики, follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона (допущения) |
|---|---|---|
| Кто пользователи? | модель угроз | любые зарегистрированные — код недоверенный |
| Сколько запусков? | ёмкость | ~1 млн запусков в день, пики в рабочие часы |
| Длительность и ресурсы? | лимиты | до 10 минут, 2 vCPU, 2 ГБ |
| Нужна ли сеть из кода? | изоляция | по умолчанию нет; доступ к Maven — только на этапе сборки |
| Синхронный режим — сколько ждать? | API | до 30 секунд, дальше — асинхронный |
| Размер логов и результатов? | хранение | логи до 50 МБ, результат до 10 МБ |

### Требования и оценки

**Функциональные**

1. Загрузка JAR (до 200 МБ) и описание зависимостей; регистрация точки входа.
2. Запуск с аргументами: синхронный (≤ 30 с) или асинхронный.
3. Логи и результат: опрос с курсором или поток; отмена.
4. Совместное редактирование ноутбука (как w09-d1), ячейки ссылаются на точки входа.

**Нефункциональные**

1. Изоляция: код пользователя не видит других пользователей, хост и сеть.
2. Справедливость: один пользователь не занимает всю ёмкость.
3. Старт запуска ≤ 2 с при тёплом пуле.
4. Логи доходят в браузер с задержкой ≤ 1 с; повторное подключение без потерь.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Запуски | 1 млн/день ≈ 12/с, пик ×5 ≈ 60/с | планировщик — не узкое место |
| Параллельность | средняя длительность 30 с × 60/с | ~1800 одновременных песочниц в пик |
| Холодный старт | микро-ВМ + JVM ≈ 1–3 с | тёплый пул и кэш classpath |
| Логи | 1 млн × 200 КБ ≈ 200 ГБ/день | объектное хранилище с TTL 30 дней |
| Артефакты | 100 тыс. JAR/день × 20 МБ ≈ 2 ТБ/день | дедупликация по хэшу содержимого |

**Вне скоупа:** другие языки, биллинг.

### Архитектура

```mermaid
flowchart LR
  B[Browser notebook] -->|REST| GW[API gateway: auth, quotas, idempotency]
  B <-->|SSE logs and results| PX[Streaming proxy]
  GW --> ART[Artifact service: upload, checksum, scan, dependency resolution]
  ART --> OBJ[(Object storage: JARs, resolved classpaths by hash)]
  GW --> EXE[Execution service: state machine, cancel]
  EXE --> SCH[Scheduler: fair queue, quotas]
  SCH --> POOL[Sandbox pool: microVMs with JVM, no network, limits]
  POOL -->|log chunks with offsets| LOGS[(Log store)]
  POOL -->|result| OBJ
  LOGS --> PX
  EXE --> DB[(Executions DB)]
```

| Часть | Ответственность |
|---|---|
| API gateway | аутентификация, квоты, ключи идемпотентности, лимиты размера |
| Artifact service | загрузка, хэш, сканирование, разрешение зависимостей в изолированной сборке |
| Execution service | создание запусков, машина состояний, отмена, синхронное ожидание |
| Scheduler | очередь с честным распределением между пользователями и квотами |
| Sandbox pool | тёплые микро-ВМ с JVM: без сети, лимиты CPU/памяти/диска/времени |
| Log store + proxy | логи кусками со смещениями; прокси отдаёт браузеру поток или страницы |

### Модель данных

```
artifacts     PK artifact_id -> owner_id, sha256, size, deps (maven coordinates), classpath_id, scan_state, created_at
entrypoints   PK entrypoint_id -> artifact_id, class_name, method_name, signature ("static String run(String[])"), validated
executions    PK execution_id -> entrypoint_id, owner_id, args, mode (sync|async), state, created_at, started_at, ended_at,
                                 exit_code, error, limits, result_ref, log_bytes, idempotency_key
log_chunks    PK (execution_id, offset) -> bytes                 -- offsets are byte positions in the combined stream
quotas        PK owner_id -> max_concurrent, cpu_seconds_per_day, used_today
```

### Интерфейсы

```
POST /v1/artifacts                    { filename, sha256, size, dependencies: ["com.google.guava:guava:33.0.0-jre"] }
                                      → 201 { artifactId, uploadUrl }            (upload JAR to uploadUrl)
POST /v1/artifacts/{id}:finalize      → 202 { state: "resolving" }  …  GET /v1/artifacts/{id} → { state: "ready" | "failed", error? }
POST /v1/entrypoints                  { artifactId, className: "com.acme.Main", methodName: "run" }
                                      → 201 { entrypointId, signature } | 422 { error: "METHOD_NOT_FOUND" }
POST /v1/executions                   Idempotency-Key: k
                                      { entrypointId, args: ["--n", "5"], mode: "sync" | "async", timeoutSec?: 600 }
                                      sync  → 200 { executionId, state: "succeeded", result, logsUrl } (or 202 if not done in 30 s)
                                      async → 202 { executionId, state: "queued" } + Location: /v1/executions/{id}
GET  /v1/executions/{id}              → { state, exitCode?, error?, startedAt?, endedAt?, resultUrl? }
GET  /v1/executions/{id}/logs?offset=0&limit=65536   → { text, nextOffset, done, truncatedBefore? }
GET  /v1/executions/{id}/stream       (text/event-stream) events: log { offset, text } | state { state } | result { url }
                                      resume with Last-Event-ID = offset
POST /v1/executions/{id}:cancel       → 202 { state: "cancelling" }   (idempotent; terminal states return as is)
```

### Глубина

#### Состояния запуска и отмена

- **Проблема.** Запуск проходит очередь, старт песочницы, выполнение; его можно отменить на любом этапе; синхронный клиент может отвалиться посередине; повтор POST не должен запускать код дважды.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Флаги в записи | просто | гонки отмены и завершения |
| Машина состояний с условными переходами и ключом идемпотентности | предсказуемо | надо описать переходы |

- **Выбор и почему.** `queued → starting → running → succeeded | failed | timed_out`, отмена: из `queued` — сразу `cancelled`; из `starting`/`running` — `cancelling`, сигнал песочнице (мягкий `interrupt`, через 5 с — убийство микро-ВМ), затем `cancelled`. Терминальные состояния не меняются; гонка «завершился одновременно с отменой» решается первым условным переходом. POST с тем же ключом идемпотентности возвращает тот же запуск. Синхронный режим — тот же асинхронный запуск, сервер ждёт до 30 с; не дождался — 202 со ссылкой.
- **Цена решения.** Хранение ключей идемпотентности (24 ч).
- **Как измерить.** Доли конечных состояний, время отмены, повторы POST.
- **Ответ за минуту.** «Машина состояний с условными переходами, отмена через cancelling с мягким и жёстким убийством, синхронный режим — ожидание асинхронного до 30 с, POST идемпотентен».

#### Изоляция недоверенного кода

- **Проблема.** JAR может читать файлы хоста, ходить в сеть, майнить, пытаться выйти из контейнера, мешать соседям.
- **Варианты**

| Вариант | Изоляция | Старт | Цена |
|---|---|---|---|
| Процесс JVM на общем хосте | слабая | быстро | опасно |
| Контейнер (namespaces, cgroups, seccomp) | средняя — общее ядро | ~100 мс | дешево |
| Песочница ядра в пространстве пользователя (gVisor) | выше | быстро | накладные расходы на системные вызовы |
| Микро-ВМ (Firecracker) | сильная — своё ядро | ~150 мс + JVM | больше памяти |

- **Выбор и почему.** Микро-ВМ на запуск (или контейнер под gVisor): одна песочница — один запуск, после — уничтожается. Без сети, файловая система только для чтения + временный каталог с лимитом, лимиты CPU, памяти, числа процессов, времени. JVM внутри с ограничением кучи. Пулы разделены по уровню доверия (бесплатные пользователи — отдельные хосты). Тёплый пул готовых ВМ с запущенной JVM уменьшает старт.
- **Цена решения.** Память на тёплый пул; сложность инфраструктуры.
- **Как измерить.** Время старта, попытки выхода за песочницу (детекторы), использование пула.
- **Ответ за минуту.** «Микро-ВМ на запуск без сети, read-only ФС, cgroup-лимиты, уничтожение после; тёплый пул для быстрого старта; разные пулы по уровню доверия».

#### Зависимости пользовательских JAR

- **Проблема.** JAR тянет зависимости из Maven; разрешать их при каждом запуске медленно, а давать коду сеть — опасно; версии конфликтуют с библиотеками среды.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Требовать «толстый» JAR со всеми зависимостями (shaded) | просто для сервиса | большие файлы, конфликты внутри |
| Разрешать Maven-координаты при каждом запуске | гибко | медленно и нужна сеть |
| Отдельный этап сборки: разрешение через проверенное зеркало, сканирование, кэш classpath по хэшу набора | быстро на запуске, без сети у кода | этап сборки и хранение |

- **Выбор и почему.** При финализации артефакта изолированная сборка разрешает координаты через внутреннее зеркало (белый список репозиториев), проверяет на известные уязвимости, строит classpath и кэширует его по хэшу множества зависимостей — одинаковые наборы у разных пользователей переиспользуются. Конфликты с библиотеками среды — изоляция загрузчиком классов (у пользователя свой) или требование shading для конфликтующих пакетов. Точка входа проверяется рефлексией в той же сборке: класс, метод, сигнатура.
- **Цена решения.** Время финализации артефакта (секунды-минуты).
- **Как измерить.** Время сборки, попадания в кэш classpath, ошибки разрешения.
- **Ответ за минуту.** «Зависимости разрешаются один раз на этапе сборки через зеркало, сканируются и кэшируются по хэшу; на запуске код без сети получает готовый classpath».

#### Квоты и планирование

- **Проблема.** Один пользователь запускает 500 задач — остальные ждут; пики в рабочие часы; длинные задачи блокируют короткие.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Одна очередь FIFO | просто | шумный пользователь забирает всё |
| Квоты на пользователя + справедливый выбор (меньше всего занятых слотов → первым) | честно | состояние планировщика |
| Отдельные классы (интерактивные короткие vs фоновые) | короткие не ждут длинных | настройка ёмкости |

- **Выбор и почему.** На приёме — квота одновременных запусков и CPU-секунд в сутки; превышение — 429. Планировщик выбирает следующую задачу у пользователя с наименьшим числом выполняющихся (при равенстве — более старую), учитывая его лимит параллельности. Синхронные (интерактивные) запуски — отдельный класс с резервом ёмкости. Автомасштабирование пула по глубине очереди.
- **Цена решения.** Планировщик с состоянием; честность против общей пропускной способности.
- **Как измерить.** Время в очереди по пользователям и классам, 429 по квотам.
- **Ответ за минуту.** «Квоты на приёме, справедливый выбор по числу выполняющихся у пользователя, интерактивный класс с резервом, автомасштабирование по очереди».

#### Логи и результаты в браузер

- **Проблема.** Логи должны идти живьём, переживать переподключение, не убить браузер 10 ГБ вывода и работать там, где потоки режутся прокси.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Опрос полного лога | просто | трафик растёт квадратично |
| Опрос с курсором (смещение) | работает везде | задержка опроса |
| SSE через прокси со смещениями и `Last-Event-ID` | живьём, возобновляемо | долгие соединения |
| WebSocket | двусторонний | не нужен: поток в одну сторону |

- **Выбор и почему.** Песочница пишет stdout/stderr кусками в хранилище логов с байтовыми смещениями (и в pub/sub для живых подписчиков). Прокси отдаёт SSE: `id` события = смещение, при переподключении — с `Last-Event-ID`; если поток невозможен — опрос с `offset`. Лимит 50 МБ на запуск: дальше — усечение с пометкой; в браузере — виртуализированный вывод и хранение только последних N МБ. Результат — отдельный объект по ссылке после завершения.
- **Цена решения.** Хранилище логов с TTL; долгие соединения на прокси.
- **Как измерить.** Задержка лога до браузера, переподключения, усечения.
- **Ответ за минуту.** «Логи кусками со смещениями, SSE с Last-Event-ID через прокси или опрос с offset; лимит на запуск и усечение; результат — отдельный объект».

```mermaid
stateDiagram-v2
  [*] --> queued
  queued --> starting: scheduler picks
  queued --> cancelled: cancel
  starting --> running
  starting --> cancelling: cancel
  running --> succeeded
  running --> failed
  running --> timed_out: limit reached
  running --> cancelling: cancel
  cancelling --> cancelled: sandbox stopped
```

### Если интервьюер уходит в бэкенд

Карточка и есть бэкенд; фронтенд-часть:

1. **Ноутбук:** совместное редактирование ячеек (w09-d1), ячейка хранит точку входа и аргументы.
2. **Вывод:** виртуализированная консоль, ANSI-цвета как текст, автопрокрутка только если пользователь внизу.
3. **Состояния:** кнопка «Отменить» с состоянием `cancelling`, переподключение потока при смене сети.

### Эксплуатация

**Метрики и логирование**

- Время в очереди, время старта, длительность, доли конечных состояний.
- Использование пула, холодные старты, отказы квот.
- Задержка логов, усечения, ошибки сборки зависимостей.

**Тестирование**

- Модульные тесты машины состояний, буфера логов, планировщика.
- Тесты на «злой» код: бесконечный цикл, форк-бомба, огромный вывод, попытки сети и чтения хоста.
- Нагрузочный тест пика запусков.

**Безопасность и приватность**

- Изоляция, отсутствие сети, сканирование зависимостей, раздельные пулы.
- Права на артефакты и запуски — по владельцу и ноутбуку; подписанные ссылки на результаты.

### Где попросят написать код

**1. Переходы состояния запуска**

```js
const NEXT = {
  queued: { start: 'starting', cancel: 'cancelled' },
  starting: { started: 'running', cancel: 'cancelling', fail: 'failed' },
  running: { succeed: 'succeeded', fail: 'failed', timeout: 'timed_out', cancel: 'cancelling' },
  cancelling: { stopped: 'cancelled', succeed: 'cancelled', fail: 'cancelled' },
};
const TERMINAL = new Set(['succeeded', 'failed', 'timed_out', 'cancelled']);

// Returns { state, changed }. Terminal states never change; an unknown event in a state is ignored.
export function transition(state, event) {
  if (TERMINAL.has(state)) return { state, changed: false };
  const next = NEXT[state]?.[event];
  return next ? { state: next, changed: true } : { state, changed: false };
}
```

**2. Буфер логов со смещениями и лимитом**

```js
// Append-only log addressed by offsets in characters. Keeps at most maxChars: older text is dropped,
// and readers that ask for a dropped offset get truncatedBefore.
export function createLogBuffer({ maxChars = 1_000_000 } = {}) {
  let text = '';
  let base = 0;                                   // offset of text[0]
  return {
    append(chunk) {
      text += chunk;
      if (text.length > maxChars) {
        const drop = text.length - maxChars;
        text = text.slice(drop);
        base += drop;
      }
      return base + text.length;                  // end offset after this chunk
    },
    readFrom(offset, limit = 65_536) {
      const start = Math.max(offset, base);
      const slice = text.slice(start - base, start - base + limit);
      return { text: slice, nextOffset: start + slice.length, truncatedBefore: offset < base ? base : null };
    },
    get end() { return base + text.length; },
  };
}
```

**3. Справедливый выбор следующего запуска**

```js
// queue: [{ id, owner, enqueuedAt, interactive }]; running: Map<owner, count>; limits: Map<owner, maxConcurrent>.
// Interactive jobs first; then the owner with the fewest running jobs; then the oldest. Skips owners at their limit.
export function pickNext(queue, running, limits, defaultLimit = 4) {
  let best = null;
  for (const job of queue) {
    const n = running.get(job.owner) ?? 0;
    if (n >= (limits.get(job.owner) ?? defaultLimit)) continue;
    const key = [job.interactive ? 0 : 1, n, job.enqueuedAt];
    if (!best || key[0] < best.key[0] || (key[0] === best.key[0] && (key[1] < best.key[1] || (key[1] === best.key[1] && key[2] < best.key[2])))) {
      best = { job, key };
    }
  }
  return best ? best.job.id : null;
}
```

### Follow-up вопросы

1. **Код пользователя в бесконечном цикле печатает 10 ГБ логов.**
   Ориентир: лимит времени и CPU, лимит логов с усечением, уничтожение ВМ.
2. **Клиент синхронного запроса отвалился через 10 секунд.**
   Ориентир: запуск продолжается асинхронно, клиент находит его по ключу идемпотентности или id.
3. **Отмена пришла одновременно с успешным завершением.**
   Ориентир: первый условный переход побеждает; `cancelling` + `succeed` → `cancelled` по правилу или `succeeded` — задокументировать.
4. **Как ускорить холодный старт JVM?**
   Ориентир: тёплый пул, снимки ВМ с прогретой JVM, CDS/AppCDS, кэш classpath.
5. **Пользователю нужна сеть для вызова своего API.**
   Ориентир: исходящий трафик через прокси с белым списком доменов, отдельный класс песочниц, аудит.
6. **Как поддержать Python?**
   Ориентир: те же ресурсы API, другой образ песочницы и сборка зависимостей (`requirements` через зеркало).
7. **Один пользователь запустил 500 задач.**
   Ориентир: квота параллельности, справедливый выбор, 429 при превышении суточного лимита.
8. **Как стримить результат, если он большой?**
   Ориентир: результат в объектное хранилище, в потоке — ссылка и превью.

### Частые ошибки

- Запуск кода в процессе сервиса или общем контейнере.
- Сеть для пользовательского кода по умолчанию.
- Разрешать Maven-зависимости на каждом запуске.
- Нет ключа идемпотентности на POST запуска.
- Опрос полного лога.
- Одна очередь FIFO без квот.
- Отмена без мягкого и жёсткого этапов.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| API | CRUD | ресурсы и схемы, sync/async, идемпотентность, курсоры, отмена | плюс версионирование и долгие операции по стандарту |
| Изоляция | контейнер | микро-ВМ без сети, лимиты, пулы по доверию | плюс модель угроз и детекторы |
| Зависимости | «толстый» JAR | этап сборки, зеркало, сканирование, кэш по хэшу | плюс загрузчики классов и shading |
| Планирование | FIFO | квоты, справедливость, интерактивный класс | плюс автомасштабирование и вытеснение |
| Логи | опрос | смещения, SSE с возобновлением, лимиты | плюс хранение и стоимость |

### Чек-лист самопроверки

- [ ] Эндпоинты со схемами и кодами ответов.
- [ ] Машина состояний и отмена.
- [ ] Изоляция с аргументами.
- [ ] Зависимости вне запуска.
- [ ] Квоты и справедливое планирование.
- [ ] Логи со смещениями и возобновлением.
- [ ] Оценки ёмкости.
- [ ] Ответы на «злой код».

### Источники

- [PracHub · Design executable notebook service APIs](https://prachub.com/interview-questions/design-executable-notebook-service-apis) — постановка пересказана своими словами.
- [Firecracker · Secure and fast microVMs](https://firecracker-microvm.github.io/)
- [gVisor · Application kernel for containers](https://gvisor.dev/docs/)
- [Google Cloud · API design guide: long-running operations](https://cloud.google.com/apis/design/design_patterns#long_running_operations)
