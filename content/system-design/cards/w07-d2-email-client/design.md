---
id: w07-d2
slug: email-client
title: Email Client
week: W7
tier: mandatory
level: L1
timer: 45
evidence: C
evidence_note: GreatFrontEnd относит тему к вопросам Google; почтовый клиент — продукт Google, но прямых отчётов о такой задаче в источниках нет
theory: [sd-radio, sd-lists, sd-security, sd-offline, sd-state, sd-network-api]
related:
  algorithms: [W1 хэш-таблица, W8 union-find]
sources:
  - title: GreatFrontEnd · Email Client (e.g. Microsoft Outlook) (разбор по подписке, черновик)
    url: https://www.greatfrontend.com/questions/system-design/email-client-outlook
    used: сверка скоупа; постановка и решение свои
  - title: GreatFrontEnd · Google interview guide
    url: https://www.greatfrontend.com/interviews/company/google/questions-guides
    used: тема в списке фронтенд-дизайнов для Google
---

# Email Client

## Задача

### Prompt

> Design the web client of an email service. Users see their inbox and other folders, read conversations, search, compose and reply with formatting and attachments, and act on many messages at once: archive, delete, label, mark as read. The client should feel instant, keep working with a flaky connection, and display incoming HTML emails safely. Explain the client architecture, how mail is fetched and kept in sync, how emails are rendered, and how composing and sending work.

### Requirements given

- Folders and labels, conversation (thread) view, search.
- Compose, reply, forward with rich text and attachments; drafts saved automatically.
- Bulk actions; keyboard shortcuts.
- Safe rendering of arbitrary HTML emails; protection from tracking.
- Works on unreliable networks; reading recent mail offline.

### Out of scope

- Mail transport (SMTP/IMAP), spam filtering on the server.
- Calendar invites (ex-13), chat.

### Как это может звучать в Google

Формулировки наши (доверие C).

- *Design Gmail's web client.*
- *An email arrives with HTML, CSS and a tracking pixel. Walk me through how you display it safely.*

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | размер ящика, офлайн, цепочки, вложения; темы: синхронизация, список, безопасный рендер, отправка | требования |
| 5–12 | Архитектура | SPA-оболочка, локальный кэш, синхронизатор, рендерер писем в песочнице, очередь отправки | схема |
| 12–17 | Модель данных | сообщение, цепочка, метки, черновик | типы |
| 17–24 | Интерфейсы | список, цепочка, дельта-синхронизация, действия, отправка | API |
| 24–42 | Глубина | рендер HTML, список и действия, синхронизация и офлайн, составление и отправка, поиск | путь письма |
| 42–45 | Итог | метрики и follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Сколько писем в ящике? | пагинация и кэш | десятки тысяч, активные — последние сотни |
| Цепочки писем? | модель | да, как основной вид |
| Офлайн? | хранилище и очередь | чтение последних писем, черновики и отправка из очереди |
| Вложения? | загрузка | до 25 МБ, больше — ссылкой на облако |
| Устройства? | вёрстка | десктоп, адаптив для мобильных |
| Несколько аккаунтов? | разделение данных | один в первой версии |

### Требования и оценки

**Функциональные**

1. Папки и метки, список цепочек с непрочитанными, просмотр цепочки.
2. Действия: архив, удаление, метки, прочитано, отложить; массово; с отменой.
3. Составление: богатый текст, вложения, автосохранение черновиков, отмена отправки.
4. Поиск по ящику с операторами (`from:`, `has:attachment`).

**Нефункциональные**

1. Открытие письма из списка ≤ 100 мс (из кэша), действия — мгновенно (оптимистично).
2. Чужой HTML не выполняет скрипты, не ломает стили приложения, не выдаёт факт прочтения.
3. Черновик не теряется; письмо не уходит дважды.
4. Клавиатура и читалки: полный доступ.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Ящик | 50 тыс. писем | не грузить целиком: страницы по 50 цепочек, кэш последних |
| Строка списка | ~300 Б (отправитель, тема, сниппет, метки) | 1000 строк в IndexedDB ≈ 300 КБ |
| Тело письма | 50 КБ HTML в среднем | грузить при открытии, кэшировать последние сотни |
| Новые письма | десятки в час | push-канал + дельта-синхронизация |
| Вложение | до 25 МБ | загрузка частями с возобновлением |

**Вне скоупа:** транспорт почты, антиспам, календарь.

### Архитектура

```mermaid
flowchart LR
  UI[SPA: folders, thread list, thread view, compose] -->|queries| STORE[Normalized store + IndexedDB cache]
  UI -->|actions: optimistic| ACT[Action queue: archive, label, read; undo]
  ACT --> SYNC[Sync engine: delta by historyId, push channel]
  SYNC <--> API[Mail API]
  UI --> REN[Email renderer: sanitize, sandboxed iframe, image proxy]
  REN --> PROXY[Image proxy]
  UI --> CMP[Composer: rich text editor, draft autosave, attachment uploads]
  CMP --> OUT[Outbox: scheduled send with undo]
  OUT --> API
  PUSH[Push: new mail signal] --> SYNC
```

| Часть | Ответственность |
|---|---|
| Store + IndexedDB | нормализованные цепочки, сообщения, метки; последние страницы и тела — офлайн |
| Action queue | оптимистичные действия с отменой, повторы, порядок по цепочке |
| Sync engine | дельта-синхронизация по `historyId`, сигнал о новых письмах через push-канал |
| Email renderer | санитайзинг, iframe-песочница, прокси изображений |
| Composer | редактор (w09-d2), автосохранение, вложения |
| Outbox | отправка с задержкой для отмены, идемпотентность |

### Модель данных

```ts
type Thread = { id: string; subject: string; snippet: string; participants: string[]; messageIds: string[];
                labelIds: string[]; unread: boolean; lastDate: number; hasAttachments: boolean };
type Message = { id: string; threadId: string; from: Address; to: Address[]; cc: Address[]; date: number;
                 headers: { messageId: string; inReplyTo?: string; references?: string[] };
                 bodyState: 'none' | 'loading' | 'loaded'; html?: string; text?: string; attachments: AttachmentMeta[] };
type Label = { id: string; name: string; type: 'system' | 'user'; unreadCount: number };
type Draft = { id: string; threadId?: string; to: Address[]; subject: string; body: DocJSON; attachmentIds: string[];
               version: number; savedAt?: number };
type SyncState = { historyId: string };   // server change cursor
```

- Список читает только `Thread` (лёгкие поля); тела писем грузятся отдельно.
- Метки — отношение «многие ко многим»; системные папки (входящие, отправленные) тоже метки.

### Интерфейсы

```
GET  /v1/threads?label=INBOX&cursor&limit=50          → { threads, nextCursor }
GET  /v1/threads/:id                                  → { thread, messages (with bodies) }
GET  /v1/history?since=<historyId>                    → { changes: [added | deleted | labelsChanged], historyId } | 410 (too old: full resync)
POST /v1/threads/modify   Idempotency-Key  { threadIds, addLabels, removeLabels }
POST /v1/drafts           { draft } → { id, version };  PUT /v1/drafts/:id { draft, baseVersion } → 409 on stale version
POST /v1/uploads          → resumable upload URL;     POST /v1/drafts/:id/send { sendAt } → { scheduledId };  POST /v1/scheduled/:id/cancel
GET  /v1/search?q=from:anna has:attachment&cursor
WS/SSE /v1/push                                        → { type: 'history', historyId }   (signal only, data via /history)
```

### Глубина

#### Безопасный рендер HTML-писем

- **Проблема.** Письмо — произвольный HTML от незнакомца: скрипты, формы фишинга, CSS, ломающий интерфейс, пиксели слежения, ссылки `javascript:`.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Вставить HTML в страницу | просто | XSS, стили протекают в приложение |
| Только текстовая версия | безопасно | многие письма нечитаемы |
| Санитайзер + iframe-песочница без скриптов + прокси изображений | безопасно и похоже на оригинал | высота iframe, ссылки, производительность |

- **Выбор и почему.** Сервер и клиент санитайзят HTML по белому списку (без скриптов, форм, обработчиков, `<base>`, опасных CSS вроде `position: fixed`). Рендер в `<iframe sandbox="allow-popups allow-popups-to-escape-sandbox" srcdoc>` — без `allow-scripts` и без `allow-same-origin`, со строгим CSP внутри. Изображения переписываются на прокси: он скачивает их без cookie и IP пользователя (письмо не узнает о прочтении); внешние изображения от неизвестных отправителей — по кнопке. Ссылки открываются в новой вкладке через страницу-предупреждение для подозрительных доменов. Высота iframe — по сообщению от родителя после измерения документа.
- **Цена решения.** Часть оформления теряется; прокси изображений — серверная инфраструктура.
- **Как измерить.** Тесты на корпусе писем (рассылки, фишинг); попытки XSS; время рендера письма.
- **Ответ за минуту.** «Санитайзер по белому списку, iframe-песочница без скриптов и same-origin со строгим CSP, изображения через прокси без cookie — нет слежения».

#### Список цепочек и действия

- **Проблема.** Ящик на десятки тысяч писем, массовые действия по сотням, мгновенная реакция, отмена.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Номера страниц | просто | новые письма сдвигают страницы |
| Курсорная пагинация + виртуализация списка | стабильно, быстро | сложнее «перейти к странице 50» |
| Ждать сервера на каждое действие | просто | медленно ощущается |
| Оптимистичные действия с отменой и повторами | мгновенно | откат при ошибке |

- **Выбор и почему.** Курсорная пагинация по `lastDate`, бесконечная прокрутка с виртуализацией (строки одинаковой высоты). Действие сразу меняет стор (цепочка исчезает из «Входящих»), тост «Перемещено в архив. Отменить» на ~5 с; запрос с ключом идемпотентности уходит сразу, «отменить» отправляет обратное действие. Массовое выделение «все 3 412 в папке» — запрос по фильтру на сервере, а не по списку id. Горячие клавиши (`e` архив, `j/k` навигация) с подсказкой по `?`; фокус управляется роуминг-табиндексом.
- **Цена решения.** Откат при ошибке; согласование с синхронизацией (действие пришло из другой вкладки).
- **Как измерить.** INP при прокрутке и действиях; доля откатов; использование клавиатуры.
- **Ответ за минуту.** «Курсорная пагинация и виртуализация; действия оптимистичные с отменой и ключом идемпотентности; массовые по всем — фильтром на сервере».

#### Синхронизация и офлайн

- **Проблема.** Новые письма, действия с телефона, удаления — клиент должен быстро узнавать об изменениях и не перекачивать ящик.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Перезагружать список по таймеру | просто | трафик, задержка, мерцание |
| Push с данными писем | быстро | тяжёлые сообщения, пропуски при обрыве |
| Push-сигнал + дельта по курсору истории (`historyId`) | точно, дёшево, переживает обрывы | курсор и журнал изменений на сервере |

- **Выбор и почему.** Push-канал только сигнализирует «история изменилась»; клиент запрашивает `/history?since=historyId` и применяет изменения к стору и IndexedDB. Если курсор слишком старый (410) — перезагрузка видимых папок. Офлайн: последние страницы и тела открытых писем — в IndexedDB; действия и отправка — в очереди с повтором при появлении сети; черновики — локально и на сервере.
- **Цена решения.** Журнал изменений на сервере; аккуратное применение дельт к нормализованному стору.
- **Как измерить.** Задержка появления нового письма; доля полных пересинхронизаций; размер кэша.
- **Ответ за минуту.** «Push только как сигнал, данные — дельтой по historyId; слишком старый курсор — перезагрузка видимого; офлайн — кэш последнего и очередь действий».

#### Составление и отправка

- **Проблема.** Черновик не должен теряться, два окна черновика не должны перезатирать друг друга, письмо не должно уйти дважды, пользователь хочет «отменить отправку».
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Сохранять черновик по кнопке | просто | потери |
| Автосохранение с дебаунсом и версией черновика | без потерь, конфликты видны | 409 при правке в двух местах |
| Отмена отправки на клиенте (таймер) | просто | закрыл вкладку — письмо не ушло или ушло без контроля |
| Отправка с `sendAt` на сервере, отмена — запросом | надёжно | серверная очередь |

- **Выбор и почему.** Редактор — w09-d2. Автосохранение: дебаунс 2 с, локально сразу, на сервер с `baseVersion`; 409 — показать «черновик изменён в другом окне». Вложения грузятся сразу при добавлении, параллельно и возобновляемо; отправка доступна, когда загрузки закончены. «Отправить» = `send { sendAt: now + 5 s }` с ключом идемпотентности (id черновика); «Отменить» = `cancel` до `sendAt`. Письмо остаётся в «Исходящих», пока сервер не подтвердил.
- **Цена решения.** Серверная очередь отложенной отправки; версии черновиков.
- **Как измерить.** Потерянные черновики (жалобы), дубли отправки (ноль), использование отмены.
- **Ответ за минуту.** «Автосохранение с версией, вложения грузятся сразу, отправка — с sendAt на сервере и ключом черновика, отмена — запросом до sendAt».

#### Поиск

- **Проблема.** Поиск по всему ящику с операторами, быстрые подсказки, офлайн-поиск по кэшу.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Только серверный поиск | полный ящик | без сети не работает |
| Только локальный | быстро, офлайн | только кэшированные письма |
| Сервер — основной, локальный — мгновенные подсказки и офлайн | лучшее из обоих | две реализации |

- **Выбор и почему.** Поле поиска с подсказками (w04-d1): контакты и недавние запросы — локально, мгновенно; результаты — с сервера (полнотекстовый индекс), с отменой устаревших запросов. Операторы разбираются на клиенте в чипы-фильтры и отправляются структурированно. Офлайн — поиск по кэшу с пометкой «только загруженные письма».
- **Цена решения.** Парсер операторов, синхронизация синтаксиса с сервером.
- **Как измерить.** Время до результатов, доля использования операторов, клики по результатам.
- **Ответ за минуту.** «Подсказки локально, результаты с сервера с отменой устаревших, операторы — чипы, офлайн — поиск по кэшу с пометкой».

```mermaid
sequenceDiagram
  participant S as Server
  participant C as Client sync
  participant R as Renderer
  participant P as Image proxy
  S-->>C: push { historyId: 9071 }
  C->>S: GET /history?since=9064
  S-->>C: added thread t42
  C->>C: update store + IndexedDB, unread count
  Note over C,R: user opens t42
  C->>S: GET /threads/t42
  S-->>C: messages with sanitized HTML
  C->>R: srcdoc in sandboxed iframe (no scripts, no same-origin)
  R->>P: images via proxy URLs (no cookies, no user IP)
```

### Если интервьюер уходит в бэкенд

1. **Хранилище:** письма по пользователю (шард по `user_id`), метки как индекс, журнал изменений с монотонным `historyId`.
2. **Цепочки:** группировка по заголовкам `References`/`In-Reply-To` и нормализованной теме — при приёме письма.
3. **Поиск:** полнотекстовый индекс на пользователя, обновляется асинхронно.
4. **Отложенная отправка:** очередь с `sendAt`, идемпотентность по id черновика.

### Эксплуатация

**Метрики и логирование**

- Время открытия письма (из кэша и с сети), INP списка, время появления нового письма.
- Откаты оптимистичных действий, 409 черновиков, ошибки отправки.
- Ошибки рендера писем, блокировки изображений, срабатывания предупреждений о ссылках.

**Тестирование**

- Корпус реальных писем для визуальных тестов рендера; тесты санитайзера на векторах XSS.
- e2e офлайн: действия и отправка из очереди, конфликт черновиков.
- Клавиатурная навигация и читалки.

**Безопасность и приватность**

- Песочница и CSP для писем, прокси изображений, предупреждения о фишинге.
- Токены — `HttpOnly`-cookie; CSRF-защита для изменяющих запросов.
- Кэш в IndexedDB удаляется при выходе; на общих компьютерах — без офлайна.

### Где попросят написать код

**1. Группировка писем в цепочки по заголовкам (union-find)**

```js
// messages: [{ id, messageId, inReplyTo?, references?: string[], date }].
// Messages connected through Message-ID / In-Reply-To / References end up in one thread.
export function buildThreads(messages) {
  const parent = new Map();
  const add = (x) => { if (!parent.has(x)) parent.set(x, x); };
  const find = (x) => {
    while (parent.get(x) !== x) {
      parent.set(x, parent.get(parent.get(x)));   // path halving
      x = parent.get(x);
    }
    return x;
  };
  const union = (a, b) => {
    add(a);
    add(b);
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };
  for (const m of messages) {
    add(m.messageId);
    for (const ref of [...(m.references ?? []), ...(m.inReplyTo ? [m.inReplyTo] : [])]) union(m.messageId, ref);
  }
  const groups = new Map();
  for (const m of messages) {
    const root = find(m.messageId);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(m);
  }
  return [...groups.values()]
    .map((list) => list.sort((a, b) => a.date - b.date))
    .sort((a, b) => b[b.length - 1].date - a[a.length - 1].date)          // newest activity first
    .map((list) => ({ ids: list.map((m) => m.id), lastDate: list[list.length - 1].date }));
}
```

**2. Отправка с окном отмены**

```js
// The same logic runs where the message waits (ideally the server, keyed by draft id).
// Timers are injectable for tests.
export function createSendQueue(send, { delayMs = 5000, setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  const pending = new Map();                       // draftId -> timer
  return {
    schedule(draft) {
      if (pending.has(draft.id)) return false;     // double click or second tab
      const timer = setTimer(() => {
        pending.delete(draft.id);
        send(draft);
      }, delayMs);
      pending.set(draft.id, timer);
      return true;
    },
    undo(draftId) {
      const timer = pending.get(draftId);
      if (timer === undefined) return false;       // too late: already sent
      clearTimer(timer);
      pending.delete(draftId);
      return true;
    },
    get pendingCount() { return pending.size; },
  };
}
```

### Follow-up вопросы

1. **Письмо содержит `<style>`, ломающий весь интерфейс.**
   Ориентир: iframe изолирует стили; санитайзер убирает опасные свойства.
2. **Как не дать отправителю узнать, что письмо прочитано?**
   Ориентир: прокси изображений без cookie и IP, блокировка внешних изображений у неизвестных отправителей.
3. **Пользователь заархивировал цепочку, а сервер вернул ошибку.**
   Ориентир: откат в сторе, сообщение, повтор; идемпотентность.
4. **Черновик открыт на ноутбуке и телефоне.**
   Ориентир: версия черновика, 409, выбор версии или слияние.
5. **Пользователь закрыл вкладку сразу после «Отправить».**
   Ориентир: отправка с `sendAt` на сервере — уйдёт; клиентский таймер — не уйдёт или уйдёт без возможности отмены.
6. **Как отображать цепочку из 200 писем?**
   Ориентир: свернуть прочитанные, развернуть последние и непрочитанные, тела грузить лениво.
7. **Сделать офлайн-режим для ящика на 50 тыс. писем.**
   Ориентир: только последние N дней, лимит квоты, `persist()`, индекс поиска по кэшу.
8. **Как сделать почту доступной?**
   Ориентир: список как `grid` или список с роуминг-фокусом, горячие клавиши с отключением, объявления действий, заголовки в цепочке.

### Частые ошибки

- HTML письма в DOM приложения.
- iframe с `allow-scripts` и `allow-same-origin` одновременно — песочница бесполезна.
- Загружать изображения напрямую — слежение.
- Номера страниц при постоянно приходящих письмах.
- Ждать сервера на каждое действие.
- Отмена отправки только таймером в вкладке.
- Push с полными данными без дельта-синхронизации.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Рендер | `dangerouslySetInnerHTML` | санитайзер + песочница + CSP + прокси изображений | плюс фишинг, корпус тестов, производительность больших писем |
| Список | пагинация | курсор, виртуализация, оптимистичные действия с отменой | плюс массовые действия по фильтру, клавиатура и доступность |
| Синхронизация | опрос | push-сигнал + дельта по historyId, офлайн-кэш | плюс полная пересинхронизация и квоты |
| Отправка | POST | автосохранение с версией, sendAt, идемпотентность | плюс вложения большого размера и восстановление |

### Чек-лист самопроверки

- [ ] Безопасный рендер HTML: санитайзер, песочница, CSP, прокси.
- [ ] Курсорная пагинация и виртуализация.
- [ ] Оптимистичные действия с отменой.
- [ ] Дельта-синхронизация и push-сигнал.
- [ ] Черновики с версиями и вложения.
- [ ] Отмена отправки на сервере.
- [ ] Поиск.
- [ ] Метрики и доступность.

### Источники

- [GreatFrontEnd · Email Client](https://www.greatfrontend.com/questions/system-design/email-client-outlook) — разбор для чтения по своей подписке (черновик на сайте); текст карточки свой.
- [MDN · iframe sandbox](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/iframe#sandbox)
- [RFC 5322 · Internet Message Format](https://www.rfc-editor.org/rfc/rfc5322) — заголовки Message-ID, In-Reply-To, References.
- [OWASP · XSS Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
