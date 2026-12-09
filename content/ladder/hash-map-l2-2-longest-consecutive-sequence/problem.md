---
id: hash-map-l2-2
title: Longest Login Streak
source: { site: LeetCode, title: "Longest Consecutive Sequence", url: https://leetcode.com/problems/longest-consecutive-sequence/, difficulty: medium }
pattern: hash-map
level: 2
order: 2
optional: true
timer_minutes: 35
function: longestStreak
signature: "longestStreak(days: number[]): number"
verified: true
---

## Statement

A learning app logs the day numbers on which a user opened it; the log is unsorted and may contain the same day several times.

Return the length of the longest streak: the longest run of consecutive integers that all appear in `days`. Aim for O(n) time.

## Examples

**Example 1**

```
Input:  days = [10, 4, 12, 11, 5, 13]
Output: 4
```

The streak is 10, 11, 12, 13.

**Example 2**

```
Input:  days = [7, 7, 8]
Output: 2
```

**Example 3**

```
Input:  days = []
Output: 0
```

## Constraints

- `0 <= days.length <= 10^5`
- `-10^9 <= days[i] <= 10^9`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

С сортировкой задача решается за O(n log n). Как без сортировки узнать, где серия начинается?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

`Set` всех дней. Начало серии — такое x, для которого x − 1 в `Set` нет.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого начала шагай x + 1, x + 2, … пока числа есть в `Set`, и обновляй максимум.

</details>

## Solution

### Идея

С сортировкой: отсортировать с компаратором и пройти, считая длину текущей серии, — O(n log n).

За O(n): кладём все дни в `Set`. Серию имеет смысл проходить только от её начала — числа x, у которого нет x − 1. Тогда каждая серия проходится ровно один раз. Если начинать с каждого числа, одна длинная серия даст O(n²).

```js
export function longestStreak(days) {
  const set = new Set(days);
  let best = 0;
  for (const x of set) {
    if (set.has(x - 1)) continue; // x is not the start of a streak
    let length = 1;
    while (set.has(x + length)) length++;
    if (length > best) best = length;
  }
  return best;
}
```

На LeetCode функция называется `longestConsecutive` — переименуй перед отправкой.

## Why it works

Каждая серия начинается ровно с одного числа, у которого нет предшественника, и от него `while` проходит всю серию. Все остальные числа пропускаются, поэтому каждое число участвует в шагах `while` не больше одного раза — всего O(n).

## Complexity

- Время: O(n).
- Память: O(n) на множество.

## Common mistakes

- Начинать проход с каждого числа, без проверки x − 1: на одной длинной серии это O(n²) (тест `perf-shuffled-1e5`).
- Перебирать `days`, а не `set`: повторы начала серии проходят её заново.
- `sort()` без компаратора: отрицательные и многозначные числа отсортируются как строки.
