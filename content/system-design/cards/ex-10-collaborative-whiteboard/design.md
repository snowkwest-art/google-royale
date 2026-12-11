---
id: ex-10
slug: collaborative-whiteboard
title: Collaborative Whiteboard
week: extra
tier: extra
level: L1
timer: 45
evidence: B
evidence_note: вопрос с тегом Google на Hello Interview — 1 отчёт (уровень Manager, начало декабря 2026); детали постановки наши
theory: [sd-canvas, sd-collab, sd-realtime, sd-offline, sd-perf]
related:
  algorithms: [W4 рекурсия, W3 стек]
sources:
  - title: Hello Interview · Design a Collaborative Online Whiteboard (Google)
    url: https://www.hellointerview.com/community/questions/collaborative-whiteboard-design/cmxcq80bn2dge01adr4m5559k?company=Google
    used: короткая постановка; требования и числа достраиваем сами
---

# Collaborative Whiteboard

## Задача

### Prompt

> Design a real-time collaborative whiteboard for the web. Participants draw freehand with a pen or mouse, add shapes, sticky notes and text, erase, and move things around on a shared infinite board. Everyone sees others' strokes appear as they are being drawn, along with their cursors. A board is used in meetings and classrooms with up to a hundred participants and should keep working through short network drops. Explain input capture, the board model, how changes are synchronized, and how rendering stays smooth on large boards.

### Requirements given

- Freehand strokes with pressure, shapes, sticky notes, text; eraser; move and resize.
- Live strokes visible to others while drawing; cursors with names.
- Up to 100 participants per board; view-only participants.
- Short offline periods without losing work; per-user undo.
- Large boards with tens of thousands of strokes.

### Out of scope

- Handwriting recognition, templates, video calls.
- Exporting to PDF in depth.

### Как это может звучать в Google

Постановка с тегом Google на Hello Interview (доверие B); детали — наши.

- *Design a collaborative online whiteboard like Google's whiteboard tools: drawing, shapes, text, real-time collaboration.* (Hello Interview)
- *Thirty students draw on the same board at once. What does the teacher's laptop have to handle?*

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | участники, устройства со стилусом, офлайн, размер досок; темы: ввод, модель, синхронизация, рендер | требования и числа |
| 5–12 | Архитектура | ввод → живой слой → модель доски → кэш отрисовки; WebSocket к серверу доски | схема |
| 12–17 | Модель данных | штрих как неизменяемый объект, объекты со свойствами, удаления | типы |
| 17–24 | Интерфейсы | эфемерные куски штриха, долговечные операции, presence | протокол |
| 24–42 | Глубина | ввод от руки, модель и ластик, синхронизация живых и готовых штрихов, рендер, масштаб сессии | поток штриха |
| 42–45 | Итог | метрики, follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Сколько участников рисуют одновременно? | нагрузка на клиента и сервер | до 30 активных из 100 |
| Стилус и давление? | модель штриха | да, на планшетах |
| Насколько большие доски? | рендер и загрузка | десятки тысяч штрихов |
| Офлайн? | модель конфликтов | минуты |
| Undo — свой или общий? | семантика | свой |
| Права? | роли | владелец, редакторы, зрители |

### Требования и оценки

**Функциональные**

1. Рисование от руки с давлением и сглаживанием; фигуры, стикеры, текст.
2. Ластик (по штриху целиком и частично), перемещение и изменение размера.
3. Живые штрихи и курсоры других; роли.
4. Личный undo/redo; работа при коротком обрыве.

**Нефункциональные**

1. Задержка «перо → линия на своём экране» ≤ 1 кадра; у других — ≤ 200 мс p95.
2. 60 кадров при панорамировании досок с десятками тысяч штрихов.
3. Ничего не теряется при обрыве; одинаковое состояние у всех.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| События пера | 120–240 Гц на планшетах | coalesced events, упрощение точек перед сохранением |
| Штрих | ~200 точек × 12 Б (x, y, давление) ≈ 2,4 КБ, после упрощения ~0,5 КБ | доска на 50 тыс. штрихов ≈ 25 МБ — грузить по областям |
| Живой трафик | 30 рисующих × 20 пачек/с | ~600 сообщений/с на доску; fan-out × 100 = 60 тыс./с — пачки и прореживание для зрителей |
| Курсоры | 100 × 10/с | троттлинг, зрителям — реже |

**Вне скоупа:** распознавание рукописного текста, шаблоны, видео.

### Архитектура

```mermaid
flowchart LR
  PEN[Pointer events: coalesced, predicted, pressure] --> LIVE[Live layer canvas: own and remote strokes in progress]
  PEN --> STR[Stroke builder: smoothing, simplification]
  STR -->|commit| BOARD[Board model: objects map, deletions]
  BOARD --> CACHE[Committed layer: tile cache of rendered regions]
  BOARD --> IDX[Spatial index]
  BOARD <-->|durable ops| SYNC[Sync engine + IndexedDB outbox]
  STR -->|ephemeral chunks| SYNC
  SYNC <-->|WebSocket| SRV[Board server: orders ops, fan-out, snapshots]
```

| Часть | Ответственность |
|---|---|
| Live layer | отдельный канвас для штрихов в процессе — перерисовывается часто, не трогает остальное |
| Stroke builder | сглаживание, упрощение, давление → ширина |
| Board model | объекты по `id`; штрих после фиксации неизменяем |
| Committed layer | готовые штрихи растеризованы в тайлы; панорамирование двигает тайлы |
| Sync engine | эфемерные куски живых штрихов, долговечные операции, outbox для офлайна |
| Board server | порядок операций, рассылка, роли, снимки |

### Модель данных

```ts
type Stroke = {
  id: string;                            // clientId + counter: unique without the server
  kind: 'stroke';
  points: Float32Array;                  // x, y, pressure triples in board coordinates, simplified
  color: string; baseWidth: number;
  bbox: { minX: number; minY: number; maxX: number; maxY: number };
  author: string; createdAt: number;
};

type BoardObject = Stroke | { id: string; kind: 'shape' | 'sticky' | 'text'; props: Record<string, unknown> };

type Op =
  | { type: 'add'; object: BoardObject }
  | { type: 'set'; id: string; props: Record<string, unknown> }   // last writer wins per property
  | { type: 'delete'; ids: string[] };                              // tombstones; erasing part of a stroke = delete + add pieces
```

- Штрих после фиксации не меняется: правки — это удаление и добавление. Так у штрихов почти не бывает конфликтов.
- Стикеры и фигуры меняются по свойствам (как w10-d1).

### Интерфейсы

```
client -> server  live    { strokeId, seq, points: [...], final: false | true }     // ephemeral, not stored
client -> server  ops     { batchId, ops: Op[] }                                    // durable
server -> client  ack     { batchId, version }
server -> client  ops     { version, ops, author }   |   live { ... from others }
both              presence { cursor: { x, y }, tool, color }                        // throttled
HTTP              GET /boards/:id/snapshot?region=... ,  GET /boards/:id/ops?since=version
```

### Глубина

#### Ввод от руки

- **Проблема.** Перо даёт 120–240 событий в секунду, браузер отдаёт обработчику одно на кадр; линия отстаёт от пера и выглядит ломаной; тысячи точек на штрих раздувают модель и трафик.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Только `pointermove` | просто | пропуски точек, угловатая линия |
| `getCoalescedEvents()` + `getPredictedEvents()` | все точки и меньше видимой задержки | предсказанные точки надо заменять реальными |
| Хранить все сырые точки | точная копия | объём ×5 |
| Сглаживание + упрощение (Рамер — Дуглас — Пекер) при фиксации | компактно и гладко | малые детали теряются при большом допуске |

- **Выбор и почему.** Pointer Events с `setPointerCapture`, `touch-action: none` на канвасе; в обработчике берём все coalesced-точки, рисуем на живом слое сразу, предсказанные — только для отрисовки текущего кадра. Давление → ширина. При отпускании — упрощение с допуском ~0,5 px в экранных единицах и сглаживание кривыми; результат — неизменяемый штрих в модели.
- **Цена решения.** Обработка особенностей стилусов и ладони (palm rejection — игнорировать касания при активном пере).
- **Как измерить.** Задержка «событие → пиксель» (через `event.timeStamp` и `requestAnimationFrame`), число точек до и после упрощения.
- **Ответ за минуту.** «Coalesced-события для всех точек, predicted — для меньшей задержки, рисую на живом слое сразу; при фиксации упрощаю и сглаживаю, штрих становится неизменяемым объектом».

#### Модель доски и ластик

- **Проблема.** Двое одновременно стирают и двигают; ластик стирает середину штриха; undo одного не должен ломать работу другого.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Растровая доска (пиксели) | просто рисовать | нельзя выделять, двигать, синхронизировать дёшево |
| Объекты с изменяемыми точками | гибко | конфликты при одновременных правках штриха |
| Неизменяемые штрихи + удаления (множество добавлений и удалений), свойства фигур — LWW | конфликтов почти нет, легко офлайн | частичное стирание — удаление и новые куски |

- **Выбор и почему.** Доска — множество объектов: `add` и `delete` коммутативны (удалённое не воскресает, повторное удаление безвредно). Ластик «по штриху» удаляет пересечённые штрихи; ластик «по точкам» удаляет штрих и добавляет оставшиеся куски с новыми `id`. Перемещение штриха — свойство `offset`, без изменения точек. Undo — обратная операция своих действий: undo добавления = удаление, undo удаления = добавление тех же объектов.
- **Цена решения.** Надгробия удалённых объектов — уплотнение в снимках.
- **Как измерить.** Конфликтов по свойствам; размер надгробий.
- **Ответ за минуту.** «Штрихи неизменяемы, доска — множество с добавлениями и удалениями, частичное стирание = удалить и добавить куски, фигуры — LWW по свойствам».

#### Синхронизация живых и готовых штрихов

- **Проблема.** Другие должны видеть штрих, пока он рисуется, но сохранять каждый кусок незачем; при обрыве готовые штрихи не должны пропасть.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Отправлять штрих только после отпускания | просто | другие видят рывком, плохо для объяснений «на лету» |
| Куски живого штриха как долговечные операции | ничего не теряется | журнал раздувается мусором |
| Живые куски — эфемерные пачки раз в 50 мс, итоговый штрих — долговечная операция | живость и чистый журнал | два канала |

- **Выбор и почему.** Во время рисования — эфемерные пачки `{ strokeId, seq, points }` не чаще раза в 50 мс; получатель рисует их на живом слое, собирая по `seq` (поздние куски буферизуются). При отпускании — долговечная операция `add` с упрощённым штрихом; получатель заменяет живой штрих готовым. Если автор отключился посреди штриха — живой штрих исчезает по таймауту. Операции идут через outbox в IndexedDB и подтверждаются сервером.
- **Цена решения.** Два пути данных; замена живого штриха готовым без мигания.
- **Как измерить.** Задержка живых кусков у других; число «осиротевших» живых штрихов.
- **Ответ за минуту.** «Живые куски — эфемерно, пачками раз в 50 мс; готовый штрих — одна долговечная операция через outbox; получатель меняет живой на готовый».

#### Рендер больших досок

- **Проблема.** 50 тыс. штрихов, панорамирование и зум 60 кадров; 30 человек рисуют одновременно.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| SVG-путь на штрих | просто | тысячи узлов DOM |
| Один канвас, перерисовка всего | просто | десятки тысяч путей каждый кадр |
| Слои: тайловый кэш готовых штрихов + живой слой | панорамирование — сдвиг тайлов, живые штрихи — дёшево | инвалидация тайлов при изменениях |

- **Выбор и почему.** Готовые штрихи растеризуются в тайлы (например, 512 × 512 на уровень зума) в воркере через `OffscreenCanvas`; панорамирование рисует готовые тайлы, при зуме сначала растягиваем ближайший уровень, потом догружаем точный. Новый или удалённый штрих инвалидирует только тайлы, которые пересекает его bbox. Живые штрихи всех участников — на отдельном канвасе, перерисовываемом каждый кадр. Доска грузится по областям: сначала видимая.
- **Цена решения.** Память на тайлы (LRU), сложность инвалидации.
- **Как измерить.** FPS при панорамировании, время перерисовки тайла, память.
- **Ответ за минуту.** «Готовое — тайловый кэш в воркере, живое — отдельный слой; изменение штриха инвалидирует только пересечённые тайлы; доска грузится по видимой области».

#### Сессия на сто участников

- **Проблема.** 30 рисуют, 70 смотрят: каждому нужно 30 живых потоков и 100 курсоров, у слабого ноутбука учителя — тоже.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Рассылать всё всем | просто | n² трафика |
| Сервер объединяет пачки, прореживает курсоры зрителям, не рассылает presence зрителей | линейно | серверная логика |
| Ограничить число рисующих одновременно | предсказуемо | продуктовые ограничения |

- **Выбор и почему.** Сервер доски собирает живые куски и курсоры в общие пачки раз в 50–100 мс; зрителям курсоры — реже, presence зрителей не рассылается, только счётчик. Права на сервере: зритель не может отправлять операции. Клиент рисует живые штрихи только в видимой области.
- **Цена решения.** Небольшая задержка из-за пачек.
- **Как измерить.** Сообщений в секунду на клиента; CPU клиента в больших сессиях.
- **Ответ за минуту.** «Сервер пачкует живые куски и курсоры, зрителям — реже и без их presence, права проверяет сервер, клиент рисует только видимое».

```mermaid
sequenceDiagram
  participant A as Alice pen
  participant S as Board server
  participant B as Bob screen
  A->>A: draw on live layer (every frame)
  loop every 50 ms while drawing
    A->>S: live { strokeId, seq, points }
    S-->>B: live chunk (batched)
    B->>B: draw on live layer
  end
  A->>A: pen up: simplify, smooth, commit to model
  A->>S: ops add(stroke) via outbox
  S-->>A: ack version
  S-->>B: ops add(stroke)
  B->>B: replace live stroke with committed one, invalidate tiles
```

### Если интервьюер уходит в бэкенд

1. **Сервер доски:** липкая маршрутизация по `boardId`, состояние в памяти, журнал операций до подтверждения, снимки каждые N операций.
2. **Хранение:** снимок доски разбит по областям (тайлы мира), чтобы грузить видимое.
3. **Масштаб:** доски независимы — шардирование по `boardId`; большие сессии — отдельный слой рассылки.
4. **Офлайн:** операции с клиентскими `id` идемпотентны; сервер принимает их после переподключения.

### Эксплуатация

**Метрики и логирование**

- Задержка «перо → пиксель» локально и «перо → пиксель у другого».
- FPS, время кадра, память на тайлы; размер досок.
- Сообщений в секунду, переподключения, размер outbox.

**Тестирование**

- Модульные тесты геометрии: упрощение, попадание ластика.
- Симуляция 30 рисующих ботов и 70 зрителей.
- Тесты на планшетах со стилусом; palm rejection.

**Безопасность и приватность**

- Роли проверяет сервер; ссылки-приглашения со сроком.
- Изображения на доске — через загрузку с проверкой типа.

### Где попросят написать код

**1. Геометрия штриха: расстояние до отрезка, упрощение, попадание ластика**

```js
export function distToSegment(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

// Ramer-Douglas-Peucker without recursion: keeps the points farther than epsilon from the simplified line.
export function simplify(points, epsilon) {
  if (points.length < 3) return points.slice();
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let maxD = -1;
    let idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = distToSegment(points[i], points[a], points[b]);
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > epsilon) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

// Which strokes does an eraser circle at p with radius r touch? Bounding boxes first, segments second.
export function eraseHits(strokes, p, r) {
  const hits = [];
  for (const s of strokes) {
    const pad = r + s.width / 2;
    const { minX, minY, maxX, maxY } = s.bbox;
    if (p.x < minX - pad || p.x > maxX + pad || p.y < minY - pad || p.y > maxY + pad) continue;
    const pts = s.points;
    let hit = pts.length === 1 && Math.hypot(p.x - pts[0].x, p.y - pts[0].y) <= pad;
    for (let i = 1; !hit && i < pts.length; i++) hit = distToSegment(p, pts[i - 1], pts[i]) <= pad;
    if (hit) hits.push(s.id);
  }
  return hits;
}
```

**2. Живой штрих: пачки у отправителя и сборка по порядку у получателя**

```js
// Sender: at most one message per intervalMs while drawing; end() flushes the rest as final.
export function createStrokeStreamer(strokeId, send, { intervalMs = 50, now = Date.now } = {}) {
  let buffer = [];
  let seq = 0;
  let lastSent = -Infinity;
  function flush(final) {
    if (!buffer.length && !final) return;
    send({ strokeId, seq: seq++, points: buffer, final });
    buffer = [];
    lastSent = now();
  }
  return {
    push(point) {
      buffer.push(point);
      if (now() - lastSent >= intervalMs) flush(false);
    },
    tick() { if (now() - lastSent >= intervalMs) flush(false); },   // call once per frame
    end() { flush(true); },
  };
}

// Receiver: chunks may arrive out of order; apply them strictly by seq.
export function createLiveStroke() {
  const pending = new Map();
  let next = 0;
  const points = [];
  let done = false;
  return {
    receive(chunk) {
      if (chunk.seq < next || pending.has(chunk.seq)) return;      // duplicate
      pending.set(chunk.seq, chunk);
      while (pending.has(next)) {
        const c = pending.get(next);
        pending.delete(next);
        points.push(...c.points);
        if (c.final) done = true;
        next++;
      }
    },
    get points() { return points; },
    get done() { return done; },
  };
}
```

### Follow-up вопросы

1. **Линия отстаёт от пера на планшете.**
   Ориентир: coalesced и predicted события, рисование на живом слое без React-рендера, `desynchronized`-контекст канваса.
2. **Двое одновременно стирают один штрих по частям.**
   Ориентир: оба удаляют исходный штрих и добавляют свои куски; итог зависит от порядка — сервер упорядочивает, куски второго могут содержать стёртое первым; приемлемо или решается стиранием по готовому состоянию на сервере.
3. **Доска на 200 тыс. штрихов.**
   Ориентир: загрузка по областям, тайлы, упрощение по уровню зума, уплотнение надгробий.
4. **Офлайн 10 минут, потом подключение.**
   Ориентир: outbox с клиентскими `id`, add/delete коммутативны, LWW свойств по версии сервера.
5. **Undo после того, как другой подвинул мой штрих.**
   Ориентир: undo только своих действий; свойство, которое менял другой, не откатываем.
6. **Как сделать экспорт в PNG и PDF?**
   Ориентир: рендер выбранной области в воркере; PDF — векторный вывод штрихов.
7. **Как защитить доску от вандализма в классе?**
   Ориентир: роли, блокировка объектов, режим «только учитель», история и восстановление.
8. **Как сделать доску доступной?**
   Ориентир: список объектов в DOM, текстовые описания стикеров, клавиатурное перемещение, объявления действий.

### Частые ошибки

- Хранить доску пикселями.
- Каждый кусок живого штриха — в журнал.
- Одна перерисовка всей доски на каждый кадр.
- Без упрощения точек.
- Рассылать курсоры и presence всем без прореживания.
- Изменяемые точки штрихов — конфликты.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Ввод | pointermove | coalesced/predicted, упрощение, давление | плюс palm rejection и задержка «перо → пиксель» |
| Модель | объекты с точками | неизменяемые штрихи, add/delete, LWW фигур | плюс CRDT-обоснование и уплотнение |
| Синхронизация | всё долговечно | эфемерные живые куски + долговечные операции, outbox | плюс серверные пачки и большие сессии |
| Рендер | один канвас | тайловый кэш + живой слой, инвалидация по bbox | плюс воркеры и уровни детализации |

### Чек-лист самопроверки

- [ ] Ввод от руки без отставания.
- [ ] Неизменяемые штрихи и ластик.
- [ ] Живые куски отдельно от готовых операций.
- [ ] Офлайн и идемпотентность.
- [ ] Тайловый кэш и живой слой.
- [ ] Большие сессии.
- [ ] Undo своих действий.
- [ ] Числа и метрики.

### Источники

- [Hello Interview · Design a Collaborative Online Whiteboard](https://www.hellointerview.com/community/questions/collaborative-whiteboard-design/cmxcq80bn2dge01adr4m5559k?company=Google)
- [MDN · PointerEvent.getCoalescedEvents()](https://developer.mozilla.org/en-US/docs/Web/API/PointerEvent/getCoalescedEvents)
- [MDN · PointerEvent.getPredictedEvents()](https://developer.mozilla.org/en-US/docs/Web/API/PointerEvent/getPredictedEvents)
- [Wikipedia · Ramer–Douglas–Peucker algorithm](https://en.wikipedia.org/wiki/Ramer%E2%80%93Douglas%E2%80%93Peucker_algorithm)
