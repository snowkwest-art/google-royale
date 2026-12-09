---
id: matrix-l2-3
title: Spiral Seating
source: { site: LeetCode, title: "Spiral Matrix II", url: https://leetcode.com/problems/spiral-matrix-ii/, difficulty: medium }
pattern: matrix
level: 2
order: 3
optional: true
timer_minutes: 35
function: spiralFill
signature: "spiralFill(n: number): number[][]"
verified: true
---

## Statement

A square hall has `n × n` seats. Guests get numbers `1` to `n²` and are seated in a clockwise spiral: along the top row from the left, down the right column, back along the bottom row, up the left column, then the same again one ring inside, until every seat is taken.

Return the seating plan as an `n × n` grid of guest numbers.

## Examples

**Example 1**

```
Input:  n = 3
Output: [[1, 2, 3], [8, 9, 4], [7, 6, 5]]
```

**Example 2**

```
Input:  n = 1
Output: [[1]]
```

## Constraints

- `1 <= n <= 20`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Спираль — это кольца. Чем одно кольцо отличается от следующего внутреннего?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Четыре границы: верхняя и нижняя строки, левый и правый столбцы ещё не заполненной части.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Заполни верхнюю строку и сдвинь `top` вниз, правый столбец — сдвинь `right` влево, нижнюю строку — сдвинь `bottom` вверх, левый столбец — сдвинь `left` вправо; повторяй, пока `top <= bottom` и `left <= right`.

</details>

## Solution

### Идея

Держим границы незаполненного прямоугольника: `top`, `bottom`, `left`, `right`. Каждая сторона кольца заполняется одним циклом, после чего её граница сдвигается внутрь. Так не нужно проверять, занята ли клетка: всё, что за границами, уже заполнено.

Перед нижней строкой и левым столбцом снова проверяем `top <= bottom` и `left <= right`. В квадрате эти проверки не срабатывают: когда кольца кончаются, циклы последних сторон просто не выполняются. Но в прямоугольнике m × n после верхней строки и правого столбца может остаться пустой диапазон, и без проверок нижняя строка или левый столбец пройдутся второй раз в обратную сторону.

Spiral Matrix в W13 — тот же обход по границам, только клетки читаются, а не записываются, и матрица там прямоугольная. Поэтому проверки держим и здесь: тогда код переносится на неё без изменений.

```js
export function spiralFill(n) {
  const out = Array.from({ length: n }, () => new Array(n).fill(0));
  let top = 0;
  let bottom = n - 1;
  let left = 0;
  let right = n - 1;
  let next = 1;
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) out[top][c] = next++;
    top++;
    for (let r = top; r <= bottom; r++) out[r][right] = next++;
    right--;
    if (top <= bottom) {
      for (let c = right; c >= left; c--) out[bottom][c] = next++;
      bottom--;
    }
    if (left <= right) {
      for (let r = bottom; r >= top; r--) out[r][left] = next++;
      left++;
    }
  }
  return out;
}
```

На LeetCode функция называется `generateMatrix` — переименуй перед отправкой.

## Why it works

Инвариант: всё вне прямоугольника `[top..bottom] × [left..right]` уже заполнено по спирали, а внутри пусто. Каждый цикл заполняет одну сторону прямоугольника и сдвигает её границу, сохраняя инвариант; когда прямоугольник пуст, заполнены все n² клеток.

## Complexity

- Время: O(n²) — каждая клетка один раз.
- Память: O(1) кроме ответа.

## Common mistakes

- Убрать проверки `top <= bottom` и `left <= right`, потому что на квадрате всё работает: в Spiral Matrix (m × n, W13) последняя строка или столбец прочитается дважды.
- Сдвигать границу до цикла по стороне, а не после: углы пропускаются или заполняются дважды.
- Создать строки через `fill` одним массивом: все строки окажутся одной и той же.
