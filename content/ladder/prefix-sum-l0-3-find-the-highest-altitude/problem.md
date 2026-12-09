---
id: prefix-sum-l0-3
title: Highest Point of the Hike
source: { site: LeetCode, title: "Find the Highest Altitude", url: https://leetcode.com/problems/find-the-highest-altitude/, difficulty: easy }
pattern: prefix-sum
level: 0
order: 3
optional: true
timer_minutes: 10
function: highestPoint
signature: "highestPoint(gains: number[]): number"
verified: true
---

## Statement

A hiker starts at altitude `0`. `gains[i]` is the change of altitude on the i-th segment of the trail. Return the highest altitude reached during the hike, including the starting point.

## Examples

**Example 1**

```
Input:  gains = [3, -1, 4, -10]
Output: 6
```

**Example 2**

```
Input:  gains = [-2, -3]
Output: 0
```

## Constraints

- `1 <= gains.length <= 10^5`
- `-100 <= gains[i] <= 100`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какая высота после каждого отрезка?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Бегущая сумма и бегущий максимум.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Начни с `altitude = 0` и `best = 0`; на каждом отрезке прибавь изменение и обнови максимум.

</details>

## Solution

### Идея

Высота после каждого отрезка — префиксная сумма изменений. Ответ — максимум среди этих сумм и стартовой высоты 0. Стартовую точку легко забыть: если тропа только спускается, ответ 0.

```js
export function highestPoint(gains) {
  let altitude = 0;
  let best = 0;
  for (const g of gains) {
    altitude += g;
    if (altitude > best) best = altitude;
  }
  return best;
}
```

На LeetCode функция называется `largestAltitude` — переименуй перед отправкой.

## Why it works

`altitude` после каждого шага — точная высота, а `best` хранит максимум по всем пройденным точкам, начиная со старта.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Начать `best` с `-Infinity` или с первой высоты после отрезка: забыта стартовая точка 0.
- Искать максимум среди изменений, а не среди высот.
