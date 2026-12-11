---
id: ex-13
slug: calendar-conflicts
title: Calendar Event Conflicts
week: extra
tier: extra
level: L1
timer: 45
evidence: B
evidence_note: отчёт SWE в Google на PracHub (апрель 2026, онсайт); постановка ориентирована на бэкенд, в карточке — клиент и сервис вместе
theory: [sd-radio, sd-backend-3, sd-state, sd-a11y-i18n, sd-request-control]
related:
  algorithms: [W5 интервалы, W4 бинарный поиск, W7 куча]
sources:
  - title: PracHub · Design calendar event conflict handling
    url: https://prachub.com/interview-questions/design-calendar-event-conflict-handling
    used: требования, допущения, темы и follow-up пересказаны своими словами
---

# Calendar Event Conflicts

## Задача

### Prompt

> Design event creation and conflict handling for a large calendar product. Users create, edit and delete events with attendees, start and end times in a time zone, recurrence, reminders, visibility, location and a video link. While the organizer edits an event, the app shows which attendees are busy and suggests other times. Some calendars, like meeting rooms, must never be double-booked. Explain how conflicts are defined and detected — including recurring events, time zones and daylight saving changes — how availability is stored and queried quickly, how concurrent edits are handled, and how other people's private details stay private.

### Requirements given

- Event CRUD with attendees, time zones, recurrence (rules and exceptions), reminders, visibility.
- Conflict detection on create and update; policy per calendar: reject, warn or allow override.
- Alternative time suggestions; notifications to attendees.
- Only busy, tentative and out-of-office events block time; free events never conflict.
- ~100M active users; popular calendars (rooms, executives) with thousands of events per quarter; conflict checks in tens of milliseconds.
- Privacy: other users see busy/free only unless shared.

### Out of scope

- Federation with external calendar systems (follow-up).
- Email and push delivery internals (ex-07).

### Как это может звучать в Google

Постановка из отчёта кандидата (доверие B); пересказана своими словами.

- *Design event settings and conflict handling for a calendar like Google Calendar, with recurring events, attendees, time zones and concurrent edits.* (PracHub, онсайт)
- *A recurring meeting conflicts only on some occurrences after a DST change. How do you debug it?* (follow-up там же)
- *Find a time that works for eight people in four time zones.* (follow-up там же)

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | политика конфликтов, чьи конфликты блокируют, горизонт повторов, приватность | требования |
| 5–12 | Архитектура | клиент-редактор → API событий → хранилище событий + индекс занятости; outbox; сервис предложений | схема |
| 12–17 | Модель данных | событие с правилом повтора, исключения, интервалы занятости | таблицы |
| 17–24 | Интерфейсы | CRUD с версией, free/busy, find-a-time | API |
| 24–42 | Глубина | семантика, индекс, повторы и DST, конкурентность и комнаты, клиент и приватность | пример с DST |
| 42–45 | Итог | метрики, follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Двойное бронирование — предупреждение или запрет? | политика | люди — предупреждение, комнаты — запрет |
| Чьи конфликты блокируют? | семантика | организатор и обязательные участники — предупреждение; комнаты — запрет |
| На сколько вперёд проверять повторы? | горизонт | 1 год, дальше — при материализации |
| Что видно о чужих календарях? | приватность | только «занят/свободен», если не расшарено |
| Как считать «под вопросом» и «нет на месте»? | семантика | блокируют; «свободен» — никогда |
| Внешние календари? | скоуп | follow-up |

### Требования и оценки

**Функциональные**

1. Создание и правка событий, повторы с исключениями, участники, комнаты.
2. Подсказки конфликтов в редакторе по мере ввода; решение по политике при сохранении.
3. Поиск подходящего времени для группы.
4. Уведомления участникам об изменениях.

**Нефункциональные**

1. Проверка конфликтов p95 ≤ 50 мс для организатора и нескольких участников.
2. Комната никогда не бронируется дважды при одновременных запросах.
3. Корректность часовых поясов и переходов на летнее время.
4. Чужие детали не утекают через проверки занятости.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Пользователи | 100 млн × ~20 событий в неделю | индекс занятости по календарю и неделе |
| Чтения vs записи | проверки занятости в десятки раз чаще записей | денормализованный индекс для чтения |
| Популярный календарь | тысячи событий в квартал | интервалы в сортированных корзинах по неделе, бинарный поиск |
| Повторы | ежедневное событие × 1 год = 365 вхождений | материализация на горизонт, не вечно |
| Find-a-time | 8 участников × 5 дней | слияние интервалов O(n log n) |

**Вне скоупа:** федерация, доставка уведомлений.

### Архитектура

```mermaid
flowchart LR
  ED[Event editor: time pickers, attendees, live conflict hints] -->|debounced free/busy| FB[Free/busy API]
  ED -->|save with version| EV[Event API]
  EV --> STORE[(Event store: canonical events, RRULE, exceptions, version)]
  EV --> OUT[(Outbox)]
  OUT --> IDX[Availability indexer: expand to horizon]
  IDX --> BUSY[(Busy index: calendarId + week -> sorted intervals, busy-only)]
  FB --> BUSY
  EV -->|rooms: conditional reservation| BUSY
  SUG[Find-a-time service] --> BUSY
  OUT --> NOTIF[Notifications]
```

| Часть | Ответственность |
|---|---|
| Event editor | ввод с часовым поясом, подсказки конфликтов, предложения времени |
| Event store | источник правды: события, правила повтора, исключения, версии |
| Outbox + indexer | разворачивает события в интервалы на горизонт и обновляет индекс асинхронно |
| Busy index | только `[start, end)` и статус, без деталей — быстрые проверки и приватность |
| Find-a-time | слияние занятости участников и поиск окон |

### Модель данных

```
events          PK event_id -> calendar_id, organizer, title, location, video_link, visibility,
                               start_local, end_local, tz, all_day, rrule, show_as (busy|tentative|ooo|free), version
event_exceptions PK (event_id, original_start) -> cancelled | override fields (new time, title...)
attendees       PK (event_id, calendar_id) -> role (required|optional|resource), response
busy            PK (calendar_id, week) CK start_utc -> end_utc, show_as, event_id   -- no titles, no attendees
reservations    PK (resource_id, slot) -> event_id, expires_at                       -- rooms only
```

- Время события хранится как локальное время + IANA-пояс (`2026-03-25T09:00`, `Europe/Warsaw`): повторы остаются «в 9 утра» после смены летнего времени. В индексе — UTC-интервалы.
- Событие на весь день — календарные даты в поясе календаря, без времени.

### Интерфейсы

```
POST  /v1/events                          { event, conflictPolicy?: 'warn' | 'reject' }
      → 201 event | 409 { conflicts: [{ calendarId, occurrenceStart, kind: 'busy' | 'room_taken' }] }
PATCH /v1/events/:id   If-Match: version  { changes, scope: 'this' | 'following' | 'all' }  → 412 on stale version
POST  /v1/freebusy                        { calendarIds, timeMin, timeMax } → { [calendarId]: [{ start, end, showAs }] }
POST  /v1/find-time                       { calendarIds, durationMin, window, workingHoursByTz, required, optional }
      → { slots: [{ start, end, freeOptional: number }] }
```

### Глубина

#### Семантика конфликта

- **Проблема.** «Пересекается ли» звучит просто, но встречи подряд, события на весь день, «свободен», «под вопросом», необязательные участники и разные политики дают разные ответы.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Закрытые интервалы `[start, end]` | — | встречи подряд «конфликтуют» |
| Полуоткрытые `[start, end)` + правила по статусам и ролям | встречи подряд не конфликтуют, статусы явны | правила надо записать |

- **Выбор и почему.** Интервалы полуоткрытые: `a.start < b.end && b.start < a.end`. Блокируют только `busy`, `tentative`, `ooo`; `free` и отклонённые события — нет. Событие на весь день — интервал от полуночи до полуночи в поясе календаря участника, блокирует только если помечено «занят». Политика: обязательные участники и организатор — предупреждение с возможностью продолжить, комнаты и строгие ресурсы — запрет.
- **Цена решения.** Правила надо показать пользователю понятно («Анна занята, 2 необязательных участника заняты»).
- **Как измерить.** Тесты граничных случаев; доля сохранений с переопределением предупреждения.
- **Ответ за минуту.** «Полуоткрытые интервалы, блокируют busy/tentative/OOO, весь день — в поясе участника, люди — предупреждение, комнаты — запрет».

#### Индекс занятости

- **Проблема.** Проверка конфликтов и find-a-time читают занятость десятков календарей за неделю за десятки миллисекунд; канонические события с правилами повтора для этого неудобны.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Считать из канонических событий на лету | всегда точно | разворачивать правила на каждом запросе — дорого |
| Дерево интервалов в памяти на календарь | O(log n + k) | память и прогрев |
| Денормализованный индекс: календарь + неделя → отсортированные интервалы (только время и статус) | дёшево читать, приватно по построению | асинхронное обновление, расхождения |

- **Выбор и почему.** Индекс по `(calendar_id, week)` с интервалами, отсортированными по началу; запрос за неделю — одна строка, внутри — бинарный поиск и проверка соседей. Обновление — через outbox из транзакции записи события, идемпотентно по `(event_id, version)`. Для строгих ресурсов индекс не используется как гарантия — там резервирование (ниже). Расхождения — периодическая сверка: пересчитать календарь из канонических событий и сравнить.
- **Цена решения.** Секунды задержки индекса после записи; задача сверки.
- **Как измерить.** Задержка индексации, p95 проверки, найденные сверкой расхождения.
- **Ответ за минуту.** «Канон — события с правилами, для чтения — индекс календарь × неделя с отсортированными интервалами без деталей, обновляется через outbox, сверка ловит расхождения».

#### Повторы, исключения и летнее время

- **Проблема.** Еженедельная встреча в 9:00 по Варшаве после перехода на летнее время должна остаться в 9:00 местного, а не сдвинуться на 10:00; часть вхождений перенесена или отменена; у участника в Нью-Йорке DST меняется в другую дату — конфликты «появляются» только на некоторых неделях.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Хранить UTC-время и шаг 7×24 ч | просто | после DST встреча сдвигается на час |
| Правило (RRULE) + локальное время + IANA-пояс, разворачивать в пояс события | правильно для людей | разворачивание с учётом поясов |
| Материализовать все вхождения навсегда | просто искать | бесконечные ряды |

- **Выбор и почему.** Хранить RRULE, локальное время и пояс; разворачивать вхождения в поясе события и переводить в UTC для индекса — на горизонт 1 год (сдвигается ежедневной задачей). Исключения — по `original_start`: отмена или переопределение; «изменить это и следующие» — разрезать ряд на два правила. Конфликт проверяется по каждому вхождению на горизонте; ответ — список конфликтующих вхождений. Отладка «конфликт только на части недель»: сравнить пояса событий — участники с разными датами перехода DST дают сдвиг на 1–3 недели в году.
- **Цена решения.** База часовых поясов должна обновляться (правительства меняют правила) — пересчёт индекса для затронутых поясов.
- **Как измерить.** Тесты на переходах DST в разных поясах; число пересчётов из-за обновлений базы поясов.
- **Ответ за минуту.** «RRULE + локальное время + IANA-пояс, разворачиваю в поясе события на год вперёд, исключения по original_start, конфликты по каждому вхождению; DST разных поясов объясняет “частичные” конфликты».

#### Конкурентность и строгие ресурсы

- **Проблема.** Двое одновременно правят одно событие; сто человек в 9:00 бронируют одну переговорку на одно время.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Последняя запись побеждает | просто | молча теряются правки |
| Оптимистичная версия (`If-Match`) | конфликт виден, нет блокировок | клиент должен перезагрузить и повторить |
| Блокировка календаря на время записи | просто для ресурса | горячая комната — очередь блокировок |
| Условная вставка резервации по `(resource, slot)` с TTL | ровно одна бронь, без длинных блокировок | слоты (например, по 15 мин) и уборка просроченных |

- **Выбор и почему.** События — оптимистичные версии: `412` → клиент показывает изменения и предлагает повторить. Комнаты — резервирование слотов условной вставкой в одной транзакции с записью события (или с TTL, если бронирование многошаговое); проверка по индексу — только подсказка, гарантия — в резервации. Горячая комната — короткие транзакции, без внешних вызовов внутри.
- **Цена решения.** Гранулярность слотов; уборка просроченных резерваций.
- **Как измерить.** Двойные брони комнат (ноль), `412` на событиях, время ожидания на горячих ресурсах.
- **Ответ за минуту.** «События — If-Match с версией; комнаты — условная вставка резервации слотов в транзакции с событием, индекс только подсказывает».

#### Клиент: подсказки, поиск времени, приватность

- **Проблема.** Организатор двигает время и добавляет участников — подсказки должны появляться сразу, не заливая сервер запросами и не раскрывая чужих деталей.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Проверять только при сохранении | дёшево | организатор узнаёт о конфликтах слишком поздно |
| Загрузить free/busy участников на видимую неделю и считать на клиенте | мгновенные подсказки при перетаскивании | данные устаревают — финальная проверка на сервере |
| Показывать детали чужих событий | удобно | нарушение приватности |

- **Выбор и почему.** При изменении участников — один запрос free/busy за видимый диапазон (с дебаунсом и отменой устаревших); дальше перетаскивание времени проверяется локально по этим интервалам. Финальная проверка — на сервере при сохранении. Чужие календари — только интервалы и статус, детали — если владелец расшарил. Find-a-time: сетка дней с подсветкой свободных окон в рабочих часах каждого участника в его поясе. Время показываем в поясе пользователя, с подсказкой пояса организатора.
- **Цена решения.** Устаревание локальных данных — финальная проверка обязательна.
- **Как измерить.** Время до подсказки, число запросов free/busy на редактирование, доля сохранений без конфликтов.
- **Ответ за минуту.** «Free/busy участников один раз за видимую неделю, дальше проверка на клиенте при перетаскивании, финальная — на сервере; чужие детали — только если расшарено».

```mermaid
sequenceDiagram
  participant O as Organizer (Warsaw)
  participant API as Event API
  participant I as Indexer
  participant B as Busy index
  O->>API: weekly Wed 09:00 Europe/Warsaw, attendee in New York
  API->>API: store RRULE + local time + tz (version 1)
  API->>I: outbox: event e1 v1
  I->>I: expand: Mar 25 -> 08:00Z, Apr 1 -> 07:00Z (Warsaw DST on Mar 29)
  I->>B: write UTC intervals per week (idempotent by e1 v1)
  O->>API: check conflicts for attendee
  API->>B: read attendee weeks
  B-->>API: busy 07:30-08:30Z on Apr 1 only
  API-->>O: conflict on 1 of 3 occurrences
```

### Если интервьюер уходит в бэкенд

1. **Хранилище событий** шардировано по `calendar_id`; приглашения участникам — копии-ссылки в их календарях, обновляемые через outbox.
2. **Индекс** — широко-колоночное хранилище по `(calendar_id, week)`; пересборка календаря — фоновая задача.
3. **Find-a-time** — сбор интервалов N календарей, слияние, поиск окон с учётом рабочих часов; стоимость O(n log n) по числу интервалов.
4. **Обновления базы часовых поясов** — пересчёт индекса событий в затронутых поясах.

### Эксплуатация

**Метрики и логирование**

- p95 free/busy и проверки конфликтов; задержка индексации.
- Расхождения индекса и канона (сверка); двойные брони ресурсов (ноль).
- `409`/`412` по типам, переопределения предупреждений.

**Тестирование**

- Модульные тесты интервалов, разворачивания повторов, переходов DST в разных поясах, событий на весь день.
- Конкурентные тесты бронирования одной комнаты.
- Тесты приватности: free/busy не возвращает деталей.

**Безопасность и приватность**

- Индекс не содержит названий и участников — утечь нечему.
- Права на просмотр деталей проверяются по ACL календаря.

### Где попросят написать код

**1. Конфликты с занятостью: полуоткрытые интервалы и бинарный поиск**

```js
// busy: intervals { start, end, showAs } sorted by start and NOT overlapping each other (one calendar after merging).
// Returns busy intervals that block [start, end). 'free' never blocks; back-to-back is not a conflict.
export function findConflicts(busy, start, end) {
  const blocks = (b) => b.showAs !== 'free';
  let lo = 0;
  let hi = busy.length;                         // first interval that ends after `start`
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (busy[mid].end <= start) lo = mid + 1;
    else hi = mid;
  }
  const out = [];
  for (let i = lo; i < busy.length && busy[i].start < end; i++) if (blocks(busy[i])) out.push(busy[i]);
  return out;
}

// Merge blocking intervals of several calendars into free slots of at least `duration` inside [from, to).
export function freeSlots(calendars, from, to, duration) {
  const all = calendars.flat().filter((b) => b.showAs !== 'free' && b.end > from && b.start < to)
    .sort((a, b) => a.start - b.start);
  const slots = [];
  let cursor = from;
  for (const b of all) {
    if (b.start - cursor >= duration) slots.push({ start: cursor, end: b.start });
    cursor = Math.max(cursor, b.end);
  }
  if (to - cursor >= duration) slots.push({ start: cursor, end: to });
  return slots;
}
```

**2. Еженедельный повтор в часовом поясе события (DST-корректно)**

```js
// Offset of `tz` from UTC at a given instant, in minutes, using the built-in time zone database.
function offsetMinutes(utcMs, tz) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(utcMs));
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  return (Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second')) - utcMs) / 60000;
}

// Local wall time in tz -> UTC ms. Ambiguous times resolve to the later instant, skipped times move forward.
export function zonedToUtc({ y, m, d, h, min }, tz) {
  const wall = Date.UTC(y, m - 1, d, h, min);
  const guess = wall - offsetMinutes(wall, tz) * 60000;
  return wall - offsetMinutes(guess, tz) * 60000;          // second pass fixes guesses near a DST change
}

// Occurrences of a weekly event: same local time on the given weekdays (0 = Sunday), from startDate to untilDate
// inclusive ('YYYY-MM-DD'), minus excluded dates. Returns [{ date, start, end }] with UTC ms.
export function expandWeekly({ startDate, untilDate, time, durationMin, tz, byDay, exdates = [] }) {
  const [h, min] = time.split(':').map(Number);
  const day = (s) => Date.UTC(...s.split('-').map((v, i) => (i === 1 ? Number(v) - 1 : Number(v)))) / 86_400_000;
  const skip = new Set(exdates);
  const out = [];
  for (let n = day(startDate); n <= day(untilDate); n++) {
    const dt = new Date(n * 86_400_000);
    const date = dt.toISOString().slice(0, 10);
    if (!byDay.includes(dt.getUTCDay()) || skip.has(date)) continue;
    const start = zonedToUtc({ y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), h, min }, tz);
    out.push({ date, start, end: start + durationMin * 60000 });
  }
  return out;
}
```

### Follow-up вопросы

1. **Повторяющаяся встреча конфликтует только на некоторых неделях после перехода на летнее время.**
   Ориентир: разные пояса и даты перехода; встреча закреплена в поясе организатора, у участника — сдвиг на час в «межсезонье».
2. **Найти время для 8 человек в 4 поясах.**
   Ориентир: собрать занятость, слить интервалы, пересечь с рабочими часами каждого в его поясе; O(n log n) по интервалам.
3. **Индекс занятости разошёлся с событиями. Как заметить и починить?**
   Ориентир: идемпотентные обновления по `(event, version)`, периодическая сверка, пересборка календаря.
4. **Сто человек бронируют одну комнату в 9:00.**
   Ориентир: условная вставка слотов, короткие транзакции, понятная ошибка проигравшим.
5. **«Изменить это и все следующие вхождения».**
   Ориентир: разрезать ряд на два правила, исключения перенести.
6. **Как хранить событие на весь день для участников в разных поясах?**
   Ориентир: календарные даты без времени, разворачивать в поясе календаря каждого участника.
7. **Приватность: как не раскрыть, что у директора встреча с юристами?**
   Ориентир: индекс без деталей, free/busy только интервалы, детали по ACL.
8. **Правительство отменило летнее время в стране.**
   Ориентир: обновление базы поясов, пересчёт будущих вхождений в этом поясе, уведомления.

### Частые ошибки

- Закрытые интервалы — встречи подряд «конфликтуют».
- Хранить повтор как UTC + 7 дней.
- Материализовать повторы навсегда.
- Проверять занятость по каноническим событиям на каждый запрос.
- Индекс как гарантия от двойной брони комнат.
- Возвращать детали чужих событий в free/busy.
- LWW при одновременных правках события.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Семантика | «пересекаются» | полуоткрытые интервалы, статусы, роли, политики | плюс весь день и пояса участников |
| Хранилище | одна таблица | канон + индекс занятости через outbox, сверка | плюс шардирование и пересборка |
| Повторы | UTC-шаг | RRULE + пояс, горизонт, исключения, DST | плюс обновления базы поясов и разрезание рядов |
| Конкурентность | LWW | версии, резервации слотов для комнат | плюс горячие ресурсы и честность очереди |
| Клиент | проверка при сохранении | локальные подсказки, find-a-time, приватность | плюс доступность сетки и пояса в UI |

### Чек-лист самопроверки

- [ ] Полуоткрытые интервалы и статусы.
- [ ] Канон и индекс занятости.
- [ ] Повторы в поясе события, горизонт, исключения.
- [ ] DST-отладка.
- [ ] Версии событий и резервации комнат.
- [ ] Подсказки на клиенте и финальная проверка.
- [ ] Приватность.
- [ ] Числа и метрики.

### Источники

- [PracHub · Design calendar event conflict handling](https://prachub.com/interview-questions/design-calendar-event-conflict-handling) — постановка пересказана своими словами.
- [RFC 5545 · iCalendar](https://www.rfc-editor.org/rfc/rfc5545) — RRULE, EXDATE, RECURRENCE-ID.
- [MDN · Intl.DateTimeFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat)
