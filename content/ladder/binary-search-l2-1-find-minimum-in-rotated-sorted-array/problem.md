---
id: binary-search-l2-1
title: Rotated Minimum
source: { site: LeetCode, title: "Find Minimum in Rotated Sorted Array", url: https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/, difficulty: medium }
pattern: binary-search
level: 2
order: 1
optional: true
timer_minutes: 35
function: rotatedMin
signature: "rotatedMin(readings: number[]): number"
verified: true
---

## Statement

A sorted array of distinct values was rotated: some prefix was moved to the end (possibly none). Return the minimum value in O(log n).

## Examples

**Example 1**

```
Input:  readings = [12, 15, 2, 5, 9]
Output: 2
```

**Example 2**

```
Input:  readings = [7, 11, 20]
Output: 7
```

## Constraints

- `1 <= readings.length <= 5000`
- `-5000 <= readings[i] <= 5000`
- All values are distinct.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

С каким элементом сравнить `readings[mid]`, чтобы понять, в какой части массива стоит минимум?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Сравнение с последним элементом отрезка `readings[hi]`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока `lo < hi`: если `readings[mid] > readings[hi]`, минимум правее (`lo = mid + 1`), иначе `mid` может быть минимумом (`hi = mid`). Ответ — `readings[lo]`.

</details>

## Solution

### Идея

Повёрнутый массив — две возрастающие части, вторая целиком меньше первой. Минимум — начало второй части. Элемент `x` во второй части, если `x <= readings[hi]`: это условие ложно на первой части и истинно на второй — снова граница, как в lower bound.

Почему сравниваем с правым концом, а не с левым: без поворота `readings[mid] > readings[lo]`, и левое сравнение не отличает «повёрнут» от «не повёрнут». Правое работает в обоих случаях.

```js
export function rotatedMin(readings) {
  let lo = 0;
  let hi = readings.length - 1;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (readings[mid] > readings[hi]) lo = mid + 1;
    else hi = mid;
  }
  return readings[lo];
}
```

На LeetCode функция называется `findMin` — переименуй перед отправкой.

## Why it works

Инвариант: минимум всегда в `[lo, hi]`. Если `readings[mid] > readings[hi]`, между ними есть «обрыв», и минимум правее `mid`. Иначе от `mid` до `hi` всё возрастает, и минимум — `mid` или левее.

## Complexity

- Время: O(log n).
- Память: O(1).

## Common mistakes

- Сравнивать с `readings[0]`: ломается на неповёрнутом массиве.
- `hi = mid - 1` при `readings[mid] <= readings[hi]`: можно выбросить сам минимум.
- `Math.min(...readings)` — O(n).
