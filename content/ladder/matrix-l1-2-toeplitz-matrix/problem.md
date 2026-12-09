---
id: matrix-l1-2
title: Diagonal Stripes
source: { site: LeetCode, title: "Toeplitz Matrix", url: https://leetcode.com/problems/toeplitz-matrix/, difficulty: easy }
pattern: matrix
level: 1
order: 2
optional: true
timer_minutes: 20
function: isToeplitz
signature: "isToeplitz(matrix: number[][]): boolean"
verified: true
---

## Statement

A fabric pattern is a grid `matrix` of colour codes. The pattern has proper diagonal stripes if every diagonal running from top-left to bottom-right holds one colour only.

Return `true` if the pattern has proper diagonal stripes, otherwise `false`.

## Examples

**Example 1**

```
Input:  matrix = [[1, 2, 3, 4], [5, 1, 2, 3], [9, 5, 1, 2]]
Output: true
```

**Example 2**

```
Input:  matrix = [[1, 2], [2, 2]]
Output: false
```

## Constraints

- `1 <= m, n <= 20`
- `0 <= matrix[i][j] <= 99`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как связаны индексы двух соседних клеток одной диагонали?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Достаточно сравнивать каждую клетку с её соседом сверху-слева.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для всех `r >= 1` и `c >= 1`: если `matrix[r][c] !== matrix[r - 1][c - 1]`, ответ `false`.

</details>

## Solution

### Идея

Сосед клетки `(r, c)` по диагонали вверх-влево — `(r − 1, c − 1)`. Если каждая клетка равна такому соседу, то по цепочке все клетки диагонали равны первой. Поэтому не нужно собирать диагонали отдельно: один обход матрицы со сравнением с соседом. Клетки первой строки и первого столбца — начала диагоналей, их сравнивать не с чем.

```js
export function isToeplitz(matrix) {
  for (let r = 1; r < matrix.length; r++) {
    for (let c = 1; c < matrix[0].length; c++) {
      if (matrix[r][c] !== matrix[r - 1][c - 1]) return false;
    }
  }
  return true;
}
```

На LeetCode функция называется `isToeplitzMatrix` — переименуй перед отправкой.

## Why it works

Равенство «клетка = сосед сверху-слева» для всех клеток вне первой строки и столбца по транзитивности означает, что каждая диагональ равна своей первой клетке. И наоборот: любое нарушение даёт две соседние клетки диагонали с разными цветами.

## Complexity

- Время: O(m·n).
- Память: O(1).

## Common mistakes

- Начать циклы с 0 и обратиться к `matrix[-1]` — это `undefined`, и чтение `[c - 1]` упадёт.
- Сравнивать с соседом сверху-справа: это диагонали другого направления.
- Собирать каждую диагональ в отдельный массив — верно, но лишняя память.
