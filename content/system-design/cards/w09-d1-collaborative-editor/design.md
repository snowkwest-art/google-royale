---
id: w09-d1
slug: collaborative-editor
title: Collaborative Document Editor
week: W9
tier: mandatory
level: L1
timer: 45
evidence: C
evidence_note: GreatFrontEnd относит тему к вопросам Google; совместное редактирование есть в отчётах Google на PracHub (заметки, офлайн-синхронизация)
theory: [sd-radio, sd-collab, sd-offline, sd-realtime, sd-state, sd-perf]
related:
  algorithms: [W0 строки, W3 очередь]
sources:
  - title: GreatFrontEnd · Collaborative Editor (e.g. Google Docs) (разбор по подписке)
    url: https://www.greatfrontend.com/questions/system-design/collaborative-editor-google-docs
    used: сверка скоупа; постановка и решение свои
  - title: PracHub · Design a Collaborative Notes Service (Google)
    url: https://prachub.com/interview-questions/design-a-collaborative-notes-service
    used: подтверждение темы для Google; серверная сторона — карточка ex-12
---

# Collaborative Document Editor

## Задача

### Prompt

> Design the web client of a collaborative document editor. Several people open the same document and type at the same time; everyone sees the others' edits within a fraction of a second and the document ends up identical for all. Users see each other's cursors and selections. Edits made during a short network drop are not lost. Users can undo their own changes and look at earlier versions. Explain the document model, how edits are exchanged and merged, how cursors work, and what happens offline.

### Requirements given

- Rich text: paragraphs, headings, lists, bold/italic/links.
- Concurrent editing by up to ~50 editors and many more viewers.
- Remote cursors and selections with names.
- Short offline periods (minutes) without losing edits; personal undo; version history.

### Out of scope

- Comments, suggestions mode, embedded tables and drawings (follow-ups).
- Server internals beyond what the client protocol needs (ex-12 covers the service).

### Как это может звучать в Google

Формулировки наши (доверие C).

- *Design Google Docs: real-time collaborative editing of a text document.*
- *Two people type in the same sentence at the same moment. Walk me through what each browser does.*

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | сколько редакторов, офлайн, богатый текст, версии; тезис: обмениваемся операциями, а не документом | требования |
| 5–12 | Архитектура | модель документа → редактор-вью; движок синхронизации; WebSocket к серверу документа | схема |
| 12–17 | Модель данных | блоки и отметки, операции с версией, presence | типы |
| 17–24 | Интерфейсы | протокол: join, op, ack, remote op, presence, snapshot | протокол |
| 24–42 | Глубина | модель и рендер, OT с центральным сервером, курсоры, офлайн, undo и версии | пример с двумя вставками |
| 42–45 | Итог | метрики, follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Сколько одновременных редакторов и зрителей? | масштаб и presence | до 50 редакторов, сотни зрителей |
| Нужен ли долгий офлайн? | OT или CRDT | минуты, не дни |
| Какое форматирование? | модель документа | абзацы, заголовки, списки, базовые отметки |
| Насколько большие документы? | рендер | до сотен страниц |
| Undo — своё или общее? | семантика | только свои изменения |
| История версий? | снимки | да, просмотр и восстановление |

### Требования и оценки

**Функциональные**

1. Ввод и форматирование; одинаковый итог у всех.
2. Курсоры и выделения других участников.
3. Работа при коротком обрыве; индикатор «сохранено / не сохранено».
4. Личный undo/redo; история версий и восстановление.

**Нефункциональные**

1. Своя правка видна мгновенно (локально); чужая — за ≤ 300 мс p95.
2. Ни одной потерянной правки; сходимость документа у всех.
3. Ввод без задержек на документе в сотни страниц.
4. Доступность: редактор работает с читалками и клавиатурой.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Скорость набора | ~5 символов/с на человека | 50 редакторов ≈ 250 операций/с на документ — группировать в пачки по 50–100 мс |
| Документ | 100 страниц × 3 КБ ≈ 300 КБ текста | целиком в памяти клиента; рендер — по видимым блокам |
| Журнал | тысячи операций в день на документ | снимок каждые N операций, загрузка = снимок + хвост |
| Presence | 50 курсоров × 10 обновлений/с | троттлинг и прореживание для зрителей |

**Вне скоупа:** комментарии, режим предложений, таблицы в документе.

### Архитектура

```mermaid
flowchart LR
  subgraph Browser
    V[Editor view: contenteditable or custom layer, IME, selection] -->|user intent| M[Document model: blocks + marks]
    M -->|local op| S[Sync engine: pending op, buffer, transform]
    S -->|remote op applied| M
    M --> R[Renderer: only visible blocks]
    P[Presence: cursors, names, colors] --> R
    S --> L[(IndexedDB: unsent ops, last snapshot)]
  end
  S <-->|WebSocket: ops, acks, presence| DS[Document server: orders ops, transforms, versions]
  DS --> LOG[(Op log + snapshots)]
```

| Часть | Ответственность |
|---|---|
| Editor view | ввод, IME (китайский, японский), выделение; превращает действия пользователя в намерения, а не в diff DOM |
| Document model | блоки с текстом и отметками; применяет операции; источник правды для рендера |
| Sync engine | одна операция в полёте, буфер остальных, трансформация входящих, версия документа |
| Document server | единый порядок операций, трансформация, журнал, рассылка |
| Presence | курсоры и выделения — эфемерно, с троттлингом |

### Модель данных

```ts
type Block = { id: string; type: 'paragraph' | 'heading' | 'list_item'; attrs: Record<string, unknown>; text: string; marks: Mark[] };
type Mark = { from: number; to: number; type: 'bold' | 'italic' | 'link'; attrs?: { href?: string } };

type Op =
  | { type: 'ins'; blockId: string; pos: number; text: string; site: string }
  | { type: 'del'; blockId: string; pos: number; len: number; site: string }
  | { type: 'mark'; blockId: string; from: number; to: number; mark: string; value: boolean | string | null }
  | { type: 'split' | 'merge' | 'set_block_type'; blockId: string; /* ... */ };

type ClientSyncState = {
  version: number;          // last server version applied
  inFlight: Op[] | null;    // sent, waiting for ack
  buffer: Op[];             // local ops not yet sent
};

type Presence = { userId: string; name: string; color: string; anchor: Pos; head: Pos };   // Pos = { blockId, offset }
```

- Документ — список блоков с устойчивыми `id`: операции адресуются в блок, а не в глобальное смещение — меньше конфликтов, проще виртуализация.
- `site` — идентификатор клиента для детерминированного выбора порядка при одновременных вставках в одну позицию.

### Интерфейсы

```
client -> server  join     { docId, sinceVersion? }      -> snapshot { version, blocks } | ops since version
client -> server  op       { baseVersion, ops: Op[], clientBatchId }
server -> client  ack      { clientBatchId, version }
server -> client  remote   { version, ops: Op[], author }
both              presence { anchor, head }                (throttled, not stored)
HTTP              GET /docs/:id/versions, GET /docs/:id/versions/:v, POST /docs/:id/restore { version }
```

### Глубина

#### Модель документа и ввод

- **Проблема.** `contenteditable` сам меняет DOM непредсказуемо (разные браузеры, IME, вставка из буфера), а синхронизации нужны точные операции над моделью.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Хранить HTML и слать diff | просто начать | diff HTML не сливается, браузеры генерируют разный HTML |
| Модель документа + `contenteditable` как слой ввода (перехват `beforeinput`) | нативное выделение, IME, доступность | надо аккуратно с IME-композицией |
| Свой слой ввода и отрисовки (canvas или кастомная вёрстка) | полный контроль, одинаково везде | дорого: свой курсор, выделение, IME, доступность |

- **Выбор и почему.** Модель — блоки с текстом и отметками; `contenteditable` используется как слой ввода: события `beforeinput` превращаются в операции модели, DOM перерисовывается из модели. Во время IME-композиции изменения не отправляются до `compositionend`. Это путь современных библиотек редакторов; свой рендер имеет смысл только для особых требований (точная вёрстка страниц).
- **Цена решения.** Обработка всех `inputType`, вставки из буфера (санитайзинг HTML в модель).
- **Как измерить.** Задержка ввода (INP) на больших документах; ошибки рассинхронизации модели и DOM.
- **Ответ за минуту.** «Модель — блоки и отметки, contenteditable — только слой ввода через beforeinput, DOM рисуется из модели, IME — после завершения композиции».

#### Синхронизация: операции, трансформация, центральный порядок

- **Проблема.** Двое вставляют в одно место одновременно; каждый уже применил своё локально. Нужно, чтобы у всех получился один текст и обе вставки сохранились.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Блокировка абзаца на время редактирования | нет конфликтов | плохой UX, зависшие блокировки |
| OT с центральным сервером | компактно, сервер задаёт порядок, хорошо изучено | нужен сервер документа онлайн; долгий офлайн — длинная перебазировка |
| CRDT (Yjs, Automerge) | сходимость без центрального порядка, офлайн естественен | метаданные на символ, уплотнение надгробий |

- **Выбор и почему.** Требования — онлайн-редактор с короткими обрывами, значит OT с центральным сервером. Клиент: применяет локально, держит одну пачку в полёте и копит остальное в буфере; входящие чужие операции трансформирует относительно своих неподтверждённых и применяет; на `ack` отправляет буфер. Сервер: трансформирует входящую пачку относительно принятых после `baseVersion`, присваивает версию, пишет в журнал, рассылает. Если бы требовался долгий офлайн или peer-to-peer — CRDT.
- **Цена решения.** Функции трансформации для всех типов операций и их тесты на сходимость.
- **Как измерить.** Задержка от правки до появления у других; расхождения контрольных сумм документа (периодическая сверка с сервером).
- **Ответ за минуту.** «Операции, не документ. Локально применяю сразу, одна пачка в полёте, чужие операции трансформирую относительно своих неподтверждённых; сервер задаёт единый порядок и версии. Долгий офлайн — повод для CRDT».

#### Курсоры и выделения других участников

- **Проблема.** Курсор коллеги указывает на позицию 120; я вставил 10 символов до неё — курсор должен остаться у того же слова. 50 курсоров не должны засорять сеть.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Абсолютные позиции без пересчёта | просто | курсоры съезжают |
| Позиции трансформируются вместе с операциями | точно | код трансформации курсоров |
| Позиции относительно идентификаторов символов (в CRDT) | устойчиво | только с CRDT |

- **Выбор и почему.** Presence — эфемерные сообщения `{ anchor, head }` в координатах `(blockId, offset)`, троттлинг 50–100 мс, без журнала. При применении любой операции позиции всех курсоров пересчитываются той же логикой, что и операции. Курсор исчезает через ~30 с тишины или при отключении. Для сотен зрителей сервер прореживает presence и не рассылает курсоры зрителей.
- **Цена решения.** Ещё одна функция трансформации; цвета и подписи без наложения.
- **Как измерить.** Сообщений presence в секунду на документ.
- **Ответ за минуту.** «Курсоры эфемерные, с троттлингом, в координатах блока; при каждой операции пересчитываю их той же трансформацией».

#### Офлайн и переподключение

- **Проблема.** Сеть пропала на 3 минуты, пользователь продолжает печатать; вкладку могут закрыть.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Блокировать редактор без сети | просто | теряется работа и доверие |
| Копить операции в памяти | работает до закрытия вкладки | закрыл вкладку — потерял |
| Копить в IndexedDB и перебазировать при возвращении | надёжно | после долгого офлайна — сложное слияние |

- **Выбор и почему.** Неотправленные операции пишутся в IndexedDB. При переподключении: `join` с `sinceVersion`, получить пропущенные операции, трансформировать свой буфер относительно них, отправить. Индикатор «Изменения сохранены на устройстве». Если офлайн слишком долгий или документ сильно ушёл (сервер отвечает «слишком старая версия») — получить снимок и показать конфликт, а не молча смешивать.
- **Цена решения.** Персистентность буфера; UX конфликта для крайних случаев.
- **Как измерить.** Доля сессий с офлайном, успешные перебазирования, случаи «слишком старая версия».
- **Ответ за минуту.** «Буфер операций в IndexedDB, при возвращении — пропущенные операции, перебазирование буфера, отправка; слишком старый клиент — снимок и явный конфликт».

#### Undo и история версий

- **Проблема.** Ctrl+Z не должен отменять чужие правки; восстановление старой версии не должно переписывать историю у всех.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Общий стек undo | просто | отменяет чужие правки |
| Локальный стек своих операций; отмена — обратная операция, трансформированная относительно последующих чужих | ожидаемо для пользователя | сложнее |
| Восстановление версии — откат журнала | — | ломает всем клиентам состояние |

- **Выбор и почему.** Undo-стек хранит свои операции (сгруппированные по паузам ввода); отмена порождает обратную операцию, трансформированную относительно чужих операций после неё, и отправляется как обычная. История: сервер делает снимки каждые N операций и по времени; список версий группирует операции по авторам и интервалам. Восстановление — новая операция «заменить содержимое на версию v», история сохраняется.
- **Цена решения.** Хранение снимков; трансформация обратных операций.
- **Как измерить.** Время загрузки версии; размер журнала и снимков.
- **Ответ за минуту.** «Undo — только свои операции, обратные и трансформированные; версии — снимки, восстановление — новая операция, история не переписывается».

```mermaid
sequenceDiagram
  participant A as Alice
  participant S as Doc server (v10)
  participant B as Bob
  Note over A,B: both see "cat" at v10
  A->>A: insert "s" at 3 -> "cats"
  B->>B: insert "!" at 3 -> "cat!"
  A->>S: op ins(3,"s") base 10
  B->>S: op ins(3,"!") base 10
  S->>S: accept Alice as v11
  S->>S: transform Bob against v11: ins(4,"!") as v12
  S-->>A: ack v11, then remote ins(4,"!") v12 -> "cats!"
  S-->>B: remote ins(3,"s") v11
  B->>B: transform own pending: remote stays ins(3,"s") -> "cats!"
  S-->>B: ack v12
```

### Если интервьюер уходит в бэкенд

1. **Сервер документа:** все операции документа — на один процесс (липкая маршрутизация по `docId`), состояние в памяти, журнал — append-only до подтверждения.
2. **Снимки:** каждые N операций; загрузка = снимок + хвост.
3. **Масштаб:** документы независимы — шардирование по `docId`; горячий документ: редакторы на сервере документа, зрители через fan-out слой.
4. **Права:** проверка при `join` и на каждую пачку; отзыв доступа — разрыв сессии.
5. Подробно — карточка ex-12.

### Эксплуатация

**Метрики и логирование**

- Задержка доставки операции p50/p95; размер пачек; ошибки трансформации.
- Периодическая сверка контрольной суммы документа клиента и сервера — расхождения.
- INP при вводе на больших документах; время открытия документа.
- Доля сессий с офлайном и успешным восстановлением.

**Тестирование**

- Fuzz-тесты трансформации: случайные пары операций сходятся (свойство TP1).
- Тесты с имитацией сети: задержки, переупорядочивание, обрывы, три клиента.
- IME в разных браузерах; вставка из Word и веб-страниц; читалки.

**Безопасность и приватность**

- Вставка из буфера: санитайзинг HTML в модель, ссылки без `javascript:`.
- Права на просмотр и редактирование проверяются сервером; зрители не могут отправлять операции.

### Где попросят написать код

**1. Трансформация вставок и удалений в тексте**

```js
// op and against were made on the same document version. Returns ops (0..2) that apply op after `against`.
// ins: { type: 'ins', pos, text, site } — site breaks ties for inserts at the same position.
// del: { type: 'del', pos, len }
export function transform(op, against) {
  if (op.type === 'ins' && against.type === 'ins') {
    const before = op.pos < against.pos || (op.pos === against.pos && op.site < against.site);
    return [before ? op : { ...op, pos: op.pos + against.text.length }];
  }
  if (op.type === 'ins' && against.type === 'del') {
    const end = against.pos + against.len;
    if (op.pos <= against.pos) return [op];
    if (op.pos >= end) return [{ ...op, pos: op.pos - against.len }];
    return [{ ...op, pos: against.pos }];                         // inserted inside deleted text: keep it at the cut
  }
  if (op.type === 'del' && against.type === 'ins') {
    const end = op.pos + op.len;
    const n = against.text.length;
    if (against.pos <= op.pos) return [{ ...op, pos: op.pos + n }];
    if (against.pos >= end) return [op];
    const left = against.pos - op.pos;                             // split around the new text, do not delete it
    return [{ ...op, len: left }, { ...op, pos: op.pos + n, len: op.len - left }];
  }
  const aEnd = op.pos + op.len;                                    // del against del
  const bEnd = against.pos + against.len;
  if (aEnd <= against.pos) return [op];
  if (op.pos >= bEnd) return [{ ...op, pos: op.pos - against.len }];
  const overlap = Math.min(aEnd, bEnd) - Math.max(op.pos, against.pos);
  const len = op.len - overlap;                                     // the other side already deleted the overlap
  return len === 0 ? [] : [{ ...op, pos: Math.min(op.pos, against.pos), len }];
}

export function apply(doc, op) {
  return op.type === 'ins'
    ? doc.slice(0, op.pos) + op.text + doc.slice(op.pos)
    : doc.slice(0, op.pos) + doc.slice(op.pos + op.len);
}
```

**2. Сдвиг чужого курсора после операции**

```js
// Cursor offset in the same text. A remote insert exactly at the cursor pushes it right,
// unless the insert is the cursor owner's own typing (then the cursor stays after the new text anyway).
export function transformCursor(pos, op) {
  if (op.type === 'ins') return op.pos <= pos ? pos + op.text.length : pos;
  const end = op.pos + op.len;
  if (pos <= op.pos) return pos;
  if (pos >= end) return pos - op.len;
  return op.pos;                                                     // cursor was inside deleted text
}
```

### Follow-up вопросы

1. **Почему не слать документ целиком раз в секунду?**
   Ориентир: последняя запись побеждает — теряются правки; трафик; нет курсоров.
2. **OT или CRDT — что бы вы выбрали и почему?**
   Ориентир: онлайн с центральным сервером — OT; долгий офлайн и peer-to-peer — CRDT; цена каждого.
3. **Пользователь был офлайн неделю и правил тот же раздел.**
   Ориентир: перебазирование может исказить смысл; показать конфликт или открыть как ветку/предложение.
4. **Документ на 300 страниц тормозит при вводе.**
   Ориентир: рендер только видимых блоков, операции адресуются в блок, мемоизация блоков.
5. **Как сделать комментарии к выделенному тексту?**
   Ориентир: якоря-диапазоны, которые трансформируются как курсоры; отдельное хранение комментариев.
6. **Как проверить, что клиенты не разошлись?**
   Ориентир: контрольная сумма документа на версии, сверка и пересинхронизация снимком.
7. **У документа 5000 зрителей во время презентации.**
   Ориентир: зрители через fan-out слой, без presence от зрителей, прореживание курсоров редакторов.
8. **Как поддержать IME (японский ввод)?**
   Ориентир: не применять и не отправлять во время композиции; итог композиции — одна операция.

### Частые ошибки

- Diff HTML вместо операций.
- «Используем CRDT/OT» без объяснения механизма.
- Ждать сервера перед показом своей правки.
- Курсоры через журнал операций и без трансформации.
- Общий undo, отменяющий чужие правки.
- Восстановление версии как переписывание истории.
- Буфер неотправленных операций только в памяти.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Модель | HTML | блоки и отметки, beforeinput, IME | плюс свой слой рендера и вёрстка страниц |
| Синхронизация | «WebSocket» | OT: одна пачка в полёте, буфер, трансформация, серверный порядок | плюс сравнение с CRDT и миграция между ними |
| Курсоры | позиции | эфемерно, троттлинг, трансформация | плюс прореживание для тысяч зрителей |
| Офлайн | не обсуждает | буфер в IndexedDB, перебазирование, слишком старая версия | плюс ветки и предложения |
| Undo и версии | общий стек | локальный undo, снимки, восстановление новой операцией | плюс именованные версии и сравнение |

### Чек-лист самопроверки

- [ ] Операции вместо документа и почему.
- [ ] Модель документа и слой ввода.
- [ ] Поток клиента: локально, в полёте, буфер, трансформация, ack.
- [ ] Выбор OT или CRDT с причиной.
- [ ] Курсоры и presence.
- [ ] Офлайн и переподключение.
- [ ] Undo и версии.
- [ ] Метрики и сверка.

### Источники

- [GreatFrontEnd · Collaborative Editor](https://www.greatfrontend.com/questions/system-design/collaborative-editor-google-docs) — разбор для чтения по своей подписке; текст карточки свой.
- [PracHub · Design a Collaborative Notes Service](https://prachub.com/interview-questions/design-a-collaborative-notes-service)
- [Wikipedia · Operational transformation](https://en.wikipedia.org/wiki/Operational_transformation)
- [MDN · InputEvent.inputType](https://developer.mozilla.org/en-US/docs/Web/API/InputEvent/inputType)
