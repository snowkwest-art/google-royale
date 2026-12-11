---
id: ex-07
slug: notification-system
title: Notification System
week: extra
tier: extra
level: L2
timer: 45
evidence: B
evidence_note: два отчёта SWE в Google на PracHub (2025 и январь 2026; второй закрыт подпиской); третья постановка на PracHub помечена как General
theory: [sd-backend-2, sd-delivery, sd-realtime, sd-backend-1]
related:
  algorithms: [W3 очередь, W7 куча]
sources:
  - title: PracHub · Design at-least-once notification delivery
    url: https://prachub.com/interview-questions/design-at-least-once-notification-delivery
    used: основная постановка, части и follow-up пересказаны своими словами
  - title: PracHub · Design a global real-time notification system
    url: https://prachub.com/interview-questions/design-a-global-real-time-notification-system
    used: только название и теги (вопрос закрыт подпиской)
  - title: PracHub · Design an extensible notification system for email, SMS, iOS and Android push
    url: https://prachub.com/interview-questions/design-an-extensible-notification-system-for-email-sms-ios-and-android-push
    used: расширяемость каналов, приоритеты, согласия; на странице помечено General, не Google
---

# Notification System

## Задача

### Prompt

> Many internal services need to notify users when something happens: an order shipped, a security code, a comment on a post. Design the platform they call. It delivers through push to phones and browsers, email, SMS and an in-app inbox, and new channels must be easy to add. A notification may arrive more than once but must never be silently lost, and users should not be annoyed by visible duplicates. Slow or failing providers must not hold back other channels, and one noisy team must not delay everyone else. Define the API, the delivery pipeline, retries, deduplication and ordering, and what you would monitor.

### Requirements given

- Producer API with idempotency; asynchronous delivery with status tracking.
- Channels: mobile push, web push, email, SMS, in-app inbox; new channels with no changes for producers.
- At-least-once delivery: acknowledgements, retries with backoff and jitter, a dead-letter queue.
- Deduplication with a time window; collapsing of related notifications for the user.
- Ordering per user or per key where it matters.
- User preferences, consent and rate limits; isolation between producer teams.

### Out of scope

- Choosing which marketing notifications to send (ranking, personalization).
- The content of templates.

### Как это может звучать в Google

Первая постановка — из отчёта кандидата SWE (доверие B); остальные — из названий и смежных вопросов, пересказаны своими словами.

- *Design notification delivery with at-least-once guarantees: acknowledgements, retries, a dead-letter queue, deduplication and per-key ordering.* (PracHub, технический скрининг)
- *Design a global real-time notification system.* (PracHub, senior; текст закрыт — известно только название)
- *A big marketing campaign is going out. How do security codes still arrive in seconds?* (смежная постановка, General)

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | гарантия доставки, приоритеты, масштаб, каналы; цена потери и цена дубля | требования и числа |
| 5–12 | Архитектура | API → журнал → разветвление по предпочтениям → очереди каналов → адаптеры провайдеров; статусы | схема |
| 12–17 | Модель данных | уведомление, доставка в канал, устройства и согласия | типы |
| 17–24 | Интерфейсы | API продюсера, интерфейс адаптера канала, API входящих для клиента | контракты |
| 24–42 | Глубина | идемпотентный приём, повторы и DLQ, дедуп и схлопывание, порядок и шумный тенант, новый канал | путь сообщения |
| 42–45 | Итог | метрики, follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Что хуже: потерять или задвоить? | гарантия | терять нельзя, дубли сводим к минимуму |
| Объём и пики? | ёмкость | 1 млрд уведомлений в день, кампании ×10 |
| Есть ли срочные типы? | приоритеты | коды безопасности и платежи — секунды |
| Кто продюсеры? | изоляция | сотни внутренних команд |
| Нужен ли статус доставки? | хранилище событий | да, для поддержки и аналитики, 30 дней |
| Массовые рассылки по сегменту? | разветвление | да, отдельный путь |

### Требования и оценки

**Функциональные**

1. `send` от продюсера: адресат, тип, данные для шаблона, ключи идемпотентности и схлопывания, приоритет.
2. Выбор каналов по типу, предпочтениям, согласиям, тихим часам и устройствам пользователя.
3. Доставка через провайдеров (APNs, FCM, Web Push, email, SMS) и во входящие в приложении.
4. Статусы: принято, отправлено, доставлено, открыто, ошибка.

**Нефункциональные**

1. Принятое уведомление не теряется; дубли видимы пользователю как можно реже.
2. Срочные — p99 < 5 с от `send` до провайдера; маркетинг может ждать.
3. Медленный провайдер не тормозит другие каналы; шумная команда не тормозит остальных.
4. Доступность приёма 99,99 %.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Средний поток | 1 млрд/день ≈ 12 тыс./с | горизонтально масштабируемые воркеры |
| Пик кампании | ×10 ≈ 120 тыс./с | очереди с запасом, отдельные очереди по приоритету |
| Попыток доставки | ~1,5 канала на уведомление | ≈ 18 тыс. вызовов провайдеров в секунду |
| Статусы | 1,5 млрд × 200 Б ≈ 300 ГБ/день, 30 дней ≈ 9 ТБ | широко-колоночное хранилище с TTL |
| Окно дедупликации | 24 ч × 12 тыс./с ≈ 1 млрд ключей × 50 Б ≈ 50 ГБ | распределённое KV с TTL |

**Вне скоупа:** ранжирование маркетинга, редактор шаблонов.

### Архитектура

```mermaid
flowchart LR
  P[Producer services] -->|send with idempotency key| API[Notification API]
  API --> IDS[(Idempotency + notification store)]
  API --> LOG[Durable log partitioned by userId]
  LOG --> FAN[Fan-out: preferences, consent, quiet hours, rate limits, templates]
  FAN --> QH[Per-channel queues x priority]
  QH --> W1[Push adapters: APNs, FCM, Web Push]
  QH --> W2[Email adapter]
  QH --> W3[SMS adapter]
  QH --> W4[In-app adapter]
  W1 & W2 & W3 --> PROV[Providers]
  W4 --> INBOX[(Inbox store)] --> GW[WebSocket gateway] --> CL[Web and mobile clients]
  W1 & W2 & W3 & W4 --> ST[(Delivery status events)]
  QH -. max attempts .-> DLQ[(Dead-letter queue)]
```

| Часть | Ответственность |
|---|---|
| Notification API | проверка, квоты продюсера, идемпотентность, запись и `202 Accepted` |
| Журнал по `userId` | долговечность и порядок на пользователя |
| Fan-out | решает, куда и в каком виде слать: предпочтения, согласия, тихие часы, лимиты частоты, шаблоны и локализация |
| Очереди каналов × приоритет | изоляция медленных провайдеров и срочных сообщений |
| Адаптеры | единый интерфейс канала, повторы, классификация ошибок |
| Статусы и DLQ | наблюдаемость, разбор и повторная отправка |

### Модель данных

```ts
type Notification = {
  id: string;
  producer: string;               // team / tenant for quotas
  idempotencyKey: string;         // unique per producer, kept 24 h
  userId: string;
  type: string;                   // 'order_shipped', 'security_code', ...
  priority: 'critical' | 'normal' | 'bulk';
  data: Record<string, string>;   // template variables
  collapseKey?: string;           // 'comments:post_42' — newest replaces older for the user
  createdAt: string;
};

type Delivery = {                 // one per notification x channel x device
  notificationId: string;
  channel: 'apns' | 'fcm' | 'webpush' | 'email' | 'sms' | 'inapp';
  target: string;                 // device token, email, phone, inbox
  attempt: number;
  status: 'queued' | 'sent' | 'delivered' | 'opened' | 'failed' | 'dead';
  lastError?: string;
};

type UserChannelSettings = { userId: string; channel: string; enabled: boolean; consentAt?: string; quietHours?: { from: string; to: string; tz: string } };
```

### Интерфейсы

```
POST /v1/notifications
  Idempotency-Key: order-981-shipped
  { userId, type, priority, data, collapseKey? }       → 202 { notificationId }   (same key → same id)
GET  /v1/notifications/:id/status                      → deliveries with statuses

// channel adapter contract — a new channel implements this and gets its own queue
interface ChannelAdapter {
  channel: string;
  render(notification, template, locale): Payload;
  send(target, payload, { dedupKey }): Promise<{ providerId: string }>;
  classify(error): { retryable: boolean; code: string; retryAfterMs?: number };
}

// client inbox
GET  /v1/inbox?cursor          → items, unreadCount
POST /v1/inbox/read            { ids } | { upTo }
WS   inbox events              { type: 'added' | 'read', item }
```

### Глубина

#### Приём и идемпотентность продюсера

- **Проблема.** Продюсер повторяет запрос после таймаута — без защиты пользователь получит два одинаковых уведомления. С другой стороны, `202` нельзя отвечать до того, как запрос надёжно записан.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Синхронная отправка в провайдера внутри запроса | статус сразу | продюсер ждёт провайдера, сбои провайдера → сбои продюсера |
| Запись в журнал и `202` без ключа | быстро | повтор продюсера — дубль |
| Ключ идемпотентности + запись в журнал + `202` | быстро и без дублей на входе | хранилище ключей на 24 ч |

- **Выбор и почему.** API делает условную вставку `(producer, idempotencyKey)`; если ключ уже есть — возвращает тот же `notificationId`. Затем запись в журнал, разбитый по `userId`, и только после подтверждения записи — `202`. Продюсерам советуем transactional outbox: уведомление пишется в их БД в той же транзакции, что и бизнес-событие, и отправляется фоновым процессом.
- **Цена решения.** Хранилище ключей; асинхронный статус.
- **Как измерить.** Доля повторов с тем же ключом; задержка приёма p99; ошибки записи в журнал.
- **Ответ за минуту.** «Условная вставка по ключу идемпотентности, запись в долговечный журнал, потом 202. Статус — асинхронно».

#### Доставка at-least-once: подтверждения, повторы, DLQ

- **Проблема.** Воркер может упасть после того, как провайдер принял сообщение, но до записи успеха. Провайдер может тормозить, отвечать 429 или не отвечать совсем.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Подтверждать сообщение очереди до отправки (at-most-once) | нет дублей | потери при падении воркера |
| Подтверждать после успеха провайдера (at-least-once) | нет потерь | возможны дубли при падении между отправкой и подтверждением |
| «Exactly-once» | — | невозможно сквозь внешнего провайдера; достижимо только «эффективно один раз» через дедупликацию |

- **Выбор и почему.** At-least-once: подтверждение очереди после ответа провайдера; таймаут видимости вернёт сообщение другому воркеру. Ошибки классифицирует адаптер: повторяемые (5xx, таймаут, 429 с `Retry-After`) → повтор с экспоненциальной паузой и полным джиттером, до N попыток; неповторяемые (невалидный токен устройства, отписка) → не повторять, токен удалить. Исчерпали попытки → DLQ с причиной. Провайдер не отвечает → таймаут на вызов и circuit breaker на провайдера, чтобы не держать воркеров. Повторная отправка из DLQ — с тем же ключом дедупликации.
- **Цена решения.** Дубли возможны — их гасит следующий раздел; DLQ требует владельца и процедуры.
- **Как измерить.** Доля успешных с первой попытки; распределение попыток; размер и возраст DLQ; открытые circuit breaker.
- **Ответ за минуту.** «Подтверждаю очередь только после ответа провайдера; повторы с backoff и джиттером по классу ошибки; лимит попыток → DLQ; провайдер молчит — таймаут и circuit breaker. Exactly-once нет, есть дедупликация».

#### Дедупликация и схлопывание для пользователя

- **Проблема.** At-least-once порождает дубли; кроме того, 20 лайков за минуту — это не 20 уведомлений.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Ничего, полагаться на редкость | просто | видимые дубли |
| Ключ дедупликации на доставку с TTL в KV | гасит повторы воркеров и DLQ | хранилище и окно |
| Ключ схлопывания на клиенте и у провайдера | заменяет старое уведомление новым | только где поддерживается |

- **Выбор и почему.** Перед вызовом провайдера воркер делает условную вставку `dedup:{notificationId}:{channel}:{target}` с TTL 24 ч; если ключ уже есть и статус «отправлено» — пропускаем. Окно между «отправлено провайдеру» и «записали ключ» остаётся, поэтому дополнительно передаём провайдеру его собственные механизмы: `apns-collapse-id`, `collapse_key` у FCM, `tag` у Web Push (`showNotification({ tag })` заменяет предыдущее с тем же тегом). Во входящих клиент схлопывает по `collapseKey` и дедуплицирует по `id`. Частотные лимиты на пользователя (например, не больше 3 маркетинговых в день) — в fan-out.
- **Цена решения.** Хранилище ключей ≈ 50 ГБ; дубль всё ещё возможен в узком окне — для SMS-кодов это допустимо, для денег — нет (там идемпотентность у бизнес-операции, а не у уведомления).
- **Как измерить.** Число погашенных дублей; жалобы на дубли; доля схлопнутых.
- **Ответ за минуту.** «Ключ дедупликации на доставку с TTL перед вызовом провайдера, плюс collapse у провайдеров и tag в Web Push, плюс схлопывание во входящих по collapseKey».

#### Порядок, приоритеты и шумный тенант

- **Проблема.** «Заказ доставлен» не должен прийти раньше «заказ отправлен». Кампания на 100 млн пользователей не должна задержать код входа. Одна команда с ошибкой в цикле не должна занять всю ёмкость.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Одна общая очередь | просто | всё ждёт всех |
| Очереди по приоритету и каналу | срочное не ждёт | порядок между приоритетами не гарантирован |
| Квоты на продюсера + честное планирование (weighted fair queuing) | изоляция | настройка квот |

- **Выбор и почему.** Журнал разбит по `userId` — порядок на пользователя внутри партиции; для строгого порядка по ключу (`orderId`) — одна доставка в полёте на ключ. Очереди каналов делятся на `critical`, `normal`, `bulk`, воркеры берут из них с весами, `critical` — с выделенной ёмкостью. Массовые рассылки идут отдельным путём: сегмент разворачивается пачками в `bulk` с ограничением скорости. Квоты на продюсера на приёме (токен-бакет), превышение — `429` продюсеру, а не задержка всем.
- **Цена решения.** Порядок между разными приоритетами не обещаем — и говорим об этом продюсерам.
- **Как измерить.** Задержка по приоритетам; доля `429` по продюсерам; глубина очередей по тенантам.
- **Ответ за минуту.** «Порядок — на пользователя через партиции журнала; срочное — в своей очереди с выделенной ёмкостью; кампании — отдельным путём; шумная команда упирается в свою квоту».

#### Новый канал без изменений у продюсеров

- **Проблема.** Через год нужен канал в мессенджер или web push; продюсеры не должны менять код.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Продюсер указывает каналы явно | просто | каждый новый канал — правки у всех |
| Продюсер указывает тип, каналы выбирает платформа по конфигурации и предпочтениям | новый канал — конфигурация и адаптер | платформа владеет правилами |

- **Выбор и почему.** Продюсер шлёт только тип и данные. Конфигурация типа говорит, какие каналы допустимы и с каким шаблоном; fan-out пересекает её с предпочтениями и устройствами. Новый канал = адаптер с контрактом `render / send / classify`, своя очередь и свои лимиты, запись в конфигурацию типов, настройка в предпочтениях пользователя.
- **Цена решения.** Платформенная команда владеет конфигурацией и шаблонами.
- **Как измерить.** Время подключения нового канала; доля типов, использующих канал.
- **Ответ за минуту.** «Продюсер знает тип, а не каналы. Новый канал — адаптер с общим контрактом, своя очередь и запись в конфигурации».

```mermaid
sequenceDiagram
  participant Q as Channel queue
  participant W as Worker
  participant K as Dedup KV
  participant P as Provider
  Q->>W: delivery (attempt 3)
  W->>K: put-if-absent dedup key, TTL 24h
  alt key already sent
    W->>Q: ack (duplicate suppressed)
  else new
    W->>P: send with collapse id
    alt success
      W->>K: mark sent
      W->>Q: ack
    else retryable error
      W->>Q: nack, delay = random(0, min(cap, base * 2^attempt))
    else permanent or attempts exhausted
      W->>Q: move to DLQ
    end
  end
```

### Если интервьюер уходит в бэкенд

Карточка и есть бэкенд; фронтенд-часть, о которой могут спросить:

1. **Входящие в приложении:** WebSocket для живых событий, курсорная пагинация, бейдж непрочитанных; синхронизация «прочитано» между устройствами через события `read`.
2. **Web Push:** подписка через Service Worker и Push API, ключи VAPID, `showNotification` с `tag`; клик открывает нужный экран и отмечает «открыто».
3. **Разрешения:** запрос разрешения на уведомления по действию пользователя, а не при загрузке страницы.
4. **Глобальность:** приём в ближайшем регионе, журнал реплицируется; пользователь закреплён за домашним регионом, чтобы порядок и дедупликация работали в одном месте.

### Эксплуатация

**Метрики и логирование**

- Задержка от `send` до провайдера по приоритетам (p50, p99); доля доставленных и открытых по каналам.
- Попытки, ошибки по кодам и провайдерам, состояние circuit breaker, размер и возраст DLQ.
- Погашенные дубли, доля `429` у продюсеров, глубина очередей по тенантам.
- Трассировка по `notificationId` через все этапы.

**Тестирование**

- Фейковые провайдеры с задержками, 429, тишиной и падением после приёма.
- Хаос: убить воркер между отправкой и подтверждением — проверить отсутствие потерь и учёт дублей.
- Нагрузочный тест кампании одновременно с потоком срочных.

**Безопасность и приватность**

- Согласия и отписки проверяются в fan-out для каждого канала; ссылка отписки в email.
- Минимум персональных данных в payload push-уведомлений (видны на заблокированном экране).
- Удаление данных пользователя по запросу (GDPR/CCPA): токены, адреса, история статусов.

### Где попросят написать код

**1. Решение после ошибки: повтор, DLQ или удаление токена**

```js
// attempt starts at 1. error: { retryable, code, retryAfterMs? }. rand is injectable for tests.
export function retryDecision(attempt, error, { baseMs = 1000, capMs = 15 * 60_000, maxAttempts = 8 } = {}, rand = Math.random) {
  if (!error.retryable) return { action: error.code === 'INVALID_TOKEN' ? 'drop_target' : 'dlq' };
  if (attempt >= maxAttempts) return { action: 'dlq' };
  const ceiling = Math.min(capMs, baseMs * 2 ** (attempt - 1));
  const jittered = Math.floor(rand() * ceiling);                    // full jitter spreads retries of many workers
  return { action: 'retry', delayMs: Math.max(jittered, error.retryAfterMs ?? 0) };
}
```

**2. Дедупликация с окном (в памяти; в проде — условная вставка в KV с TTL)**

```js
export function createDeduper({ ttlMs, now = Date.now }) {
  const seen = new Map();                          // key -> expiresAt; insertion order = expiry order (same TTL)
  function sweep(t) {
    for (const [key, expiresAt] of seen) {
      if (expiresAt > t) break;
      seen.delete(key);
    }
  }
  return {
    firstTime(key) {                               // true: deliver; false: duplicate inside the window
      const t = now();
      sweep(t);
      if (seen.has(key)) return false;
      seen.set(key, t + ttlMs);
      return true;
    },
    get size() { return seen.size; },
  };
}
```

**3. Входящие на клиенте: дубли, схлопывание, непрочитанные**

```js
// item: { id, collapseKey?, createdAt, read, memberIds? }. Returns { items newest first, unread }.
export function mergeInbox(existing, incoming) {
  const groups = new Map();
  for (const n of [...existing, ...incoming]) {
    const key = n.collapseKey ?? `id:${n.id}`;
    const ids = n.memberIds ?? [n.id];
    const g = groups.get(key);
    if (!g) { groups.set(key, { ...n, memberIds: [...ids] }); continue; }
    const memberIds = [...new Set([...g.memberIds, ...ids])];
    const head = n.id === g.id ? { ...g, ...n, read: g.read || n.read }   // duplicate or read update: read wins
      : n.createdAt > g.createdAt ? n : g;                                 // newest member leads the group
    groups.set(key, { ...head, memberIds });
  }
  const items = [...groups.values()].sort((a, b) => b.createdAt - a.createdAt);
  return { items, unread: items.filter((n) => !n.read).length };
}
```

### Follow-up вопросы

1. **Можно ли сделать exactly-once?**
   Ориентир: не сквозь внешнего провайдера; «эффективно один раз» — дедупликация на доставку и collapse у провайдера; деньги защищает идемпотентность бизнес-операции.
2. **Провайдер SMS принимает запросы, но никогда не отвечает.**
   Ориентир: таймаут вызова, circuit breaker, отдельная очередь канала копится и не мешает другим; запасной провайдер для кодов.
3. **Одна команда отправила 50 млн уведомлений из-за бага.**
   Ориентир: квота на продюсера, `429`, глубина очередей по тенантам, кнопка остановки рассылки.
4. **Как безопасно повторить DLQ после исправления бага?**
   Ориентир: тот же ключ дедупликации, ограничение скорости, отбросить устаревшие (код безопасности через час бесполезен — TTL у уведомления).
5. **Пользователь отписался, пока уведомление было в повторах.**
   Ориентир: проверка согласия перед каждой попыткой, не только на fan-out.
6. **Как гарантировать порядок «отправлен» → «доставлен» для заказа?**
   Ориентир: партиция по пользователю, одна доставка в полёте на `orderId`, либо `collapseKey` — новое заменяет старое.
7. **Какие метрики на дашборде дежурного?**
   Ориентир: задержка по приоритетам, ошибки провайдеров, DLQ, глубина очередей, дубли.
8. **Как добавить web push?**
   Ориентир: адаптер с VAPID, подписки как устройства, `tag` для схлопывания, новый канал в конфигурации типов.

### Частые ошибки

- Обещать exactly-once.
- Подтверждать очередь до отправки.
- Повторять без джиттера — синхронные волны повторов.
- Повторять неповторяемые ошибки (невалидный токен).
- Одна очередь на все каналы и приоритеты.
- Продюсер выбирает каналы сам.
- Нет квот на продюсеров.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Гарантия | «очередь и ретраи» | at-least-once с местом подтверждения, классы ошибок, DLQ, честно про exactly-once | плюс сквозная трассировка и SLO по приоритетам |
| Дубли | не обсуждает | дедуп-ключ с TTL, collapse у провайдеров, схлопывание во входящих | плюс окна и цена дубля по типам |
| Изоляция | одна очередь | очереди по каналу и приоритету, квоты, circuit breaker | плюс честное планирование и запасные провайдеры |
| Расширяемость | if по каналам | контракт адаптера, конфигурация типов | плюс миграции и версии шаблонов |

### Чек-лист самопроверки

- [ ] Назвал цену потери и цену дубля.
- [ ] Идемпотентный приём и `202` только после записи.
- [ ] Место подтверждения очереди и почему.
- [ ] Повторы с джиттером, классы ошибок, DLQ, circuit breaker.
- [ ] Дедупликация и схлопывание.
- [ ] Порядок на пользователя, приоритеты, квоты.
- [ ] Новый канал — адаптер и конфигурация.
- [ ] Метрики дежурного.

### Источники

- [PracHub · Design at-least-once notification delivery](https://prachub.com/interview-questions/design-at-least-once-notification-delivery) — постановка пересказана своими словами.
- [PracHub · Design a global real-time notification system](https://prachub.com/interview-questions/design-a-global-real-time-notification-system) — закрыт, использовано только название.
- [PracHub · Extensible notification system](https://prachub.com/interview-questions/design-an-extensible-notification-system-for-email-sms-ios-and-android-push) — помечено General.
- [AWS Architecture Blog · Exponential Backoff And Jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/)
- [MDN · ServiceWorkerRegistration.showNotification()](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration/showNotification) — параметр `tag`.
