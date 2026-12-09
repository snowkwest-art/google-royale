---
id: matrix-l1-3
title: Repack the Shelves
source: { site: LeetCode, title: "Reshape the Matrix", url: https://leetcode.com/problems/reshape-the-matrix/, difficulty: easy }
pattern: matrix
level: 1
order: 3
optional: true
timer_minutes: 20
function: reshape
signature: "reshape(mat: number[][], r: number, c: number): number[][]"
verified: true
---

## Statement

A store keeps products on shelves: `mat` has `m` shelves with `n` products each. The new rack has `r` shelves with `c` places each. Repack the products in reading order (left to right, top to bottom) into the new shape and return it.

If the products do not fill the new rack exactly (`m * n !== r * c`), the repack is impossible: return `mat` unchanged.

## Examples

**Example 1**

```
Input:  mat = [[1, 2], [3, 4]], r = 1, c = 4
Output: [[1, 2, 3, 4]]
```

**Example 2**

```
Input:  mat = [[1, 2], [3, 4]], r = 2, c = 4
Output: [[1, 2], [3, 4]]
```

## Constraints

- `1 <= m, n <= 100`
- `-1000 <= mat[i][j] <= 1000`
- `1 <= r, c <= 300`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если выписать все товары в одну строку, где окажется товар с номером k в новой форме?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Один сквозной счётчик k по клеткам в порядке чтения.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Товар номер k попадает в строку `Math.floor(k / c)` и столбец `k % c` новой матрицы.

</details>

## Solution

### Идея

В порядке чтения у каждой клетки есть сквозной номер. В матрице шириной n у клетки `(i, j)` номер `k = i·n + j`, а обратно: `i = ⌊k / n⌋`, `j = k mod n`. Значит, достаточно идти по исходной матрице, считать k и класть значение в клетку `(⌊k / c⌋, k mod c)` новой матрицы. Промежуточный плоский массив не нужен.

```js
export function reshape(mat, r, c) {
  const m = mat.length;
  const n = mat[0].length;
  if (m * n !== r * c) return mat;
  const out = Array.from({ length: r }, () => new Array(c));
  let k = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      out[Math.floor(k / c)][k % c] = mat[i][j];
      k++;
    }
  }
  return out;
}
```

На LeetCode функция называется `matrixReshape` — переименуй перед отправкой.

## Why it works

Обе матрицы нумеруют клетки в одном порядке чтения, а формулы `⌊k / c⌋` и `k mod c` взаимно однозначно переводят номер k в клетку r × c. Поэтому каждый товар попадает на своё место и порядок сохраняется.

## Complexity

- Время: O(m·n).
- Память: O(r·c) на ответ.

## Common mistakes

- Делить на n (ширину старой матрицы), а не на c (ширину новой).
- Забыть проверку `m * n !== r * c` и вернуть матрицу с `undefined` или потерянными товарами.
- Копировать матрицу, когда перепаковка невозможна: условие просит вернуть исходную `mat`. Копия пройдёт и здесь, и на LeetCode, но это лишняя работа и память.
