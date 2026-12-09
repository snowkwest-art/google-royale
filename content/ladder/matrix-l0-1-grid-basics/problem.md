---
id: matrix-l0-1
title: Grid Basics
source: { site: Original, title: "Grid Basics", url: null, difficulty: easy }
pattern: matrix
level: 0
order: 1
optional: true
timer_minutes: 10
function: rowColSums
signature: "rowColSums(m: number, n: number, cells: [number, number, number][]): [number[], number[]]"
verified: true
---

## Statement

A warehouse floor is a grid of `m` rows and `n` columns, all cells empty (`0`) at first. `cells` lists deliveries: `[r, c, v]` adds `v` boxes to cell `(r, c)`; a cell can receive several deliveries.

Build the grid, apply the deliveries and return `[rowSums, colSums]`: the number of boxes in each row and in each column.

## Examples

**Example 1**

```
Input:  m = 2, n = 3, cells = [[0, 0, 5], [1, 2, 4], [0, 2, 1]]
Output: [[6, 4], [5, 0, 5]]
```

**Example 2**

```
Input:  m = 1, n = 1, cells = [[0, 0, 2], [0, 0, 3]]
Output: [[5], [5]]
```

## Constraints

- `1 <= m, n <= 200`
- `0 <= cells.length <= 10^4`
- `0 <= r < m`, `0 <= c < n`, `1 <= v <= 100`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сначала нужна матрица m×n из нулей. Что должно быть правдой про её строки?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Двумерный массив, где каждая строка — отдельный массив, и два вложенных цикла для сумм.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Создай строки через `Array.from({ length: m }, () => new Array(n).fill(0))`, примени поставки, затем один обход: каждую клетку прибавь и к сумме строки, и к сумме столбца.

</details>

## Solution

### Идея

Матрица в JS — массив строк, и каждая строка обязана быть **своим** массивом. `new Array(m).fill(new Array(n).fill(0))` кладёт в каждую позицию одну и ту же строку: запись в одну клетку меняет весь столбец. Поэтому строки создаём фабрикой в `Array.from`. Дальше один обход: клетка `(r, c)` добавляется к `rowSums[r]` и к `colSums[c]` (см. TIH Matrix из теории W0).

```js
export function rowColSums(m, n, cells) {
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
}
```

## Why it works

Каждая клетка посещается один раз и попадает ровно в одну строку и один столбец, поэтому каждая сумма собирает именно свои клетки.

## Complexity

- Время: O(m·n + k), k — число поставок.
- Память: O(m·n) на матрицу.

## Common mistakes

- `new Array(m).fill(new Array(n).fill(0))` — все строки один и тот же массив: поставка в одну клетку появляется во всех строках.
- Перепутать `grid[r][c]` и `grid[c][r]`: на квадратной матрице незаметно, при m ≠ n — выход за границы.
- Перезаписать клетку (`=`) вместо добавления (`+=`), когда поставок в клетку несколько.
