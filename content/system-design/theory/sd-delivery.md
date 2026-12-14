---
id: sd-delivery
status: draft
checked: 2026-12-14
---

# Доставка и повторы

## Зачем на интервью

В чате, уведомлениях и оплате интервьюер спросит: «связь оборвалась после отправки — что дальше?». По ответу видно, понимаете ли вы, что сеть теряет и дублирует сообщения, и умеете ли сделать повтор безопасным, а статус — честным. Методы, статусы и `Retry-After` — в [Базе](../../base/internet.md).

## Ключевые идеи

- **Сеть даёт at-most-once или at-least-once; «ровно один раз» собирают из повторов и дедупликации.** По таймауту не узнать, дошёл ли запрос, поэтому клиент повторяет, а сервер делает повтор безвредным. [Stripe · Idempotency](https://stripe.com/blog/idempotency)
  - **Don't:** "We guarantee exactly-once delivery." — интервьюер спросит про обрыв после записи на сервере, и ответа не будет.
  - **Do:** "At-least-once on the wire, deduplicated by an idempotency key, so the user sees the effect once."
- **Ключ идемпотентности создают до первой попытки и не меняют при повторах.** Сервер хранит «ключ → результат» и на повтор отдаёт сохранённое. [Stripe API · Idempotent requests](https://docs.stripe.com/api/idempotent_requests)
  - **Don't:** `crypto.randomUUID()` внутри функции повтора — каждая попытка с новым ключом, двойное списание.
  - **Do:**
    ```js
    const key = crypto.randomUUID(); // once, stored with the action
    const headers = { 'Idempotency-Key': key };
    await retry(() =>
      fetch('/orders', { method: 'POST', headers, body }));
    ```
- **Повторы — с экспоненциальной задержкой, jitter и лимитом.** Одновременные повторы тысяч клиентов добивают поднимающийся сервер; jitter разносит их во времени. [AWS · Exponential Backoff and Jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/)
  - **Don't:** `catch { setTimeout(send, 1000) }` на любой ответ — 400 повторяется вечно, а после сбоя все клиенты бьют в одну секунду.
  - **Do:** `delay = random(0, min(cap, base * 2 ** attempt))`; повторять сетевые ошибки, 5xx и 429 (после `Retry-After`); после N попыток — `failed` и «Повторить».
- **Получатель дедуплицирует по id и упорядочивает по номеру от сервера.** At-least-once значит, что событие придёт дважды и не по порядку, а часы клиента порядок не задают. [Stripe · Webhooks](https://docs.stripe.com/webhooks)
  - **Don't:** `messages.push(e.message)` и сортировка по `createdAt` с телефона — дубль после переподключения, часы устройства врут.
  - **Do:** `Map` по `serverId`; порядок по `seq` сервера; `eventSeq <= last` — пропустить, `> last + 1` — догнать по курсору.
- **Отправка оптимистична, статус — честный.** Сообщение сразу в ленте, а ack сервера связывает `clientId` с `serverId` и `seq`; из очереди задачу убирают только по ack. [React · useOptimistic](https://react.dev/reference/react/useOptimistic)
  - **Don't:** блокировать ввод до ответа или удалять сообщение при ошибке — пользователь теряет текст и шлёт заново.
  - **Do:** `{ localId, clientId, status: 'sending' }` сразу; ack → `sent`; конечная ошибка → `failed`, текст на месте, «Повторить» с тем же `clientId`.
- **Push-уведомление — сигнал, а не канал доставки.** Push-сервис может задержать, сбросить по истечении TTL или доставить дважды; данные клиент берёт синхронизацией. [MDN · Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API)
  - **Don't:** считать сообщение доставленным, раз push отправлен, и брать данные только из payload — пропущенный push оставляет дыру в истории.
  - **Do:** payload `{ conversationId, eventSeq }` и текст для показа; повторы схлопывает `tag` в `showNotification`; при открытии — догон по курсору.

## Варианты и компромиссы

| Подход | Когда брать | Цена | Пример задачи |
|---|---|---|---|
| At-most-once: отправил и забыл (`sendBeacon`, тики прогресса) | потеря одного события допустима | изредка теряются данные | [Watch History and Resume](../cards/ex-15-watch-history-resume/design.md) |
| At-least-once + дедупликация по id у получателя | события и уведомления, где дубль хуже задержки | хранить увиденные id или курсор | [Notification System](../cards/ex-07-notification-system/design.md) |
| Ключ идемпотентности + сохранённый результат | создание: сообщение, заказ, платёж | хранилище ключей с TTL, гонка двух одновременных попыток | [Chat Application](../cards/w07-d1-chat-app/design.md) |
| Номера от одного владельца + курсор `afterSeq` | порядок важен, пропуск надо заметить | один писатель на поток, догон после разрыва | [Real-Time Chess](../cards/ex-24-chess-matchmaking/design.md) |

**По умолчанию:** at-least-once с ключом от клиента и дедупликацией на сервере, порядок по серверному `seq`, курсор для догона, backoff с jitter. At-most-once — только для телеметрии.

## Ответ уровня L5

Фразы, которые можно сказать вслух:

1. "A timeout doesn't tell me whether the request landed, so the client retries and the server makes the retry harmless."
2. "The client generates an idempotency key before the first attempt and reuses it on every retry."
3. "Retries use exponential backoff with full jitter and a cap, and only for network errors, 5xx and 429."
4. "Order comes from a server-assigned sequence number, and a gap triggers a catch-up from the last cursor."
5. "Push notifications are only a hint to sync; the source of truth is the event log."

| Слабо (L4) | L5 |
|---|---|
| «повторим, если не получилось» | что повторять, с каким ключом, сколько раз и с какой задержкой |
| обещает exactly-once | at-least-once плюс дедупликация, эффект один раз |
| порядок по времени клиента | `seq` от сервера, курсор, обработка пропусков |
| статусы `sending`/`sent` без `failed` | честная ошибка, текст сохранён, повтор с тем же ключом |

## Частые ошибки

| Don't | Do | Почему |
|---|---|---|
| Два сообщения подряд отправлять параллельно | одно в полёте на разговор | повтор первого приходит после второго — порядок ломается |
| Ключ идемпотентности без привязки к телу | сервер сверяет тело и отвечает ошибкой на другое тело с тем же ключом | баг клиента молча возвращает чужой результат |
| Ack до записи в хранилище | ack только после записи | падение сервера после ack теряет «подтверждённое» |
| Статус откатывается: `read` → `delivered` | статусы только растут | поздний дубль события портит интерфейс |
| Слать последнее событие при закрытии вкладки обычным `fetch` | `fetch(…, { keepalive: true })` или `sendBeacon` | запрос обрывается вместе со страницей |

## Проверь себя

1. **Ответ на `POST /messages` не пришёл. Что делает клиент и что сервер?**
   Ориентир: клиент повторяет с тем же `clientId`; сервер находит его и возвращает уже созданное; в ленте одна строка.
2. **Почему jitter, а не просто экспонента?**
   Ориентир: без jitter клиенты, упавшие одновременно, повторяют одновременно и снова роняют сервер.
3. **Пришло событие с `eventSeq` 105, а последнее — 102. Что делать?**
   Ориентир: не применять, запросить пропущенное с курсора 102, затем применить по порядку.
4. **Какие ответы нельзя повторять автоматически?**
   Ориентир: 4xx кроме 408 и 429 — повтор даст ту же ошибку; показать её пользователю.
5. **Пользователь отключил уведомления. Как он узнает о новом сообщении?**
   Ориентир: при открытии клиент догоняет по курсору; push — ускоритель, а не единственный путь.

## Источники

**Прочитать (20 минут)**

- [Stripe · Designing robust and predictable APIs with idempotency](https://stripe.com/blog/idempotency) — ключи, повторы и backoff.
- [AWS Architecture Blog · Exponential Backoff and Jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/)

**Справка**

- [IETF · The Idempotency-Key HTTP Header Field (draft)](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/)
- [Stripe API · Idempotent requests](https://docs.stripe.com/api/idempotent_requests)
- [MDN · Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API)
- [RFC 8030 · Generic Event Delivery Using HTTP Push](https://www.rfc-editor.org/rfc/rfc8030) — TTL и срочность push-сообщений.
