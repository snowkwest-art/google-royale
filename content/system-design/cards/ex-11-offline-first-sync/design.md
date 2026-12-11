---
id: ex-11
slug: offline-first-sync
title: Offline-First Client with Sync
week: extra
tier: extra
level: L1
timer: 45
evidence: B
evidence_note: отчёт SWE в Google на PracHub (сентябрь 2026, онсайт); постановка короткая — три темы, требования и числа наши
theory: [sd-offline, sd-delivery, sd-state, sd-collab]
related:
  algorithms: [W3 очередь, W1 хэш-таблица]
sources:
  - title: PracHub · Design an offline-first client that syncs edits and resolves multi-device conflicts
    url: https://prachub.com/interview-questions/design-an-offline-first-client-that-syncs-edits-and-resolves-multi-device-conflicts
    used: темы постановки пересказаны своими словами; детали наши
---

# Offline-First Client with Sync

## Задача

### Prompt

> Design the client side of an offline-first app — for example, a notes and checklists app used by field technicians who often have no signal. Users create, edit and delete items while offline; every change is saved on the device immediately and synced to the server when the network returns. The same user works on a phone and a laptop, sometimes editing the same item on both while offline. Describe the local data model and the queue of changes, a sync protocol that is safe to retry, and how conflicting edits from different devices are detected and resolved.

### Requirements given

- Full functionality offline: create, edit, delete, search locally.
- Every change persisted locally before anything else; synced later.
- Retry-safe sync: no lost and no duplicated changes.
- Conflicts between devices detected and resolved predictably; the user is told when it matters.

### Out of scope

- Real-time co-editing of the same text by several people (w09-d1).
- Server storage internals.

### Как это может звучать в Google

Постановка из отчёта кандидата (доверие B); пересказана своими словами.

- *Design an offline-first client: local data model and edit queue, a retry-safe sync protocol, and conflict resolution across devices.* (PracHub, онсайт)
- *The phone was offline for two days and the laptop edited the same checklist. What happens when the phone comes back?*

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | уровень офлайна (полный), тип данных, сколько устройств, что важнее при конфликте | требования |
| 5–12 | Архитектура | UI ← локальная БД; транзакция «запись + outbox»; синхронизатор push/pull; Service Worker | схема |
| 12–17 | Модель данных | записи с версиями и базой, outbox, курсор | типы и хранилища |
| 17–24 | Интерфейсы | push мутаций, pull изменений | протокол |
| 24–42 | Глубина | модель и очередь, протокол, конфликты, жизненный цикл приложения, UX статусов | трёхстороннее слияние |
| 42–45 | Итог | метрики, follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Какие данные? | стратегия конфликтов | записи с полями (заголовок, статус, теги), чек-листы, короткие тексты |
| Как долго офлайн? | размер очереди, «слишком старая» база | до нескольких дней |
| Сколько данных на устройстве? | хранилище и квоты | тысячи записей, вложения — отдельно |
| Один пользователь или общие записи? | частота конфликтов | в основном свои, иногда общие с командой |
| Что важнее при конфликте? | правило | не терять ничего без уведомления |
| Платформы? | API браузера | веб (PWA) на телефоне и ноутбуке |

### Требования и оценки

**Функциональные**

1. Создание, правка, удаление, локальный поиск без сети.
2. Синхронизация в фоне при появлении сети; индикатор состояния.
3. Слияние независимых правок; явное уведомление о настоящих конфликтах.
4. Работа на нескольких устройствах одного пользователя.

**Нефункциональные**

1. Изменение сохранено на устройстве до ответа UI; переживает закрытие вкладки и перезагрузку.
2. Повтор любой отправки безопасен.
3. Приложение открывается без сети (оболочка из кэша).
4. Предсказуемый результат конфликта на всех устройствах.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Записи | 5 тыс. × 1 КБ ≈ 5 МБ | IndexedDB с запасом; полнотекстовый индекс — свой лёгкий |
| Изменения офлайн | 2 дня × 200 правок | очередь до тысяч мутаций — схлопывание по записи |
| Пакет синхронизации | 100 мутаций за запрос | частичные ответы, продолжение с места |
| Вложения | фото до 5 МБ | отдельная очередь загрузок, ссылки в записях |

**Вне скоупа:** совместный набор текста, серверное хранилище.

### Архитектура

```mermaid
flowchart LR
  UI[UI: lists, editor, search] -->|reactive queries| DB[(IndexedDB: records, outbox, sync meta, search index)]
  UI -->|edit = one transaction: record + outbox| DB
  SYNC[Sync engine: push outbox, pull changes, merge] <--> DB
  SYNC <-->|HTTPS batches| API[Sync API]
  SW[Service Worker: app shell cache, Background Sync] --> SYNC
  NET[Connectivity: online events + real request results] --> SYNC
  TABS[Other tabs] <-->|BroadcastChannel + Web Locks leader| SYNC
```

| Часть | Ответственность |
|---|---|
| IndexedDB | источник правды для UI: записи, очередь, мета синхронизации, индекс поиска |
| Sync engine | одна активная синхронизация (лидер вкладок): push очереди, pull изменений, слияние |
| Service Worker | оболочка офлайн, Background Sync там, где он есть |
| Connectivity | `online`/`offline` как подсказка; истина — успех запросов |

### Модель данных

```ts
type Record = {
  id: string;                        // UUID created on the device: no server round trip to create
  fields: { title: string; status: 'open' | 'done'; tags: string[]; body: string };
  serverVersion: number;             // version of the last server state we merged
  base: Record['fields'] | null;     // that server state's fields: the common ancestor for 3-way merge
  deleted: boolean;                  // tombstone until the server confirms
  conflict?: { field: string; mine: unknown; theirs: unknown }[];
};

type Mutation = {
  id: string;                        // mutationId: idempotency key, stays the same on every retry
  recordId: string;
  kind: 'create' | 'update' | 'delete';
  fields?: Partial<Record['fields']>;
  baseVersion: number;               // server version this change was made on
  state: 'pending' | 'in_flight';
};

type SyncMeta = { cursor: string; lastSyncAt: number; schemaVersion: number };
```

- Изменение = одна транзакция IndexedDB над `records` и `outbox`: нет состояния «запись изменена, а в очереди нет».
- `base` хранит последнюю согласованную с сервером версию — без неё нельзя отличить «я поменял» от «сервер поменял».

### Интерфейсы

```
POST /v1/sync/push
  { deviceId, mutations: [{ id, recordId, kind, fields, baseVersion }] }      // in order
  → { results: [{ id, status: 'applied' | 'duplicate' | 'merged' | 'rejected', record?, reason? }] }
GET  /v1/sync/pull?cursor=...&limit=500
  → { changes: [{ recordId, version, fields | null (deleted) }], cursor, hasMore }
```

- `duplicate`: мутация с этим `id` уже применена — ответ как в первый раз.
- `merged`: сервер слил с более новой версией — в ответе итоговая запись.
- `rejected`: нарушен инвариант (нет прав, запись удалена и правка невозможна) — клиент откатывает оптимистичное изменение и сообщает пользователю.

### Глубина

#### Локальная модель и очередь изменений

- **Проблема.** Два дня офлайн — сотни правок одной записи; вкладку закрыли посреди отправки; две вкладки открыты одновременно.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Очередь в памяти | просто | закрыл вкладку — потерял |
| Очередь снимков записей целиком | просто отправлять | перезатирает чужие поля на сервере |
| Очередь мутаций по полям в IndexedDB, схлопывание неотправленных | компактно, точечные изменения | правила схлопывания |

- **Выбор и почему.** Мутации по полям в IndexedDB, в одной транзакции с записью. Неотправленные мутации одной записи схлопываются: `create + update` → `create` с итоговыми полями, `update + update` → одно `update`, `create + delete` → ничего, `update + delete` → `delete`. Мутации «в полёте» не трогаем никогда — у них уже есть `id`, который сервер мог применить. Синхронизирует одна вкладка (Web Locks), остальные получают изменения через общую базу.
- **Цена решения.** Схлопывание может переставить изменения разных записей во времени — допустимо, пока записи независимы.
- **Как измерить.** Размер очереди, возраст самой старой мутации, доля схлопнутых.
- **Ответ за минуту.** «Мутации по полям в IndexedDB в одной транзакции с записью; неотправленные схлопываю по записи, в полёте — не трогаю; синхронизирует одна вкладка».

#### Протокол, безопасный для повторов

- **Проблема.** Запрос ушёл, сервер применил, ответ потерялся. Пачка из 100 мутаций: 99 применились, одна отклонена. Порядок мутаций одной записи важен.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Отправлять текущее состояние записей | просто | перезатирание, нет истории намерений |
| Мутации с `mutationId`, `baseVersion`, по порядку; сервер хранит применённые id | повтор безопасен, точечно | хранить id на сервере (с TTL) |
| Плюс pull по курсору изменений | устройство получает всё, что пропустило | курсор и надгробия на сервере |

- **Выбор и почему.** Push: мутации пачкой по порядку, результат по каждой. Повтор той же пачки → `duplicate` для уже применённых. Ответ по записи содержит итоговую версию — клиент обновляет `serverVersion` и `base`. Pull: изменения после курсора страницами; удаления — надгробиями. Цикл синхронизации: push → pull → слияние → повтор, пока очередь пуста и `hasMore` ложно. Ошибка сети — повтор с паузой и джиттером; `rejected` — откат и уведомление, очередь идёт дальше.
- **Цена решения.** Сервер хранит id мутаций (например, 30 дней) и надгробия; клиент дольше этого срока офлайн — полная пересинхронизация с сохранением своих неотправленных изменений.
- **Как измерить.** Доля `duplicate`, `rejected`, время цикла синхронизации, полные пересинхронизации.
- **Ответ за минуту.** «Push мутаций по порядку с mutationId и baseVersion, результат по каждой; pull по курсору с надгробиями; повтор возвращает duplicate, отказ — откат и уведомление».

#### Конфликты между устройствами

- **Проблема.** На телефоне офлайн изменили статус, на ноутбуке — заголовок и теги той же записи. Или обе стороны изменили заголовок по-разному. Или одна удалила, другая изменила.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Последняя запись побеждает целиком | просто | теряется правка другого устройства |
| По времени устройства | — | часы врут |
| Трёхстороннее слияние по полям с общей базой; теги как множество; настоящий конфликт — правило + уведомление | независимые правки сохраняются, конфликтов мало | хранить базу; правило для конфликта |
| CRDT для каждой записи | без конфликтов по построению | сложнее; для коротких полей избыточно |

- **Выбор и почему.** Слияние на сервере (и такое же на клиенте при pull, если есть неотправленные изменения): для каждого поля сравниваем базу, моё и их. Поменял только один — берём его; оба одинаково — ок; оба по-разному — побеждает версия, принятая сервером раньше, а проигравшее значение сохраняется в `conflict`, пользователь видит пометку «изменено на другом устройстве» и может выбрать. Теги — множество: добавления обеих сторон сохраняются, удаления применяются. Длинный текст — слияние по строкам или CRDT, если правят часто. Удаление против правки: правка «воскрешает» запись или удаление побеждает — явное продуктовое правило (для чек-листов — восстанавливаем и сообщаем).
- **Цена решения.** База на каждую запись (×2 места); UI конфликтов.
- **Как измерить.** Слияний без конфликта, настоящих конфликтов, решений пользователя.
- **Ответ за минуту.** «Трёхстороннее слияние по полям с общей базой, множества сливаются, настоящий конфликт — порядок сервера плюс сохранённое проигравшее значение и уведомление; время устройства не используем».

#### Жизненный цикл приложения: Service Worker, миграции, квоты

- **Проблема.** Приложение должно открываться без сети, обновляться, не ломая данные, и не терять базу из-за вытеснения браузером.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Обычный кэш браузера | ноль кода | без сети не открывается |
| Service Worker: оболочка cache-first с версиями, данные — из IndexedDB | открывается всегда | обновление и совместимость версий |
| Плюс Background Sync и `storage.persist()` | синхронизация после закрытия вкладки, защита от вытеснения | поддержка зависит от браузера |

- **Выбор и почему.** Оболочка — cache-first с хэшами; новая версия устанавливается в фоне, активируется по согласию пользователя («Доступно обновление»). Схема IndexedDB с версиями и миграциями в `onupgradeneeded`; протокол синхронизации версионирован — старый клиент получает «обновитесь», а не ломает данные. `navigator.storage.persist()` после первого значимого действия; оценка квоты `storage.estimate()`. Background Sync — где есть, иначе синхронизация при открытии и при `online`.
- **Цена решения.** Тесты обновлений и миграций.
- **Как измерить.** Доля клиентов на старых версиях, ошибки миграций, вытеснения хранилища.
- **Ответ за минуту.** «Оболочка из Service Worker, обновление по согласию, миграции схемы, версия протокола, persist для хранилища, Background Sync где есть».

#### Состояния и ошибки для пользователя

- **Проблема.** Пользователь должен понимать: сохранено ли на устройстве, ушло ли на сервер, есть ли конфликт — и не бояться работать офлайн.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Ничего не показывать | чисто | тревога и сюрпризы |
| Глобальный индикатор + пометки на записях с конфликтом или отказом | понятно | дизайн состояний |
| Модальные окна при каждой ошибке | заметно | мешает работать |

- **Выбор и почему.** Глобально: «Офлайн — изменения сохранены на устройстве (12)», «Синхронизация…», «Всё синхронизировано». На записи: пометка конфликта с выбором версии; отклонённое изменение — откат с объяснением. Действия, требующие сети (поделиться, оплата), отключены с подсказкой.
- **Цена решения.** Больше состояний интерфейса.
- **Как измерить.** Обращения в поддержку о «пропавших» изменениях; доля решённых конфликтов.
- **Ответ за минуту.** «Глобальный статус синхронизации с числом неотправленных, пометки конфликтов и отказов на записях, отключённые сетевые действия».

```mermaid
sequenceDiagram
  participant P as Phone (offline 2 days)
  participant S as Server
  participant L as Laptop
  L->>S: push update title "Pump A" (base v3) -> v4
  Note over P: offline: status=done, tag +urgent on base v3
  P->>S: push update { status, tags } base v3, mutationId m1
  S->>S: 3-way merge base v3 / mine / v4: no field conflict -> v5
  S-->>P: merged, record v5
  Note over P,S: response lost, phone retries m1
  P->>S: push m1 again
  S-->>P: duplicate, record v5
  L->>S: pull since cursor -> v5 with status done and new tag
```

### Если интервьюер уходит в бэкенд

1. **Хранение:** записи с версией (счётчик на запись), журнал изменений с глобально упорядоченным курсором на пользователя или рабочее пространство.
2. **Идемпотентность:** таблица применённых `mutationId` с результатом и TTL.
3. **Слияние:** сервер хранит последние версии записи (или базу по `baseVersion`) для трёхстороннего слияния.
4. **Надгробия:** удаления хранятся дольше максимального офлайна или до подтверждения всеми устройствами.

### Эксплуатация

**Метрики и логирование**

- Размер очереди и возраст самой старой мутации по устройствам.
- Доли `applied`, `duplicate`, `merged`, `rejected`; число настоящих конфликтов.
- Полные пересинхронизации, ошибки миграций, вытеснения хранилища.

**Тестирование**

- Модульные тесты слияния и схлопывания (в том числе property-based).
- Симуляция двух устройств с офлайном, потерей ответов, повторами и переупорядочиванием.
- Тесты обновления Service Worker и миграций схемы с реальными старыми базами.

**Безопасность и приватность**

- Данные на устройстве — по аккаунту; выход удаляет базу.
- Сервер проверяет права на каждую мутацию; клиентским полям не доверяет.

### Где попросят написать код

**1. Трёхстороннее слияние записи по полям**

```js
// base: the last server state both sides started from; local: this device; remote: the server now.
// Fields listed in setFields are arrays merged as sets. Returns { merged, conflicts }.
export function mergeRecord(base, local, remote, { setFields = [] } = {}) {
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const merged = {};
  const conflicts = [];
  const keys = new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)]);
  for (const k of keys) {
    const b = base[k];
    const l = local[k];
    const r = remote[k];
    if (setFields.includes(k)) {
      const B = new Set(b ?? []);
      const L = new Set(l ?? []);
      const out = new Set((r ?? []).filter((x) => L.has(x) || !B.has(x)));   // remote minus what local removed
      for (const x of L) if (!B.has(x)) out.add(x);                          // plus what local added
      merged[k] = [...out].sort();
      continue;
    }
    if (same(l, b)) merged[k] = r;                                           // only remote changed (or nobody)
    else if (same(r, b) || same(l, r)) merged[k] = l;                        // only local changed, or the same change
    else { merged[k] = r; conflicts.push({ field: k, mine: l, theirs: r }); } // both changed: server order wins, keep mine
    if (merged[k] === undefined) delete merged[k];
  }
  return { merged, conflicts };
}
```

**2. Схлопывание неотправленных мутаций одной записи**

```js
// outbox: [{ id, recordId, kind: 'create' | 'update' | 'delete', fields?, state: 'pending' | 'in_flight' }].
// Returns a new outbox. In-flight mutations are never changed: the server may already have applied them.
export function enqueue(outbox, m) {
  const i = outbox.findLastIndex((x) => x.recordId === m.recordId);
  const last = i === -1 ? null : outbox[i];
  const append = () => [...outbox, { ...m, state: 'pending' }];
  if (!last || last.state !== 'pending') return append();
  const without = [...outbox.slice(0, i), ...outbox.slice(i + 1)];
  if (m.kind === 'update' && (last.kind === 'create' || last.kind === 'update')) {
    return [...outbox.slice(0, i), { ...last, fields: { ...last.fields, ...m.fields } }, ...outbox.slice(i + 1)];
  }
  if (m.kind === 'delete' && last.kind === 'create') return without;          // the server never saw it
  if (m.kind === 'delete' && last.kind === 'update') return [...without, { ...m, state: 'pending' }];
  return append();
}
```

### Follow-up вопросы

1. **Ответ на push потерялся. Что будет при повторе?**
   Ориентир: тот же `mutationId`, сервер вернёт `duplicate` и итоговую запись.
2. **Почему нельзя решать конфликты по времени изменения на устройстве?**
   Ориентир: часы врут и переводятся; порядок задаёт сервер или логические часы.
3. **Устройство было офлайн дольше, чем сервер хранит надгробия и id мутаций.**
   Ориентир: полная пересинхронизация: получить снимок, переложить свои неотправленные изменения поверх через слияние.
4. **Одно устройство удалило запись, другое её изменило.**
   Ориентир: явное правило: восстановить с уведомлением или удаление побеждает с копией правок.
5. **Как синхронизировать длинный текст заметки?**
   Ориентир: слияние по строкам или CRDT для поля текста; LWW для коротких полей.
6. **Пользователь открыл приложение в трёх вкладках.**
   Ориентир: лидер через Web Locks синхронизирует, остальные через общую базу и BroadcastChannel.
7. **Новая версия приложения меняет схему данных.**
   Ориентир: миграции IndexedDB, версия протокола, сервер понимает старые мутации в переходный период.
8. **Как синхронизировать фото во вложениях?**
   Ориентир: отдельная очередь загрузок, запись ссылается на `attachmentId`, возобновляемая загрузка.

### Частые ошибки

- Офлайн = кэш Service Worker без очереди изменений.
- Очередь в памяти или в localStorage.
- Отправка записи целиком — перезатирание.
- Повтор без `mutationId`.
- Конфликты по времени устройства.
- Нет базы для трёхстороннего слияния.
- Молча терять проигравшее значение.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Локальная модель | кэш ответов | IndexedDB источник правды, транзакция «запись + очередь», схлопывание | плюс лидер вкладок и миграции |
| Протокол | POST по очереди | mutationId, baseVersion, результаты по мутациям, pull по курсору | плюс полная пересинхронизация и версии протокола |
| Конфликты | LWW | трёхстороннее слияние по полям, множества, уведомления | плюс CRDT для текста и правила удаления |
| UX | спиннер | статусы, конфликты, откаты | плюс метрики доверия и поддержка |

### Чек-лист самопроверки

- [ ] Уточнил уровень офлайна.
- [ ] Локальная БД как источник правды и транзакция с очередью.
- [ ] Схлопывание и неприкосновенность мутаций в полёте.
- [ ] mutationId, baseVersion, pull по курсору, надгробия.
- [ ] Трёхстороннее слияние и правило настоящего конфликта.
- [ ] Service Worker, миграции, квоты.
- [ ] Статусы для пользователя.
- [ ] Метрики.

### Источники

- [PracHub · Design an offline-first client that syncs edits and resolves multi-device conflicts](https://prachub.com/interview-questions/design-an-offline-first-client-that-syncs-edits-and-resolves-multi-device-conflicts) — темы пересказаны своими словами.
- [web.dev · Offline cookbook](https://web.dev/articles/offline-cookbook)
- [MDN · Web Locks API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API)
- [Ink & Switch · Local-first software](https://www.inkandswitch.com/local-first/)
