---
id: prefix-sum-l1-4
title: Left-Right Gap
source: { site: LeetCode, title: "Left and Right Sum Differences", url: https://leetcode.com/problems/left-and-right-sum-differences/, difficulty: easy }
pattern: prefix-sum
level: 1
order: 4
optional: true
timer_minutes: 20
function: leftRightGaps
signature: "leftRightGaps(nums: number[]): number[]"
verified: true
---

## Statement

For every position `i`, let `left` be the sum of elements strictly before `i` and `right` the sum of elements strictly after `i` (an empty side sums to `0`). Return the array of `|left − right|` for every position.

## Examples

**Example 1**

```
Input:  nums = [2, 5, 1]
Output: [6, 1, 7]
```

**Example 2**

```
Input:  nums = [7]
Output: [0]
```

## Constraints

- `1 <= nums.length <= 10^5`
- `1 <= nums[i] <= 10^5`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как получить сумму справа, зная общую сумму и сумму слева?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Общая сумма плюс бегущая сумма слева — как в Balance Point.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

На позиции i: right = total − left − nums[i]; запиши `Math.abs(left − right)`, затем прибавь nums[i] к left.

</details>

## Solution

### Идея

Тот же приём, что в Balance Point (prefix-sum-l1-1): сумма справа выражается через общую сумму и сумму слева, поэтому хватает двух проходов и O(1) дополнительной памяти.

```js
export function leftRightGaps(nums) {
  let total = 0;
  for (const x of nums) total += x;
  const out = [];
  let left = 0;
  for (const x of nums) {
    const right = total - left - x;
    out.push(Math.abs(left - right));
    left += x;
  }
  return out;
}
```

На LeetCode функция называется `leftRightDifference` — переименуй перед отправкой.

## Why it works

На каждой позиции `left` — сумма строго левее, `right` — строго правее, и разность берётся по модулю, как требует условие.

## Complexity

- Время: O(n).
- Память: O(n) на ответ.

## Common mistakes

- Включить текущий элемент в одну из сумм.
- Забыть модуль.
