---
id: w05-05
title: Widest Water Tank
source: { site: LeetCode, title: Container With Most Water, url: https://leetcode.com/problems/container-with-most-water/, difficulty: medium }
week: W5
date: "2027-02-04"
phase: 2
format: group
patterns: [two-pointers]
prerequisites: [big-o]
timer_minutes: 25
function: maxWater
signature: "maxWater(heights: number[]): number"
verified: true
---

## Statement

A row of vertical boards stands one metre apart along a ditch: `heights[i]` is the height of board `i`. You may keep any two boards and remove the rest; the ditch between them then fills with rainwater up to the height of the lower board.

Return the largest amount of water two boards can hold: for boards `i < j` it is `min(heights[i], heights[j]) * (j - i)`. The boards are thin, and water cannot be tilted.

## Examples

**Example 1**

```
Input:  heights = [1, 8, 6, 2, 5, 4, 8, 3, 7]
Output: 49
```

Boards 1 and 8: `min(8, 7) * (8 - 1) = 49`.

**Example 2**

```
Input:  heights = [1, 1]
Output: 1
```

## Constraints

- `2 <= heights.length <= 10^5`
- `0 <= heights[i] <= 10^4`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Начни с самой широкой пары — крайних досок. Если сдвинуть внутрь более высокую доску, может ли объём вырасти?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя навстречу с концов и жадный выбор, какой из них сдвигать.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Считай объём для пары `(left, right)`, обновляй максимум и сдвигай указатель на более низкой доске. При равных высотах можно сдвигать любой.

</details>

## Solution

### 1. Полный перебор

Перебрать все пары досок — O(n²), около 5·10⁹ пар при n = 10⁵.

```js
function maxWater(heights) {
  let best = 0;
  for (let i = 0; i < heights.length; i++) {
    for (let j = i + 1; j < heights.length; j++) {
      best = Math.max(best, Math.min(heights[i], heights[j]) * (j - i));
    }
  }
  return best;
}
```

### 2. Оптимизация

Объём ограничен более низкой доской. Пусть `heights[left] < heights[right]`. Любая пара `(left, k)` с `k < right` уже `(right - left)`, а высота воды в ней не больше `heights[left]`. Значит, все пары с левой доской `left` не лучше текущей, и `left` можно выбросить навсегда. Каждый шаг исключает одну доску, поэтому шагов n − 1.

Сортировка досок по высоте здесь не помогает: ширина зависит от исходных позиций.

### 3. Итоговое решение

```js
export function maxWater(heights) {
  let left = 0;
  let right = heights.length - 1;
  let best = 0;
  while (left < right) {
    best = Math.max(best, Math.min(heights[left], heights[right]) * (right - left));
    if (heights[left] < heights[right]) left++;
    else right--;
  }
  return best;
}
```

## Why it works

Инвариант: лучшая пара либо уже учтена в `best`, либо обе её доски лежат в `[left, right]`. Пусть `heights[left] <= heights[right]`. Для любого `k` в `(left, right)` пара `(left, k)` уже `(left, right)`, а её высота `min(heights[left], heights[k]) <= heights[left]`, то есть не больше высоты текущей пары. Поэтому ни одна пара с доской `left` не лучше уже посчитанной, и сдвиг `left` сохраняет инвариант. Симметрично для `right`. Когда указатели встречаются, все пары исключены.

## Complexity

- Время: O(n) — каждая доска исключается один раз.
- Память: O(1).

## Common mistakes

- Сдвигать более высокую доску: ширина уменьшается, а высота воды не растёт — так можно пропустить ответ (на `[1, 8, 6, 2, 5, 4, 8, 3, 7]` получится меньше 49).
- Считать объём как `(right - left + 1)`: расстояние между досками `j - i`, а не число досок.
- Путать с Trapping Rain Water (W14): там вода стоит над каждой доской и считается сумма, здесь — одна пара досок.
- Перебирать по высоте или сортировать: позиции важны для ширины.

## Follow-ups

<details>
<summary>Why is it safe to move either pointer when the heights are equal?</summary>

При `heights[left] === heights[right]` любая пара, которая оставляет одну из этих досок и берёт доску внутри, уже текущей и не выше её. Значит, обе доски уже не дадут лучшего ответа, и выбросить можно любую — вторая выбросится на следующем шаге или останется, но не помешает.

</details>

<details>
<summary>Now water is trapped above every board. How much in total?</summary>

Это Trapping Rain Water (W14). Над доской i вода стоит до `min(maxLeft[i], maxRight[i]) - heights[i]`. Два указателя тоже работают: двигаем сторону с меньшим максимумом, потому что именно он ограничивает воду. O(n) времени, O(1) памяти.

</details>

<details>
<summary>Boards are no longer one metre apart: you get their positions too.</summary>

Объём `min(h_i, h_j) * (x_j - x_i)`. Если позиции возрастают вместе с индексом, рассуждение не меняется: ширина всё так же уменьшается при сдвиге внутрь. Если не отсортированы — сначала отсортировать доски по позиции, O(n log n).

</details>

## Re-solve checklist

- **Идея:** указатели с концов; сдвигаем более низкую доску — она уже не даст лучшего ответа.
- **Главный краевой случай:** равные высоты, нулевые доски, n = 2.
- **Сложность:** O(n) по времени, O(1) по памяти.
