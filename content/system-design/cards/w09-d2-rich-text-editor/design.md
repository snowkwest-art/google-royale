---
id: w09-d2
slug: rich-text-editor
title: Rich Text Editor
week: W9
tier: mandatory
level: L1
timer: 45
evidence: D
evidence_note: тема GreatFrontEnd; у Google редакторы текста — часть многих продуктов (документы, почта), прямых отчётов о такой задаче в источниках нет
theory: [sd-radio, sd-component-api, sd-state, sd-collab, sd-security, sd-a11y-i18n]
related:
  algorithms: [W0 строки, W6 деревья]
sources:
  - title: GreatFrontEnd · Rich Text Editor (разбор по подписке)
    url: https://www.greatfrontend.com/questions/system-design/rich-text-editor
    used: сверка скоупа; постановка и решение свои
---

# Rich Text Editor

## Задача

### Prompt

> Design a rich text editor component that product teams can embed in their apps — for example, for composing emails, comments or documentation. Users type and format text (bold, italic, links, headings, lists), paste content from other sites and word processors, use keyboard shortcuts and undo. Teams must be able to add their own features such as mentions or custom blocks without forking the editor. Explain the document model, how input and selection are handled, how formatting and pasting work, how history works, and what API the component exposes.

### Requirements given

- Formatting: bold, italic, underline, inline code, links; paragraphs, headings, ordered and unordered lists.
- Keyboard shortcuts, undo/redo, paste from web pages and office documents.
- Works with IME input (Chinese, Japanese, Korean) and screen readers.
- Extensible by product teams (mentions, custom blocks); serializable to JSON and HTML.

### Out of scope

- Real-time collaboration (w09-d1), tables, comments.
- Mobile-specific toolbars.

### Как это может звучать в Google

Формулировки наши (доверие D).

- *Design the compose box of an email client: formatting, paste, attachments inline.* (рядом с w07-d2)
- *Design a reusable WYSIWYG editor component used by many teams.*

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | какие элементы, вставка, расширения, сериализация; тезис: модель — источник правды, DOM — проекция | требования |
| 5–12 | Архитектура | слой ввода (`contenteditable`), модель и схема, транзакции, рендер, плагины | схема |
| 12–17 | Модель данных | дерево блоков, текстовые фрагменты с отметками, выделение в координатах модели | типы |
| 17–24 | Интерфейсы | API компонента: состояние, команды, события, расширения | API |
| 24–42 | Глубина | модель и схема, ввод и выделение, отметки и команды, вставка и безопасность, история, расширения | поток «нажатие → транзакция → DOM» |
| 42–45 | Итог | метрики и follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Какие элементы и отметки? | схема | как в требованиях |
| Откуда вставляют? | санитайзинг | веб-страницы, офисные документы, обычный текст |
| Куда сохраняют? | сериализация | JSON модели; HTML для писем |
| Какие расширения нужны командам? | API плагинов | упоминания, свои блоки, свои горячие клавиши |
| Размер документов? | производительность | до десятков страниц |
| Браузеры и IME? | слой ввода | современные браузеры, IME обязателен |

### Требования и оценки

**Функциональные**

1. Ввод и форматирование с панелью и горячими клавишами; активное состояние кнопок по выделению.
2. Вставка с очисткой; вставка как обычный текст.
3. Undo/redo с осмысленной группировкой.
4. Сериализация в JSON и HTML; загрузка из них.
5. Расширения: узлы, отметки, команды, горячие клавиши, правила ввода.

**Нефункциональные**

1. Ввод без задержек (INP ≤ 100 мс) на документе в десятки страниц.
2. Корректная работа IME, проверки орфографии и автозамены браузера.
3. Никакого XSS через вставку или загрузку контента.
4. Доступность: читалки понимают структуру, всё доступно с клавиатуры.
5. Размер ядра ≤ ~40 КБ gzip; расширения — по требованию.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Документ | 30 страниц × 3 КБ ≈ 100 КБ текста, ~1500 блоков | неизменяемая модель с разделением структуры: изменение копирует путь к блоку, а не документ |
| Ввод | 5–10 символов/с | транзакция на символ, рендер — только изменённого блока |
| История | сотни шагов | шаги хранят изменения, а не снимки |

**Вне скоупа:** совместное редактирование, таблицы, комментарии.

### Архитектура

```mermaid
flowchart LR
  DOM[contenteditable root] -->|beforeinput, composition, selectionchange, paste, keydown| IN[Input handler]
  IN -->|intent: insertText, deleteBackward, toggleMark...| CMD[Commands + keymaps + input rules]
  CMD -->|transaction| ST[Editor state: doc + selection + stored marks]
  ST --> HIST[History: inverse steps, grouping]
  ST --> REN[Renderer: diff changed blocks into DOM, restore selection]
  REN --> DOM
  PL[Extensions: nodes, marks, commands, plugins] --> CMD
  PL --> REN
  ST -->|onChange| HOST[Host app: toolbar state, save JSON or HTML]
```

| Часть | Ответственность |
|---|---|
| Input handler | превращает события браузера в намерения; во время IME не вмешивается |
| Commands | изменения модели как транзакции; горячие клавиши и правила ввода (`# ` → заголовок) |
| Editor state | неизменяемое значение: документ, выделение, «запомненные» отметки для следующего ввода |
| History | шаги с обратными изменениями, группировка |
| Renderer | обновляет только изменённые блоки DOM, ставит выделение |
| Extensions | регистрируют узлы, отметки, команды, обработчики, сериализацию |

### Модель данных

```ts
type Doc = { type: 'doc'; children: Block[] };
type Block =
  | { id: string; type: 'paragraph' | 'heading'; level?: 1 | 2 | 3; runs: Run[] }
  | { id: string; type: 'list'; ordered: boolean; items: { id: string; children: Block[] }[] }
  | { id: string; type: string; attrs: Record<string, unknown>; runs?: Run[] };   // custom blocks from extensions

type Run = { text: string; marks: string[] };          // adjacent runs with equal marks are always merged
type Pos = { blockId: string; offset: number };        // positions in model coordinates, not DOM nodes
type Selection = { anchor: Pos; head: Pos };           // head may be before anchor: backwards selection

type EditorState = { doc: Doc; selection: Selection; storedMarks: string[] | null };
```

- Схема задаёт правила: что внутри чего может быть, какие отметки допустимы где (в `code` нет `bold`), и нормализацию после каждой транзакции.
- Позиции и выделение — в координатах модели; отображение «узел DOM ↔ позиция модели» делает рендер.

### Интерфейсы

```ts
const editor = createEditor({
  root: HTMLElement,
  initial?: DocJSON | string,                 // JSON or sanitized HTML
  extensions: [Bold, Italic, Link, Heading, Lists, History, Mentions({ fetch })],
  readOnly?: boolean,
  onChange?: (state: EditorState, tr: Transaction) => void,
});

editor.commands.toggleMark('bold');           // returns false if not applicable
editor.can().toggleMark('bold');              // for toolbar disabled state
editor.isActive('bold');                      // for toolbar pressed state
editor.getJSON(); editor.getHTML(); editor.setContent(json);
editor.on('selectionUpdate' | 'focus' | 'blur', handler);
editor.destroy();

// extension contract
defineExtension({
  name: 'mention',
  nodes?: { mention: { inline: true, atom: true, attrs: { id: {} }, toDOM, parseDOM } },
  marks?: {...}, keymap?: { 'Mod-b': (ctx) => boolean }, inputRules?: [...], commands?: {...},
  onTransaction?: (tr, state) => void,
});
```

### Глубина

#### Модель документа и схема

- **Проблема.** Если хранить HTML, одинаковый текст можно записать десятком способов (`<b>`/`<strong>`/`style`), сравнение и команды становятся хрупкими, браузеры генерируют разный HTML.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| HTML как источник правды | просто начать | неоднозначность, XSS, хрупкие команды |
| Дерево узлов (как DOM, но своё) | естественно для вложенных структур | отметки как вложенные узлы — неоднозначность `<b><i>` vs `<i><b>` |
| Блоки + плоские фрагменты текста с набором отметок, схема и нормализация | одно представление на смысл, простые команды | нужна нормализация после каждого изменения |

- **Выбор и почему.** Блоки (с вложенностью для списков) и внутри — плоские фрагменты `{ text, marks }`. Нормализация после каждой транзакции: соседние фрагменты с одинаковыми отметками сливаются, пустые удаляются, недопустимые по схеме отметки и узлы снимаются. Модель неизменяемая со структурным разделением — дёшево сравнивать и хранить историю.
- **Цена решения.** Схема и нормализатор; парсинг HTML в модель и сериализация обратно.
- **Как измерить.** Время транзакции и нормализации на больших документах.
- **Ответ за минуту.** «Модель — блоки и плоские фрагменты с отметками по схеме, нормализация после каждой транзакции; HTML — только формат ввода и вывода».

#### Ввод и выделение

- **Проблема.** Нужно нативное поведение (каретка, выделение, проверка орфографии, IME, читалки), но изменения должны проходить через модель.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| `textarea` + разметка | надёжный ввод | не WYSIWYG |
| `contenteditable`, браузер меняет DOM, потом читаем DOM | всё нативное | разный HTML в разных браузерах, модель расходится |
| `contenteditable` как слой ввода: `beforeinput` → команда → модель → DOM | нативные каретка, IME, доступность; модель — источник правды | обработка всех `inputType`, особые случаи IME |
| Свой рендер и скрытый `textarea` для ввода | полный контроль | свой курсор, выделение, доступность — дорого |

- **Выбор и почему.** Слой ввода на `contenteditable`: `beforeinput` с `inputType` (`insertText`, `deleteContentBackward`, `insertParagraph`, `formatBold`…) отменяется и превращается в команду. IME: во время `compositionstart…compositionend` браузеру разрешено менять DOM, по окончании читаем итог и создаём одну транзакцию. `selectionchange` → выделение в координатах модели. После рендера выделение восстанавливается в DOM.
- **Цена решения.** Тесты на разных браузерах и раскладках; аккуратность с IME на Android.
- **Как измерить.** Ошибки «текст пропал или задвоился» в телеметрии (расхождение модели и DOM), INP.
- **Ответ за минуту.** «contenteditable как слой ввода: beforeinput отменяю и превращаю в команду, во время IME не вмешиваюсь и создаю одну транзакцию по окончании, выделение храню в координатах модели».

#### Отметки и команды

- **Проблема.** Нажали «Жирный» на выделении, где часть уже жирная. Нажали «Жирный» без выделения — следующие символы должны быть жирными. Кнопки панели должны показывать состояние.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| `document.execCommand` | ноль кода | устарел, разный результат в браузерах |
| Команды над моделью: разрезать фрагменты по границам выделения, добавить или снять отметку, нормализовать | предсказуемо | свой код |

- **Выбор и почему.** `toggleMark`: если весь выделенный текст уже с отметкой — снять, иначе — добавить всем. Пустое выделение — «запомненные отметки» в состоянии применяются к следующему вводу. Состояние кнопок — `isActive` по выделению. Ссылки — отметка с атрибутом `href`, проверенным по разрешённым схемам.
- **Цена решения.** Нормализация и тесты граничных случаев.
- **Как измерить.** Модульные тесты; ошибки форматирования в отзывах.
- **Ответ за минуту.** «Команды режут фрагменты по выделению и добавляют или снимают отметку целиком; без выделения — запомненные отметки для следующего ввода».

#### Вставка и безопасность

- **Проблема.** Из офисного документа приходит HTML с сотнями стилей и условными комментариями, с веб-страниц — скрипты, обработчики `on*`, ссылки `javascript:`.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Вставлять HTML как есть | сохраняет вид | XSS и мусор |
| Только обычный текст | безопасно | теряется форматирование |
| Разбор HTML в модель через белый список схемы | безопасно и сохраняет смысл | правила для разных источников |

- **Выбор и почему.** Вставка: `text/html` → парсинг (`DOMParser` — не исполняет скрипты) → обход дерева: известные блоки и отметки по белому списку, неизвестные теги разворачиваются (остаётся текст), опасные выбрасываются целиком, атрибуты не переносятся, ссылки — только `http(s)`/`mailto`. `Ctrl+Shift+V` — как обычный текст. Изображения из буфера — загрузка как файла. Тот же путь — для `setContent(html)`. При выводе HTML — экранирование текста. Для хоста — рекомендация CSP.
- **Цена решения.** Часть оформления теряется — это осознанно.
- **Как измерить.** Тесты на корпусе реальных вставок (офисные документы, популярные сайты); попытки XSS в тестах безопасности.
- **Ответ за минуту.** «Вставка — разбор HTML в модель по белому списку схемы: неизвестное разворачиваю, опасное выбрасываю, атрибуты не переношу, ссылки только безопасных схем».

#### История

- **Проблема.** Undo после фразы не должен отменять по символу; не должен ломать выделение; вставка — один шаг.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Снимок состояния на каждый шаг | просто, при неизменяемой модели дёшево | память на больших документах |
| Шаги с обратными изменениями | компактно, совместимо с коллаборацией | сложнее |
| Группировка по типу и паузе | естественные шаги | правила группировки |

- **Выбор и почему.** История хранит шаги транзакций с инверсией и выделением до/после. Соседние вставки текста объединяются в один шаг, если пауза < 500 мс и позиция продолжает предыдущую; перенос строки, форматирование, вставка — отдельные шаги. Шаги, пришедшие не от пользователя (загрузка, коллаборация), в историю не попадают.
- **Цена решения.** Правила группировки и тесты.
- **Как измерить.** Размер истории; отзывы «undo отменил слишком много или мало».
- **Ответ за минуту.** «Шаги с обратными изменениями и выделением; ввод группирую по паузе и непрерывности позиции, форматирование и вставка — отдельные шаги».

#### API расширений

- **Проблема.** Командам нужны упоминания, свои блоки, свои клавиши — без форка и без доступа к внутренностям.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Монолит с флагами | просто | каждая фича — правка ядра |
| Расширения регистрируют узлы, отметки, команды, клавиши, правила ввода, обработчики транзакций | ядро маленькое, фичи независимы | порядок и конфликты расширений |
| Рендер блоков через компоненты хоста (React) | привычно командам | граница фокуса и выделения сложная |

- **Выбор и почему.** Всё, кроме ядра (документ, абзац, текст, история), — расширения, включая жирный и списки. Расширение объявляет схему (узлы, отметки, правила парсинга и сериализации), команды и клавиши с приоритетом. Атомарные узлы (упоминание) — неделимые для курсора. Свой блок может рендериться компонентом хоста в «островке» с `contenteditable=false`.
- **Цена решения.** Документированный контракт и версионирование API.
- **Как измерить.** Число расширений вне ядра; размер бандла по выбранным расширениям.
- **Ответ за минуту.** «Маленькое ядро, всё остальное — расширения со схемой, командами, клавишами и правилами ввода; свои блоки — атомарные узлы или островки компонентов хоста».

```mermaid
sequenceDiagram
  participant K as Keyboard / IME
  participant D as contenteditable
  participant I as Input handler
  participant S as Editor state
  participant R as Renderer
  K->>D: types "a" (beforeinput insertText)
  D->>I: beforeinput
  I->>I: preventDefault
  I->>S: transaction: insert "a" at selection with stored marks
  S->>S: normalize, push history step
  S->>R: changed block ids
  R->>D: patch one block, restore caret
  Note over K,D: during IME composition the browser edits DOM itself, one transaction at compositionend
```

### Если интервьюер уходит в бэкенд

1. **Хранение:** JSON модели — каноничный формат; HTML генерируется для писем и поиска.
2. **Санитайзинг на сервере:** HTML от клиента всегда очищается повторно — клиенту доверять нельзя.
3. **Миграции схемы:** версия схемы в документе, мигратор на чтении.
4. **Коллаборация:** шаги транзакций — естественные операции для OT (w09-d1).

### Эксплуатация

**Метрики и логирование**

- INP при вводе; время транзакции и рендера на больших документах.
- Расхождения модели и DOM (самопроверка в фоне) — ключевой сигнал багов ввода.
- Ошибки вставки, размеры документов.

**Тестирование**

- Модульные тесты команд и нормализации; property-based тесты: любая последовательность команд даёт валидный по схеме документ.
- Корпус вставок из популярных источников.
- e2e с IME в разных браузерах и ОС; ручные тесты с читалками.

**Безопасность и приватность**

- Белый список при вставке и загрузке; повторная очистка на сервере.
- Ссылки только безопасных схем, `rel="noopener noreferrer"`.
- Никакого `innerHTML` с контентом пользователя вне санитайзера.

### Где попросят написать код

**1. Нормализация фрагментов и переключение отметки**

```js
// runs: [{ text, marks: string[] }]. Merges neighbours with equal marks and drops empty runs.
export function normalize(runs) {
  const out = [];
  for (const run of runs) {
    if (!run.text) continue;
    const marks = [...new Set(run.marks)].sort();
    const last = out[out.length - 1];
    if (last && last.marks.join('\u0000') === marks.join('\u0000')) last.text += run.text;
    else out.push({ text: run.text, marks });
  }
  return out;
}

// Offsets count characters across the block. If every character in [from, to) already has the mark,
// remove it; otherwise add it to all of them.
export function toggleMark(runs, from, to, mark) {
  if (from >= to) return normalize(runs);
  const pieces = [];
  let pos = 0;
  for (const run of runs) {
    const start = pos;
    const end = pos + run.text.length;
    pos = end;
    const cuts = [start, Math.max(start, Math.min(end, from)), Math.max(start, Math.min(end, to)), end];
    for (let i = 0; i < 3; i++) {
      if (cuts[i + 1] > cuts[i]) {
        pieces.push({ text: run.text.slice(cuts[i] - start, cuts[i + 1] - start), marks: run.marks, inRange: i === 1 });
      }
    }
  }
  const all = pieces.filter((p) => p.inRange).every((p) => p.marks.includes(mark));
  return normalize(pieces.map((p) => (!p.inRange ? p
    : { text: p.text, marks: all ? p.marks.filter((m) => m !== mark) : [...p.marks, mark] })));
}
```

**2. Вставка: разбор HTML-дерева в блоки по белому списку**

```js
// node: string | { tag, attrs?, children? } — an already parsed tree (DOMParser in the browser).
// Returns blocks with raw runs; pass each block's runs through normalize() from snippet 1.
const BLOCKS = { p: 'paragraph', div: 'paragraph', h1: 'heading', h2: 'heading', h3: 'heading', li: 'list_item' };
const MARKS = { b: 'bold', strong: 'bold', i: 'italic', em: 'italic', u: 'underline', code: 'code' };
const DROP = new Set(['script', 'style', 'iframe', 'object', 'embed', 'template', 'head', 'meta']);
const SAFE_HREF = /^(https?:|mailto:)/i;

export function htmlToBlocks(nodes) {
  const blocks = [];
  let current = null;
  const open = (type) => { current = { type, runs: [] }; blocks.push(current); return current; };
  function walk(node, marks) {
    if (typeof node === 'string') {
      const text = node.replace(/\s+/g, ' ');
      if (!current && text.trim() === '') return;          // whitespace between blocks
      (current ?? open('paragraph')).runs.push({ text, marks });
      return;
    }
    const tag = node.tag.toLowerCase();
    if (DROP.has(tag)) return;                              // dangerous: drop with its content
    if (tag === 'br') { (current ?? open('paragraph')).runs.push({ text: '\n', marks: [] }); return; }
    if (BLOCKS[tag]) {                                      // nested blocks are flattened
      open(BLOCKS[tag]);
      for (const child of node.children ?? []) walk(child, marks);
      current = null;
      return;
    }
    let next = marks;
    if (MARKS[tag]) next = [...marks, MARKS[tag]];
    if (tag === 'a') {
      const href = String(node.attrs?.href ?? '').trim();
      if (SAFE_HREF.test(href)) next = [...marks, `link:${href}`];
    }
    for (const child of node.children ?? []) walk(child, next); // unknown tags are unwrapped; attributes are never copied
  }
  for (const node of nodes) walk(node, []);
  return blocks.filter((b) => b.runs.some((r) => r.text.trim() !== ''));
}
```

### Follow-up вопросы

1. **Почему не `document.execCommand`?**
   Ориентир: устаревший, разный результат по браузерам, модель расходится с DOM.
2. **Как работает японский ввод?**
   Ориентир: не вмешиваться во время композиции, одна транзакция по `compositionend`, не перерисовывать блок посреди композиции.
3. **Вставили из офисного документа 20 страниц — редактор завис.**
   Ориентир: разбор в воркере или порциями, лимит размера, прогресс; рендер только видимых блоков.
4. **Как добавить упоминания @user?**
   Ориентир: правило ввода на `@`, всплывающее автодополнение (w04-d1), атомарный узел с `id`.
5. **Как сделать редактор доступным?**
   Ориентир: `role="textbox"` и `aria-multiline`, семантичные теги в DOM, панель как `toolbar` с роуминг-фокусом, объявление форматирования.
6. **Как сохранить совместимость документов при изменении схемы?**
   Ориентир: версия схемы, миграции на чтении, неизвестные узлы — как островки только для чтения.
7. **Курсор прыгает в начало после каждого символа.**
   Ориентир: полная перерисовка вместо патча блока; не восстанавливается выделение.
8. **Как вывести HTML для письма?**
   Ориентир: сериализация из модели с инлайновыми стилями и экранированием текста.

### Частые ошибки

- HTML как модель.
- Позволить браузеру менять DOM и потом угадывать изменения.
- Вмешиваться в DOM во время IME.
- Вставка без белого списка.
- Undo по символу.
- Все фичи в ядре.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Модель | HTML | блоки и фрагменты, схема, нормализация | плюс миграции схемы и структурное разделение |
| Ввод | `execCommand` | beforeinput, IME, выделение в модели | плюс собственный слой рендера по необходимости |
| Вставка | `innerHTML` | белый список, разбор в модель, повтор на сервере | плюс корпус тестов и обработка изображений |
| API | пропсы | расширения со схемой, командами, клавишами | плюс версионирование и производительность бандла |

### Чек-лист самопроверки

- [ ] Модель как источник правды и почему не HTML.
- [ ] Слой ввода и IME.
- [ ] Команды отметок и запомненные отметки.
- [ ] Безопасная вставка.
- [ ] История с группировкой.
- [ ] API расширений.
- [ ] Доступность.
- [ ] Метрики и тесты.

### Источники

- [GreatFrontEnd · Rich Text Editor](https://www.greatfrontend.com/questions/system-design/rich-text-editor) — разбор для чтения по своей подписке; текст карточки свой.
- [W3C · Input Events Level 2](https://www.w3.org/TR/input-events-2/) — `beforeinput` и `inputType`.
- [MDN · CompositionEvent](https://developer.mozilla.org/en-US/docs/Web/API/CompositionEvent)
- [ProseMirror Guide](https://prosemirror.net/docs/guide/) — пример модели со схемой и транзакциями.
