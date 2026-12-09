---
id: matrix-l2-1
title: Turn the Photo
source: { site: LeetCode, title: "Rotate Image", url: https://leetcode.com/problems/rotate-image/, difficulty: medium }
pattern: matrix
level: 2
order: 1
optional: true
timer_minutes: 35
function: rotateInPlace
signature: "rotateInPlace(matrix: number[][]): void"
verified: true
---

## Statement

A photo editor stores a square photo as an `n × n` grid `matrix`. Rotate the photo by 90 degrees clockwise **in place**: change `matrix` itself, return nothing, and do not allocate another `n × n` grid.

## Examples

**Example 1**

```
Input:  matrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
Output: matrix = [[7, 4, 1], [8, 5, 2], [9, 6, 3]]  (after the call)
```

**Example 2**

```
Input:  matrix = [[5, 1, 9, 11], [2, 4, 8, 10], [13, 3, 6, 7], [15, 14, 12, 16]]
Output: matrix = [[15, 13, 2, 5], [14, 3, 4, 1], [12, 6, 8, 9], [16, 7, 10, 11]]  (after the call)
```

## Constraints

- `1 <= n <= 20`
- `matrix.length == matrix[i].length == n`
- `-1000 <= matrix[i][j] <= 1000`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Куда переезжает первая строка при повороте по часовой стрелке? А первый столбец?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Поворот раскладывается на две простые операции над матрицей, каждая из которых делается на месте.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Сначала транспонируй (обменивай `matrix[r][c]` и `matrix[c][r]` только для `c > r`), затем разверни каждую строку.

</details>

## Solution

### Идея

При повороте по часовой стрелке клетка `(r, c)` переезжает в `(c, n − 1 − r)`. Это две операции подряд:

1. Транспонирование: `(r, c) → (c, r)`. На месте это обмен пар над и под диагональю.
2. Разворот каждой строки: `(c, r) → (c, n − 1 − r)`. На месте это два указателя.

Обе операции работают на месте, поэтому дополнительная матрица не нужна. Транспонирование и обход по слоям разобраны в TIH Matrix из теории W0. Второй способ — поворачивать по слоям, переставляя по четыре клетки за раз; он короче по числу записей, но в нём легко ошибиться в индексах.

```js
export function rotateInPlace(matrix) {
  const n = matrix.length;
  for (let r = 0; r < n; r++) {
    for (let c = r + 1; c < n; c++) {
      [matrix[r][c], matrix[c][r]] = [matrix[c][r], matrix[r][c]];
    }
  }
  for (const row of matrix) row.reverse();
}
```

На LeetCode функция называется `rotate` — переименуй перед отправкой.

## Why it works

Транспонирование отправляет `(r, c)` в `(c, r)`, разворот строки — `(c, r)` в `(c, n − 1 − r)`. Композиция даёт ровно формулу поворота по часовой стрелке. Обмен только при `c > r` гарантирует, что каждая пара меняется один раз.

## Complexity

- Время: O(n²).
- Память: O(1) — всё на месте.

## Common mistakes

- Обменивать при всех `c`, а не только при `c > r`: каждая пара поменяется дважды, и матрица останется прежней.
- Развернуть столбцы вместо строк — получится поворот против часовой стрелки.
- Собрать новую матрицу и присвоить `matrix = rotated`: вызывающий код увидит старую матрицу.
