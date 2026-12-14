---
id: sd-offline
status: draft
checked: 2026-12-14
---

# Офлайн и синхронизация

## Зачем на интервью

Вопрос «а если пропала сеть?» звучит в чате, почте, редакторе и картах, обычно в «Глубине». По ответу видно, отличаете ли вы кэш оболочки от данных и умеете ли довести правку до сервера без потерь и дублей, а конфликт — до предсказуемого результата.

## Ключевые идеи

- **Локальная база — источник правды для UI, сеть только синхронизирует.** UI читает и пишет в IndexedDB и работает одинаково с сетью и без. [MDN · IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
  - **Don't:** `await api.save(note); setNotes(…)` — без сети правка теряется, UI висит на спиннере.
  - **Do:** правка → IndexedDB → UI перечитывает из базы → синхронизатор отправляет.
- **Правка и задача в outbox пишутся одной транзакцией.** Иначе возможна правка без задачи, которую сервер не увидит; `id` мутации не меняется при повторах. [MDN · IDBDatabase.transaction()](https://developer.mozilla.org/en-US/docs/Web/API/IDBDatabase/transaction)
  - **Don't:** `put('notes')` и `add('outbox')` в разных транзакциях — вкладку закрыли между ними, правка не уйдёт никогда.
  - **Do:**
    ```js
    const tx = db.transaction(['notes', 'outbox'], 'readwrite');
    tx.objectStore('notes').put(note);
    tx.objectStore('outbox').add({
      id: crypto.randomUUID(),
      recordId: note.id,
      baseVersion: note.version,
    });
    tx.oncomplete = () => sync.kick();
    ```
- **Стратегия Service Worker — по типу ресурса.** Оболочка с хэшами в именах — cache-first, ответы API — network-first или stale-while-revalidate, а данные приложения живут в IndexedDB, не в Cache Storage. [web.dev · The Offline Cookbook](https://web.dev/articles/offline-cookbook)
  - **Don't:** cache-first для `/api/*` — пользователь неделями видит старый ответ.
  - **Do:** Workbox: `CacheFirst` для `script`/`style`, `NetworkFirst({ networkTimeoutSeconds: 3 })` для API.
- **Background Sync — бонус, а не механизм доставки.** API есть не во всех браузерах, а `navigator.onLine` не знает, есть ли интернет. [MDN · Background Synchronization API](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API)
  - **Don't:** `if (navigator.onLine) send()` плюс только `sync`-событие — флаг врёт в Wi-Fi без интернета, а без `sync` очередь никто не разбудит.
  - **Do:** очередь уходит при старте, на событие `online`, по таймеру с backoff и по `sync`, где он есть; доступность сети показывает результат запроса.
- **Конфликт — решение продукта, а не библиотеки.** Last-write-wins по объекту молча теряет чужую правку; слияние по полям с общей базой сохраняет независимые правки; CRDT — для совместного текста, см. [Совместное редактирование](./sd-collab.md). [Figma · How multiplayer works](https://www.figma.com/blog/how-figmas-multiplayer-technology-works/)
  - **Don't:** сервер перезаписывает запись целиком последним пришедшим — телефон после двух дней офлайна затирает правки ноутбука.
  - **Do:** мутации по полям с `baseVersion`; сервер сливает трёхсторонне; спор в одном поле — правило плюс пометка «конфликт» у записи.
- **Пользователь видит, где его данные.** Офлайн «сохранено» без статуса синхронизации ничего не значит, а хранилище браузер может вытеснить. [web.dev · Storage for the web](https://web.dev/articles/storage-for-the-web)
  - **Don't:** тост «Ошибка сети» на каждую неудачную попытку — непонятно, пропали ли данные.
  - **Do:** «Офлайн — 12 изменений сохранены на устройстве», пометки конфликтов на записях; при первом запуске `navigator.storage.persist()`.

## Варианты и компромиссы

| Подход | Когда брать | Цена | Пример задачи |
|---|---|---|---|
| Оболочка в Service Worker + кэш последних данных для чтения | читать офлайн, писать — только онлайн | правки офлайн нельзя, данные устаревают | [Email Client](../cards/w07-d2-email-client/design.md) |
| Чтение офлайн + outbox для действий | действия простые и почти без конфликтов: отправить, отметить | очередь, статусы, идемпотентность | [Chat Application](../cards/w07-d1-chat-app/design.md) |
| Полный офлайн: локальная БД, push/pull, слияние по полям | правки часами без сети, несколько устройств | схема и миграции, протокол, UI конфликтов | [Offline-First Client](../cards/ex-11-offline-first-sync/design.md) |
| Явное «скачать для офлайна» | медиа и карты: большие файлы по выбору | квоты, вытеснение, продление лицензий | [Music Streaming App](../cards/w11-d2-music-streaming-app/design.md) |

**По умолчанию:** уровень офлайна выбирает продукт; для правок — IndexedDB как источник правды, outbox в той же транзакции, слияние по полям; CRDT — для общего текста.

## Ответ уровня L5

Фразы, которые можно сказать вслух:

1. "Local storage is the source of truth for the UI; the network only syncs it."
2. "Every edit is one IndexedDB transaction that writes the record and its outbox entry together."
3. "Each mutation has an ID that stays the same across retries, so the server can deduplicate."
4. "Background Sync is a bonus where supported; the queue also flushes on startup, on the online event and on a timer."
5. "For conflicts I'd merge per field against a common base and surface only true conflicts; CRDTs are for shared text."

| Слабо (L4) | L5 |
|---|---|
| «закэшируем в Service Worker» | SW для оболочки, данные — IndexedDB и outbox |
| last-write-wins по объекту | слияние по полям с базой; настоящий конфликт виден пользователю |
| `navigator.onLine` как истина | результат запроса, backoff, несколько триггеров |
| про обновления и квоты не думает | новая версия по согласию, миграции схемы, `persist()` |

## Частые ошибки

| Don't | Do | Почему |
|---|---|---|
| `self.skipWaiting()` при каждой установке | баннер «Доступна новая версия», обновление по клику | открытая страница просит чанки, которых в новом кэше уже нет |
| Схлопывать мутацию, которая уже в полёте | менять только `pending`, `in_flight` не трогать | сервер мог её применить — повтор под тем же id с другим содержимым |
| Удалять запись локально сразу | надгробие (tombstone) до подтверждения; pull отдаёт надгробия | другое устройство «воскрешает» удалённое |
| Синхронизировать из каждой вкладки | одна вкладка-лидер через [Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API) | две вкладки шлют одну очередь, гонки курсора |
| Pull «дай всё» | курсор изменений; применение и сдвиг курсора — одна транзакция | трафик растёт с данными; после сбоя — пропуски или дубли |

## Проверь себя

1. **Ответ на push потерялся, клиент повторяет. Что не даст дубля?**
   Ориентир: стабильный id мутации; сервер помнит применённые и отвечает `duplicate` с результатом, см. [Доставку и повторы](./sd-delivery.md).
2. **Телефон два дня был офлайн, ноутбук правил ту же запись. Что при возврате?**
   Ориентир: push с `baseVersion`, трёхстороннее слияние по полям; разные поля сливаются, спор в одном поле — правило и пометка конфликта.
3. **Чем Cache Storage отличается от IndexedDB в офлайн-приложении?**
   Ориентир: Cache Storage — пары запрос/ответ для оболочки и статики; IndexedDB — структурированные данные с индексами и транзакциями.
4. **Как не потерять данные из-за вытеснения хранилища?**
   Ориентир: `navigator.storage.persist()`, `estimate()` для квоты, ранняя синхронизация, предупреждение о неотправленном.

## Источники

**Прочитать (20 минут)**

- [web.dev · The Offline Cookbook](https://web.dev/articles/offline-cookbook) — стратегии кэша Service Worker.
- [Figma · How Figma's multiplayer technology works](https://www.figma.com/blog/how-figmas-multiplayer-technology-works/) — last-write-wins по свойствам с сервером-арбитром вместо полного CRDT.

**Справка**

- [web.dev · The service worker lifecycle](https://web.dev/articles/service-worker-lifecycle) — установка, ожидание, `skipWaiting`.
- [Workbox · Strategies](https://developer.chrome.com/docs/workbox/modules/workbox-strategies)
- [MDN · Background Synchronization API](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API) — таблица поддержки.
