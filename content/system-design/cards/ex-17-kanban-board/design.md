---
id: ex-17
slug: kanban-board
title: Kanban Board
week: extra
tier: extra
level: L1
timer: 45
evidence: D
evidence_note: запасная тема из плана подготовки (доски задач в духе Trello); связи с отчётами Google нет
theory: [sd-radio, sd-collab, sd-state, sd-lists, sd-a11y-i18n, sd-realtime]
related:
  algorithms: [W4 бинарный поиск, W2 сортировки]
sources:
  - title: План подготовки Google L5 (фронтенд-дизайн)
    url: null
    used: тема из плана как запасная
---

# Kanban Board

## Задача

### Prompt

> Design the web client of a team task board. A board has columns (To do, In progress, Done) with cards; users drag cards within and between columns, reorder columns, open a card to edit details, filter by assignee or label, and see teammates' changes live. Some boards have thousands of cards. Moving a card must feel instant, two people moving cards at the same time must end up with the same board, and everything must work with a keyboard. Explain the data model and ordering, drag and drop, optimistic updates and conflicts, real-time sync, and performance.

### Requirements given

- Columns and cards; drag and drop within and between columns; reorder columns.
- Card details, assignees, labels; filters and search.
- Live updates from teammates; consistent result under concurrent moves.
- Boards with thousands of cards.
- Keyboard and screen reader support for moving cards.

### Out of scope

- Reports and burndown charts.
- Automations (rules that move cards).

### Как это может звучать в Google

Формулировки наши (доверие D).

- *Design a Trello-like board for a project tracker.*
- *Two users drop different cards into the same position at the same time. What does each of them see?*

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | размеры досок, совместность, WIP-лимиты, мобильные; темы: порядок, перетаскивание, конфликты, живые обновления | требования |
| 5–12 | Архитектура | нормализованный стор, слой перетаскивания, очередь операций, WebSocket | схема |
| 12–17 | Модель данных | колонка и карточка с ключом порядка | типы |
| 17–24 | Интерфейсы | операции перемещения, подписка на доску | API |
| 24–42 | Глубина | порядок, перетаскивание, оптимистичные операции и конфликты, клавиатура, большие доски | путь перемещения |
| 42–45 | Итог | метрики и follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Сколько карточек на доске? | рендер | до 5 тыс., до 1 тыс. в колонке |
| Сколько людей одновременно? | синхронизация | до 30 |
| WIP-лимиты? | валидация перемещений | да, проверяет сервер |
| Мобильные? | ввод | касание с долгим нажатием |
| Офлайн? | очередь | короткие обрывы |
| Нужна ли история изменений? | журнал | да, на карточке |

### Требования и оценки

**Функциональные**

1. Перетаскивание карточек и колонок мышью, касанием и клавиатурой.
2. Карточка: заголовок, описание, исполнители, метки, срок; история.
3. Фильтры и поиск; при фильтре перетаскивание остаётся корректным.
4. Живые изменения от коллег, кто сейчас смотрит доску.

**Нефункциональные**

1. Перемещение отражается мгновенно; перетаскивание 60 кадров.
2. Одинаковая доска у всех после одновременных действий.
3. Доступность перемещения без мыши.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Карточек | 5 тыс. × ~300 Б | 1,5 МБ — вся доска в памяти, но рендер по видимым |
| Колонка | до 1 тыс. карточек | виртуализация внутри колонки |
| События | 30 человек × редкие действия | лёгкий поток; presence троттлить |

**Вне скоупа:** отчёты, автоматизации.

### Архитектура

```mermaid
flowchart LR
  UI[Board UI: columns, virtualized card lists, filters] --> STORE[Normalized store: columns, cards by id, order keys]
  DND[Drag layer: pointer and keyboard, placeholder, autoscroll] -->|move intent| CMD[Commands]
  CMD -->|optimistic apply| STORE
  CMD --> OUT[Op queue: one in flight, retries, idempotent ids]
  OUT <-->|WebSocket| SRV[Board server: validates, orders, versions, broadcasts]
  SRV -->|ops from others| STORE
  PRES[Presence: who views, who drags] --> UI
```

| Часть | Ответственность |
|---|---|
| Store | карточки и колонки по id; порядок — ключи, а не массивы |
| Drag layer | захват указателя, позиция вставки, автопрокрутка, клавиатурный режим |
| Commands + op queue | оптимистичное применение, отправка, откат при отказе |
| Board server | проверки (права, WIP), порядок операций, рассылка |

### Модель данных

```ts
type Column = { id: string; boardId: string; title: string; order: string; wipLimit?: number; version: number };
type Card = { id: string; columnId: string; order: string; title: string; assignees: string[]; labels: string[];
              dueDate?: string; version: number; updatedBy: string };
// order: fractional key (see w10-d1) — moving a card changes only its own columnId and order
type MoveOp = { opId: string; cardId: string; toColumnId: string; order: string; baseVersion: number };
```

### Интерфейсы

```
GET  /v1/boards/:id                     → columns, cards (first screen), members
WS   subscribe { boardId, sinceVersion }
client -> server  move_card { opId, cardId, toColumnId, afterCardId?, beforeCardId?, order, baseVersion }
server -> client  ack { opId, version, order (may be adjusted) } | reject { opId, reason: 'WIP_LIMIT' | 'FORBIDDEN' | 'NOT_FOUND' }
server -> client  card_changed { card, version, by } | column_changed | presence { userId, viewingCardId?, draggingCardId? }
PATCH /v1/cards/:id  If-Match: version  { fields }
```

### Глубина

#### Порядок карточек

- **Проблема.** Перенос карточки между двумя другими не должен перенумеровывать всю колонку и конфликтовать с одновременными переносами коллег.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Массив id в колонке | естественно | любое перемещение — запись всего массива, конфликты |
| Целый `position` | просто | вставка — сдвиг соседей |
| Дробный ключ порядка (строка или число между соседями) | перемещение — одно поле одной карточки | ключи растут, иногда перенумерация |

- **Выбор и почему.** Ключ порядка между соседями в целевой колонке (строковые дробные ключи, как в w10-d1; числовые — с перенумерацией при исчерпании точности). Клиент присылает и соседей (`afterCardId`/`beforeCardId`), и предложенный ключ — сервер может пересчитать ключ, если соседи изменились, и вернуть его в ack. Одинаковые ключи двух клиентов — порядок по `id`.
- **Цена решения.** Периодическая перенумерация на сервере.
- **Как измерить.** Длина ключей, частота перенумераций.
- **Ответ за минуту.** «Дробный ключ порядка: перенос меняет только columnId и order одной карточки; соседи в запросе, сервер может поправить ключ».

#### Перетаскивание

- **Проблема.** Плавное перетаскивание с местом вставки, автопрокруткой колонки, на касание и при включённом фильтре (видны не все карточки).
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| HTML5 Drag and Drop | нативно | плохо на касаниях, ограниченный контроль превью |
| Pointer Events + своя логика | мышь, касание, перо одинаково | своя реализация |
| Готовая библиотека | быстро | надо проверить доступность и виртуализацию |

- **Выбор и почему.** Pointer Events: долгое нажатие на касаниях, `setPointerCapture`, перемещаемая копия карточки в отдельном слое (`transform`), плейсхолдер на месте вставки. Индекс вставки — по середине прямоугольников видимых карточек колонки (бинарный поиск). Автопрокрутка у краёв колонки и доски. При фильтре — вставляем между видимыми соседями, ключ считается между их ключами (скрытые карточки остаются на своих местах относительно).
- **Цена решения.** Своя реализация и тесты жестов.
- **Как измерить.** FPS при перетаскивании, отменённые перетаскивания.
- **Ответ за минуту.** «Pointer Events с захватом, копия в слое через transform, плейсхолдер, место вставки по серединам карточек, автопрокрутка; при фильтре — между видимыми соседями».

#### Оптимистичные перемещения и конфликты

- **Проблема.** Перенос должен быть мгновенным; сервер может отказать (WIP-лимит, нет прав); коллега мог одновременно перенести ту же карточку.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Ждать ответа | просто | задержка |
| Оптимистично, откат при отказе, LWW по карточке в порядке сервера | мгновенно и согласованно | откат может удивить |
| Блокировка карточки на время перетаскивания | нет конфликтов | зависшие блокировки |

- **Выбор и почему.** Перенос применяется сразу; операция с `opId` идёт в очередь (одна в полёте). Сервер проверяет права и WIP, упорядочивает: последняя принятая операция по карточке побеждает, все получают итог. Отказ — откат на прежнее место с объяснением («Лимит колонки “In progress” — 5»). Входящие изменения карточки, которую я сейчас тащу, не применяются до моего броска (иначе карточка «выпрыгнет» из руки); presence показывает, кто тащит карточку.
- **Цена решения.** Логика отката и отложенного применения.
- **Как измерить.** Доля откатов, конфликтов по одной карточке.
- **Ответ за минуту.** «Оптимистично с opId, сервер проверяет WIP и права и упорядочивает; отказ — откат с объяснением; пока тащу — входящие изменения этой карточки откладываю».

#### Клавиатура и читалки

- **Проблема.** Перетаскивание мышью недоступно; нужен эквивалент с клавиатуры и понятные объявления.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Меню «Переместить в…» | просто | медленно для частых действий |
| Клавиатурный режим перетаскивания: пробел — взять, стрелки — двигать, пробел — положить, Esc — отменить, с объявлениями | быстро и доступно | своя реализация |

- **Выбор и почему.** Оба: клавиатурный режим и меню действий карточки. Объявления в `aria-live`: «Взята карточка “Оплата”. Позиция 3 из 7 в колонке “To do”», «Перемещена в “In progress”, позиция 1 из 4», «Отменено». Колонки — регионы с заголовками, карточки — элементы списка с роуминг-фокусом.
- **Цена решения.** Тесты с читалками.
- **Как измерить.** axe, ручные проверки.
- **Ответ за минуту.** «Пробел взять, стрелки двигать, пробел положить, Esc отменить; объявления позиции; плюс меню “Переместить в…”».

#### Большие доски

- **Проблема.** Колонка «Done» на тысячу карточек тормозит прокрутку и перетаскивание.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Рендерить все карточки | просто | тормоза |
| Виртуализация внутри колонки с оценкой высоты карточек | быстро | перетаскивание к невидимой позиции — автопрокрутка |
| Сворачивать старые «Done» и грузить по требованию | меньше данных | дополнительный шаг пользователю |

- **Выбор и почему.** Виртуализация каждой колонки (высоты по оценке с измерением после рендера); при перетаскивании — автопрокрутка колонки и пересчёт окна. Карточки старше 30 дней в «Done» — архивная часть, подгружается по кнопке. Фильтры — на клиенте для загруженного, поиск — на сервере.
- **Цена решения.** Сложность виртуализации с перетаскиванием.
- **Как измерить.** FPS и INP на больших досках.
- **Ответ за минуту.** «Виртуализация в каждой колонке с автопрокруткой при перетаскивании, архив старых Done по требованию».

```mermaid
sequenceDiagram
  participant A as Anna (drags card c7)
  participant S as Board server
  participant B as Bob
  A->>A: optimistic: c7 to In progress, order between c2 and c5
  A->>S: move_card { opId, c7, after c2, before c5, order "k" }
  B->>S: move_card { c7 to Done } (at the same time)
  S->>S: accept Anna (v41), then Bob (v42): last accepted wins
  S-->>A: ack v41, then card_changed c7 in Done v42
  S-->>B: card_changed c7 v41, then ack v42
  Note over A,B: both end with c7 in Done
```

### Если интервьюер уходит в бэкенд

1. **Сервер доски:** один писатель на доску, журнал операций, проверки WIP и прав в той же транзакции, что и перемещение.
2. **Перенумерация ключей** — фоновая операция, рассылаемая как изменения порядка.
3. **История карточки** — журнал изменений по карточке.

### Эксплуатация

**Метрики и логирование**

- FPS перетаскивания, INP, время открытия доски.
- Откаты, отказы по WIP, конфликты по карточкам, задержка доставки.

**Тестирование**

- Модульные тесты места вставки, ключей порядка, клавиатурного режима.
- e2e перетаскивания мышью и касанием; симуляция двух пользователей.
- Читалки и клавиатура.

**Безопасность и приватность**

- Права на доску проверяет сервер; приватные доски не попадают в поиск других.

### Где попросят написать код

**1. Место вставки по положению указателя**

```js
// rects: visible cards of a column in order, [{ id, top, height }] in the same coordinates as pointerY.
// Returns the index to insert at: before the first card whose middle is below the pointer.
export function dropIndex(rects, pointerY) {
  let lo = 0;
  let hi = rects.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (rects[mid].top + rects[mid].height / 2 <= pointerY) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
```

**2. Числовой ключ порядка между соседями и перемещение**

```js
// Numeric order keys: midpoint between neighbours. When the gap gets too small, the column needs renumbering.
export function orderBetween(before, after) {
  if (before == null && after == null) return { order: 0, renumber: false };
  if (before == null) return { order: after - 1, renumber: false };
  if (after == null) return { order: before + 1, renumber: false };
  const order = (before + after) / 2;
  return { order, renumber: !(order > before && order < after) || after - before < 1e-9 };
}

// column: cards sorted by order, excluding the dragged card. Builds the move op for inserting at `index`.
export function moveOp(column, cardId, toColumnId, index) {
  const before = column[index - 1];
  const after = column[index];
  const { order, renumber } = orderBetween(before?.order, after?.order);
  return { cardId, toColumnId, afterCardId: before?.id ?? null, beforeCardId: after?.id ?? null, order, renumber };
}
```

**3. Клавиатурное перемещение с объявлениями**

```js
// columns: [{ id, title, cardIds }]. state: null or { cardId, col, index, from: { col, index } }.
// Returns { state, announce, commit? } where commit is { cardId, toColumnId, index } when the card is dropped.
export function keyboardMove(columns, state, key, focused) {
  const where = (s) => `${s.index + 1} of ${columns[s.col].cardIds.filter((id) => id !== s.cardId).length + 1} in ${columns[s.col].title}`;
  if (!state) {
    if (key !== ' ' || !focused) return { state, announce: null };
    const col = columns.findIndex((c) => c.cardIds.includes(focused));
    const index = columns[col].cardIds.indexOf(focused);
    const s = { cardId: focused, col, index, from: { col, index } };
    return { state: s, announce: `Picked up. Position ${where(s)}` };
  }
  const sizeWithout = (col) => columns[col].cardIds.filter((id) => id !== state.cardId).length;
  let next = state;
  if (key === 'ArrowUp') next = { ...state, index: Math.max(0, state.index - 1) };
  else if (key === 'ArrowDown') next = { ...state, index: Math.min(sizeWithout(state.col), state.index + 1) };
  else if (key === 'ArrowLeft' || key === 'ArrowRight') {
    const col = Math.min(columns.length - 1, Math.max(0, state.col + (key === 'ArrowLeft' ? -1 : 1)));
    next = { ...state, col, index: Math.min(state.index, sizeWithout(col)) };
  } else if (key === 'Escape') {
    return { state: null, announce: 'Move cancelled' };
  } else if (key === ' ') {
    return { state: null, announce: `Dropped. Position ${where(state)}`, commit: { cardId: state.cardId, toColumnId: columns[state.col].id, index: state.index } };
  }
  const moved = next.col !== state.col || next.index !== state.index;
  return { state: next, announce: moved ? `Position ${where(next)}` : null };
}
```

### Follow-up вопросы

1. **Два человека одновременно бросили разные карточки в одно место.**
   Ориентир: обе вставки между одними соседями; одинаковые ключи — порядок по id; сервер может поправить ключ.
2. **Колонка достигла WIP-лимита во время моего перетаскивания.**
   Ориентир: сервер отказывает, откат с объяснением; подсветка лимита во время перетаскивания по известным данным.
3. **Перетаскивание при включённом фильтре.**
   Ориентир: вставка между видимыми соседями; скрытые карточки остаются на местах.
4. **Ключи порядка стали очень длинными.**
   Ориентир: фоновая перенумерация колонки на сервере и рассылка.
5. **Как сделать перетаскивание доступным?**
   Ориентир: клавиатурный режим с объявлениями и меню «Переместить в…».
6. **Пока я тащу карточку, коллега переименовал её.**
   Ориентир: применить изменения полей сразу, а изменения позиции — после броска.
7. **Колонка «Done» с 10 тыс. карточек.**
   Ориентир: архив и виртуализация, серверный поиск.

### Частые ошибки

- Массив id колонки как источник порядка.
- HTML5 DnD как единственный способ (касания, доступность).
- Ждать сервера при перемещении.
- Применять входящие перемещения к карточке в руке.
- Нет клавиатурного режима.
- WIP-лимит только на клиенте.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Порядок | массив | дробный ключ, соседи в запросе, перенумерация | плюс фильтры и массовые перемещения |
| Перетаскивание | HTML5 DnD | Pointer Events, плейсхолдер, автопрокрутка, касания | плюс виртуализация во время перетаскивания |
| Конфликты | — | оптимистично, порядок сервера, откат, отложенное применение | плюс presence и правила WIP |
| Доступность | — | клавиатурный режим и объявления | плюс меню и тесты с пользователями |

### Чек-лист самопроверки

- [ ] Ключи порядка.
- [ ] Перетаскивание мышью и касанием.
- [ ] Оптимистичные перемещения и откаты.
- [ ] Одновременные перемещения.
- [ ] Клавиатура и объявления.
- [ ] Большие колонки.
- [ ] Живые обновления и presence.
- [ ] Метрики.

### Источники

- [W3C · ARIA APG: Listbox / drag and drop guidance](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/)
- [Figma Blog · Realtime editing of ordered sequences](https://www.figma.com/blog/realtime-editing-of-ordered-sequences/) — дробные индексы.
- [MDN · Pointer events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events)
