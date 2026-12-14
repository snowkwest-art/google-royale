---
id: sd-client-cache
status: draft
checked: 2026-12-14
---

# Клиентский кеш

## Зачем на интервью

В любой задаче с данными — лента, почта, поиск — интервьюер спрашивает, что будет при «назад», повторном открытии и после изменения. По ответу видно, различаете ли вы слои кеша и знаете ли, кто и когда его сбрасывает. Механика `Cache-Control` и `ETag` — в «Базе»: [Как работает интернет](../../base/internet.md).

## Ключевые идеи

- **Сначала назвать слой.** HTTP-кеш и CDN работают по заголовкам и не знают о сущностях; кеш в памяти знает сущности, но живёт до перезагрузки; IndexedDB переживает перезагрузку. [MDN · HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching)
  - **Don't:** "I'll add a cache." — без слоя, ключа и срока это не решение.
  - **Do:** "Shared responses are cached at the CDN, entities live in an in-memory query cache, and the inbox survives reloads in IndexedDB."
- **Ключ кеша — всё, от чего зависит ответ.** Забытый параметр показывает чужие данные, лишний даёт промахи. [TanStack Query · Query Keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys)
  - **Don't:** `useQuery({ queryKey: ['orders'], queryFn: () => fetchOrders(filter) })` — после смены фильтра виден старый список.
  - **Do:** `queryKey: ['orders', { filter, page }]`; в URL — канонический порядок параметров, чтобы один запрос давал один ключ.
- **Stale-while-revalidate: показать сразу, обновить в фоне.** Пользователь видит данные мгновенно, свежесть догоняет за один запрос. Так работают и директива HTTP, и `staleTime` в кеше запросов. [web.dev · stale-while-revalidate](https://web.dev/articles/stale-while-revalidate)
  - **Don't:** спиннер при каждом возврате на экран — данные сбрасываются до ответа.
  - **Do:** `Cache-Control: max-age=60, stale-while-revalidate=600`; в клиенте `staleTime` по типу данных: справочник — минуты, баланс и наличие — ноль.
- **Мутация сама говорит, что устарело.** Кеш не узнаёт о записи сам: после мутации запись обновляют ответом сервера или инвалидируют связанные запросы. [TanStack Query · Invalidations from Mutations](https://tanstack.com/query/latest/docs/framework/react/guides/invalidations-from-mutations)
  - **Don't:** после `POST /comments` ждать, пока список устареет сам, — автор не видит свой комментарий.
  - **Do:**
    ```ts
    onSuccess: (comment) => {
      queryClient.setQueryData(['comment', comment.id], comment);
      queryClient.invalidateQueries({
        queryKey: ['comments', comment.postId],
      });
    }
    ```
- **Нормализация — когда сущность видна во многих местах.** Запись по `id` обновляет все списки разом; цена — код слияния, сборка списков из id и чистка сирот. [Apollo Client · Caching overview](https://www.apollographql.com/docs/react/caching/overview)
  - **Don't:** разбирать на сущности каждый ответ «на всякий случай» — сложность без выигрыша там, где данные видны в одном месте.
  - **Do:** кеш по запросу по умолчанию; нормализованный — когда пост, письмо или карточка видны в нескольких списках и часто меняются.
- **Постоянный кеш — база данных с миграциями.** Квота ограничена, браузер может вытеснить данные, а схема меняется с релизами. [MDN · Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
  - **Don't:** класть в IndexedDB ответ API как есть, без версии, — после релиза старый формат ломает рендер.
  - **Do:** версия схемы и миграция в `onupgradeneeded`, лимит (последние N дней), `navigator.storage.persist()` для важного.

## Варианты и компромиссы

| Подход | Когда брать | Цена | Пример задачи |
|---|---|---|---|
| HTTP-кеш и CDN: `Cache-Control`, `ETag` | общие ответы, статика, страницы без личных данных | ключ — только URL; сброс — сроком или очисткой CDN | [Restaurant Chain Website](../cards/ex-01-restaurant-website/design.md) |
| Кеш запросов в памяти: ответ по ключу, LRU и TTL | поиск, фильтры, мгновенное «назад» | одна сущность в двух ответах может расходиться | [Search Autocomplete](../cards/w04-d1-autocomplete/design.md) |
| Нормализованный стор: сущности по `id`, списки id | лента, почта, доска: сущность в нескольких местах | слияние, чистка, сложнее отладка | [News Feed](../cards/w05-d1-news-feed/design.md) |
| Постоянный кеш в IndexedDB | быстрый старт, офлайн | миграции, квоты, вытеснение, приватность | [Email Client](../cards/w07-d2-email-client/design.md) |

**По умолчанию:** заголовки HTTP для общих ответов и кеш запросов в памяти со stale-while-revalidate и инвалидацией после мутаций. Нормализация — когда сущность видна в нескольких списках, IndexedDB — когда в требованиях быстрый старт или офлайн.

## Ответ уровня L5

Фразы, которые можно сказать вслух:

1. "There are three cache layers: HTTP and CDN for shared responses, an in-memory query cache, and IndexedDB so the inbox survives reloads."
2. "The cache key is everything the response depends on: user, filters, page and locale."
3. "I show cached data immediately and revalidate in the background, so going back is instant."
4. "Every mutation declares what it invalidates; for a like I update the normalized entity directly."
5. "Personalized responses are private and never reach the CDN."

| Слабо (L4) | L5 |
|---|---|
| «добавим кеш» | слой, ключ, срок и кто сбрасывает |
| сброс всего кеша после любой записи | точечное обновление записи или инвалидация по ключу |
| нормализует всё подряд | нормализует, когда сущность видна в нескольких местах |
| не думает о выходе из аккаунта и релизах | чистка при выходе, версия схемы, квоты |

## Частые ошибки

| Don't | Do | Почему |
|---|---|---|
| Личный ответ с `Cache-Control: public` | `private` или `no-store`; общее — отдельным запросом | CDN отдаст чужие данные другому пользователю |
| `Map` без лимита на всю сессию | LRU с лимитом записей и TTL | память вкладки растёт, старое не уходит |
| Серверные данные и в кеше запросов, и в глобальном сторе | один владелец — кеш запросов | две копии расходятся после первой мутации |
| После выхода кеш и IndexedDB остаются | `queryClient.clear()`, удалить базу и кеши Service Worker | следующий пользователь устройства видит чужие письма |
| Ответ с `Last-Modified`, но без `Cache-Control` | явно задать `max-age` или `no-cache` | браузер сам считает срок свежести по эвристике и показывает старое |

## Проверь себя

1. **Список фильтруется по статусу, а ключ кеша — `['orders']`. Что увидит пользователь?**
   Ориентир: после смены фильтра — список прошлого фильтра; в ключ входят все параметры запроса.
2. **Чем `no-cache` отличается от `no-store`?**
   Ориентир: `no-cache` хранит, но перед использованием перепроверяет (304 по `ETag`); `no-store` не хранит вовсе.
3. **Пользователь лайкнул пост, который виден в ленте и в профиле. Как обновить оба места?**
   Ориентир: в нормализованном сторе — одна запись поста по id; без нормализации — `setQueryData` или инвалидация обоих запросов.
4. **Когда нужен IndexedDB, а когда хватит памяти?**
   Ориентир: когда в требованиях быстрый старт или офлайн; цена — миграции, квоты и чистка при выходе.
5. **Где stale-while-revalidate не подходит?**
   Ориентир: там, где старое значение вредит: баланс, наличие, цена при оформлении — там `staleTime: 0` и проверка на сервере.

## Источники

**Прочитать (20 минут)**

- [MDN · HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching) — свежесть, валидация, ключ кеша.
- [TanStack Query · Caching Examples](https://tanstack.com/query/latest/docs/framework/react/guides/caching) — `staleTime`, `gcTime`, фоновое обновление.

**Справка**

- [RFC 9111 · HTTP Caching](https://www.rfc-editor.org/rfc/rfc9111)
- [RFC 5861 · stale-while-revalidate и stale-if-error](https://www.rfc-editor.org/rfc/rfc5861)
- [Apollo Client · Configuring the cache](https://www.apollographql.com/docs/react/caching/cache-configuration) — нормализация и `keyFields`.
- [MDN · IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
