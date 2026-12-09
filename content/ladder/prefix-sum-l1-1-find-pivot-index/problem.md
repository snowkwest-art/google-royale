---
id: prefix-sum-l1-1
title: Balance Point
source: { site: LeetCode, title: "Find Pivot Index", url: https://leetcode.com/problems/find-pivot-index/, difficulty: easy }
pattern: prefix-sum
level: 1
order: 1
optional: true
timer_minutes: 20
function: balancePoint
signature: "balancePoint(weights: number[]): number"
verified: true
---

## Statement

Weights hang on a bar at positions `0..n−1`. A position is a balance point if the total weight strictly to its left equals the total weight strictly to its right (an empty side weighs `0`).

Return the leftmost balance point, or `-1` if there is none. Weights can be negative.

## Examples

**Example 1**

```
Input:  weights = [3, 5, 1, 2]
Output: 1
```

**Example 2**

```
Input:  weights = [1, 2, 4]
Output: -1
```

## Constraints

- `1 <= weights.length <= 10^4`
- `-1000 <= weights[i] <= 1000`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если известна общая сумма и сумма слева от позиции, как найти сумму справа?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Общая сумма плюс бегущая сумма слева.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждой позиции i: справа = total − left − weights[i]; если left равно правой сумме — ответ i; иначе прибавь weights[i] к left.

</details>

## Solution

### Идея

Не нужно считать сумму справа отдельно: она равна общей сумме минус сумма слева минус сам элемент. Один проход для общей суммы и второй — с бегущей суммой слева.

```js
export function balancePoint(weights) {
  let total = 0;
  for (const w of weights) total += w;
  let left = 0;
  for (let i = 0; i < weights.length; i++) {
    if (left === total - left - weights[i]) return i;
    left += weights[i];
  }
  return -1;
}
```

На LeetCode функция называется `pivotIndex` — переименуй перед отправкой.

## Why it works

Во втором проходе `left` — сумма элементов строго левее i, а `total − left − weights[i]` — строго правее. Проверка идёт слева направо, поэтому первая найденная позиция — самая левая.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Включать сам элемент в сумму слева или справа.
- Прибавлять `weights[i]` к `left` до проверки.
- Считать суммы слева и справа циклом для каждой позиции — O(n²).
