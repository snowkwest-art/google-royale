---
id: ex-05
slug: embeddable-streaming-chat
title: Embeddable Streaming Chat Widget
week: extra
tier: extra
level: L1
timer: 45
evidence: A
evidence_note: отчёт кандидата на Frontend Engineer в Google на PracHub (апрель 2026)
theory: [sd-radio, sd-component-api, sd-realtime, sd-delivery, sd-lists, sd-client-cache]
related:
  algorithms: [W3 очередь, W0 строки]
sources:
  - title: PracHub · Design an embeddable streaming chat interface
    url: https://prachub.com/interview-questions/design-an-embeddable-streaming-chat-interface
    used: постановка, темы и follow-up пересказаны своими словами
  - title: PracHub · Gemini request path from user prompt to grounded streamed answer
    url: https://prachub.com/interview-questions/gemini-request-path-architecture-from-user-prompt-to-grounded-streamed-answer
    used: смежная постановка (роль PM) — путь запроса и потоковый ответ
---

# Embeddable Streaming Chat Widget

## Задача

### Prompt

> Design a chat widget for an AI assistant that other teams and partner websites can drop into their pages. A user types a question, and the assistant's answer appears token by token as it is generated. The widget must not break or slow down the host page, must handle long conversations, and must keep working when the network is unreliable. The user can stop a response, retry it, and come back later to the same conversation. Cover how the widget is embedded, how responses are streamed, how messages are rendered and stored, and what you would measure.

### Requirements given

- Embeddable in pages we don't control; host passes user identity and some page context.
- Answers stream in as they are generated; the user can stop and retry.
- Message states: pending, streaming, complete, failed, cancelled; retries are visible.
- Long conversations stay smooth; history is cached and survives navigation.
- Metrics for quality and performance.

### Out of scope

- How the model generates text; ranking and grounding on the server (follow-up).
- Voice input, file uploads.

### Как это может звучать в Google

Первая постановка — из отчёта кандидата на фронтенд-позицию (доверие A); пересказана своими словами.

- *Design a streaming chat interface that can be embedded into other products; talk about integration with the host, the streaming protocol, rendering long histories and metrics.* (PracHub, Frontend Engineer)
- *The model asks to run a tool and the user has to approve it. How do you make sure the action runs only once?* (follow-up там же)
- *The user leaves the page mid-answer. How do you not lose the partial answer?* (follow-up там же)

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | кто хост, какие браузеры, авторизация, нужен ли офлайн; темы: встраивание, поток, рендер | требования |
| 5–12 | Архитектура | загрузчик на странице хоста → iframe с приложением чата → API потока | схема |
| 12–17 | Модель данных | сообщение, попытки ответа, состояния, смещение потока | типы |
| 17–24 | Интерфейсы | SDK для хоста, postMessage-протокол, HTTP-поток с событиями | контракты |
| 24–42 | Глубина | встраивание, поток с возобновлением, рендер потока, состояния и tool calls, кэш истории | машина состояний |
| 42–45 | Итог | метрики, follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Хосты — наши продукты или чужие сайты? | уровень изоляции | и те и другие |
| Как хост передаёт пользователя? | авторизация без сторонних cookie | хост получает короткий токен у своего бэкенда |
| Насколько длинные ответы? | рендер и буферы | до нескольких тысяч токенов, код и таблицы в markdown |
| Нужен ли возврат к разговору с другого устройства? | серверная история | да |
| Модель вызывает инструменты? | подтверждение действий | да, некоторые с подтверждением пользователя |
| Бюджет на страницу хоста? | размер загрузчика | загрузчик ≤ 5 КБ, остальное лениво |

### Требования и оценки

**Функциональные**

1. Встраивание одной строкой; тема и контекст от хоста; открытие и закрытие панели.
2. Отправка вопроса, потоковый ответ, остановка, повтор.
3. История разговоров на сервере и в кэше устройства.
4. Подтверждение действий инструментов.

**Нефункциональные**

1. Хост не тормозит: загрузчик маленький, основное приложение грузится по открытию или в простое.
2. Стили и скрипты хоста и виджета не влияют друг на друга.
3. Первый токен виден быстро, поток не дёргает интерфейс.
4. Частичный ответ не теряется при обрыве сети и уходе со страницы.
5. Доступность: клавиатура, читалки, контраст.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Скорость потока | 30–100 токенов/с | рендер не чаще раза в кадр, пачками |
| Ответ | до ~4 тыс. токенов ≈ 16 КБ текста | хранить целиком в IndexedDB без проблем |
| Разговор | сотни сообщений, разной высоты | виртуализация с динамическими высотами |
| Загрузчик | ≤ 5 КБ gzip | приложение в iframe по требованию |

**Вне скоупа:** генерация на сервере, голос, файлы.

### Архитектура

```mermaid
flowchart LR
  subgraph Host[Host page]
    L[Loader script ~5KB: launcher button + iframe] -->|postMessage, checked origin| F
  end
  subgraph F[Iframe on widget origin]
    UI[Chat UI: virtual list, composer, markdown renderer] --> Store[Conversation store]
    Store --> IDB[(IndexedDB: conversations, messages, partial streams)]
    Store --> Net[Stream client: fetch + ReadableStream, resume, abort]
  end
  Net -->|POST message, GET resume, POST cancel| GW[Chat API gateway]
  GW --> Orch[Orchestrator: model, tools, response buffer]
```

| Часть | Ответственность |
|---|---|
| Загрузчик | кнопка, создание iframe, мост postMessage, размеры; без зависимостей |
| Приложение в iframe | весь UI, сеть, хранение; свой origin — изоляция стилей, скриптов и данных |
| Stream client | открывает поток, парсит события, возобновляет с последнего смещения, отменяет |
| Conversation store | машина состояний сообщений, попытки, подтверждения инструментов |
| IndexedDB | кэш истории и частичных ответов на устройстве |

### Модель данных

```ts
type Conversation = { id: string; title: string; updatedAt: string };

type UserMessage = { id: string; conversationId: string; text: string; createdAt: string };

type Attempt = {                    // one assistant answer to one user message; retry = new attempt
  id: string;                       // responseId from the server
  userMessageId: string;
  n: number;                        // 1, 2, 3 ... shown as "2 / 3"
  status: 'pending' | 'streaming' | 'complete' | 'failed' | 'cancelled';
  text: string;                     // what we have so far; its length is the resume offset
  error?: { code: string; retryable: boolean };
  toolCalls: ToolCall[];
};

type ToolCall = { id: string; name: string; args: unknown; state: 'proposed' | 'approved' | 'denied' | 'running' | 'done' | 'failed' };
```

- Повтор не перезаписывает ответ, а создаёт новую попытку; пользователь листает варианты.
- Длина `text` — смещение для возобновления; единицы смещения одинаковы на клиенте и сервере.

### Интерфейсы

**SDK для хоста**

```ts
Assistant.mount({
  container?: HTMLElement,            // default: floating launcher
  getToken: () => Promise<string>,    // host backend issues a short-lived widget token
  context?: { pageUrl: string; productId?: string },
  theme?: { accent: string; colorScheme: 'light' | 'dark' },
  onEvent?: (e: { type: 'open' | 'close' | 'answer_complete'; conversationId?: string }) => void,
}) → { open(), close(), setContext(ctx), destroy() }
```

**postMessage** (обе стороны проверяют `event.origin` и `source`): `{ v: 1, type: 'token' | 'context' | 'resize' | 'open' | 'close' | 'event', ... }`.

**HTTP-поток**

```
POST /v1/conversations/:id/messages        { clientMessageId, text, context }
  → 200 text/event-stream
     id: 0      event: start   data: {"responseId":"r_7","attempt":1}
     id: 12     event: delta   data: {"offset":0,"text":"Sure, here"}
     id: 13     event: tool    data: {"toolCallId":"t_1","name":"create_event","args":{...}}
     id: 40     event: done    data: {"length":1834}
GET  /v1/responses/:responseId/stream?offset=1200   → continue the same events from offset
POST /v1/responses/:responseId/cancel
POST /v1/tool-calls/:toolCallId/decision   { decision: "approve" | "deny" }   (idempotent by toolCallId)
```

`EventSource` не умеет POST и заголовки, поэтому поток читается через `fetch` и `ReadableStream`, формат событий — SSE.

### Глубина

#### Встраивание в чужую страницу

- **Проблема.** Виджет живёт на странице, которую мы не контролируем: чужие стили, чужие скрипты, CSP хоста, блокировка сторонних cookie, бюджет производительности хоста.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Скрипт рендерит прямо в DOM хоста | просто, нативные размеры и фокус | конфликты стилей и глобалов, хост видит наши данные |
| Web Component с Shadow DOM | изоляция стилей, один документ | скрипты хоста видят всё; наследуемые стили и шрифты протекают |
| Загрузчик + iframe на нашем origin | полная изоляция стилей, скриптов и хранилища; свой CSP | размеры и фокус через postMessage; хранилище iframe может быть разделено по сайту хоста |

- **Выбор и почему.** Загрузчик ≤ 5 КБ без зависимостей создаёт кнопку, а iframe — по клику или в простое (`requestIdleCallback`). Авторизация — не сторонними cookie, а коротким токеном: хост получает его у своего бэкенда и передаёт через `getToken`; обновление — по запросу из iframe. Обе стороны проверяют origin. Тема — через CSS-переменные внутри iframe.
- **Цена решения.** Протокол postMessage и версии; ресайз и фокус; хранилище iframe разделено по сайту хоста (storage partitioning), значит кэш у каждого хоста свой — история приходит с сервера.
- **Как измерить.** Размер загрузчика; влияние на LCP и INP хоста (до и после встраивания); время открытия панели.
- **Ответ за минуту.** «Маленький загрузчик и iframe на своём origin: изоляция стилей, скриптов и данных. Пользователь — коротким токеном от бэкенда хоста, не cookie. Основное приложение — лениво».

#### Потоковый ответ: протокол, обрывы, отмена

- **Проблема.** Ответ идёт десятки секунд. Сеть может оборваться посередине; пользователь может нажать «стоп»; прокси могут буферизовать поток.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| `fetch` + `ReadableStream`, события в формате SSE | обычный HTTP, POST и заголовки, работает через прокси и CDN | возобновление и переподключение пишем сами |
| `EventSource` | переподключение и `Last-Event-ID` из коробки | только GET без заголовков |
| WebSocket | двусторонний канал | своё переподключение, сложнее с балансировщиками; для «запрос → поток» избыточен |
| gRPC-web со server streaming | типизированный контракт | нужен прокси, тяжелее бандл |

- **Выбор и почему.** POST открывает поток для нового ответа; каждое `delta` несёт `offset`. При обрыве — `GET /responses/:id/stream?offset=<длина текста>` с паузой и джиттером; сервер хранит буфер ответа (например, 10 минут). Повтор данных после возобновления отбрасывается по смещению, пропуск — запрашивается заново. «Стоп» — `AbortController` для чтения **и** `POST /cancel`, иначе сервер продолжит генерировать и тратить ресурсы. Heartbeat-комментарий каждые 15 с не даёт прокси закрыть «тихое» соединение.
- **Цена решения.** Буфер ответа на сервере; идемпотентность `POST` по `clientMessageId`, чтобы повтор запроса не запускал второй ответ.
- **Как измерить.** TTFT (время до первого токена) p50/p95; доля оборванных потоков; доля успешных возобновлений; время от «стоп» до остановки.
- **Ответ за минуту.** «POST открывает поток событий через fetch, у каждого куска смещение; обрыв — продолжаю с длины текста, дубли режу по смещению; стоп — abort плюс cancel на сервере».

#### Рендер потока

- **Проблема.** 50 токенов в секунду, markdown с кодом и таблицами, длинный разговор. Наивный рендер перепарсивает весь ответ на каждый токен, дёргает прокрутку и заставляет читалку зачитывать каждое слово.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Перерисовка всего сообщения на каждый токен | просто | O(n²) работы, долгие задачи, мигание |
| Буфер + один рендер в кадр, парсинг только последнего блока | плавно | парсер должен уметь «незакрытые» конструкции |
| Plain text во время потока, markdown в конце | дёшево | скачок вёрстки в конце |

- **Выбор и почему.** Токены копятся в буфере, рендер — раз в `requestAnimationFrame`. Завершённые блоки markdown (абзацы, закрытые блоки кода) мемоизированы, перепарсивается только последний; незакрытый блок кода показываем как код. HTML из markdown — только через санитайзер, ссылки — `rel="noopener noreferrer"`. Прокрутка: держим низ только если пользователь внизу, иначе — кнопка «к ответу ↓». Читалки: `aria-busy="true"` на сообщении во время потока и одно объявление в `aria-live="polite"` по завершении.
- **Цена решения.** Инкрементальный парсер или аккуратная нарезка на блоки.
- **Как измерить.** Long tasks и INP во время потока; пропущенные кадры; CLS при завершении сообщения.
- **Ответ за минуту.** «Буфер и рендер раз в кадр, перепарсиваю только последний блок markdown, санитайзер, низ держу только если пользователь внизу, читалке — одно объявление в конце».

#### Состояния сообщения, повторы и подтверждение инструментов

- **Проблема.** Ответ может зависнуть, упасть, быть остановлен или повторён; модель может предложить действие (создать событие в календаре), которое должно выполниться ровно один раз, даже если пользователь кликнул дважды или открыл две вкладки.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Флаги `isLoading`, `isError` | просто | невозможные комбинации, гонки |
| Явная машина состояний попытки | понятно, тестируемо | надо описать переходы |
| Подтверждение инструмента как обычный POST | просто | двойной клик — двойное действие |
| Решение по `toolCallId` с идемпотентностью и машиной состояний на сервере | ровно одно выполнение | состояние вызова хранится на сервере |

- **Выбор и почему.** Попытка: `pending → streaming → complete | failed | cancelled`; повтор создаёт новую попытку `n+1` к тому же вопросу, старые остаются вариантами. `failed` с `retryable` показывает «повторить», с неповторяемой ошибкой (политика, лимит) — понятный текст. Инструмент: сервер присылает `tool` с `toolCallId`, клиент показывает карточку «Разрешить / Отклонить», решение отправляется с ключом `toolCallId`; сервер переводит `proposed → approved → running → done` атомарно и на повторное решение возвращает текущее состояние. Кнопка блокируется сразу, но гарантию даёт сервер.
- **Цена решения.** Хранить состояние вызовов на сервере; показывать результат действия в ленте.
- **Как измерить.** Доля `failed` по кодам ошибок; доля повторов (сигнал качества ответов); дубли действий (ноль).
- **Ответ за минуту.** «Машина состояний попытки; повтор — новая попытка, а не перезапись. Подтверждение инструмента идемпотентно по toolCallId, сервер выполняет ровно один раз».

#### История и частичные ответы при уходе со страницы

- **Проблема.** Пользователь переходит на другую страницу хоста посередине ответа или возвращается завтра. Нельзя терять частичный ответ и нельзя каждый раз грузить всю историю.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Всё только в памяти | просто | уход со страницы — потеря |
| Сервер — источник правды, IndexedDB — кэш, частичный текст сохраняется периодически | быстрое открытие, возобновление по смещению | синхронизация кэша |
| Держать поток в Service Worker | поток переживает навигацию в рамках origin | в iframe на чужих сайтах — ограничения и разделение по сайту |

- **Выбор и почему.** Сервер дописывает ответ даже без клиента (до таймаута), поэтому при возвращении достаточно `GET stream?offset=…` или загрузить готовый ответ. На клиенте частичный текст сохраняется в IndexedDB раз в секунду и на `pagehide`; при открытии — сразу показываем кэш (stale-while-revalidate), затем догружаем. Список разговоров и последние страницы сообщений — из кэша, остальное — курсорной пагинацией.
- **Цена решения.** Буфер ответа на сервере; кэш разделён по сайту хоста, поэтому первое открытие на новом хосте — с сервера.
- **Как измерить.** Время открытия разговора из кэша и с сервера; доля разговоров, где после возвращения ответ восстановлен.
- **Ответ за минуту.** «Сервер дописывает ответ сам; клиент хранит частичный текст в IndexedDB и при возвращении продолжает со смещения. История — кэш плюс курсорная пагинация».

```mermaid
sequenceDiagram
  participant W as Widget (iframe)
  participant A as Chat API
  participant O as Orchestrator
  W->>A: POST /messages { clientMessageId, text }
  A->>O: start response r_7
  O-->>A: tokens
  A-->>W: start, delta(offset 0), delta(offset 10) ...
  Note over W,A: network drops at length 1200
  W->>W: save partial text to IndexedDB
  W->>A: GET /responses/r_7/stream?offset=1200 (backoff + jitter)
  A-->>W: delta(offset 1180, overlap trimmed) ... done(length 1834)
  W->>W: status complete, announce once
```

### Если интервьюер уходит в бэкенд

1. **Шлюз** проверяет токен виджета, тенант хоста и квоты; держит долгие HTTP-соединения (таймауты простоя больше heartbeat).
2. **Оркестратор** собирает контекст (история, контекст страницы), вызывает модель и инструменты, пишет поток в буфер ответа.
3. **Буфер ответа** — журнал по `responseId` с TTL (например, в памяти с репликой): из него отдаются возобновления и повторные подключения.
4. **Отмена** доходит до генерации, чтобы освободить ускорители.
5. **Инструменты** — отдельный сервис с машиной состояний вызова и идемпотентностью; действия с побочными эффектами — только после решения пользователя.
6. **Изоляция тенантов:** лимиты на хост и на пользователя, чтобы один сайт не съел общую ёмкость.

### Эксплуатация

**Метрики и логирование**

- TTFT, токенов в секунду, полное время ответа (p50, p95), по регионам и хостам.
- Доля оборванных потоков, успешных возобновлений, отмен, повторов, ошибок по кодам.
- Влияние на хоста: размер загрузчика, LCP и INP хоста с виджетом и без (A/B).
- Long tasks во время потока; CLS при завершении сообщения.
- Качество: лайки и дизлайки, повторы, копирование ответа.

**Тестирование**

- Модульные тесты парсера событий и применения кусков (обрывы, повторы, пропуски).
- e2e на тестовых страницах хоста с агрессивным CSS и строгим CSP.
- Фейковый сервер потока с управляемыми задержками и обрывами.
- Доступность: клавиатура внутри iframe, фокус при открытии и закрытии, объявления.

**Безопасность и приватность**

- Проверка origin в обе стороны; список разрешённых хостов на тенант.
- Markdown → санитайзер; никакого `innerHTML` из ответа модели без очистки.
- Строгий CSP внутри iframe; `sandbox` на iframe с нужными разрешениями.
- Контекст страницы — только то, что хост явно передал.

### Где попросят написать код

**1. Парсер потока событий (формат SSE) поверх `fetch`**

```js
// Feed text chunks from a ReadableStream; calls onEvent({ type, data, id }) for each complete event.
export function createSSEParser(onEvent) {
  let buffer = '';
  let data = [];
  let type = '';
  let lastEventId = '';
  function handleLine(line) {
    if (line === '') {                                   // blank line ends an event
      if (data.length) onEvent({ type: type || 'message', data: data.join('\n'), id: lastEventId });
      data = [];
      type = '';
      return;
    }
    if (line.startsWith(':')) return;                    // comment, e.g. heartbeat
    const i = line.indexOf(':');
    const field = i === -1 ? line : line.slice(0, i);
    let value = i === -1 ? '' : line.slice(i + 1);
    if (value.startsWith(' ')) value = value.slice(1);
    if (field === 'data') data.push(value);
    else if (field === 'event') type = value;
    else if (field === 'id' && !value.includes('\0')) lastEventId = value;
  }
  return {
    push(chunk) {
      buffer += chunk;
      const re = /\r\n|\r|\n/g;
      let start = 0;
      let m;
      while ((m = re.exec(buffer))) {
        if (m[0] === '\r' && m.index === buffer.length - 1) break;   // "\r" may be the first half of "\r\n"
        handleLine(buffer.slice(start, m.index));
        start = re.lastIndex;
      }
      buffer = buffer.slice(start);                      // keep the unfinished line for the next chunk
    },
    get lastEventId() { return lastEventId; },
  };
}
```

**2. Применение событий к попытке с возобновлением по смещению**

```js
// attempt: { status, text }; event: { type: 'delta', offset, text } | { type: 'done', length } | { type: 'error', retryable }.
// Returns { attempt, resumeFrom }: resumeFrom is a number when we must reconnect from that offset.
export function applyStreamEvent(attempt, event) {
  const finished = ['complete', 'failed', 'cancelled'];
  if (finished.includes(attempt.status)) return { attempt, resumeFrom: null };   // late events after stop are dropped
  const have = attempt.text.length;
  if (event.type === 'delta') {
    if (event.offset > have) return { attempt, resumeFrom: have };               // gap
    const fresh = event.text.slice(have - event.offset);                          // trim overlap after a resume
    if (!fresh) return { attempt, resumeFrom: null };
    return { attempt: { ...attempt, status: 'streaming', text: attempt.text + fresh }, resumeFrom: null };
  }
  if (event.type === 'done') {
    if (event.length > have) return { attempt, resumeFrom: have };               // ended but we missed the tail
    return { attempt: { ...attempt, status: 'complete' }, resumeFrom: null };
  }
  if (event.type === 'error') {
    return { attempt: { ...attempt, status: 'failed', error: { retryable: !!event.retryable } }, resumeFrom: null };
  }
  return { attempt, resumeFrom: null };
}
```

### Follow-up вопросы

1. **Модель предлагает действие, пользователь кликает «Разрешить» дважды или в двух вкладках. Как выполнить один раз?**
   Ориентир: решение по `toolCallId`, атомарный переход на сервере, на повтор — текущее состояние.
2. **Пользователь ушёл со страницы посередине ответа. Что он увидит, когда вернётся?**
   Ориентир: сервер дописал ответ; клиент показывает кэш и продолжает со смещения или грузит готовый.
3. **Почему не `EventSource`?**
   Ориентир: нужен POST с телом и заголовком авторизации; формат SSE оставляем, транспорт — `fetch`.
4. **Как остановка ответа экономит ресурсы на сервере?**
   Ориентир: abort на клиенте не гарантирует остановку генерации; нужен явный cancel до оркестратора.
5. **Корпоративный прокси буферизует ответ, и токены приходят пачкой в конце. Что делать?**
   Ориентир: heartbeat, заголовки против буферизации, детект «нет первого байта за N секунд» и откат на long polling кусками.
6. **Как измерить, что виджет не ухудшил страницу хоста?**
   Ориентир: A/B по LCP и INP хоста, размер загрузчика, загрузка iframe в простое.
7. **Как отрисовать незакрытый блок кода и таблицу посреди потока?**
   Ориентир: перепарсивать только последний блок, незакрытый код показывать как код, таблицу — по готовым строкам.
8. **Как сделать виджет доступным, если он в iframe?**
   Ориентир: `title` у iframe, перенос фокуса при открытии и возврат при закрытии, Escape, `aria-busy` и одно объявление.
9. **Хост хочет передать контекст страницы. Какие риски?**
   Ориентир: передавать только явно разрешённые поля, лимит размера, контекст не как инструкция модели (prompt injection).

### Частые ошибки

- Рендерить весь ответ заново на каждый токен.
- Считать, что abort останавливает генерацию.
- Повтор запроса без ключа идемпотентности — два ответа.
- Повтор ответа перезаписывает предыдущий.
- Подтверждение инструмента как обычный клик без серверной гарантии.
- Встраивание прямо в DOM хоста без изоляции.
- `innerHTML` из markdown без санитайзера.
- Читалка зачитывает каждый токен.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Встраивание | «скрипт на странице» | загрузчик + iframe, токен от хоста, origin, ленивое приложение | плюс версии протокола, разделение хранилища, влияние на хоста в A/B |
| Поток | «WebSocket» | fetch + события, смещения, возобновление, cancel на сервере | плюс буфер ответа и прокси, откат на другой транспорт |
| Рендер | перерисовка на токен | рендер раз в кадр, последний блок, санитайзер, прокрутка, доступность | плюс инкрементальный парсер и бюджеты long tasks |
| Состояния | флаги | машина состояний, попытки, идемпотентные tool calls | плюс модель ошибок и продуктовые метрики качества |

### Чек-лист самопроверки

- [ ] Изоляция от хоста и авторизация без сторонних cookie.
- [ ] Протокол потока и почему не `EventSource`.
- [ ] Возобновление по смещению и отмена на сервере.
- [ ] Рендер раз в кадр и только последний блок.
- [ ] Машина состояний и повтор как новая попытка.
- [ ] Идемпотентное подтверждение инструмента.
- [ ] Частичный ответ при уходе со страницы.
- [ ] Метрики: TTFT, обрывы, влияние на хоста.

### Источники

- [PracHub · Design an embeddable streaming chat interface](https://prachub.com/interview-questions/design-an-embeddable-streaming-chat-interface) — постановка пересказана своими словами.
- [PracHub · Gemini request path from user prompt to grounded streamed answer](https://prachub.com/interview-questions/gemini-request-path-architecture-from-user-prompt-to-grounded-streamed-answer)
- [WHATWG HTML · Server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html) — формат событий для парсера.
- [MDN · Streams API](https://developer.mozilla.org/en-US/docs/Web/API/Streams_API)
- [MDN · Storage partitioning](https://developer.mozilla.org/en-US/docs/Web/Privacy/Guides/State_Partitioning)
