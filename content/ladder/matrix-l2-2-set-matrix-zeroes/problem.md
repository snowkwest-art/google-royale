---
id: matrix-l2-2
title: Blackout Crosses
source: { site: LeetCode, title: "Set Matrix Zeroes", url: https://leetcode.com/problems/set-matrix-zeroes/, difficulty: medium }
pattern: matrix
level: 2
order: 2
optional: true
timer_minutes: 35
function: zeroCrosses
signature: "zeroCrosses(matrix: number[][]): void"
verified: true
---

## Statement

A city grid `matrix` stores the power level of each block. A `0` means a broken substation: the whole row and the whole column of that block lose power.

Set to `0` every cell whose row or column contained a `0` in the original grid. Change `matrix` in place and return nothing.

## Examples

**Example 1**

```
Input:  matrix = [[1, 1, 1], [1, 0, 1], [1, 1, 1]]
Output: matrix = [[1, 0, 1], [0, 0, 0], [1, 0, 1]]  (after the call)
```

**Example 2**

```
Input:  matrix = [[0, 1, 2, 0], [3, 4, 5, 2], [1, 3, 1, 5]]
Output: matrix = [[0, 0, 0, 0], [0, 4, 5, 0], [0, 3, 1, 0]]  (after the call)
```

## Constraints

- `1 <= m, n <= 200`
- `-2^31 <= matrix[i][j] <= 2^31 - 1`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Что пойдёт не так, если обнулять строку и столбец сразу, как только встретил ноль?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два прохода: сначала запомнить, какие строки и столбцы нужно обнулить, потом обнулить.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Отметь строки и столбцы с нулями в двух массивах флагов, затем вторым обходом обнули клетку, если флаг стоит у её строки или столбца.

</details>

## Solution

### Идея

Если обнулять сразу, новые нули выглядят как исходные, и на следующих клетках крест «расползается» по всей матрице. Поэтому разделяем «найти» и «изменить»:

1. Первый проход отмечает строки и столбцы, где есть ноль (`zeroRow[r]`, `zeroCol[c]`).
2. Второй проход обнуляет клетку, если отмечена её строка или столбец.

Память O(m + n). На собеседовании часто спрашивают продолжение с памятью O(1): флаги хранят в самой матрице — в первой строке и первом столбце, а отдельной переменной запоминают, был ли ноль в первом столбце. Тогда важно обнулять первую строку и столбец последними.

```js
export function zeroCrosses(matrix) {
  const m = matrix.length;
  const n = matrix[0].length;
  const zeroRow = new Array(m).fill(false);
  const zeroCol = new Array(n).fill(false);
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c] === 0) {
        zeroRow[r] = true;
        zeroCol[c] = true;
      }
    }
  }
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (zeroRow[r] || zeroCol[c]) matrix[r][c] = 0;
    }
  }
}
```

На LeetCode функция называется `setZeroes` — переименуй перед отправкой.

## Why it works

Флаги собираются по исходной матрице до любых изменений, поэтому отмечены ровно строки и столбцы с исходными нулями. Второй проход обнуляет ровно клетки этих строк и столбцов.

## Complexity

- Время: O(m·n) — два прохода.
- Память: O(m + n) на флаги; O(1) в продолжении с флагами в первой строке и столбце.

## Common mistakes

- Обнулять в том же проходе, где ищешь нули: новые нули запустят новые кресты.
- В версии O(1) обнулить первую строку раньше остальных клеток — флаги столбцов потеряются.
- В версии O(1) хранить флаг первой строки и первого столбца в одной клетке `[0][0]`: они перепутаются.
