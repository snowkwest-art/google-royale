---
id: ex-25
slug: task-scheduler
title: Delayed and Recurring Task Scheduler
week: extra
tier: extra
level: L2
timer: 45
evidence: B
evidence_note: отчёт SWE в Google на PracHub о планировщике задач с зависимостями (технический скрининг, hard); числа — из смежного вопроса про отложенные и повторяющиеся задачи
theory: [sd-backend-2, sd-backend-3, sd-delivery, sd-backend-1]
related:
  algorithms: [W7 куча, W8 топологическая сортировка, W3 очередь]
sources:
  - title: PracHub · Design task scheduler with dependencies (Google)
    url: https://prachub.com/interview-questions/design-task-scheduler-with-dependencies
    used: требования (DAG, аренды, heartbeat, отставшие, мультиарендность) пересказаны своими словами
  - title: PracHub · Design a distributed task scheduler for delayed and recurring tasks
    url: https://prachub.com/interview-questions/design-a-distributed-task-scheduler-for-delayed-and-recurring-tasks
    used: числа и follow-up пересказаны своими словами; компания на странице не указана
---

# Delayed and Recurring Task Scheduler

## Задача

### Prompt

> Design a distributed scheduler that runs tasks at a given time: one-off delayed tasks, recurring tasks defined by cron expressions, and workflows of tasks with dependencies. Tasks call a webhook, push a message or run a job on a worker fleet. Accepted tasks must never be lost, must start within a fraction of a second of their scheduled time, and should run once even though machines crash and acknowledgements get lost. Tenants must not delay each other. Define the APIs and data model, how due tasks are found without scanning the database, how they are claimed and executed safely, and how recurring runs and dependencies work.

### Requirements given

- Submit delayed and cron tasks; DAGs of tasks; query status and history; cancel.
- Execute webhooks, messages or jobs on a heterogeneous worker fleet with leases and heartbeats.
- No loss of accepted tasks; start within ~200 ms of the scheduled time; 99.99 % for submission and dispatch.
- 10k+ submissions/s, bursts of 50k+ executions/s, billions of stored tasks.
- Retries with backoff, idempotency; at-least-once vs exactly-once; stuck and straggler handling.
- Multi-tenancy: quotas, fairness, isolation; observability.

### Out of scope

- Writing the workflow definition language itself.
- Running arbitrary user scripts safely (follow-up; see ex-18).

### Как это может звучать в Google

Постановка из отчёта кандидата (доверие B); детали — из смежной постановки; пересказаны своими словами.

- *Design a task scheduler with dependencies: DAG model, APIs, dispatch with leases, retries, heartbeats, stragglers, multi-tenancy and observability.* (PracHub, технический скрининг Google)
- *How does a recurring task create its next run, and what happens to runs missed during an outage?* (смежный вопрос)

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | точность времени, допустимы ли повторы, лимиты выполнения, хранение истории | требования |
| 5–10 | Оценки | отправки, срабатывания, хранение | расчёт |
| 10–17 | Архитектура | приём → хранилище задач → индекс по времени → шарды планировщика с таймерами → очередь → воркеры | схема |
| 17–22 | Модель данных и API | задача, запуск, DAG | таблицы и эндпоинты |
| 22–42 | Глубина | поиск созревших задач, захват и аренда, at-least-once, повторяющиеся задачи, DAG и мультиарендность | состояния запуска |
| 42–45 | Итог | метрики, follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Всем задачам нужно ≤ 200 мс? | архитектура таймеров | только классу «точных», остальным — секунды |
| Допустим повторный запуск? | семантика | да, задачи идемпотентны по ключу запуска |
| Сколько длится задача? | аренды и heartbeat | от секунд до часов |
| Политика повторов? | состояния | экспоненциально, до 5 попыток, затем DLQ |
| Сколько хранить историю? | хранение | 30 дней подробно |

### Требования и оценки

**Функциональные**

1. Создать задачу: время или cron (с часовым поясом), полезная нагрузка, политика повторов, ключ идемпотентности.
2. DAG: задачи с зависимостями; запуск, когда все зависимости успешны.
3. Состояние, история, отмена, пауза расписания.

**Нефункциональные**

1. Принятая задача не теряется; запуск ≤ 200 мс после срока для точного класса.
2. Нет двух одновременных запусков одной задачи; повторы безопасны благодаря идемпотентности.
3. Шумный тенант не задерживает остальных.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Отправки | 10 тыс./с ≈ 860 млн/день | запись шардирована по task_id |
| Срабатывания | до 50 тыс./с всплеском (например, ровно в :00) | очередь и пул воркеров с запасом; разнесение cron «ровно в 0 минут» |
| Хранилище | миллиарды задач × ~1 КБ | ТБ; горячие (ближайшие сроки) отдельно от архива |
| Логи | у повторяющейся задачи — миллионы записей | отдельное хранилище логов с TTL |

**Вне скоупа:** язык описания workflow, произвольные скрипты.

### Архитектура

```mermaid
flowchart LR
  API[Submit API: validate, idempotency, quotas] --> DB[(Task store: source of truth, sharded by taskId)]
  DB --> DUE[(Due index: time bucket -> task ids)]
  SCH[Scheduler shards: own time-bucket ranges by lease] -->|preload next minutes| DUE
  SCH -->|in-memory timers fire| Q[Dispatch queues per tenant and class]
  Q --> W[Workers: lease, heartbeat, ack]
  W --> TGT[Targets: webhooks, topics, jobs]
  W --> RUNS[(Runs: attempts, state, output refs)]
  RUNS --> DAG[DAG engine: on success release dependents]
  DAG --> Q
  RUNS --> REC[Recurring: compute next run]
  REC --> DB
  LOGS[(Execution logs, TTL)] --- W
```

| Часть | Ответственность |
|---|---|
| Submit API | проверка, ключи идемпотентности, квоты тенанта |
| Task store | надёжная запись задачи до ответа клиенту |
| Due index | задачи по корзинам времени (минута) — найти созревшие без сканирования всех задач |
| Scheduler shards | владеют диапазонами корзин по аренде, загружают ближайшие задачи в таймеры в памяти |
| Dispatch queues | очереди по тенанту и классу, честный выбор |
| Workers | захват с арендой, heartbeat, выполнение, подтверждение |
| DAG engine / recurring | запуск зависимых, вычисление следующего срабатывания |

### Модель данных

```
tasks      PK task_id -> tenant, type (once|cron|dag_node), schedule (run_at | cron + tz), payload, retry_policy,
                         idempotency_key, state (scheduled|paused|cancelled|done), next_run_at, version
due_index  PK (bucket_minute, shard) CK (run_at, task_id)                      -- written together with next_run_at
runs       PK (task_id, scheduled_at) -> attempt, state (queued|leased|running|succeeded|failed|dead),
                                         owner, lease_until, fence, started_at, ended_at, output_ref
dags       PK dag_id -> nodes, edges ; dag_runs PK (dag_id, run_id) -> node states
```

- Ключ запуска `(task_id, scheduled_at)` — естественный ключ идемпотентности для получателя.

### Интерфейсы

```
POST   /v1/tasks       Idempotency-Key  { runAt | cron: "0 9 * * 1-5", tz, payload, target, retry: { max, backoff } } → { taskId }
POST   /v1/dags        { nodes: [{ id, payload }], edges: [[from, to]], runAt? }                                  → { dagId }
GET    /v1/tasks/:id   → state, nextRunAt;  GET /v1/tasks/:id/runs?cursor → history
POST   /v1/tasks/:id:cancel | :pause | :resume
worker lease(n) → runs ; heartbeat(runId, fence) → extends lease ; complete(runId, fence, result) → 409 if fence is stale
```

### Глубина

#### Найти созревшие задачи без сканирования

- **Проблема.** Миллиарды задач, сотни тысяч созревают каждую минуту; `SELECT … WHERE run_at <= now()` по всей таблице не годится, а точность нужна 200 мс.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Периодический опрос основной таблицы | просто | дорого, неточно |
| Индекс по корзинам времени + шарды планировщика, загружающие ближайшие минуты в таймеры | точно и дёшево | надо догружать задачи, добавленные «на ближайшую минуту» |
| Отложенная очередь брокера (delay queue) | готово | ограничения по сроку и объёму, сложнее отмена |

- **Выбор и почему.** При создании задачи пишется строка в `due_index` по корзине минуты (и шарду). Шард планировщика владеет набором корзин по аренде; за 1–2 минуты до корзины загружает её задачи в таймеры в памяти (куча или колесо таймеров); задачи, созданные на ближайшую минуту, API отправляет владельцу корзины напрямую. Таймер сработал → запуск в очередь диспетчеризации. Отмена — пометка в задаче, проверяется при срабатывании.
- **Цена решения.** Логика «поздних» вставок в уже загруженную корзину; переназначение корзин при сбое шарда.
- **Как измерить.** Задержка срабатывания (факт − срок) p50/p99, объём корзин.
- **Ответ за минуту.** «Индекс по минутным корзинам, шарды владеют корзинами и заранее грузят их в таймеры в памяти; задачи на ближайшую минуту — прямо владельцу».

#### Захват и аренда

- **Проблема.** Два узла планировщика или два воркера не должны запустить одну задачу; воркер может умереть посреди выполнения или «замёрзнуть» и проснуться.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Распределённая блокировка | просто понять | замёрзший держатель продолжит писать |
| Условное обновление: `queued → leased` с `lease_until` и `fence + 1` | атомарно, отсекает устаревших | heartbeat |

- **Выбор и почему.** Воркер берёт запуск условным обновлением (статус и версия); аренда на 30 с, продлевается heartbeat. Истекла — запуск снова доступен, `fence` растёт; завершение от старого владельца с устаревшим `fence` отклоняется (409). Отставшие (stragglers): запуск дольше p99 своего типа — спекулятивный второй запуск на другом воркере, побеждает первый завершившийся (результат по ключу идемпотентности).
- **Цена решения.** Heartbeat-трафик; возможны два выполнения одного запуска — отсюда идемпотентность.
- **Как измерить.** Истёкшие аренды, отклонённые устаревшие завершения, спекулятивные запуски.
- **Ответ за минуту.** «Захват условным обновлением с арендой и fence, heartbeat продлевает, устаревший владелец отсечён, отставшим — спекулятивный дубль».

#### At-least-once, повторы и идемпотентность

- **Проблема.** Ack потерялся — задача выполнится второй раз; вебхук получателя мог уже списать деньги.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| At-most-once | без дублей | теряем запуски — нарушает требования |
| At-least-once + ключ идемпотентности для получателя | ничего не теряется, дубли гасит получатель | получатель должен поддерживать ключ |
| «Exactly-once» | — | невозможно сквозь внешний вызов (ex-07) |

- **Выбор и почему.** At-least-once: запуск подтверждается после результата; вебхук получает заголовок `Idempotency-Key: taskId:scheduledAt`. Ошибки: повторяемые — повтор с экспоненциальной паузой и джиттером; исчерпали — `dead` и DLQ с причиной; неповторяемые (4xx) — сразу `failed`. Ручной повтор из DLQ — с тем же ключом.
- **Цена решения.** Требование к получателям.
- **Как измерить.** Повторы, DLQ, доля дублей у получателей (по их отчётам).
- **Ответ за минуту.** «At-least-once с ключом taskId:scheduledAt для получателя, повторы с джиттером, DLQ; exactly-once не обещаю».

#### Повторяющиеся задачи и пропущенные запуски

- **Проблема.** Cron «каждый будний день в 9:00 по Варшаве» — следующий запуск после перехода на летнее время; после часового простоя — что делать с пропущенными запусками «каждую минуту»?
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Материализовать все будущие запуски | просто искать | бесконечные ряды |
| Хранить только следующий запуск, вычислять следующий при срабатывании | компактно | вычисление в момент срабатывания |
| Политика пропусков: пропустить / один раз / догнать все | под задачу | выбор пользователя |

- **Выбор и почему.** В задаче хранится `next_run_at`; при срабатывании в той же транзакции создаётся запуск и вычисляется следующий (по cron в часовом поясе задачи, как ex-13). После простоя: `skip` — только следующий будущий; `run_once` — один запуск «за всё пропущенное»; `catch_up` — все пропущенные с лимитом (не 60 запусков за раз). Пользователю разнести «ровно в :00» — небольшой случайный сдвиг в пределах допустимого.
- **Цена решения.** Политика — часть API; дубли при сбое между созданием запуска и следующего — устраняются ключом `(task_id, scheduled_at)`.
- **Как измерить.** Пропущенные запуски по политике, всплески в :00.
- **Ответ за минуту.** «Храню только следующий запуск и вычисляю следующий в той же транзакции; после простоя — политика skip/run_once/catch_up с лимитом».

#### DAG, справедливость и мультиарендность

- **Проблема.** Workflow из 50 задач с зависимостями; один тенант ставит 1 млн задач на 9:00 и забивает воркеры.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Одна очередь | просто | шумный тенант блокирует всех |
| Очереди по тенантам с честным выбором и квотами, отдельные пулы для тяжёлых | изоляция | сложнее |

- **Выбор и почему.** DAG: при успехе узла движок уменьшает счётчик незавершённых зависимостей у потомков; ноль — потомок в очередь; провал узла — потомки помечаются `skipped` (или по политике). Очереди по тенантам, выбор взвешенно-честный; квоты на одновременные запуски и скорость; при перегрузке — backpressure на приём (429). Долгие и короткие задачи — разные пулы.
- **Цена решения.** Состояние честного выбора.
- **Как измерить.** Задержка срабатывания по тенантам, 429 по квотам.
- **Ответ за минуту.** «DAG — счётчики незавершённых зависимостей, ноль → в очередь; очереди по тенантам с честным выбором и квотами, пулы по длительности».

```mermaid
stateDiagram-v2
  [*] --> queued: timer fired (run key taskId + scheduledAt)
  queued --> leased: conditional claim, fence + 1
  leased --> running: worker started, heartbeats extend lease
  running --> succeeded: complete with current fence
  running --> queued: lease expired (retry, fence + 1)
  running --> failed: non-retryable error
  queued --> dead: attempts exhausted (DLQ)
  succeeded --> [*]
```

### Если интервьюер уходит в бэкенд

Карточка и есть бэкенд; фронтенд-часть:

1. **Консоль:** список задач с фильтрами (w13-d2), граф DAG с состоянием узлов, логи запуска потоком (ex-18).
2. **Редактор cron:** человекочитаемое описание и предпросмотр следующих 5 запусков в часовом поясе пользователя.

### Эксплуатация

**Метрики и логирование**

- Задержка срабатывания p50/p99 по классам и тенантам.
- Истёкшие аренды, повторы, DLQ, спекулятивные запуски.
- Глубина очередей, 429 по квотам, размер корзин.

**Тестирование**

- Модульные тесты cron (включая DST и високосные годы), захвата, политик пропусков.
- Хаос: убить шард планировщика и воркеры; потеря ack.
- Нагрузочный тест «ровно в 9:00».

**Безопасность и приватность**

- Вебхуки подписаны (HMAC), исходящие запросы — через прокси с ограничениями.
- Полезная нагрузка задач шифруется, доступ по тенанту.

### Где попросят написать код

**1. Следующий запуск по упрощённому cron (UTC)**

```js
// 'minute hour day-of-month month day-of-week' with '*', lists, ranges and steps. UTC only in this sketch.
// As in classic cron: when both day fields are restricted, a day matches if either matches.
function parseField(f, min, max) {
  const set = new Set();
  for (const part of f.split(',')) {
    const [range, stepText] = part.split('/');
    const step = stepText ? Number(stepText) : 1;
    let lo;
    let hi;
    if (range === '*') { lo = min; hi = max; }
    else if (range.includes('-')) [lo, hi] = range.split('-').map(Number);
    else { lo = Number(range); hi = stepText ? max : lo; }
    if (!(lo >= min && hi <= max && lo <= hi && step > 0)) throw new Error(`bad field ${f}`);
    for (let v = lo; v <= hi; v += step) set.add(v);
  }
  return set;
}

export function nextCronRun(spec, afterMs) {
  const [mi, ho, dm, mo, dw] = spec.trim().split(/\s+/);
  const minutes = parseField(mi, 0, 59);
  const hours = parseField(ho, 0, 23);
  const days = parseField(dm, 1, 31);
  const months = parseField(mo, 1, 12);
  const weekdays = parseField(dw.replace(/7/g, '0'), 0, 6);
  const dayOk = (d) => {
    const byDate = days.has(d.getUTCDate());
    const byWeekday = weekdays.has(d.getUTCDay());
    if (dm === '*' && dw === '*') return true;
    if (dm === '*') return byWeekday;
    if (dw === '*') return byDate;
    return byDate || byWeekday;
  };
  const d = new Date(Math.floor(afterMs / 60_000) * 60_000 + 60_000);   // strictly after
  for (let guard = 0; guard < 100_000; guard++) {
    if (!months.has(d.getUTCMonth() + 1)) { d.setUTCMonth(d.getUTCMonth() + 1, 1); d.setUTCHours(0, 0, 0, 0); continue; }
    if (!dayOk(d)) { d.setUTCDate(d.getUTCDate() + 1); d.setUTCHours(0, 0, 0, 0); continue; }
    if (!hours.has(d.getUTCHours())) { d.setUTCHours(d.getUTCHours() + 1, 0, 0, 0); continue; }
    if (!minutes.has(d.getUTCMinutes())) { d.setUTCMinutes(d.getUTCMinutes() + 1, 0, 0); continue; }
    return d.getTime();
  }
  return null;                                                           // e.g. '0 0 31 2 *' never fires
}
```

**2. Захват запуска с арендой и fence**

```js
// run: { state, leaseUntil, owner, fence, attempt }. Simulates the conditional update in the store.
export function tryClaim(run, { now, worker, leaseMs = 30_000, maxAttempts = 5 }) {
  const free = run.state === 'queued' || (run.state === 'leased' && run.leaseUntil <= now);
  if (!free) return null;
  if (run.attempt >= maxAttempts) return { ...run, state: 'dead', owner: null };
  return { ...run, state: 'leased', owner: worker, leaseUntil: now + leaseMs, fence: run.fence + 1, attempt: run.attempt + 1 };
}

export function heartbeat(run, { now, worker, fence, leaseMs = 30_000 }) {
  if (run.state !== 'leased' || run.owner !== worker || run.fence !== fence || run.leaseUntil <= now) return null;
  return { ...run, leaseUntil: now + leaseMs };
}

export function complete(run, { worker, fence, ok }) {
  if (run.state !== 'leased' || run.owner !== worker || run.fence !== fence) return { run, accepted: false };   // stale owner
  return { run: { ...run, state: ok ? 'succeeded' : 'queued', owner: null }, accepted: true };
}
```

**3. Пропущенные запуски после простоя**

```js
// Fixed-interval schedule. lastScheduled: the last run that was created; returns the scheduled times to create now.
export function missedRuns(lastScheduled, now, intervalMs, policy = 'skip', { maxCatchUp = 10 } = {}) {
  const missed = [];
  for (let t = lastScheduled + intervalMs; t <= now; t += intervalMs) missed.push(t);
  if (!missed.length) return [];
  if (policy === 'skip') return [];                     // the next future run is scheduled normally
  if (policy === 'run_once') return [missed[missed.length - 1]];
  return missed.slice(-maxCatchUp);                     // catch_up, capped to the most recent ones
}
```

### Follow-up вопросы

1. **Как повторяющаяся задача создаёт следующий запуск и что с пропущенными?**
   Ориентир: следующий вычисляется в транзакции срабатывания; политика skip/run_once/catch_up.
2. **Узел in-memory хранилища переключился и потерял последние записи.**
   Ориентир: источник правды — надёжное хранилище задач; таймеры перестраиваются из индекса; дубли гасит ключ запуска.
3. **Повторы с паузой и DLQ.**
   Ориентир: экспоненциально с джиттером, классы ошибок, DLQ с причиной и ручным повтором.
4. **Exactly-once возможно?**
   Ориентир: нет сквозь внешний вызов; at-least-once + идемпотентность у получателя.
5. **Миллион задач на 9:00:00.**
   Ориентир: очередь поглощает всплеск, честный выбор по тенантам, рекомендация сдвига, автомасштабирование.
6. **Задача зависла на час.**
   Ориентир: heartbeat — жива; лимит времени выполнения; отставшие — спекулятивный дубль.
7. **Пользовательские скрипты.**
   Ориентир: песочницы (ex-18), лимиты, без сети по умолчанию.

### Частые ошибки

- Опрос всей таблицы задач.
- Блокировки без fencing.
- Обещать exactly-once.
- Материализовать все будущие запуски cron.
- Нет политики пропущенных запусков.
- Одна очередь для всех тенантов.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Поиск сроков | опрос | корзины времени, шарды с таймерами | плюс поздние вставки и переназначение корзин |
| Выполнение | очередь | аренды, heartbeat, fence, ключ запуска, DLQ | плюс отставшие и спекулятивные запуски |
| Повторяющиеся | cron-демон | следующий запуск в транзакции, политики пропусков, часовые пояса | плюс разнесение всплесков |
| Мультиарендность | — | очереди по тенантам, квоты, backpressure | плюс пулы по классам и SLO по тенантам |

### Чек-лист самопроверки

- [ ] Оценки и всплески.
- [ ] Поиск созревших задач.
- [ ] Захват, аренда, fence.
- [ ] At-least-once и идемпотентность.
- [ ] Cron, часовые пояса, пропуски.
- [ ] DAG.
- [ ] Честность между тенантами.
- [ ] Метрики.

### Источники

- [PracHub · Design task scheduler with dependencies](https://prachub.com/interview-questions/design-task-scheduler-with-dependencies) — требования пересказаны своими словами.
- [PracHub · Design a distributed task scheduler for delayed and recurring tasks](https://prachub.com/interview-questions/design-a-distributed-task-scheduler-for-delayed-and-recurring-tasks)
- [Varghese & Lauck · Hashed and Hierarchical Timing Wheels](http://www.cs.columbia.edu/~nahum/w6998/papers/sosp87-timing-wheels.pdf)
