---
id: matrix-l1-1
title: Pivot the Table
source: { site: LeetCode, title: "Transpose Matrix", url: https://leetcode.com/problems/transpose-matrix/, difficulty: easy }
pattern: matrix
level: 1
order: 1
optional: true
timer_minutes: 20
function: transpose
signature: "transpose(matrix: number[][]): number[][]"
verified: true
---

## Statement

A report is stored as a table `matrix` with `m` rows and `n` columns. Your manager wants it pivoted: rows become columns and columns become rows.

Return the transposed table of size `n × m`: the value at row `r`, column `c` moves to row `c`, column `r`.

## Examples

**Example 1**

```
Input:  matrix = [[1, 2, 3], [4, 5, 6]]
Output: [[1, 4], [2, 5], [3, 6]]
```

**Example 2**

```
Input:  matrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
Output: [[1, 4, 7], [2, 5, 8], [3, 6, 9]]
```

## Constraints

- `1 <= m, n <= 1000`
- `1 <= m * n <= 10^5`
- `-10^9 <= matrix[i][j] <= 10^9`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какого размера ответ, если таблица не квадратная?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Новая матрица n × m и два вложенных цикла.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Создай `n` строк длины `m` через `Array.from` и запиши `out[c][r] = matrix[r][c]` для каждой клетки.

</details>

## Solution

### Идея

Транспонирование меняет местами индексы: клетка `(r, c)` переезжает в `(c, r)`. У неквадратной матрицы меняется и форма: m × n превращается в n × m, поэтому на месте не получится — нужна новая матрица. Строки создаём фабрикой в `Array.from`, чтобы они не делили один массив (см. TIH Matrix из теории W0).

```js
export function transpose(matrix) {
  const m = matrix.length;
  const n = matrix[0].length;
  const out = Array.from({ length: n }, () => new Array(m));
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) out[c][r] = matrix[r][c];
  }
  return out;
}
```

## Why it works

Каждая клетка исходной матрицы записывается ровно в одну клетку ответа, и это отображение взаимно однозначно: размеры n × m совпадают с числом исходных клеток.

## Complexity

- Время: O(m·n).
- Память: O(m·n) на ответ.

## Common mistakes

- Создать ответ размера m × n вместо n × m — для неквадратной матрицы выход за границы.
- Транспонировать на месте обменом `matrix[r][c]` и `matrix[c][r]`: работает только для квадратной матрицы.
- Обменивать по всем парам (r, c), а не только над диагональю: каждая пара поменяется дважды.
