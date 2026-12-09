# Ступени для matrix и W5–W10 — план реализации

**Task:** TASK-004

> **For Claude:** Use `using-git-worktrees` to create isolated workspace, then implement with `coder` skill.

**Goal:** добавить 9 лесенок необязательных ступеней (matrix в W0 и 8 паттернов W5–W10, около 90 карточек), не меняя код сайта, план из 62 задач и правило дня.

**Architecture:** только контент и тесты. Каждая лесенка — строки в `ladderRows` (`tools/build-roadmap.mjs`) плюс исходник `tools/ladder-src/<pattern>.mjs`, из которого `build-ladder.mjs` генерирует карточки в `content/ladder/`. Сайт читает их сам: индекс, календарь «доп.», «Сегодня», страница паттерна и «Задачи» уже работают с любым набором ступеней (TASK-003). Поставка идёт пакетами: пакет 0 (тесты и документация), пакет matrix (до 14.12.2026), затем пакеты W5…W10 вместе с конспектом и карточками плана своей недели.

**Tech Stack:** Node 24 (ESM-скрипты в `tools/`), Vite + React + TypeScript, Vitest + Testing Library, контент в Markdown.

**Дизайн:** [brainstorming-design.md](brainstorming-design.md). Решения владельца от 2026-12-09: Q1–Q5 как рекомендовано, matrix входит в задачу.

---

## Что нужно знать до начала

### Как устроена лесенка

1. **Строки в роадмапе.** `tools/build-roadmap.mjs`, объект `ladderRows` (около строки 512). Ключ — id паттерна, значение — три массива, по одному на уровень 0, 1 и 2. Элемент — `O(slug, title)` для своего упражнения или `L(slug, title, difficulty)` для задачи LeetCode. Id ступени собирается сам: `<pattern>-l<level>-<n>`.
2. **Проверки `build-roadmap`** (запускаются при каждой сборке, менять не нужно):
   - slug не повторяется среди всех ступеней;
   - задача LeetCode не совпадает с задачей плана, пула или разминки;
   - сложность по уровню: L0 и L1 — `easy`, L2 — `medium`;
   - своё упражнение (`site: 'Original'`) допустимо только на L0.
3. **Исходник карточек.** `tools/ladder-src/<pattern>.mjs` экспортирует массив определений. Новый формат (без `tests`) описан в шапке [tools/build-ladder.mjs](../../tools/build-ladder.mjs). Образцы:
   - простые функции — [tools/ladder-src/stack.mjs](../../tools/ladder-src/stack.mjs), [tools/ladder-src/binary-search.mjs](../../tools/ladder-src/binary-search.mjs);
   - изменение на месте (`mutates: 0`) — [tools/ladder-src/two-pointers.mjs](../../tools/ladder-src/two-pointers.mjs);
   - структуры через `call` — [tools/ladder-src/linked-list.mjs](../../tools/ladder-src/linked-list.mjs).
4. **Сборка карточки** проверяет каждый кейс: независимая `check(...)` должна дать `expected`, эталон `code` тоже. Любое расхождение — ошибка сборки.
5. **В индексе сайта** ступени берутся из `roadmap.json.ladders`, а не из папки. Строки в `ladderRows` без карточек дадут на сайте ступени «без карточки». Поэтому строки, исходник и карточки паттерна всегда коммитятся вместе.

### Соглашения по тексту карточек (как в существующих лесенках)

- `title` — своё название с сюжетом (например, «Play It Twice» для Concatenation of Array). Если имя функции отличается от LeetCode, указать `leetcodeName`.
- `statement`, `constraints`, имена функций и кейсы — по-английски.
- `hints` (ровно 3: направление → структура или паттерн → почти алгоритм), `solution`, `why`, `complexity`, `mistakes` — по-русски, без кода в подсказках (`verify` это проверяет).
- В кейсах минимум 2 с `example: true` и обязательно края: пустой вход (если ограничения его допускают), один элемент, отрицательные числа, максимум ограничений.
- Ссылка на теорию в разборе: «см. конспект «<название>»» для паттернов с конспектом. У matrix конспекта нет, поэтому пишем «см. TIH Matrix из теории W0».

### Команды

| Что | Команда | Ожидаемо |
|---|---|---|
| Собрать роадмап и проверить инварианты | `npm run build:roadmap -w tools` | строка `ladders: N patterns, M problems (K own drills)` |
| Собрать карточки паттерна | `npm run build:ladder -w tools -- <pattern>` | `ladder cards built: <число ступеней>` |
| Линтер карточек | `npm run verify -w tools` | без `issues` |
| Сборники | `npm run build:booklets -w tools` | обновлены `content/booklets/` |
| Один тест сайта | `npm test -w site -- src/domain/extras.test.ts` | PASS |
| Полная проверка | `npm run check` | всё зелёное |

### Счётчики, которые меняются по пакетам

| После пакета | Паттернов с лесенкой | Ступеней | Своих упражнений |
|---|---|---|---|
| сейчас | 8 | 82 | 8 |
| matrix | 9 | 91 | 9 |
| W5 (sliding-window 10, intervals 9) | 11 | 110 | 11 |
| W6 (tree 11) | 12 | 121 | 12 |
| W7 (heap 10) | 13 | 131 | 13 |
| W8 (graph 11) | 14 | 142 | 14 |
| W9 (backtracking 10, trie 9) | 16 | 161 | 19 |
| W10 (dp 11) | 17 | 172 | 20 |

Если при подборе задача заменится, а размер лесенки изменится, числа сдвинутся. Сверяйтесь с выводом `build:roadmap`.

---

## Пакет 0. Тесты не зависят от числа ступеней

### Task 1: «Задачи» считают ступени из данных

**Files:**
- Modify: `site/src/features/problems/ProblemsPage.test.tsx:1-80`

**Step 1: Заменить литерал 82 на число из контента**

В импорты добавить:

```typescript
import { ladderProblems } from '../../content';
```

Под `const openMenu = …` добавить:

```typescript
// The ladder grows with every content package (TASK-004): never hard-code its size.
const LADDER = ladderProblems.length;
```

Заменить четыре места:

```typescript
await userEvent.click(within(sets()).getByRole('button', { name: `Ступени ${LADDER}` }));
expect(await screen.findByText(`Показано ${LADDER} из ${LADDER}`)).toBeInTheDocument();
```

```typescript
expect(await screen.findByText(`Показано 10 из ${LADDER}`)).toBeInTheDocument();
```

```typescript
expect(within(sets()).getByRole('button', { name: `Ступени ${LADDER}` })).toHaveAttribute('aria-pressed', 'true');
```

**Step 2: Неделя «без карточек» — W11 вместо W5**

Карточки плана W5 появятся в пакете W5, тогда тест сломается. Сразу переносим на W11: в ней 4 задачи плана, карточек не будет до конца TASK-004.

```typescript
  it('marks problems without a card', async () => {
    renderApp('/problems?card=0&week=W11');
    expect(await screen.findByText('Показано 4 из 85')).toBeInTheDocument();
    expect(screen.getAllByText('карточка готовится')).toHaveLength(4);
  });
```

**Step 3: Запустить**

Run: `npm test -w site -- src/features/problems/ProblemsPage.test.tsx`
Expected: PASS.

### Task 2: Неделя «без доп.» — W11 вместо W8

**Files:**
- Modify: `site/src/features/week/WeekPage.test.tsx:37-42`
- Modify: `site/src/features/roadmap/RoadmapPage.test.tsx:22`

**Step 1: WeekPage**

```typescript
  it('has no extras in a week without ladder steps', async () => {
    renderApp('/weeks/W11'); // phase 3 has no ladders (TASK-004, Q1)
    await screen.findByRole('heading', { level: 1, name: /^W11 · / });
    expect(screen.queryByRole('region', { name: /^Дополнительно/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/^доп\. /)).not.toBeInTheDocument();
  });
```

**Step 2: RoadmapPage**

```typescript
    expect(row('W11')).not.toHaveTextContent('доп.');
```

**Step 3: Запустить**

Run: `npm test -w site -- src/features/week/WeekPage.test.tsx src/features/roadmap/RoadmapPage.test.tsx`
Expected: PASS.

### Task 3: Инвариант «не больше 8 ступеней в день»

**Files:**
- Modify: `site/src/domain/extras.test.ts` (блок `describe('extrasSchedule (real content)')`)

**Step 1: Добавить тест после `places every ladder step exactly once…`**

```typescript
  it('never suggests more than 8 steps on one day (TASK-004)', () => {
    for (const [day, steps] of extrasSchedule.byDay) expect(steps.length, day).toBeLessThanOrEqual(8);
  });
```

**Step 2: Запустить**

Run: `npm test -w site -- src/domain/extras.test.ts`
Expected: PASS (сейчас максимум 8, пт 29.01).

### Task 4: Документация без жёсткого числа

**Files:**
- Modify: `README.md:50`
- Modify: `specs/architect-architecture.md:241,271,276,283,285`
- Modify: `specs/MANIFEST.md:28,65`

**Step 1: README, абзац про ступени.** Дописать в конец:

```markdown
Лесенки есть у каждого паттерна W0–W10. В фазе 3 (W11–W14) лесенок нет: там смешанные задачи на таймер и перерешивание (решение TASK-004, пересматривается на КТ 2).
```

**Step 2: architect-architecture.md.**
- Строка 241: «82 карточки в `content/ladder/` для 8 паттернов» → «по лесенке на каждый паттерн W0–W10 (`content/ladder/`); в фазе 3 лесенок нет (TASK-004)».
- Строки 271, 276, 283, 285: «82 ступени» → «все ступени». В 271 «максимум 8 в день (пт 29.01)» оставить и добавить «инвариант ≤ 8 в день проверяется тестом».

**Step 3: MANIFEST.md.** В строке 28 к описанию разделов 11–13 дописать «, TASK-004». В таблицу задач (после строки 65) добавить:

```markdown
| TASK-004 · Ступени для matrix и W5–W10 | В работе | `tasks/TASK-004/brainstorming-design.md`, `tasks/TASK-004/writing-plans-plan.md` |
```

**Step 4: Полная проверка и коммит**

Run: `npm run check`
Expected: всё зелёное.

```bash
git add site/src/features/problems/ProblemsPage.test.tsx site/src/features/week/WeekPage.test.tsx site/src/features/roadmap/RoadmapPage.test.tsx site/src/domain/extras.test.ts README.md specs/ tasks/.task-counter tasks/TASK-004/
git commit -m "test: ladder size from content, week without extras is W11 (TASK-004)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Пакет matrix (срок: 14.12.2026)

У matrix нет задачи плана в W0, поэтому якорь — первый рабочий день W0 (14.12). Конспекта нет (`theory: null`): ссылки ведут на статью TIH Matrix.

### Task 5: Ожидаемая раскладка W0 (тест, который падает)

**Files:**
- Modify: `site/src/domain/extras.test.ts` (inline snapshot в `keeps the distribution of the design`)

**Step 1: Переименовать тест** в `keeps the distribution of the design (TASK-003, TASK-004)`.

**Step 2: Заменить начало снимка (дни W0) на:**

```
        "2026-12-14": {
          "matrix/L0": 3,
        },
        "2026-12-15": {
          "big-o/L0": 3,
          "matrix/L1": 3,
        },
        "2026-12-16": {
          "big-o/L1": 4,
          "matrix/L2": 3,
        },
        "2026-12-17": {
          "big-o/L2": 3,
        },
```

Порядок ключей внутри дня алфавитный, как печатает Vitest.

**Step 3: Запустить**

Run: `npm test -w site -- src/domain/extras.test.ts`
Expected: FAIL: в снимке нет `2026-12-14` и `matrix/*`.

### Task 6: Строки matrix в роадмапе

**Files:**
- Modify: `tools/build-roadmap.mjs` (`ladderRows`: новый ключ сразу после `'big-o'`, в порядке списка паттернов)

**Step 1: Добавить**

```javascript
  matrix: [
    [O('grid-basics', 'Grid Basics'), L('matrix-diagonal-sum', 'Matrix Diagonal Sum', 'easy'), L('flipping-an-image', 'Flipping an Image', 'easy')],
    [L('transpose-matrix', 'Transpose Matrix', 'easy'), L('toeplitz-matrix', 'Toeplitz Matrix', 'easy'), L('reshape-the-matrix', 'Reshape the Matrix', 'easy')],
    [L('rotate-image', 'Rotate Image', 'medium'), L('set-matrix-zeroes', 'Set Matrix Zeroes', 'medium'), L('spiral-matrix-ii', 'Spiral Matrix II', 'medium')],
  ],
```

Своё упражнение — «Grid Basics», а не «создать и транспонировать», как в черновике дизайна: транспонирование уже есть на L1 (Transpose Matrix).

**Step 2: Собрать**

Run: `npm run build:roadmap -w tools`
Expected: `ladders: 9 patterns, 91 problems (9 own drills)`. Если ошибка про дубль или сложность — заменить задачу, не ослабляя проверку.

### Task 7: Исходник лесенки matrix

**Files:**
- Create: `tools/ladder-src/matrix.mjs`

**Step 1: Шапка и первая карточка (полный образец)**

```javascript
// Ladder: matrices and simulation (W0). Edit here, then run: node tools/build-ladder.mjs matrix
// No conspectus for this pattern: explanations point to TIH Matrix from the W0 theory.

export default [
  // ---------- L0: разогрев ----------
  {
    level: 0, order: 1, slug: 'grid-basics', title: 'Grid Basics',
    fn: 'rowColSums', params: ['m', 'n', 'cells'],
    signature: 'rowColSums(m: number, n: number, cells: [number, number, number][]): [number[], number[]]',
    statement: `
A warehouse floor is a grid of \`m\` rows and \`n\` columns, all cells empty (\`0\`) at first. \`cells\` lists deliveries: \`[r, c, v]\` adds \`v\` boxes to cell \`(r, c)\`; a cell can receive several deliveries.

Build the grid, apply the deliveries and return \`[rowSums, colSums]\`: the number of boxes in each row and in each column.`,
    constraints: ['`1 <= m, n <= 200`', '`0 <= cells.length <= 10^4`', '`0 <= r < m`, `0 <= c < n`, `1 <= v <= 100`'],
    hints: [
      'Сначала нужна матрица m×n из нулей. Что должно быть правдой про её строки?',
      'Двумерный массив, где каждая строка — отдельный массив, и два вложенных цикла для сумм.',
      'Создай строки через `Array.from({ length: m }, () => new Array(n).fill(0))`, примени поставки, затем один обход: каждую клетку прибавь и к сумме строки, и к сумме столбца.',
    ],
    solution: `
### Идея

Матрица в JS — массив строк, и каждая строка обязана быть **своим** массивом. \`new Array(m).fill(new Array(n).fill(0))\` кладёт в каждую позицию одну и ту же строку: запись в одну клетку меняет весь столбец. Поэтому строки создаём фабрикой в \`Array.from\`. Дальше один обход: клетка \`(r, c)\` добавляется к \`rowSums[r]\` и к \`colSums[c]\` (см. TIH Matrix из теории W0).`,
    code: `export function rowColSums(m, n, cells) {
  const grid = Array.from({ length: m }, () => new Array(n).fill(0));
  for (const [r, c, v] of cells) grid[r][c] += v;
  const rowSums = new Array(m).fill(0);
  const colSums = new Array(n).fill(0);
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      rowSums[r] += grid[r][c];
      colSums[c] += grid[r][c];
    }
  }
  return [rowSums, colSums];
}`,
    why: 'Каждая клетка посещается один раз и попадает ровно в одну строку и один столбец, поэтому каждая сумма собирает именно свои клетки.',
    complexity: ['Время: O(m·n + k), k — число поставок.', 'Память: O(m·n) на матрицу.'],
    mistakes: [
      '`new Array(m).fill(new Array(n).fill(0))` — все строки один и тот же массив: поставка в одну клетку появляется во всех строках.',
      'Перепутать `grid[r][c]` и `grid[c][r]`: на квадратной матрице незаметно, на m ≠ n — выход за границы.',
      'Перезаписать клетку (`=`) вместо добавления (`+=`), когда поставок в клетку несколько.',
    ],
    cases: [
      { name: 'example-two-by-three', example: true, args: [2, 3, [[0, 0, 5], [1, 2, 4], [0, 2, 1]]], expected: [[6, 4], [5, 0, 5]] },
      { name: 'example-repeat-cell', example: true, args: [1, 1, [[0, 0, 2], [0, 0, 3]]], expected: [[5], [5]] },
      { name: 'no-deliveries', args: [2, 2, []], expected: [[0, 0], [0, 0]] },
      { name: 'tall', args: [3, 1, [[2, 0, 7]]], expected: [[0, 0, 7], [7]] },
      { name: 'shared-row-trap', args: [3, 2, [[0, 1, 1]]], expected: [[1, 0, 0], [0, 1]] },
    ],
    check: (m, n, cells) => {
      const rows = new Array(m).fill(0);
      const cols = new Array(n).fill(0);
      for (const [r, c, v] of cells) { rows[r] += v; cols[c] += v; }
      return [rows, cols];
    },
  },
  // ... остальные 8 карточек по таблице ниже
];
```

`check` нарочно не строит матрицу: суммы считаются прямо по поставкам. Так она независима от эталона.

**Step 2: Остальные карточки по спецификации**

| Id | slug | fn / leetcodeName | Сигнатура | Особенности | Идея `check` (независимая) | Обязательные кейсы |
|---|---|---|---|---|---|---|
| matrix-l0-2 | matrix-diagonal-sum | `diagonalSum` | `(mat: number[][]): number` | — | сумма `mat[i][i]` и `mat[i][n-1-i]` через `Set` индексов клеток | 1×1, нечётное n (центр один раз), чётное n |
| matrix-l0-3 | flipping-an-image | `flipAndInvert` / `flipAndInvertImage` | `(image: number[][]): number[][]` | `mutates: 0` | `image.map(r => [...r].reverse().map(x => 1 - x))` | 1×1, строка нечётной длины |
| matrix-l1-1 | transpose-matrix | `transpose` | `(matrix: number[][]): number[][]` | m ≠ n | `matrix[0].map((_, c) => matrix.map(r => r[c]))` | 1×n, n×1, 2×3 |
| matrix-l1-2 | toeplitz-matrix | `isToeplitz` / `isToeplitzMatrix` | `(matrix: number[][]): boolean` | — | группировка значений по ключу `r - c` в `Map`, в каждой группе одно значение | 1×1, одна строка, ломается в последней клетке |
| matrix-l1-3 | reshape-the-matrix | `reshape` / `matrixReshape` | `(mat: number[][], r: number, c: number): number[][]` | невозможная форма → вернуть `mat` | `mat.flat()` и нарезка по `c`, если `r * c === len` | невозможно, в одну строку, в один столбец |
| matrix-l2-1 | rotate-image | `rotateInPlace` / `rotate` | `(matrix: number[][]): void` | `mutates: 0`, на месте | новая матрица `res[c][n-1-r] = m[r][c]` | 1×1, 2×2, 4×4 |
| matrix-l2-2 | set-matrix-zeroes | `zeroCrosses` / `setZeroes` | `(matrix: number[][]): void` | `mutates: 0`, разбор O(1) памяти как follow-up в `solution` | два `Set` (строки и столбцы с нулём), затем копия | нуль в углу `[0][0]`, нулей нет, все нули |
| matrix-l2-3 | spiral-matrix-ii | `spiralFill` / `generateMatrix` | `(n: number): number[][]` | — | симуляция с направлениями и проверкой «клетка занята» (эталон — через четыре границы) | n = 1, 2, 5 |

Последний разбор L2 заканчивается фразой о том, что Spiral Matrix в W13 — тот же обход, только чтение вместо записи.

**Step 3: Собрать карточки**

Run: `npm run build:ladder -w tools -- matrix`
Expected: `ladder cards built: 9`. Ошибка `check() gives …` — неверный `expected` или `check`; разобраться, не подгонять `check` под эталон.

### Task 8: Проверки, сборники, тест раскладки

**Step 1:** Run: `npm run verify -w tools` — Expected: у `matrix-*` нет `issues`.

**Step 2:** Run: `npm run build:booklets -w tools` — Expected: появился `content/booklets/ladder-matrix.md`, в `content/booklets/W00.md` добавилась ссылка «Ступени по желанию: Матрицы и симуляция».

> **Сделано по ходу (2026-12-09).** Сборник недели ссылался на ступени только тех паттернов, у которых есть задачи плана в этой неделе, поэтому matrix выпадала. В `tools/build-booklets.mjs` к ним добавлены остальные паттерны недели (после прежних, порядок ссылок у W1–W4 не изменился). Ещё два теста зашивали 82: `site/build/content-core.test.ts` и `site/build/content-plugin.test.ts`; теперь они считают ступени по `roadmap.json`. Документация из Task 4 вошла в коммит matrix.

**Step 3:** Run: `npm test -w site -- src/domain/extras.test.ts` — Expected: PASS (снимок из Task 5 совпал).

**Step 4: Ручная проверка** (`npm run dev`):
- `/patterns/matrix` — блок «Ступени по желанию» с тремя уровнями;
- `/weeks/W0` — пн 14.12 «Дополнительно · 3», вт и ср по 7;
- `/problems?scope=ladder&pattern=matrix` — 9 строк, «Grid Basics · своя задача».

**Step 5: Полная проверка и коммит**

Run: `npm run check` — Expected: всё зелёное.

```bash
git add tools/build-roadmap.mjs tools/ladder-src/matrix.mjs content/roadmap.json content/ladder/ content/booklets/ site/src/domain/extras.test.ts
git commit -m "feat(content): matrix ladder, 9 optional steps for W0 (TASK-004)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Пакеты W5–W10: общая процедура

Каждый пакет — один коммит (или серия коммитов в одной ветке) по одной и той же процедуре. Срок пакета — за неделю до старта его недели.

| Пакет | Паттерны | Неделя начинается | Готов не позже |
|---|---|---|---|
| W5 | sliding-window, intervals | 01.02.2027 | 25.01.2027 |
| W6 | tree | 08.02.2027 | 01.02.2027 |
| W7 | heap | 15.02.2027 | 08.02.2027 |
| W8 | graph | 22.02.2027 | 15.02.2027 |
| W9 | backtracking, trie (+ конспект Дейкстры по аудиту 4) | 01.03.2027 | 22.02.2027 |
| W10 | dp | 08.03.2027 | 01.03.2027 |

**Правило очерёдности (Q2):** ступени паттерна не публикуются раньше его конспекта. Если конспект или карточки плана недели не готовы, пакет ждёт.

> **Пакет W5 сделан (2026-12-09).** По ходу: в `tools/testgen.js` добавлен генератор `zip` (списки пар для перф-тестов на интервалы и рёбра, пригодится в W8); тесты карты паттернов, страницы задачи и сборки больше не называют конкретную неделю или паттерн без контента. Коммиты: сначала карточки плана и конспекты, затем лесенки — конспект ссылается на сборник ступеней, которого до лесенки нет.

### Шаг A. Конспект паттерна (предусловие)

**Files:** Create `content/theory/<pattern>.md`.

- Формат и разделы как в [content/theory/stack.md](../../content/theory/stack.md): «Как узнать по условию», «Шаблоны кода на JS», «Сложность», «Частые ошибки», «Опорные задачи», «Теория из плана», «Связи в карте паттернов».
- Последняя строка раздела «Опорные задачи», как в существующих конспектах:
  `Дополнительные ступени темы, по желанию: [разогрев, лёгкие и вход в medium](../booklets/ladder-<pattern>.md).`
- Проверка: `npm test -w site` (crossCheck плагина контента ловит битые ссылки), `npm run build -w site`.

### Шаг B. Карточки плана недели (предусловие)

**Files:** Create `content/problems/w0N-0K-<slug>/` (`problem.md`, `starter.js`, `solution.js`, `tests.json`).

- Формат как у [content/problems/w04-01-find-the-timestamp/](../../content/problems/w04-01-find-the-timestamp/): полный перебор, оптимизация, итог, Follow-ups, Re-solve checklist.
- Проверка: `npm run verify -w tools` без `issues`, затем `npm run build:booklets -w tools -- W<N>` создаёт `content/booklets/W0N.md`.

### Шаг C. Ожидаемая раскладка в тесте (падает)

Дописать в inline snapshot `extras.test.ts` дни недели из таблицы ниже. Run `npm test -w site -- src/domain/extras.test.ts` → FAIL.

| Неделя | Дни снимка |
|---|---|
| W5 | `2027-02-01`: sliding-window/L0 3 · `2027-02-02`: intervals/L0 3, sliding-window/L1 4 · `2027-02-03`: intervals/L1 3, sliding-window/L2 3 · `2027-02-04`: intervals/L2 3 |
| W6 | `2027-02-08`: tree/L0 3 · `2027-02-09`: tree/L1 4 · `2027-02-10`: tree/L2 4 |
| W7 | `2027-02-15`: heap/L0 3 · `2027-02-16`: heap/L1 4 · `2027-02-17`: heap/L2 3 |
| W8 | `2027-02-22`: graph/L0 3 · `2027-02-23`: graph/L1 4 · `2027-02-24`: graph/L2 4 |
| W9 | `2027-03-01`: backtracking/L0 3 · `2027-03-02`: backtracking/L1 3, trie/L0 3 · `2027-03-03`: backtracking/L2 4, trie/L1 3 · `2027-03-04`: trie/L2 3 |
| W10 | `2027-03-08`: dp/L0 3 · `2027-03-09`: dp/L1 4 · `2027-03-10`: dp/L2 4 |

Таблица посчитана в дизайне по правилу дня от дат первых задач плана. Если тест после добавления контента покажет другой день, сначала проверить дату первой задачи плана паттерна в `build-roadmap.mjs`; правило не менять (Q5).

### Шаг D. Строки в `ladderRows`

Вставить строки паттерна из раздела «Строки по паттернам» (порядок ключей — как в списке паттернов). Run `npm run build:roadmap -w tools` → числа из таблицы «Счётчики». При ошибке «duplicates a plan/pool problem» или «duplicates a warm-up» взять задачу из колонки «Запас» того же уровня.

### Шаг E. Исходник и карточки

Create `tools/ladder-src/<pattern>.mjs` по соглашениям выше и заметкам паттерна. Run `npm run build:ladder -w tools -- <pattern>` → `ladder cards built: <n>`, затем `npm run verify -w tools`.

### Шаг F. Сборники, тесты, ручная проверка, коммит

1. `npm run build:booklets -w tools` — появился `ladder-<pattern>.md`, в `W0N.md` ссылка на ступени и на конспект.
2. `npm test -w site -- src/domain/extras.test.ts` — PASS.
3. Ручная проверка: страница паттерна, неделя (для W5 и W9 — два паттерна в один день, до 7 ступеней), «Сегодня» с подменой даты на день пакета, карта паттернов (пипсы у узла).
4. Только в пакете W8: в `WeekPage.test.tsx` добавить положительную проверку W8:

```typescript
  it('shows the graph ladder in W8 (TASK-004)', async () => {
    renderApp('/weeks/W8');
    await screen.findByRole('heading', { level: 1, name: /^W8 · / });
    const mon = screen.getByRole('heading', { name: 'пн, 22 февраля' }).closest('li')!;
    expect(within(mon).getByRole('region', { name: /^Дополнительно · 3 · ~30 мин$/ })).toBeInTheDocument();
  });
```

5. `npm run check` — всё зелёное.
6. Коммит:

```bash
git add content/theory/ content/problems/ content/ladder/ content/booklets/ content/roadmap.json tools/build-roadmap.mjs tools/ladder-src/ site/src/
git commit -m "feat(content): W<N> package: <patterns> conspectus, plan cards and ladders (TASK-004)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Строки по паттернам

Черновик подбора из дизайна с поправками под правило «своё — только на L0» (Q4). Все основные задачи и запас 09.12.2026 сверены с текущими планом, пулом, разминками и лесенками: совпадений нет. Перед вставкой открыть каждую задачу на LeetCode: premium-задачи не берём, сложность должна совпадать.

### W5. sliding-window (10)

```javascript
  'sliding-window': [
    [O('window-sums', 'Window Sums'), L('substrings-of-size-three-with-distinct-characters', 'Substrings of Size Three with Distinct Characters', 'easy'), L('minimum-difference-between-highest-and-lowest-of-k-scores', 'Minimum Difference Between Highest and Lowest of K Scores', 'easy')],
    [L('minimum-recolors-to-get-k-consecutive-black-blocks', 'Minimum Recolors to Get K Consecutive Black Blocks', 'easy'), L('find-the-k-beauty-of-a-number', 'Find the K-Beauty of a Number', 'easy'), L('defuse-the-bomb', 'Defuse the Bomb', 'easy'), L('longest-even-odd-subarray-with-threshold', 'Longest Even Odd Subarray With Threshold', 'easy')],
    [L('max-consecutive-ones-iii', 'Max Consecutive Ones III', 'medium'), L('minimum-size-subarray-sum', 'Minimum Size Subarray Sum', 'medium'), L('fruit-into-baskets', 'Fruit Into Baskets', 'medium')],
  ],
```

Запас: L2 `longest-repeating-character-replacement`, `permutation-in-string`. Запаса для L1 нет: если задача отпадёт, L1 будет из трёх (Q4).
Заметки: «Window Sums» — суммы всех окон ширины k за O(n) (сдвиг: +вход, −выход). L2 готовит к задачам плана на окно переменной ширины.

### W5. intervals (9)

```javascript
  intervals: [
    [O('intervals-overlap', 'Do Two Intervals Overlap'), L('summary-ranges', 'Summary Ranges', 'easy'), L('teemo-attacking', 'Teemo Attacking', 'easy')],
    [L('determine-if-two-events-have-conflict', 'Determine if Two Events Have Conflict', 'easy'), L('points-that-intersect-with-cars', 'Points That Intersect With Cars', 'easy'), L('check-if-all-the-integers-in-a-range-are-covered', 'Check if All the Integers in a Range Are Covered', 'easy')],
    [L('non-overlapping-intervals', 'Non-overlapping Intervals', 'medium'), L('minimum-number-of-arrows-to-burst-balloons', 'Minimum Number of Arrows to Burst Balloons', 'medium'), L('interval-list-intersections', 'Interval List Intersections', 'medium')],
  ],
```

Запас: L2 `car-pooling`, `my-calendar-i`. Заметки: в своём упражнении — включённые и исключённые концы, условие `a.start <= b.end && b.start <= a.end`.

### W6. tree (11)

```javascript
  tree: [
    [O('tree-traversals', 'Three Traversals'), L('binary-tree-inorder-traversal', 'Binary Tree Inorder Traversal', 'easy'), L('root-equals-sum-of-children', 'Root Equals Sum of Children', 'easy')],
    [L('symmetric-tree', 'Symmetric Tree', 'easy'), L('path-sum', 'Path Sum', 'easy'), L('search-in-a-binary-search-tree', 'Search in a Binary Search Tree', 'easy'), L('average-of-levels-in-binary-tree', 'Average of Levels in Binary Tree', 'easy')],
    [L('count-good-nodes-in-binary-tree', 'Count Good Nodes in Binary Tree', 'medium'), L('binary-tree-zigzag-level-order-traversal', 'Binary Tree Zigzag Level Order Traversal', 'medium'), L('insert-into-a-binary-search-tree', 'Insert into a Binary Search Tree', 'medium'), L('path-sum-ii', 'Path Sum II', 'medium')],
  ],
```

Запас: L1 `minimum-depth-of-binary-tree`, `leaf-similar-trees`; L2 `sum-root-to-leaf-numbers`. Заметки: кейсы хранят дерево массивом уровней (`[3, 9, 20, null, null, 15, 7]`), `call` строит его через `arrayToTree` и возвращает `treeToArray`, если ответ — дерево (`import { arrayToTree, treeToArray } from '../../content/lib/serialize.js'`). `compare: 'float'` для средних по уровням.

### W7. heap (10)

```javascript
  heap: [
    [O('heap-ops', 'Heap Operations'), L('relative-ranks', 'Relative Ranks', 'easy'), L('take-gifts-from-the-richest-pile', 'Take Gifts From the Richest Pile', 'easy')],
    [L('kth-largest-element-in-a-stream', 'Kth Largest Element in a Stream', 'easy'), L('the-k-weakest-rows-in-a-matrix', 'The K Weakest Rows in a Matrix', 'easy'), L('final-array-state-after-k-multiplication-operations-i', 'Final Array State After K Multiplication Operations I', 'easy'), L('minimum-amount-of-time-to-fill-cups', 'Minimum Amount of Time to Fill Cups', 'easy')],
    [L('top-k-frequent-words', 'Top K Frequent Words', 'medium'), L('sort-characters-by-frequency', 'Sort Characters By Frequency', 'medium'), L('reorganize-string', 'Reorganize String', 'medium')],
  ],
```

Запас: L2 `find-k-pairs-with-smallest-sums`, `furthest-building-you-can-reach`. Заметки: «Heap Operations» — последовательность `push`/`pop` на `MinHeap` из `content/lib/heap.js` (в коде карточки `import { MinHeap } from '../../lib/heap.js'`), а не реализация кучи: её делают в плане недели. Kth Largest in a Stream — класс: `class` + кейсы `{ ops, args, expected }`. Reorganize String имеет много верных ответов: `validate`.

### W8. graph (11)

```javascript
  graph: [
    [O('adjacency-and-degrees', 'Adjacency and Degrees'), L('find-center-of-star-graph', 'Find Center of Star Graph', 'easy'), L('find-if-path-exists-in-graph', 'Find if Path Exists in Graph', 'easy')],
    [L('find-the-town-judge', 'Find the Town Judge', 'easy'), L('island-perimeter', 'Island Perimeter', 'easy'), L('destination-city', 'Destination City', 'easy'), L('find-champion-i', 'Find Champion I', 'easy')],
    [L('max-area-of-island', 'Max Area of Island', 'medium'), L('keys-and-rooms', 'Keys and Rooms', 'medium'), L('number-of-provinces', 'Number of Provinces', 'medium'), L('number-of-operations-to-make-network-connected', 'Number of Operations to Make Network Connected', 'medium')],
  ],
```

Отличие от дизайна: «своё: BFS-расстояния в сетке» с L1 убрано (своё — только на L0), вместо него Find Champion I. Запас: L2 `all-paths-from-source-to-target`, `find-eventual-safe-states`. Заметки: графы в кейсах — списки рёбер или сетки, никаких `GraphNode`.

### W9. backtracking (10)

```javascript
  backtracking: [
    [O('binary-strings', 'All Binary Strings'), O('take-or-skip', 'Take or Skip'), O('dice-sums', 'Dice Sums')],
    [L('sum-of-all-subset-xor-totals', 'Sum of All Subset XOR Totals', 'easy'), L('binary-tree-paths', 'Binary Tree Paths', 'easy'), L('binary-watch', 'Binary Watch', 'easy')],
    [L('combinations', 'Combinations', 'medium'), L('subsets-ii', 'Subsets II', 'medium'), L('letter-case-permutation', 'Letter Case Permutation', 'medium'), L('combination-sum-iii', 'Combination Sum III', 'medium')],
  ],
```

Отличие от дизайна: на LeetCode мало easy-бэктрекинга, поэтому L0 целиком из своих упражнений, а Subset XOR переехала на L1. L1 из трёх задач (Q4). Заметки: «Take or Skip» — все подмножества через дерево решений «брать / не брать»; «Dice Sums» — все последовательности k бросков с суммой target, с отсечением. Порядок ответов произвольный: `compare: 'unordered-deep'`.

### W9. trie (9)

```javascript
  trie: [
    [O('trie-insert-search', 'Trie Insert and Search'), O('prefix-count', 'Count by Prefix'), L('longest-common-prefix', 'Longest Common Prefix', 'easy')],
    [L('counting-words-with-a-given-prefix', 'Counting Words With a Given Prefix', 'easy'), L('check-if-a-word-occurs-as-a-prefix-of-any-word-in-a-sentence', 'Check If a Word Occurs As a Prefix of Any Word in a Sentence', 'easy'), L('count-prefix-and-suffix-pairs-i', 'Count Prefix and Suffix Pairs I', 'easy')],
    [L('design-add-and-search-words-data-structure', 'Design Add and Search Words Data Structure', 'medium'), L('replace-words', 'Replace Words', 'medium'), L('search-suggestions-system', 'Search Suggestions System', 'medium')],
  ],
```

Отличие от дизайна: Longest Common Prefix переехала на L0, на L1 добавлена Count Prefix and Suffix Pairs I. Запас: L2 `map-sum-pairs`, `longest-word-in-dictionary`. Заметки: trie на вложенных объектах (`{ children: {}, end: false }`), как в конспекте; Design Add and Search Words — класс.

### W10. dp (11)

```javascript
  dp: [
    [O('memo-to-table', 'Recursion to Table'), L('min-cost-climbing-stairs', 'Min Cost Climbing Stairs', 'easy'), L('get-maximum-in-generated-array', 'Get Maximum in Generated Array', 'easy')],
    [L('counting-bits', 'Counting Bits', 'easy'), L('pascals-triangle-ii', "Pascal's Triangle II", 'easy'), L('divisor-game', 'Divisor Game', 'easy'), L('maximum-repeating-substring', 'Maximum Repeating Substring', 'easy')],
    [L('house-robber-ii', 'House Robber II', 'medium'), L('decode-ways', 'Decode Ways', 'medium'), L('minimum-path-sum', 'Minimum Path Sum', 'medium'), L('longest-increasing-subsequence', 'Longest Increasing Subsequence', 'medium')],
  ],
```

Запас: L2 `unique-paths-ii`, `coin-change-ii`. Запаса для L1 нет: если задача отпадёт, L1 будет из трёх (Q4). Заметки: Climbing Stairs, Fibonacci и Tribonacci уже в лесенке recursion — не повторять (проверка slug поймает). Maximum Repeating Substring: в разборе показать DP-решение, а не только перебор строк, иначе заменить на запас.

---

## Task 9: Закрытие задачи

**Files:**
- Modify: `specs/MANIFEST.md` (строка TASK-004: «Реализовано»)
- Modify: `tasks/TASK-004/brainstorming-design.md` (таблица matrix: «Grid Basics» вместо «создать и транспонировать»; поправки подбора graph, backtracking, trie)

**Step 1:** Run `npm run check` — всё зелёное.

**Step 2:** Сверить итог `build:roadmap`: 17 паттернов с лесенкой, план по-прежнему `62 problems`.

**Step 3:** Коммит:

```bash
git add specs/MANIFEST.md tasks/TASK-004/brainstorming-design.md
git commit -m "docs: TASK-004 done, ladders for every pattern W0-W10

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Риски

| Риск | Что делаем |
|---|---|
| Пакет matrix не готов к 14.12 | Ничего не ломается: ступени покажутся в прошедших днях W0. Доделать как можно раньше. |
| Задача из подбора — premium или другой сложности | Взять из «Запаса» того же уровня. |
| `build-roadmap` нашёл дубль с планом, пулом или разминкой | Взять из «Запаса», проверку не ослаблять. |
| Конспект или карточки плана недели отстают | Ступени недели ждут (Q2). |
| День с больше чем 8 ступенями | Тест из Task 3 упадёт. Сократить лесенку на одну ступень L1, правило дня не менять. |
