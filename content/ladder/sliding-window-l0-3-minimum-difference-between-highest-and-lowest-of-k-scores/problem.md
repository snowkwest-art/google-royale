---
id: sliding-window-l0-3
title: Fairest Team
source: { site: LeetCode, title: "Minimum Difference Between Highest and Lowest of K Scores", url: https://leetcode.com/problems/minimum-difference-between-highest-and-lowest-of-k-scores/, difficulty: easy }
pattern: sliding-window
level: 0
order: 3
optional: true
timer_minutes: 10
function: fairestTeam
signature: "fairestTeam(scores: number[], k: number): number"
verified: true
---

## Statement

A coach picks `k` players out of `scores` (one score per player) for a team that should be as even as possible. A team's spread is its highest score minus its lowest score.

Return the smallest possible spread of a team of `k` players.

## Examples

**Example 1**

```
Input:  scores = [90], k = 1
Output: 0
```

**Example 2**

```
Input:  scores = [9, 4, 1, 7], k = 2
Output: 2
```

## Constraints

- `1 <= k <= scores.length <= 1000`
- `0 <= scores[i] <= 10^5`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если бы игроки стояли по возрастанию очков, какие k игроков имело бы смысл брать вместе?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Сортировка, а затем окно фиксированной ширины k по отсортированному массиву.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Отсортируй по возрастанию и возьми минимум `scores[i + k - 1] - scores[i]` по всем i.

</details>

## Solution

### Идея

В отсортированном массиве у лучшей команды очки идут подряд: если между минимумом и максимумом команды есть не взятый игрок, его можно поменять на крайнего, и разброс не вырастет. Значит, достаточно перебрать окна ширины k в отсортированном массиве, а разброс окна — это разность его концов.

```js
export function fairestTeam(scores, k) {
  const sorted = [...scores].sort((a, b) => a - b);
  let best = Infinity;
  for (let i = 0; i + k - 1 < sorted.length; i++) {
    best = Math.min(best, sorted[i + k - 1] - sorted[i]);
  }
  return best;
}
```

На LeetCode функция называется `minimumDifference` — переименуй перед отправкой.

## Why it works

Для любой команды из k игроков отрезок отсортированного массива между её минимумом и максимумом содержит не меньше k игроков, поэтому окно ширины k внутри него имеет разброс не больше. Значит, минимум по окнам не хуже любой команды.

## Complexity

- Время: O(n log n) на сортировку.
- Память: O(n) на копию.

## Common mistakes

- `sort()` без компаратора сортирует числа как строки: `[100, 9]` останется в таком порядке.
- Окно `scores[i + k] - scores[i]`: это k + 1 игроков.
- Искать окно в неотсортированном массиве: игроки команды не обязаны стоять рядом во входе.
