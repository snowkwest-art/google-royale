---
id: sliding-window-l1-4
title: Alternating Streak
source: { site: LeetCode, title: "Longest Even Odd Subarray With Threshold", url: https://leetcode.com/problems/longest-even-odd-subarray-with-threshold/, difficulty: easy }
pattern: sliding-window
level: 1
order: 4
optional: true
timer_minutes: 20
function: alternatingStreak
signature: "alternatingStreak(nums: number[], threshold: number): number"
verified: true
---

## Statement

A sensor logs readings in `nums`. A streak is a subarray `nums[l..r]` where:

- `nums[l]` is even;
- neighbouring readings alternate parity: `nums[i] % 2 !== nums[i + 1] % 2` for `l <= i < r`;
- every reading is at most `threshold`.

Return the length of the longest streak, or `0` if there is none.

## Examples

**Example 1**

```
Input:  nums = [3, 2, 5, 4], threshold = 5
Output: 3
```

**Example 2**

```
Input:  nums = [1, 2], threshold = 2
Output: 1
```

**Example 3**

```
Input:  nums = [2, 3, 4, 5], threshold = 4
Output: 3
```

## Constraints

- `1 <= nums.length <= 100`
- `1 <= nums[i], threshold <= 100`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если серия сломалась на позиции i, может ли хорошая серия начинаться раньше i?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно переменной ширины, где левая граница прыгает сразу в точку поломки.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Иди по массиву: если текущее число больше порога — серии нет; если оно продолжает серию (чётность другая, чем у предыдущего) — растим, иначе серия начинается заново, только если число чётное.

</details>

## Solution

### Идея

Когда серия ломается — число больше порога или та же чётность, что у соседа, — никакая серия, проходящая через точку поломки, невозможна. Поэтому левая граница прыгает сразу туда, а не двигается по одному: это вырожденный случай окна переменной ширины, где состояние — одна длина текущей серии.

```js
export function alternatingStreak(nums, threshold) {
  let best = 0;
  let len = 0; // length of the streak ending at i
  for (let i = 0; i < nums.length; i++) {
    const x = nums[i];
    if (x > threshold) len = 0;
    else if (len > 0 && x % 2 !== nums[i - 1] % 2) len++;
    else len = x % 2 === 0 ? 1 : 0;
    best = Math.max(best, len);
  }
  return best;
}
```

На LeetCode функция называется `longestAlternatingSubarray` — переименуй перед отправкой.

## Why it works

`len` — длина самой длинной серии, которая заканчивается в i. Если `nums[i]` продолжает серию, заканчивающуюся в i − 1, она растёт на 1; иначе серия, заканчивающаяся в i, может состоять только из `nums[i]`, и только если оно чётное и не больше порога.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- После поломки чётности начинать новую серию с нечётного числа: серия обязана начинаться с чётного.
- Забыть проверку порога для первого элемента серии.
- Вернуть 1, когда нет ни одного чётного числа не выше порога: ответ 0.
