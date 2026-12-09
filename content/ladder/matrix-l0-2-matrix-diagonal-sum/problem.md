---
id: matrix-l0-2
title: Cross Stitch Total
source: { site: LeetCode, title: "Matrix Diagonal Sum", url: https://leetcode.com/problems/matrix-diagonal-sum/, difficulty: easy }
pattern: matrix
level: 0
order: 2
optional: true
timer_minutes: 10
function: diagonalSum
signature: "diagonalSum(mat: number[][]): number"
verified: true
---

## Statement

An embroidery pattern is a square grid `mat` of size `n × n`; each cell holds the number of stitches. The cross design uses both diagonals: the main one (top-left to bottom-right) and the other one (top-right to bottom-left).

Return the total number of stitches on the two diagonals. When `n` is odd, the centre cell belongs to both diagonals but is stitched only once.

## Examples

**Example 1**

```
Input:  mat = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
Output: 25
```

**Example 2**

```
Input:  mat = [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]]
Output: 8
```

## Constraints

- `1 <= n <= 100`
- `mat.length == mat[i].length == n`
- `1 <= mat[i][j] <= 100`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какие индексы у клеток главной диагонали, а какие — у побочной?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Один цикл по строкам: в строке i обе диагонали дают по одной клетке.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Прибавь `mat[i][i]` и `mat[i][n - 1 - i]`; если это одна и та же клетка (`i === n - 1 - i`), прибавь её один раз.

</details>

## Solution

### Идея

На главной диагонали номер строки равен номеру столбца: `(i, i)`. На побочной сумма индексов равна `n − 1`: `(i, n − 1 − i)`. Значит, в каждой строке ровно две диагональные клетки, и обходить всю матрицу не нужно. Они совпадают только в центре при нечётном n (см. TIH Matrix из теории W0).

```js
export function diagonalSum(mat) {
  const n = mat.length;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += mat[i][i];
    if (i !== n - 1 - i) sum += mat[i][n - 1 - i];
  }
  return sum;
}
```

## Why it works

Каждая строка содержит по одной клетке каждой диагонали, поэтому цикл по строкам перебирает все диагональные клетки. Проверка `i !== n - 1 - i` исключает повтор единственной общей клетки.

## Complexity

- Время: O(n) — по две клетки на строку.
- Память: O(1).

## Common mistakes

- Посчитать центр дважды при нечётном n.
- Обойти все n² клеток с проверкой «на диагонали ли» — верно, но в n раз медленнее.
- Вычесть центр «на всякий случай» и при чётном n: там общей клетки нет.
