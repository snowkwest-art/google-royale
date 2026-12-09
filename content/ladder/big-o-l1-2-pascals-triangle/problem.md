---
id: big-o-l1-2
title: Number Pyramid
source: { site: LeetCode, title: "Pascal's Triangle", url: https://leetcode.com/problems/pascals-triangle/, difficulty: easy }
pattern: big-o
level: 1
order: 2
optional: true
timer_minutes: 20
function: numberPyramid
signature: "numberPyramid(rows: number): number[][]"
verified: true
---

## Statement

A number pyramid starts with a single `1` on top. Every next row is one element longer: it starts and ends with `1`, and each inner element is the sum of the two elements directly above it.

Return the first `rows` rows of the pyramid, top row first.

## Examples

**Example 1**

```
Input:  rows = 4
Output: [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1]]
```

**Example 2**

```
Input:  rows = 2
Output: [[1], [1, 1]]
```

## Constraints

- `1 <= rows <= 34`
- All values fit in a 32-bit signed integer.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как строка с номером k получается из строки k − 1?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Двумерный массив: строки строятся по очереди, каждая — по предыдущей.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Новая строка длины k + 1: края равны 1, а `row[j] = prev[j − 1] + prev[j]` для внутренних j.

</details>

## Solution

### Идея

Строим строки сверху вниз. Каждая новая строка создаётся заново: края — единицы, внутренние элементы — суммы двух соседних элементов предыдущей строки.

```js
export function numberPyramid(rows) {
  const out = [[1]];
  for (let r = 1; r < rows; r++) {
    const prev = out[r - 1];
    const row = new Array(r + 1).fill(1);
    for (let j = 1; j < r; j++) row[j] = prev[j - 1] + prev[j];
    out.push(row);
  }
  return out;
}
```

На LeetCode функция называется `generate` — переименуй перед отправкой.

## Why it works

Строка r строится только из строки r − 1, которая к этому моменту уже готова. Края и внутренние элементы заполняются ровно по правилу из условия.

## Complexity

- Время: O(rows²) — столько чисел в ответе.
- Память: O(rows²) на ответ.

## Common mistakes

- Менять одну и ту же строку и класть её в ответ несколько раз: все строки окажутся ссылками на один массив.
- Ошибиться в границах внутреннего цикла и перезаписать крайнюю единицу.
- `new Array(rows).fill([])` — все строки ссылаются на один пустой массив (ловушка из теории W0).
