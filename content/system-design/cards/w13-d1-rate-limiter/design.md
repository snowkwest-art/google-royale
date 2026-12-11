---
id: w13-d1
slug: rate-limiter
title: Rate Limiter (general system design)
week: W13
tier: mandatory
level: L2
timer: 45
evidence: A
evidence_note: раунд rate limiter в отчёте Google L5 Frontend (LeetCode Discuss, апрель 2026) и отчёт SWE в Google на PracHub (онсайт, hard)
theory: [sd-backend-3, sd-backend-1, sd-request-control, sd-backend-2]
related:
  algorithms: [W3 очередь, W5 скользящее окно, W1 хэш-таблица]
sources:
  - title: LeetCode Discuss · Google L5 Frontend interview experience (April 2026)
    url: https://leetcode.com/discuss/post/7858030/google-l5-frontend-interview-experience-53w4r/
    used: подтверждение, что фронтендеру дают раунд rate limiter
  - title: PracHub · Design a Distributed Rate Limiter
    url: https://prachub.com/interview-questions/design-a-distributed-rate-limiter
    used: требования и темы пересказаны своими словами
---

# Rate Limiter (general system design)

## Задача

### Prompt

> Design a rate limiter that an API gateway and backend services use to cap how often clients can call an API. A limit is configured as requests per second with an optional burst allowance, per client, per API key or per endpoint. Start with a single machine: pick and compare at least two algorithms, describe the data structures and the exact behaviour during bursts, with time and space complexity. Then make it work across many gateway instances: where the counters live, how updates stay correct under concurrency, and what happens when parts of the system fail or clocks disagree. Define the API developers use and what you would monitor.

### Requirements given

- Limits as QPS with burst; keys by client, API key, endpoint.
- Two algorithms compared (for example token bucket and sliding window) with exact burst behaviour and complexity.
- Single-instance and distributed designs; centralized store vs sharded or local counters.
- Correct under concurrency; tolerant to clock skew; atomic; idempotent for retries.
- Fault tolerance (node loss, partial updates); fairness across instances.
- Developer API (`allow`, `acquire`), example configuration, monitoring and alerting.

### Out of scope

- DDoS protection at the network layer.
- Billing based on usage (follow-up).

### Как это может звучать в Google

Обе постановки — из отчётов кандидатов (доверие A для фронтенд-цикла); пересказаны своими словами.

- *Design a rate limiter.* (раунд в цикле Google L5 Frontend, LeetCode Discuss)
- *Design a distributed rate limiter: token bucket vs sliding window, a centralized store vs sharded counters, APIs and monitoring.* (PracHub, онсайт)

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист. Код двух алгоритмов напиши заранее — его часто просят.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | где стоит лимитер, ключи, точность vs задержка, что делать при отказе | требования и числа |
| 5–15 | Один инстанс | token bucket и скользящее окно: структура, всплеск, сложность; код одного | код и таблица сравнения |
| 15–22 | Архитектура | лимитер в шлюзе, хранилище счётчиков, конфигурация, метрики | схема |
| 22–40 | Глубина | атомарность, распределённая координация, отказы и часы, API и конфигурация | атомарный скрипт |
| 40–45 | Итог | мониторинг, follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Где стоит лимитер: шлюз, сервис, клиент? | архитектура | API-шлюз, плюс библиотека для сервисов |
| По каким ключам? | модель данных | API-ключ, пользователь, IP, эндпоинт; комбинации |
| Насколько точно? | центральное хранилище или локальные счётчики | допустима погрешность ~10 % ради задержки |
| Масштаб? | хранилище | 1 млн RPS суммарно, 100 инстансов шлюза, 10 млн ключей |
| Что при отказе хранилища? | fail-open или fail-closed | для обычных API — пропускать с локальным лимитом |
| Стоимость запросов разная? | вес | да, у тяжёлых эндпоинтов стоимость > 1 |

### Требования и оценки

**Функциональные**

1. `allow(key, cost)` → решение, остаток, когда повторить.
2. `acquire(key, cost, timeout)` — подождать токен (для внутренних клиентов и фоновых задач).
3. Конфигурация по ключам и эндпоинтам с иерархией (глобально → тенант → ключ → эндпоинт), горячее обновление.
4. Ответ `429` с `Retry-After` и заголовками остатка.

**Нефункциональные**

1. Добавляет ≤ 1–2 мс к запросу p99.
2. Не пропускает заметно больше лимита (погрешность ≤ 10 %) и не режет честных клиентов.
3. Переживает падение узла хранилища; поведение при отказе определено.
4. Устойчив к расхождению часов инстансов.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Поток | 1 млн RPS через 100 инстансов | 10 тыс. RPS на инстанс |
| Ключи | 10 млн активных × ~50 Б состояния | ~500 МБ — помещается в кластер in-memory хранилища |
| Центральное хранилище | 1 млн операций/с | шардирование по ключу, ~10 шардов по 100 тыс. оп/с |
| Сетевой вызов | ~0,5 мс в зоне | центральная проверка укладывается в бюджет, но добавляет зависимость |
| Скользящий журнал | лимит 1000/мин × 8 Б на метку | 8 КБ на ключ × 10 млн = 80 ГБ — дорого; нужен счётчик, а не журнал |

**Вне скоупа:** защита от DDoS на сетевом уровне, биллинг.

### Архитектура

```mermaid
flowchart LR
  CL[Clients] --> GW[API gateway instances]
  GW --> LIM[Limiter library: local cache of decisions + config]
  LIM -->|atomic check-and-update script| STORE[(Counter store: in-memory, sharded by key, replicated)]
  LIM -->|fallback when store is down| LOCAL[Local token buckets: limit / N instances]
  CFG[Config service: limits by tenant, key, endpoint] -->|push updates| LIM
  LIM --> MET[Metrics: allowed, throttled, store latency, fallbacks]
  GW -->|allowed| SVC[Backend services]
  GW -->|429 + Retry-After| CL
```

| Часть | Ответственность |
|---|---|
| Limiter library | выбирает правило по запросу, вызывает хранилище, кэширует конфиг, решает при отказе |
| Counter store | состояние ведёр/окон по ключам; атомарные скрипты; шардирование по ключу |
| Config service | правила, иерархия, горячее обновление, режим «только наблюдать» |
| Local fallback | локальные ведра с долей лимита, если хранилище недоступно |
| Metrics | разрешено/отклонено по правилам, задержка хранилища, срабатывания запасного режима |

### Модель данных

```ts
type Rule = {
  id: string;
  match: { tenant?: string; apiKey?: string; endpoint?: string; ip?: boolean };
  algorithm: 'token_bucket' | 'sliding_window';
  ratePerSec: number;            // sustained rate
  burst: number;                 // bucket capacity (token bucket) or window limit
  cost?: Record<string, number>; // endpoint -> cost
  mode: 'enforce' | 'dry_run';
  failure: 'open_local' | 'closed';
};

// counter store, one entry per key, TTL = time to refill completely
// token bucket:    key -> { tokens: number, ts: number }          (2 numbers)
// sliding window:  key -> { start: number, cur: number, prev: number }
// idempotency:     reqId -> decision, TTL = a few seconds
```

### Интерфейсы

```ts
interface RateLimiter {
  allow(key: string, opts?: { cost?: number; requestId?: string }): Promise<{ allowed: boolean; remaining: number; retryAfterMs: number; rule: string }>;
  acquire(key: string, opts?: { cost?: number; timeoutMs?: number }): Promise<void>;   // waits up to timeout, then throws
}

// HTTP contract
429 Too Many Requests
Retry-After: 2
RateLimit-Limit: 100        RateLimit-Remaining: 0        RateLimit-Reset: 2
```

```yaml
# example configuration
- id: free-tier-search
  match: { tenantPlan: free, endpoint: "GET /search" }
  algorithm: token_bucket
  ratePerSec: 5
  burst: 20
  failure: open_local
- id: login-per-ip
  match: { endpoint: "POST /login", ip: true }
  algorithm: sliding_window
  ratePerSec: 0.1            # 6 per minute
  burst: 6
  failure: closed
```

### Глубина

#### Алгоритмы: token bucket против скользящего окна

- **Проблема.** Нужно ограничить среднюю скорость и явно описать, сколько запросов пройдёт всплеском и как ведёт себя граница окна.
- **Варианты**

| Алгоритм | Время | Память на ключ | Всплеск | Минусы |
|---|---|---|---|---|
| Фиксированное окно | O(1) | 1 счётчик | до 2N на стыке двух окон | неточно на границе |
| Скользящий журнал меток | O(log N) или амортизированно O(1) с очередью | O(N) меток | ровно N за любые T | память |
| Скользящее окно на двух счётчиках | O(1) | 3 числа | ≈ N за любые T (оценка: прошлое окно × доля + текущее) | приближение при неравномерном прошлом окне |
| Token bucket | O(1) | 2 числа | до `burst` сразу, дальше `rate` в секунду | два параметра для объяснения |

- **Выбор и почему.** Token bucket по умолчанию: ведро ёмкости `burst` пополняется со скоростью `rate` лениво — при каждом обращении добавляем `(now − ts) × rate`, обрезаем до `burst`. Точное поведение: после простоя проходят `burst` запросов подряд, дальше — по одному каждые `1/rate` секунд; `retryAfter = (cost − tokens) / rate`. Скользящее окно на счётчиках — для правил «не больше N за минуту» (логины), где всплеск должен быть ограничен ровно N. Журнал — только при маленьких N и требовании точности.
- **Цена решения.** Token bucket требует объяснить `burst` пользователям лимитов; окно на счётчиках слегка неточно.
- **Как измерить.** Тест: после простоя ровно `burst` разрешений, затем темп `rate`; для окна — не больше N за любой интервал T на синтетических трассах (с допуском).
- **Ответ за минуту.** «Token bucket: две переменные, ленивое пополнение, всплеск ровно burst, затем rate; окно на двух счётчиках — для “N за минуту”; журнал — только при малых N».

#### Конкурентность и атомарность

- **Проблема.** Два запроса одновременно читают «осталось 1 токен» и оба проходят. На сервере потоки, в кластере — инстансы.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Прочитать, решить, записать отдельными вызовами | просто | гонка «проверка-потом-действие» |
| Блокировка на ключ | корректно | задержка, блокировки при сбоях |
| Атомарная операция в хранилище (скрипт или CAS с повтором) | корректно, один сетевой вызов | логика в хранилище |

- **Выбор и почему.** Внутри процесса — однопоточный цикл событий (JS) или CAS по ячейке ключа; в распределённом варианте — серверный скрипт в хранилище, который атомарно читает состояние, пополняет, решает и записывает с TTL:

```text
script take(key, cost, rate, burst, nowMs):
  state = GET key or { tokens: burst, ts: nowMs }
  if nowMs > state.ts: state.tokens = min(burst, state.tokens + (nowMs - state.ts) / 1000 * rate); state.ts = nowMs
  allowed = state.tokens >= cost
  if allowed: state.tokens -= cost
  SET key state with TTL = ceil(burst / rate) seconds
  return allowed, floor(state.tokens), allowed ? 0 : ceil((cost - state.tokens) / rate * 1000)
```

- **Цена решения.** Логика в двух местах (библиотека и скрипт) — держать в одном репозитории и тестировать вместе.
- **Как измерить.** Нагрузочный тест с конкурентными запросами одного ключа: число разрешений не превышает расчётного.
- **Ответ за минуту.** «Чтение, пополнение, решение и запись — одной атомарной операцией: скрипт в хранилище или CAS; никаких раздельных get и set».

#### Распределённая координация

- **Проблема.** 100 инстансов шлюза; лимит 100 RPS на ключ должен соблюдаться суммарно, а каждая проверка не должна стоить заметной задержки.
- **Варианты**

| Вариант | Точность | Задержка | Отказоустойчивость |
|---|---|---|---|
| Центральное хранилище, шардированное по ключу | высокая | +1 сетевой вызов | зависимость от хранилища |
| Локальные лимиты = лимит / N инстансов | низкая при неравномерной балансировке | ноль | высокая |
| Локальные ведра + периодическая синхронизация (каждые 100 мс отправлять расход, получать долю) | средняя | ноль на запросе | высокая |
| Липкая маршрутизация ключа на один инстанс | высокая | ноль | ребалансировка при сбоях |

- **Выбор и почему.** По умолчанию — центральное хранилище, шардированное по ключу (консистентное хэширование, реплики), атомарный скрипт; горячие ключи (один клиент на 50 тыс. RPS) — гибрид: локальные ведра с квотой, выдаваемой хранилищем порциями («аренда» 100 токенов), чтобы не бить в один шард. Справедливость между инстансами — за счёт того, что состояние общее; при гибриде — порции маленькие и короткоживущие.
- **Цена решения.** Зависимость от хранилища; погрешность гибрида ≈ размер порции × число инстансов.
- **Как измерить.** Задержка вызова хранилища p99, доля запросов через порции, превышение лимита на трассах.
- **Ответ за минуту.** «Центральное шардированное хранилище с атомарным скриптом; горячие ключи — порции токенов в локальные ведра; погрешность ограничена размером порции».

#### Отказы, часы и повторы

- **Проблема.** Узел хранилища упал; часы инстансов расходятся на сотни миллисекунд; запрос повторили после таймаута — токен списали дважды.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Fail-closed (при отказе — 429 всем) | безопасно для защищаемого ресурса | падение лимитера = падение API |
| Fail-open (пропускать всех) | доступность | без защиты |
| Fail-open с локальными ведрами (лимит / N) | доступность и грубая защита | неточность во время сбоя |
| Время инстанса | просто | расхождение часов меняет пополнение |
| Время хранилища (в скрипте) или монотонные часы в процессе | одна шкала времени | вызов времени в хранилище |

- **Выбор и почему.** Режим отказа — в правиле: обычные API — fail-open с локальными ведрами и алертом; критичные (логин, платежи) — fail-closed. Время берём из хранилища внутри скрипта (одна шкала на шард); в процессе — монотонные часы; «время назад» не пополняет. Реплики хранилища асинхронны: при переключении на реплику часть расхода теряется — допустимо (кратковременно мягче). Повторы: `requestId` → решение кэшируется на несколько секунд, повтор получает тот же ответ без нового списания. Частичные обновления (несколько правил на запрос) — проверяем все правила одним скриптом, списываем только если все разрешили.
- **Цена решения.** Явно задокументированная погрешность во время сбоев.
- **Как измерить.** Доля решений в запасном режиме, ошибки хранилища, расхождение часов (метрика сдвига инстансов).
- **Ответ за минуту.** «Режим отказа задаётся правилом: обычные API — пропускать с локальными ведрами, критичные — закрывать; время — из хранилища; повтор по requestId не списывает дважды; несколько правил — одним скриптом».

#### API, конфигурация и наблюдаемость

- **Проблема.** Сотни правил у разных команд; ошибка в правиле может отрезать крупного клиента; нужно понимать, кого и почему режем.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Лимиты в коде сервисов | просто | разнобой, не поменять без деплоя |
| Центральная конфигурация с иерархией, горячим обновлением и dry-run | единообразно и безопасно | сервис конфигурации |

- **Выбор и почему.** Правила в сервисе конфигурации с иерархией и наиболее специфичным совпадением; изменения раскатываются push-ом, библиотека держит последнюю версию в памяти (работает без сервиса конфигурации). Новое правило сначала в `dry_run`: считаем, сколько бы отрезали. Клиентам — `429` с `Retry-After` и `RateLimit-*`; клиентские SDK и фронтенд делают повтор с джиттером после `Retry-After`. Метрики по правилу и ключу (топ-N отрезанных), алерты: всплеск 429 у крупного тенанта, рост задержки хранилища, запасной режим.
- **Цена решения.** Ещё один сервис и процесс выкатки правил.
- **Как измерить.** Доля 429 по правилам, ложные срабатывания (жалобы), время применения изменения правила.
- **Ответ за минуту.** «Правила централизованы с иерархией, горячим обновлением и dry-run; клиентам 429 с Retry-After; метрики и алерты по правилам и топ-ключам».

```mermaid
sequenceDiagram
  participant C as Client
  participant G as Gateway (limiter lib)
  participant S as Counter store shard
  participant B as Backend
  C->>G: GET /search (apiKey k1, requestId r1)
  G->>S: script take(k1:search, cost 1, rate 5, burst 20)
  S->>S: refill by store time, decide, write with TTL (atomic)
  S-->>G: allowed, remaining 0
  G->>B: forward
  C->>G: GET /search again
  G->>S: take(...)
  S-->>G: denied, retryAfter 200 ms
  G-->>C: 429, Retry-After: 1
  Note over G,S: store unreachable -> local bucket with limit / N and an alert
```

### Если интервьюер уходит в бэкенд

Карточка и есть бэкенд; фронтенд-сторона, о которой могут спросить:

1. **Клиент на 429:** повтор после `Retry-After` с джиттером, не повторять немедленно; показать понятное сообщение.
2. **Клиентское ограничение:** debounce/throttle ввода (w04-d1), лимит параллельных запросов, отмена устаревших — снижает нагрузку до лимитера.
3. **Квоты в интерфейсе:** показать остаток (`RateLimit-Remaining`) там, где пользователь платит за использование.

### Эксплуатация

**Метрики и логирование**

- Разрешено/отклонено по правилу, тенанту, эндпоинту; топ отрезанных ключей.
- Задержка вызова хранилища p50/p99, ошибки, доля запасного режима.
- Срабатывания dry-run для новых правил.

**Тестирование**

- Модульные тесты алгоритмов с подставными часами (точный всплеск, retryAfter).
- Конкурентные нагрузочные тесты одного ключа против хранилища.
- Хаос: отказ шарда, переключение реплики, расхождение часов.

**Безопасность и приватность**

- Ключи по IP — с учётом прокси (доверенные заголовки только от своих балансировщиков).
- Изменение правил — с аудитом и ревью.

### Где попросят написать код

**1. Token bucket с ленивым пополнением**

```js
// burst = bucket capacity, ratePerSec = refill speed. Starts full.
// Time going backwards (clock adjustments) never adds tokens.
export function createTokenBucket({ ratePerSec, burst, now = () => performance.now() }) {
  let tokens = burst;
  let last = now();
  const EPS = 1e-9;
  function refill() {
    const t = now();
    if (t > last) {
      tokens = Math.min(burst, tokens + ((t - last) / 1000) * ratePerSec);
      last = t;
    }
  }
  return {
    tryTake(cost = 1) {
      refill();
      if (cost > burst) return { allowed: false, remaining: Math.floor(tokens + EPS), retryAfterMs: Infinity };
      if (tokens + EPS >= cost) {
        tokens = Math.max(0, tokens - cost);
        return { allowed: true, remaining: Math.floor(tokens + EPS), retryAfterMs: 0 };
      }
      return { allowed: false, remaining: Math.floor(tokens + EPS), retryAfterMs: Math.ceil(((cost - tokens) / ratePerSec) * 1000) };
    },
  };
}
```

**2. Скользящее окно на двух счётчиках**

```js
// At most ~limit per any windowMs: estimate = previous window * share still inside + current window.
export function createSlidingWindow({ limit, windowMs, now = Date.now }) {
  let windowStart = Math.floor(now() / windowMs) * windowMs;
  let current = 0;
  let previous = 0;
  return {
    allow(cost = 1) {
      const t = now();
      const start = Math.floor(t / windowMs) * windowMs;
      if (start !== windowStart) {
        previous = start - windowStart === windowMs ? current : 0;   // a longer gap carries nothing over
        current = 0;
        windowStart = start;
      }
      const weight = 1 - (t - start) / windowMs;
      if (previous * weight + current + cost > limit) return false;
      current += cost;
      return true;
    },
  };
}
```

### Follow-up вопросы

1. **Как ведёт себя token bucket после часа простоя и что увидит клиент?**
   Ориентир: сразу `burst` запросов, потом темп `rate`; `retryAfter = (cost − tokens) / rate`.
2. **Почему фиксированное окно пропускает 2N?**
   Ориентир: N в конце окна и N в начале следующего — за полсекунды.
3. **Хранилище счётчиков недоступно. Что делаем?**
   Ориентир: режим из правила: пропускать с локальными ведрами или закрывать; алерт.
4. **Один клиент шлёт 50 тыс. RPS — шард с его ключом перегружен.**
   Ориентир: порции токенов в локальные ведра, отдельный шард, ранний отказ на краю.
5. **Как не списать токен дважды при повторе запроса?**
   Ориентир: `requestId` → кэш решения на несколько секунд.
6. **Часы инстансов расходятся на 300 мс.**
   Ориентир: время из хранилища в скрипте, монотонные часы локально.
7. **Запрос попадает под три правила сразу.**
   Ориентир: проверка всех в одном атомарном скрипте, списание только если все разрешили.
8. **Как сделать лимит на «стоимость» (токены LLM) вместо числа запросов?**
   Ориентир: `cost` = оценка до запроса, донастройка после ответа (довзыскать или вернуть токены).
9. **Как фронтенду правильно реагировать на 429?**
   Ориентир: `Retry-After` + джиттер, без мгновенных повторов, сообщение пользователю.

### Частые ошибки

- Не описать точное поведение всплеска.
- Скользящий журнал при больших N без расчёта памяти.
- Раздельные чтение и запись счётчика.
- Время инстансов в распределённом варианте.
- Не определить поведение при отказе хранилища.
- Повторы списывают дважды.
- Нет dry-run и метрик по правилам.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Алгоритмы | один, без деталей | два с точным всплеском, сложностью и кодом | плюс выбор по типу правил и стоимость |
| Распределённость | «Redis» | атомарный скрипт, шардирование, горячие ключи | плюс порции токенов и оценка погрешности |
| Отказы | не обсуждает | fail-open/closed по правилу, время хранилища, идемпотентность | плюс мультирегион и согласованность квот |
| Эксплуатация | логи | конфигурация с dry-run, метрики, алерты, 429-контракт | плюс self-service для команд и аудит |

### Чек-лист самопроверки

- [ ] Два алгоритма: структура, точный всплеск, сложность, код.
- [ ] Атомарная операция без гонки.
- [ ] Центральное хранилище против локальных счётчиков, горячие ключи.
- [ ] Режим отказа, часы, повторы.
- [ ] API и конфигурация с иерархией.
- [ ] 429 и Retry-After.
- [ ] Метрики и алерты.
- [ ] Числа.

### Источники

- [LeetCode Discuss · Google L5 Frontend interview experience](https://leetcode.com/discuss/post/7858030/google-l5-frontend-interview-experience-53w4r/)
- [PracHub · Design a Distributed Rate Limiter](https://prachub.com/interview-questions/design-a-distributed-rate-limiter) — требования пересказаны своими словами.
- [Google Cloud · Rate-limiting strategies and techniques](https://cloud.google.com/architecture/rate-limiting-strategies-techniques)
- [IETF draft · RateLimit header fields for HTTP](https://datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers/)
