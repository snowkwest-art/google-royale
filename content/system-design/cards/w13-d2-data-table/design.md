---
id: w13-d2
slug: data-table
title: Data Table
week: W13
tier: mandatory
level: L0
timer: 30
evidence: D
evidence_note: тема GreatFrontEnd; таблицы данных есть почти в любом продукте Google, но прямых отчётов о такой задаче нет
theory: [sd-component-api, sd-lists, sd-big-ui, sd-a11y-i18n, sd-request-control]
related:
  algorithms: [W2 сортировки и компаратор, W1 хэш-таблица]
sources:
  - title: GreatFrontEnd · Data Table (разбор по подписке)
    url: https://www.greatfrontend.com/questions/system-design/data-table
    used: сверка скоупа; постановка и решение свои
---

# Data Table

## Задача

### Prompt

> Design a reusable data table component for a design system. Teams pass in columns and rows; users sort by one or more columns, filter, paginate or scroll through thousands of rows, select rows (including "select all"), resize columns, and keep the header visible while scrolling. Some teams have small datasets in memory, others have millions of rows on a server. Define the component API, how data operations work on the client and on the server, how it stays fast, and how it stays accessible.

### Requirements given

- Column definitions with custom cell rendering; sorting (multi-column), filtering, pagination or infinite scroll.
- Row selection with select-all; column resizing; sticky header and first column.
- Client mode for small data, server mode for large data — same component.
- Smooth with 10k+ rows on screen; accessible with keyboard and screen readers.

### Out of scope

- Inline cell editing as in a spreadsheet (w14-d1).
- Grouping and pivoting.

### Как это может звучать в Google

Формулировки наши (доверие D).

- *Design a table component used by many teams in an admin console.*
- *The table has 100k rows and sorting freezes the page. Fix it.*

### Как тренироваться

Таймер 30 минут, вслух. Сначала API (пропсы и события), потом данные и производительность, потом доступность. Открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–4 | Вопросы и требования | объём данных, клиент или сервер, какие операции, мобильные | требования |
| 4–10 | API | колонки, строки, контролируемые и неконтролируемые состояния, события | интерфейс компонента |
| 10–14 | Модель и состояние | состояние запроса (сортировка, фильтры, страница), выделение | типы |
| 14–27 | Глубина | API и режимы, обработка данных, производительность, доступность, раскладка колонок | применение запроса |
| 27–30 | Итог | follow-up | 2 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Сколько строк? | клиент или сервер | от десятков до миллионов |
| Пагинация или прокрутка? | виртуализация | оба режима |
| Кто управляет состоянием сортировки и фильтров? | контролируемый API | по выбору команды |
| Нужно ли выбирать «все» на сервере? | модель выделения | да |
| Мобильные? | раскладка | да, с горизонтальной прокруткой и закреплённой первой колонкой |

### Требования и оценки

**Функциональные**

1. Колонки: заголовок, доступ к значению, рендер ячейки, тип для сортировки, ширина.
2. Сортировка по нескольким колонкам, фильтры, пагинация или бесконечная прокрутка.
3. Выделение строк, «выбрать все» (на странице и все по фильтру).
4. Изменение ширины колонок, закреплённые заголовок и первая колонка.

**Нефункциональные**

1. Прокрутка 60 кадров на 10k+ строк; сортировка 100k строк не блокирует ввод.
2. Одинаковое поведение в клиентском и серверном режиме.
3. Доступность: семантика таблицы, `aria-sort`, клавиатура.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Строки | 10k × 10 колонок = 100k ячеек | без виртуализации — 100k DOM-узлов, не годится |
| Видимые | ~30 строк | рендер окна + запас |
| Сортировка | 100k строк ≈ 50–100 мс в главном потоке | при >50k — воркер или сервер |

**Вне скоупа:** редактирование ячеек, группировка.

### Архитектура

```mermaid
flowchart LR
  P[Props: columns, rows or fetchRows, state or defaultState, callbacks] --> C[Table controller: query state, selection, column sizes]
  C -->|client mode| L[Local pipeline: filter, sort, paginate - worker for big data]
  C -->|server mode| S["fetchRows(query) with cancellation"]
  L --> V[View model: visible rows window]
  S --> V
  V --> R[Renderer: table markup, sticky header, virtualized body]
  R -->|sort click, filter input, select, resize| C
```

| Часть | Ответственность |
|---|---|
| Controller | состояние запроса и выделения, контролируемое или внутреннее |
| Local pipeline | фильтр → сортировка → страница; для больших данных — в воркере |
| Server mode | `fetchRows(query, signal)` с отменой устаревших и кэшем страниц |
| Renderer | семантическая разметка, закреплённые области, виртуализация строк |

### Модель данных

```ts
type Column<Row> = {
  id: string;
  header: string;
  accessor: (row: Row) => unknown;
  cell?: (value: unknown, row: Row) => ReactNode;
  sortType?: 'string' | 'number' | 'date' | ((a: unknown, b: unknown) => number);
  filter?: 'text' | 'select' | 'range';
  width?: number; minWidth?: number; sticky?: 'left';
};

type Query = { sort: { columnId: string; dir: 'asc' | 'desc' }[]; filters: Record<string, string>; page: number; pageSize: number };

type Selection = { mode: 'some'; ids: Set<string> } | { mode: 'allExcept'; ids: Set<string> };   // allExcept = "all matching the filter"
```

### Интерфейсы

```ts
<DataTable
  columns={columns}
  getRowId={(row) => row.id}
  // client mode
  rows={rows}
  // or server mode
  fetchRows={(query, { signal }) => Promise<{ rows, total }>}
  // controlled or uncontrolled
  query={query} onQueryChange={setQuery} defaultQuery={{ sort: [], filters: {}, page: 0, pageSize: 50 }}
  selection={selection} onSelectionChange={setSelection}
  pagination="pages" | "infinite"
  virtualize={{ rowHeight: 40, overscan: 10 }}
  emptyState={<Empty />} loadingState={<Skeleton />}
/>
```

### Глубина

#### API: колонки, режимы, контролируемость

- **Проблема.** Одним командам нужен «просто работающий» компонент, другим — хранить сортировку в URL и грузить данные сами; клиентский и серверный режим не должны давать разный API.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Только внутреннее состояние | просто использовать | нельзя синхронизировать с URL |
| Только контролируемое | гибко | много шаблонного кода |
| Оба: `query`/`onQueryChange` или `defaultQuery`; данные — `rows` или `fetchRows` | подходит всем | больше логики внутри |

- **Выбор и почему.** Состояние запроса — объект `Query`; если передан `query`, компонент контролируемый, иначе — внутреннее состояние из `defaultQuery`. Данные — либо `rows` (клиентский конвейер), либо `fetchRows` (серверный: компонент вызывает с запросом и `AbortSignal`, показывает загрузку, кэширует страницы). Колонки — декларативные с `accessor` и `cell`; заголовочная (headless) логика отдельно от разметки — команды могут отрисовать свою.
- **Цена решения.** Документация двух режимов и тесты на эквивалентность.
- **Как измерить.** Принятие компонента командами, число форков.
- **Ответ за минуту.** «Query как единый объект, контролируемо или нет; rows для клиента, fetchRows с отменой для сервера; колонки с accessor и cell».

#### Обработка данных: клиент и сервер

- **Проблема.** Сортировка должна быть стабильной и многоуровневой, строки — сравниваться по правилам языка, пустые значения — вести себя предсказуемо; на сервере — тот же смысл.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| `localeCompare` на всём | просто | медленно на 100k, числа как строки |
| Компаратор по типу колонки, `Intl.Collator`, пустые в конце, стабильная сортировка | правильно | надо описать типы |

- **Выбор и почему.** Конвейер: фильтр → сортировка → страница. Компаратор строится по списку сортировок: первая колонка, при равенстве — следующая; строки через один `Intl.Collator` (с `numeric: true`), даты и числа — числами, `null` всегда в конце независимо от направления. `Array.prototype.sort` стабилен. Больше ~50k строк — конвейер в воркере; серверный режим — те же поля запроса в API, фильтры с дебаунсом 300 мс, отмена устаревших запросов.
- **Цена решения.** Типы колонок; передача данных в воркер.
- **Как измерить.** Время конвейера, INP при вводе в фильтр.
- **Ответ за минуту.** «Фильтр → многоуровневая стабильная сортировка по типам с Intl.Collator, пустые в конце → страница; большие данные — воркер, серверный режим — те же поля и отмена».

#### Производительность

- **Проблема.** 10k строк на одной странице прокрутки и перерисовка всей таблицы при выделении одной строки.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Рендер всех строк | просто, поиск браузера работает | тормоза |
| Виртуализация строк фиксированной высоты | дёшево | разные высоты — сложнее |
| Плюс мемоизация строк по id и версии, стабильные ключи | выделение не перерисовывает всё | дисциплина пропсов |

- **Выбор и почему.** Виртуализация тела: окно строк по `scrollTop` (фиксированная высота или префиксные суммы для разных), запас 10 строк; заголовок — `position: sticky`. Строка мемоизирована: перерисовывается при изменении данных строки или её флага выделения. Колонок больше 30 — виртуализация колонок тоже. Пагинация страницами — без виртуализации до 100 строк.
- **Цена решения.** Поиск браузера (Ctrl+F) не видит невидимые строки — нужен свой поиск.
- **Как измерить.** FPS прокрутки, время рендера при выделении.
- **Ответ за минуту.** «Виртуализация тела, sticky-заголовок, мемоизированные строки с флагом выделения; много колонок — виртуализация колонок».

#### Доступность

- **Проблема.** Таблица на `div` для читалки — просто текст; сортировка по клику на заголовок не видна с клавиатуры.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| `div` с CSS Grid | гибкая вёрстка | нет семантики |
| `<table>` с семантикой | читалки понимают строки и колонки | виртуализация и sticky аккуратнее |
| `div` с ролями `table`/`row`/`cell` (или `grid` при навигации по ячейкам) | семантика + гибкость | роли надо поддерживать |

- **Выбор и почему.** Семантика таблицы (`<table>` или роли), `aria-rowcount` и `aria-rowindex` при виртуализации — читалка знает полный размер. Сортируемый заголовок — `<button>` внутри `th`, на `th` — `aria-sort`. Выделение — чекбоксы с метками («Выбрать строку: Анна Ковальская»), «выбрать все» — с состоянием `mixed`. Изменение результатов фильтра — объявление в `aria-live` («Найдено 34»). Ячейки с действиями — роуминг-фокус по шаблону `grid`, если нужна навигация стрелками.
- **Цена решения.** Тесты с читалками; совместимость с виртуализацией.
- **Как измерить.** axe в CI, ручные проверки.
- **Ответ за минуту.** «Семантика таблицы с aria-rowcount при виртуализации, кнопка в заголовке и aria-sort, подписанные чекбоксы, объявление числа результатов».

#### Колонки: ширина, закрепление, мобильные

- **Проблема.** Ширины должны быть предсказуемыми при прокрутке (виртуализация не может измерять всё содержимое), закреплённая первая колонка — работать с горизонтальной прокруткой, на телефоне — читаемо.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Автоширина браузера | красиво на малых данных | при виртуализации ширины прыгают |
| Явные ширины: заданные, минимальные, доли оставшегося места; изменение мышью и клавиатурой | стабильно | надо распределять |

- **Выбор и почему.** Ширины считаются один раз по описаниям колонок и ширине контейнера (заданные — как есть, остальное делится по долям с учётом минимумов) и пересчитываются при ресайзе контейнера. Изменение ширины — ручка с `role="separator"` и стрелками. Первая колонка — `position: sticky; left: 0` в каждой строке. Мобильные — горизонтальная прокрутка с закреплённой первой колонкой или режим карточек по выбору команды.
- **Цена решения.** Длинный текст обрезается с подсказкой.
- **Как измерить.** Сдвиги вёрстки при прокрутке (ноль).
- **Ответ за минуту.** «Ширины явно: заданные и доли остатка с минимумами; ручка-разделитель с клавиатурой; sticky первая колонка; на телефоне — прокрутка или карточки».

```mermaid
flowchart LR
  Q[Query: filters, sort keys, page] --> F[filter rows by text per column]
  F --> S[stable multi-key sort: typed comparators, Intl.Collator, nulls last]
  S --> P[slice page]
  P --> V[virtualized window of rows]
  S --> T[total for pagination and aria-rowcount]
```

### Если интервьюер уходит в бэкенд

1. **Серверный режим:** API принимает те же поля (`sort`, `filters`, `cursor`/`page`), курсорная пагинация для стабильности при изменении данных.
2. **«Выбрать все»:** действия над выделением передаются фильтром + исключениями, а не списком id.
3. **Экспорт:** асинхронная выгрузка по запросу на сервере.

### Эксплуатация

**Метрики и логирование**

- Время конвейера и ответа сервера; INP при сортировке и фильтре; FPS прокрутки.
- Использование функций (сортировка, фильтры, выделение) командами.

**Тестирование**

- Модульные тесты конвейера и модели выделения; эквивалентность клиентского и серверного режимов.
- Визуальные тесты sticky и ресайза; доступность (axe + ручные).

**Безопасность и приватность**

- Ячейки рендерятся как текст; кастомные рендеры — ответственность команды, с рекомендациями.

### Где попросят написать код

**1. Фильтр, многоуровневая сортировка, страница**

```js
// columns: { [id]: { accessor(row), sortType: 'string' | 'number' | 'date' } }.
// query: { filters: { [id]: text }, sort: [{ columnId, dir }], page, pageSize }. Returns { rows, total }.
export function applyQuery(rows, columns, query, locale = 'en') {
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' });
  const filters = Object.entries(query.filters ?? {}).filter(([, text]) => text.trim() !== '')
    .map(([id, text]) => [columns[id].accessor, text.trim().toLocaleLowerCase(locale)]);
  const filtered = rows.filter((row) => filters.every(([get, text]) =>
    String(get(row) ?? '').toLocaleLowerCase(locale).includes(text)));
  const compareBy = (type) => (a, b) => (type === 'string' ? collator.compare(String(a), String(b))
    : (type === 'date' ? new Date(a) - new Date(b) : a - b));
  const keys = (query.sort ?? []).map(({ columnId, dir }) => {
    const { accessor, sortType = 'string' } = columns[columnId];
    return { accessor, cmp: compareBy(sortType), sign: dir === 'desc' ? -1 : 1 };
  });
  const sorted = keys.length ? [...filtered].sort((x, y) => {
    for (const { accessor, cmp, sign } of keys) {
      const a = accessor(x);
      const b = accessor(y);
      const aEmpty = a === null || a === undefined || a === '';
      const bEmpty = b === null || b === undefined || b === '';
      if (aEmpty || bEmpty) {
        if (aEmpty && bEmpty) continue;
        return aEmpty ? 1 : -1;                         // empty values last in both directions
      }
      const c = cmp(a, b);
      if (c !== 0) return sign * c;
    }
    return 0;                                           // Array.prototype.sort is stable
  }) : filtered;
  const start = query.page * query.pageSize;
  return { rows: sorted.slice(start, start + query.pageSize), total: sorted.length };
}
```

**2. Выделение с «выбрать все по фильтру»**

```js
// 'some': ids are selected. 'allExcept': every row matching the current filter except ids.
export function selectionReducer(sel, action) {
  const toggle = (set, id) => { const next = new Set(set); next.has(id) ? next.delete(id) : next.add(id); return next; };
  switch (action.type) {
    case 'toggle': return { mode: sel.mode, ids: toggle(sel.ids, action.id) };
    case 'selectAll': return { mode: 'allExcept', ids: new Set() };
    case 'clear':
    case 'filterChanged': return { mode: 'some', ids: new Set() };      // a new filter means a new "all"
    default: return sel;
  }
}

export function isSelected(sel, id) {
  return sel.mode === 'some' ? sel.ids.has(id) : !sel.ids.has(id);
}

export function selectedCount(sel, total) {
  return sel.mode === 'some' ? sel.ids.size : total - sel.ids.size;
}

// Header checkbox state for the visible page.
export function headerState(sel, pageIds) {
  const n = pageIds.filter((id) => isSelected(sel, id)).length;
  return n === 0 ? 'unchecked' : n === pageIds.length ? 'checked' : 'mixed';
}
```

### Follow-up вопросы

1. **Сортировка 100k строк замораживает страницу.**
   Ориентир: воркер или серверный режим; индикатор; отмена предыдущей сортировки.
2. **«Выбрать все» при миллионе строк на сервере.**
   Ориентир: режим «все кроме», действие на сервере по фильтру и исключениям.
3. **Как хранить сортировку и фильтры в URL?**
   Ориентир: контролируемый режим, сериализация Query с каноническим порядком (w06-d2).
4. **Строки разной высоты при виртуализации.**
   Ориентир: оценка высоты, измерение после рендера, префиксные суммы с поправками (w05-d1).
5. **Как сделать таблицу доступной при виртуализации?**
   Ориентир: `aria-rowcount`, `aria-rowindex`, фокус не теряется при прокрутке.
6. **Почему `localeCompare` медленный?**
   Ориентир: создаёт сравнитель на каждый вызов; один `Intl.Collator` на сортировку.
7. **Данные обновились, пока пользователь на 5 странице.**
   Ориентир: курсорная пагинация, баннер «есть обновления», не сдвигать молча.

### Частые ошибки

- Рендерить все строки.
- Сортировать числа как строки, пустые значения вперемешку.
- Нестабильная сортировка при многоуровневой.
- «Выбрать все» как список всех id.
- Таблица на `div` без ролей; сортировка кликом по `div`.
- Ширины колонок «по содержимому» при виртуализации.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| API | пропсы для всего | Query, контролируемость, rows/fetchRows, headless-логика | плюс расширения и версионирование дизайн-системы |
| Данные | `sort` | конвейер с типами, Collator, пустые в конце, воркер, серверный режим | плюс курсоры и обновления в реальном времени |
| Производительность | — | виртуализация, мемоизация строк, sticky | плюс виртуализация колонок и бюджеты |
| Доступность | — | семантика, aria-sort, чекбоксы, объявления | плюс grid-навигация и тесты с пользователями |

### Чек-лист самопроверки

- [ ] API с двумя режимами данных и контролируемостью.
- [ ] Многоуровневая стабильная сортировка по типам.
- [ ] Серверный режим с отменой.
- [ ] Модель выделения «все кроме».
- [ ] Виртуализация и мемоизация.
- [ ] Доступность.
- [ ] Ширины и закрепление.
- [ ] Уложился в 30 минут.

### Источники

- [GreatFrontEnd · Data Table](https://www.greatfrontend.com/questions/system-design/data-table) — разбор для чтения по своей подписке; текст карточки свой.
- [W3C · ARIA Table pattern](https://www.w3.org/WAI/ARIA/apg/patterns/table/)
- [MDN · Intl.Collator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Collator)
