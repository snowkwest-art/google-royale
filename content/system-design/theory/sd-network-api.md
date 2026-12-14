---
id: sd-network-api
status: draft
checked: 2026-12-14
---

# Сетевой API

## Зачем на интервью

В задаче-приложении шаг «Интерфейсы» из [RADIO](./sd-radio.md) — это список запросов к серверу: что просит экран, как листать, какие бывают ошибки и что будет при повторе. По нему видно, думаете ли вы о сбоях сети и о старых клиентах, а не только об удачном ответе.

## Ключевые идеи

- **Один экран — один запрос.** Бедный ответ даёт 1 + N запросов, лишние поля тратят мобильный трафик. BFF собирает ответ под конкретного клиента. [Sam Newman · Backends For Frontends](https://samnewman.io/patterns/architectural/bff/)
  - **Don't:** `GET /posts`, а потом `GET /users/:id` для каждого автора: 1 + N запросов на один экран.
  - **Do:** `GET /feed?cursor=…&limit=15` → `{ posts, users, nextCursor }`: каждый автор один раз, посты ссылаются по id.
- **Живой список листают курсором, а не номером страницы.** Когда сверху появляются новые элементы, offset сдвигается, и на следующей странице возникают дубли и пропуски. Непрозрачный токен ещё и оставляет серверу свободу реализации. [Google AIP-158 · Pagination](https://google.aip.dev/158)
  - **Don't:** `?offset=40&limit=20` в ленте: пришли новые посты, и вторая страница повторяет конец первой.
  - **Do:** `?pageSize=20&pageToken=…` → `{ items, nextPageToken }`. Номера страниц — только там, где они нужны пользователю или SEO.
- **Ошибка — это данные для кода, а не текст для человека.** По статусу и машинному коду клиент решает, что делать: повторить, подсветить поле или показать новую цену. [RFC 9457 · Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457)
  - **Don't:** `200 { "ok": false, "message": "Цена изменилась" }`: ретраи, кеш и мониторинг посчитают это успехом.
  - **Do:** `409` и `Content-Type: application/problem+json`:
    ```json
    { "type": "https://api.example.com/errors/price-changed",
      "title": "Price changed", "newQuote": { "total": 41200 } }
    ```
- **Повторять мутацию безопасно, только если у неё есть ключ идемпотентности.** По таймауту нельзя понять, дошёл ли запрос; по ключу сервер вернёт первый результат, а не спишет деньги второй раз. Схема повтора — в [«Базе»](../../base/internet.md). [IETF draft · The Idempotency-Key HTTP Header Field](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/)
  - **Don't:** генерировать новый `crypto.randomUUID()` на каждую попытку: тогда ключ ни от чего не защищает.
  - **Do:** создать ключ один раз на действие пользователя (нажатие «Оплатить») и отправлять его со всеми повторами.
- **Совместимость важнее номера версии.** Новое поле ничего не ломает, а переименование или смена смысла ломают старые клиенты. Вкладка со старым бандлом может жить часами. [Google AIP-180 · Backwards compatibility](https://google.aip.dev/180)
  - **Don't:** переименовать `price` в `amount` в том же `/v1`: в открытых вкладках со старым JS всё сломается.
  - **Do:** добавить `amount` и оставить `price`, пока старые клиенты не уйдут; клиент игнорирует незнакомые поля. `/v2` — только для несовместимых изменений.
- **REST, GraphQL или RPC выбирают по клиентам и кешу.** GET в REST кешируют браузер и CDN; GraphQL экономит запросы при многих клиентах, но обычно идёт POST-ом мимо HTTP-кеша. [GraphQL · Learn](https://graphql.org/learn/)
  - **Don't:** "GraphQL, because it's flexible" для одного веб-клиента с пятью запросами: сложность без выгоды.
  - **Do:** "REST with a BFF for one web client; GraphQL if many clients need different shapes of the same data."

## Варианты и компромиссы

| Подход | Когда брать | Цена | Пример задачи |
|---|---|---|---|
| REST-ресурсы и JSON | CRUD, публичное чтение, нужен HTTP-кеш и CDN | если экраны разные: 1 + N запросов или слишком большие ответы | [Search Autocomplete](../cards/w04-d1-autocomplete/design.md) |
| BFF: ответ под экран | один клиент, данные из нескольких сервисов | ещё один сервис; в него расползается бизнес-логика | [Travel Booking Search](../cards/w08-d2-travel-booking-search/design.md) |
| GraphQL | много экранов и клиентов, разные поля одних сущностей | HTTP-кеш только через persisted queries; стоимость запросов и N+1 на сервере | [News Feed](../cards/w05-d1-news-feed/design.md) |
| RPC-методы и долгие операции: `POST …:cancel`, `202` + опрос статуса | действие, а не ресурс; работа дольше одного запроса | у каждого метода своя семантика повтора | [Browser Code Notebook APIs](../cards/ex-18-code-notebook-apis/design.md) |
| Данные как неизменяемые файлы: версия в URL, `immutable` | большой объём только на чтение | нужен манифест версий и пересборка | [Map with 100M Points](../cards/ex-09-map-100m-points/design.md) |

**По умолчанию:** REST и JSON с ответом под экран (BFF, если сервисов много), курсорная пагинация, Problem Details, `Idempotency-Key` на каждой мутации, только совместимые изменения без `/v2`.

## Ответ уровня L5

Фразы, которые можно сказать вслух:

1. "Let me list the requests this screen makes, and what each returns on success and on failure."
2. "The feed uses an opaque cursor, not an offset, so new posts at the top don't cause duplicates."
3. "Every mutation carries an idempotency key created once per user action, so retries after a timeout are safe."
4. "Errors come back as problem details with a machine-readable type, so the client knows whether to retry, fix a field or show a new price."
5. "Changes are additive: old tabs keep working, and a v2 is only for breaking changes."

| Слабо (L4) | L5 |
|---|---|
| перечисляет эндпоинты для удачного сценария | у каждого запроса есть ошибки, повтор и пагинация |
| `?page=2` везде | курсор для живых списков, номера — где нужны пользователю или SEO |
| «при ошибке повторим» | повторяются GET и мутации с ключом, 4xx — нет; backoff с jitter |
| GraphQL или REST — дело вкуса | выбор по числу клиентов, кешу и устройству экранов |

## Частые ошибки

| Don't | Do | Почему |
|---|---|---|
| Деньги числом с плавающей точкой: `19.99` | целое в минимальных единицах и валюта: `{ "amount": 1999, "currency": "EUR" }` | ошибки округления в суммах и сравнениях |
| Дата без зоны: `"2026-12-14 10:00"` | RFC 3339 с зоной или UTC: `"2026-12-14T10:00:00Z"` | клиент в другом поясе покажет не то время |
| 64-битный id числом в JSON | id строкой | `Number` в JS точен только до 2^53, id молча искажается |
| Повторять 400 и 422 | повторять сетевые ошибки, 5xx и 429 по `Retry-After` | 4xx вернётся снова, а шторм ретраев добивает сервер |
| Изменение через GET: `GET /posts/1/delete` | POST или DELETE | GET кешируют, предзагружают и повторяют без спроса |

## Проверь себя

1. **Почему offset ломается в ленте, а в выдаче поиска жилья номера страниц уместны?**
   Ориентир: лента растёт сверху, и страницы сдвигаются. Выдача поиска относительно стабильна, а номер страницы нужен для SEO и перехода «на 3-ю».
2. **`POST /reservations` завершился по таймауту. Что делает клиент?**
   Ориентир: повторяет с тем же `Idempotency-Key` и backoff; сервер вернёт результат первой попытки; пользователю показать «проверяем статус».
3. **Когда GraphQL лучше BFF на REST, и чем он за это платит?**
   Ориентир: много клиентов и экранов с разными полями одних сущностей; цена — HTTP-кеш, стоимость запросов, N+1 на сервере.
4. **Клиент три дня был офлайн, и `GET /history?since=…` вернул 410. Что это значит?**
   Ориентир: сервер больше не хранит изменения с этой точки — нужна полная пересинхронизация ([Email Client](../cards/w07-d2-email-client/design.md)).

## Источники

**Прочитать (20 минут)**

- [Google API Design Guide](https://docs.cloud.google.com/apis/design) — ресурсы, стандартные и собственные методы, ошибки, версии.
- [Как работает интернет](../../base/internet.md) — «База»: методы, статусы, ключ идемпотентности, HTTP-кеш.

**Справка**

- [Google AIP-158 · Pagination](https://google.aip.dev/158)
- [RFC 9457 · Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457)
- [Stripe · Idempotent requests](https://docs.stripe.com/api/idempotent_requests) — ключ идемпотентности на практике.
