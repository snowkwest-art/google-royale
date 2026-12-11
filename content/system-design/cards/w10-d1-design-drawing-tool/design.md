---
id: w10-d1
slug: design-drawing-tool
title: Design and Drawing Tool
week: W10
tier: mandatory
level: L1
timer: 45
evidence: D
evidence_note: тема GreatFrontEnd (Figma/Canva); у Google близкий продукт — доски и рисование (см. ex-10, доверие B)
theory: [sd-radio, sd-canvas, sd-collab, sd-state, sd-perf]
related:
  algorithms: [W1 хэш-таблица, W6 деревья]
sources:
  - title: GreatFrontEnd · Design/Drawing Tool (e.g. Figma, Canva) (разбор по подписке)
    url: https://www.greatfrontend.com/questions/system-design/design-drawing-tool-figma-canva
    used: сверка скоупа; постановка и решение свои
  - title: Figma Blog · How Figma's multiplayer technology works
    url: https://www.figma.com/blog/how-figmas-multiplayer-technology-works/
    used: публичное описание подхода «последняя запись по свойству»
---

# Design and Drawing Tool

## Задача

### Prompt

> Design a browser-based design tool. Users place and edit shapes, text and images on an infinite canvas, group them, reorder layers, zoom and pan smoothly, snap objects to each other, and undo their actions. Files can hold thousands of objects, and several people can edit the same file at once. Explain how the document is modelled, how the canvas is rendered and interacted with, how undo works and how concurrent edits are merged.

### Requirements given

- Shapes, text, images; groups and frames; layer order.
- Infinite canvas with smooth zoom and pan; selection, move, resize, rotate; snapping guides.
- Undo/redo.
- Files with thousands of objects.
- Real-time collaboration with cursors.

### Out of scope

- Vector path editing (pen tool) in depth, prototyping, plugins.
- Export pipeline details.

### Как это может звучать в Google

Формулировки наши (доверие D).

- *Design a slide editor like Google Slides: shapes, text boxes, images, alignment and collaboration.*
- *Design the drawing canvas of a whiteboard app* — см. ex-10 (доверие B).

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | число объектов, совместность, офлайн, типы объектов; темы: модель, рендер, взаимодействие, undo, мультиплеер | требования |
| 5–12 | Архитектура | модель документа → движок рендера (canvas/WebGL) + слой интерфейса (DOM); команды; синхронизация | схема |
| 12–17 | Модель данных | дерево узлов с свойствами, порядок дробными ключами | типы |
| 17–24 | Интерфейсы | команды редактора, протокол изменений свойств | контракты |
| 24–42 | Глубина | рендер и камера, модель и порядок слоёв, попадание и привязки, undo, мультиплеер | поток drag → команда → синхронизация |
| 42–45 | Итог | метрики и follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Сколько объектов в файле? | рендер и индекс | до десятков тысяч |
| Совместное редактирование? | модель конфликтов | да, до 20 редакторов |
| Офлайн? | хранение | короткий, минуты |
| Текст — насколько богатый? | движок текста | абзацы и базовое форматирование |
| Нужен ли экспорт в точные форматы? | рендер | PNG/SVG/PDF — follow-up |
| Устройства? | ввод | десктоп, мышь и тачпад; планшет — follow-up |

### Требования и оценки

**Функциональные**

1. Создание и редактирование фигур, текста, изображений; группы и фреймы.
2. Выделение рамкой и кликом, ручки трансформации, привязка к краям и центрам.
3. Порядок слоёв, панель слоёв, панель свойств.
4. Undo/redo, автосохранение, совместное редактирование с курсорами.

**Нефункциональные**

1. 60 кадров при перетаскивании и зуме на файлах в тысячи объектов.
2. Отклик на ввод ≤ 1 кадра; никаких потерь при обрыве сети.
3. Одинаковый результат у всех участников.
4. Доступность: панели и выбор объектов с клавиатуры.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Объектов | 20 тыс. | DOM/SVG не тянет; canvas/WebGL + отсечение по видимой области |
| Узел | ~300 Б свойств | 20 тыс. × 300 Б ≈ 6 МБ — модель целиком в памяти |
| Перетаскивание | 60 событий/с | рендер раз в кадр; в сеть — 10–20 обновлений/с |
| Изображения | десятки по 2–5 МБ | текстуры уменьшенного размера по зуму, LRU |

**Вне скоупа:** векторное перо, прототипы, плагины.

### Архитектура

```mermaid
flowchart LR
  IN[Input: pointer, keyboard, wheel] --> TOOL[Tool state machine: select, move, resize, draw, text]
  TOOL -->|commands| DOC[Document model: node tree + properties]
  DOC --> UNDO[Undo stack: inverse changes]
  DOC --> IDX[Spatial index: R-tree or grid]
  DOC --> REN[Renderer: WebGL or Canvas, camera, culling, layers]
  IDX --> TOOL
  UI[DOM UI: toolbars, layers panel, properties, text editing overlay] <--> DOC
  DOC <-->|property changes| SYNC[Sync: WebSocket, per-property last writer wins]
  SYNC <--> SRV[Multiplayer server + storage]
```

| Часть | Ответственность |
|---|---|
| Tool state machine | интерпретирует ввод в зависимости от инструмента и состояния (наведение, перетаскивание, рамка) |
| Document model | дерево узлов и свойства; единственный способ изменить — команда |
| Spatial index | быстрый поиск объектов под курсором и в рамке |
| Renderer | рисует видимое через камеру; слои: сцена, выделение и ручки, курсоры |
| DOM UI | панели и редактирование текста поверх канваса |
| Sync | изменения свойств на сервер и от сервера |

### Модель данных

```ts
type NodeId = string;                     // globally unique: clientId + counter
type Node = {
  id: NodeId;
  type: 'frame' | 'group' | 'rect' | 'ellipse' | 'text' | 'image';
  parentId: NodeId;                       // tree via parent pointers
  order: string;                          // fractional index among siblings: z-order without renumbering
  transform: { x: number; y: number; rotation: number };
  size: { w: number; h: number };
  style: { fill?: string; stroke?: string; strokeWidth?: number; opacity?: number; radius?: number };
  text?: { content: RichText; font: string; size: number };
  image?: { assetId: string; naturalW: number; naturalH: number };
};

type Change = { nodeId: NodeId; prop: string; value: unknown };   // value undefined = node deleted
type Camera = { x: number; y: number; scale: number };              // screen = (world - camera) * scale
```

- Дерево хранится как карта `id → node` с `parentId` — изменения узла не трогают родителя.
- Порядок — дробные строковые ключи: вставка между двумя соседями меняет одно поле одного узла.

### Интерфейсы

```ts
// editor commands — every user action becomes one of these; also the unit of undo
type Command =
  | { type: 'create'; node: Node }
  | { type: 'delete'; ids: NodeId[] }
  | { type: 'set'; changes: Change[] }               // move, resize, restyle, reorder, reparent
  | { type: 'group'; ids: NodeId[]; groupId: NodeId };

// multiplayer protocol
client -> server  { type: 'changes', batchId, changes: Change[] }
server -> client  { type: 'ack', batchId }  |  { type: 'changes', changes: Change[], author }
both              { type: 'presence', cursor: { x, y }, selection: NodeId[] }   // throttled, not stored
HTTP              GET /files/:id (snapshot), POST /assets (presigned image upload)
```

### Глубина

#### Рендер и камера

- **Проблема.** Тысячи объектов, плавный зум колесом и тачпадом, резкость на экранах с высокой плотностью.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| DOM/SVG-узлы на объект | события и текст бесплатно | тысячи узлов — лаги при зуме и перетаскивании |
| Canvas 2D | просто, хватает на тысячи | CPU-растеризация, тяжело на десятках тысяч |
| WebGL (или WebGPU) | GPU, инстансинг, большие сцены | свой рендер текста и путей, сложнее |

- **Выбор и почему.** WebGL-рендер сцены (Canvas 2D как запасной вариант), DOM — для интерфейса и редактирования текста поверх. Камера `{ x, y, scale }`, зум вокруг курсора. Рисуем раз в кадр и только если сцена «грязная»; отсечение по видимой области через пространственный индекс; слои: сцена, оверлей выделения, курсоры участников — чтобы движение курсора не перерисовывало сцену. Буфер канваса = CSS-размер × `devicePixelRatio`. Изображения — текстуры подходящего под зум размера.
- **Цена решения.** Свой рендер текста (или растеризация текста в текстуру), своя доступность.
- **Как измерить.** FPS при перетаскивании и зуме на эталонных файлах; время кадра; память GPU.
- **Ответ за минуту.** «Сцена на WebGL с камерой и отсечением по индексу, слои для оверлеев, рендер раз в кадр по флагу; интерфейс и редактирование текста — в DOM поверх».

#### Модель документа и порядок слоёв

- **Проблема.** Перенос объекта на передний план или в другую группу не должен перенумеровывать сотни соседей — особенно когда двое делают это одновременно.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Массив детей у родителя | естественно | любое перемещение меняет массив целиком — конфликты |
| Целые индексы `zIndex` | просто | вставка между — перенумерация |
| `parentId` + дробный строковый ключ порядка | перемещение = смена двух полей одного узла | ключи растут, иногда нужна перенумерация на сервере |

- **Выбор и почему.** Узлы в карте по `id`, у каждого `parentId` и `order`. Порядок детей — сортировка по `order`; вставка между соседями — новый ключ между их ключами. Перенос в группу — смена `parentId` и `order`. Сервер проверяет циклы при смене родителя (узел не может стать потомком самого себя) — при конфликте отклоняет.
- **Цена решения.** Длина ключей растёт при вставках в одно место; сервер изредка перенумеровывает. Совпадение ключей двух клиентов разрешается сравнением `id`.
- **Как измерить.** Средняя и максимальная длина ключей; отклонённые перемещения из-за циклов.
- **Ответ за минуту.** «Карта узлов с parentId и дробным ключом порядка: перенос слоя меняет одно поле, конфликтов почти нет; циклы проверяет сервер».

#### Попадание, выделение и привязки

- **Проблема.** Под курсором 20 тыс. объектов в 10 уровнях вложенности; при перетаскивании показываем направляющие привязки к краям и центрам соседей — каждые 16 мс.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Перебор всех объектов | просто | O(n) на каждое движение мыши |
| Пространственный индекс (R-дерево, сетка) по ограничивающим рамкам + точная проверка формы | O(log n + k) | обновлять индекс при изменениях |
| Цветовой буфер на GPU (у каждого объекта уникальный цвет) | точно для любой формы | чтение пикселя с GPU, синхронизация |

- **Выбор и почему.** R-дерево по рамкам в мировых координатах; кандидаты под курсором проверяются точно (с учётом поворота) сверху вниз по порядку. Рамка выделения — запрос прямоугольника. Привязки: при начале перетаскивания собираем края и центры видимых соседей в отсортированные массивы по X и Y; на каждом движении — бинарный поиск ближайшего в пределах порога (порог в экранных пикселях / масштаб). Перетаскивание: `setPointerCapture`, превью в оверлее, команда — по отпусканию.
- **Цена решения.** Поддержка индекса при каждом изменении.
- **Как измерить.** Время hit-test и расчёта привязок на эталонных файлах.
- **Ответ за минуту.** «R-дерево по рамкам и точная проверка сверху вниз; привязки — отсортированные края соседей и бинарный поиск в пороге, порог в экранных пикселях».

#### Undo/redo

- **Проблема.** Перетаскивание — это 60 событий в секунду, но для пользователя — один шаг отмены. В совместном файле Ctrl+Z не должен отменять чужие правки.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Снимки документа на каждый шаг | просто | память, откатывает чужие правки |
| Стек команд с обратными изменениями | компактно, свои шаги | обратное изменение может конфликтовать с чужими |
| Плюс группировка жестов в транзакцию | один шаг на жест | нужно явно открывать и закрывать транзакцию |

- **Выбор и почему.** Каждая команда записывает прежние значения изменённых свойств; undo применяет их как новые изменения (и они синхронизируются как обычные). Жест (перетаскивание, ввод в поле) — одна транзакция: промежуточные значения идут в оверлей и в сеть, в стек — только итог. Если свойство с тех пор изменил другой участник — отмена этого свойства пропускается (не затираем чужое).
- **Цена решения.** Явные границы транзакций; правило про чужие изменения.
- **Как измерить.** Ошибки «undo сделал не то» в отзывах; размер стека.
- **Ответ за минуту.** «Стек своих команд с прежними значениями; жест — одна транзакция; undo — новые изменения, которые синхронизируются и не затирают чужие правки».

#### Совместное редактирование

- **Проблема.** Двое двигают и перекрашивают объекты одновременно; один удаляет группу, в которую другой добавляет фигуру.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| OT над документом | общая теория | сложно для дерева объектов |
| CRDT для всего документа | офлайн, без центрального порядка | метаданные, сложность для дерева |
| Сервер + «последняя запись побеждает» по свойству узла | просто и предсказуемо; конфликт только при правке одного свойства одного узла | текст внутри объекта требует отдельного механизма |

- **Выбор и почему.** Изменения — `(nodeId, prop, value)`; сервер задаёт порядок, последняя запись по свойству побеждает. Клиент применяет свои изменения сразу; пока его изменение свойства не подтверждено, входящие значения этого свойства от других игнорируются (иначе «мигание»). Удаление родителя при одновременном добавлении ребёнка: сервер отклоняет ребёнка или переносит его к ближайшему живому предку — правило выбирается явно. Текст внутри текстового узла — отдельная совместная структура (OT/CRDT, w09-d1). Курсоры и выделения — эфемерный presence.
- **Цена решения.** Одновременная правка одного свойства — побеждает один; это приемлемо для дизайна.
- **Как измерить.** Задержка доставки изменений; конфликтов по свойствам в минуту; отклонённых изменений.
- **Ответ за минуту.** «Изменения свойств узлов, сервер упорядочивает, последняя запись по свойству; свои неподтверждённые свойства не перетираю входящими; текст — отдельный совместный механизм».

```mermaid
sequenceDiagram
  participant U as User drag
  participant T as Tool
  participant O as Overlay
  participant D as Document
  participant S as Server
  U->>T: pointerdown on node, capture
  loop each frame while dragging
    T->>O: preview position + snapping guides
    T->>S: throttled set x,y (10-20 per second)
  end
  U->>T: pointerup
  T->>D: command set {x,y} with previous values (one undo step)
  D->>S: final change batch
  S-->>D: ack, broadcast to others
```

### Если интервьюер уходит в бэкенд

1. **Сервер мультиплеера:** процесс на файл держит документ в памяти, упорядочивает изменения, рассылает, периодически сохраняет снимок; журнал изменений между снимками.
2. **Ассеты:** изображения — presigned upload в объектное хранилище, по ссылке `assetId`, CDN с вариантами размеров.
3. **Масштаб:** файлы независимы — шардирование по `fileId`; большие файлы грузятся по страницам или фреймам.
4. **Версии:** именованные снимки и автосохранённая история.

### Эксплуатация

**Метрики и логирование**

- FPS и время кадра на эталонных файлах, по классам устройств.
- Время открытия файла, задержка изменений между участниками.
- Ошибки рендера и потеря контекста WebGL; память.

**Тестирование**

- Модульные тесты: дробные ключи, привязки, камера, обратные изменения.
- Визуальные регрессионные тесты рендера.
- Симуляция нескольких клиентов с конфликтами по свойствам и дереву.

**Безопасность и приватность**

- Импорт SVG — только после санитайзинга.
- Права на файл проверяются сервером; ссылки на ассеты подписаны.

### Где попросят написать код

**1. Ключ порядка между двумя соседями (дробный индекс)**

```js
// Keys are strings over DIGITS, compared lexicographically, and never end with '0',
// so there is always room between two keys. null means "no neighbour on this side".
const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';

function midpoint(a, b) {                 // a < b; b === '' means "+infinity"
  let n = 0;
  while ((a[n] || '0') === b[n]) n++;     // shared prefix
  if (n > 0) return b.slice(0, n) + midpoint(a.slice(n), b.slice(n));
  const da = a ? DIGITS.indexOf(a[0]) : 0;
  const db = b ? DIGITS.indexOf(b[0]) : DIGITS.length;
  if (db - da > 1) return DIGITS[Math.round((da + db) / 2)];
  if (b.length > 1) return b[0];          // b[0] alone sorts between a and b
  return DIGITS[da] + midpoint(a.slice(1), '');
}

export function keyBetween(a, b) {
  if (a != null && b != null && a >= b) throw new Error(`${a} must sort before ${b}`);
  return midpoint(a ?? '', b ?? '');
}
```

**2. Зум вокруг курсора**

```js
// camera: { x, y, scale } with screen = (world - camera) * scale.
// The world point under the cursor must stay under the cursor after zooming.
export function zoomAt(camera, factor, screenPoint, { min = 0.02, max = 256 } = {}) {
  const scale = Math.min(max, Math.max(min, camera.scale * factor));
  const wx = screenPoint.x / camera.scale + camera.x;
  const wy = screenPoint.y / camera.scale + camera.y;
  return { x: wx - screenPoint.x / scale, y: wy - screenPoint.y / scale, scale };
}
```

**3. Привязка перетаскиваемого объекта к краям соседей**

```js
// moving: edges of the dragged box on one axis, e.g. [left, centerX, right] in world units.
// targets: sorted edges of nearby boxes on the same axis. threshold in world units (screen px / scale).
// Returns { delta, target } for the closest match within the threshold, or { delta: 0, target: null }.
export function snapAxis(moving, targets, threshold) {
  let best = { delta: 0, target: null, dist: Infinity };
  for (const edge of moving) {
    let lo = 0;
    let hi = targets.length;
    while (lo < hi) {                     // first target >= edge
      const mid = (lo + hi) >> 1;
      if (targets[mid] < edge) lo = mid + 1;
      else hi = mid;
    }
    for (const i of [lo - 1, lo]) {
      if (i < 0 || i >= targets.length) continue;
      const dist = Math.abs(targets[i] - edge);
      if (dist <= threshold && dist < best.dist) best = { delta: targets[i] - edge, target: targets[i], dist };
    }
  }
  return { delta: best.delta, target: best.target };
}
```

### Follow-up вопросы

1. **Файл на 100 тыс. объектов открывается 20 секунд.**
   Ориентир: загрузка по страницам/фреймам, сначала видимое, индекс и текстуры в воркере, кэш файла в IndexedDB.
2. **Двое одновременно перенесли один объект в разные группы.**
   Ориентир: `parentId` — одно свойство, побеждает последний; проверка циклов на сервере.
3. **Как редактировать текст внутри фигуры на канвасе?**
   Ориентир: DOM-оверлей с `contenteditable` поверх, синхронизированный с камерой; по завершении — растеризация в сцену.
4. **Почему не SVG?**
   Ориентир: тысячи узлов DOM, стоимость стилей и вёрстки при зуме; SVG хорош для экспорта.
5. **Как сделать undo, если объект удалил другой участник?**
   Ориентир: пропустить или восстановить — правило; не затирать чужие изменения.
6. **Как доступно выбирать объекты без мыши?**
   Ориентир: панель слоёв как дерево с клавиатурой, Tab по объектам фрейма, объявление выделения.
7. **Экспорт в PDF.**
   Ориентир: обход дерева и векторный вывод, шрифты, сервером или в воркере.
8. **Работа с планшетом и стилусом.**
   Ориентир: Pointer Events с давлением, жесты двумя пальцами для зума, отключение прокрутки страницы.

### Частые ошибки

- DOM-узел на каждый объект в больших файлах.
- Перерисовка всей сцены на каждое движение курсора участника.
- Массив детей у родителя — конфликты при перемещениях.
- Undo через снимки документа.
- Каждое событие перетаскивания — в стек undo и в сеть.
- Зум без учёта точки под курсором.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Рендер | canvas | WebGL, камера, отсечение, слои, DPR | плюс рендер текста, LOD, бюджеты по устройствам |
| Модель | массив объектов | карта узлов, parentId, дробный порядок | плюс перенумерация ключей и миграции |
| Взаимодействие | перебор | R-дерево, привязки бинарным поиском, pointer capture | плюс доступность и стилус |
| Undo | снимки | команды с прежними значениями, транзакции жестов | плюс правила для чужих изменений |
| Мультиплеер | «WebSocket» | LWW по свойству, свои неподтверждённые, presence | плюс текст через CRDT/OT, офлайн |

### Чек-лист самопроверки

- [ ] Выбор рендера с числами.
- [ ] Камера и зум вокруг курсора.
- [ ] Модель: карта узлов, parentId, дробный порядок.
- [ ] Hit-testing и привязки без перебора.
- [ ] Undo с транзакциями жестов.
- [ ] Модель конфликтов в мультиплеере.
- [ ] Текст и изображения.
- [ ] Метрики производительности.

### Источники

- [GreatFrontEnd · Design/Drawing Tool](https://www.greatfrontend.com/questions/system-design/design-drawing-tool-figma-canva) — разбор для чтения по своей подписке; текст карточки свой.
- [Figma Blog · How Figma's multiplayer technology works](https://www.figma.com/blog/how-figmas-multiplayer-technology-works/)
- [Evan Wallace · Realtime editing of ordered sequences](https://www.figma.com/blog/realtime-editing-of-ordered-sequences/) — дробные индексы.
- [MDN · Element.setPointerCapture()](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture)
