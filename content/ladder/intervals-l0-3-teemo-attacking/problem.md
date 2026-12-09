---
id: intervals-l0-3
title: Poison Clock
source: { site: LeetCode, title: "Teemo Attacking", url: https://leetcode.com/problems/teemo-attacking/, difficulty: easy }
pattern: intervals
level: 0
order: 3
optional: true
timer_minutes: 10
function: poisonClock
signature: "poisonClock(hits: number[], duration: number): number"
verified: true
---

## Statement

In a game, every hit poisons the target for `duration` seconds: a hit at second `t` keeps it poisoned during `[t, t + duration - 1]`. A new hit while the target is still poisoned restarts the timer instead of adding to it.

`hits` lists the hit times in non-decreasing order. Return the total number of seconds the target is poisoned.

## Examples

**Example 1**

```
Input:  hits = [1, 4], duration = 2
Output: 4
```

**Example 2**

```
Input:  hits = [1, 2], duration = 2
Output: 3
```

## Constraints

- `1 <= hits.length <= 10^4`
- `0 <= hits[i] <= 10^7`
- `0 <= duration <= 10^7`
- `hits` is sorted in non-decreasing order.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Каждый удар даёт отрезок отравления. Как посчитать длину их объединения, если отрезки уже отсортированы?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Отсортированные интервалы одинаковой длины: вклад каждого удара зависит только от времени до следующего удара.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого удара, кроме последнего, прибавь `min(duration, hits[i + 1] - hits[i])`; для последнего — `duration`.

</details>

## Solution

### Идея

Удар в момент t даёт отрезок `[t, t + duration − 1]`. Отрезки уже отсортированы по началу и одной длины, так что каждый пересекается только со следующим, и его новый вклад в объединение — до начала следующего удара, но не больше `duration`. Это слияние из шаблона 2 конспекта «Интервалы», где считаем длину, а не сами отрезки.

```js
export function poisonClock(hits, duration) {
  let total = 0;
  for (let i = 0; i < hits.length; i++) {
    const next = i + 1 < hits.length ? hits[i + 1] - hits[i] : Infinity;
    total += Math.min(duration, next);
  }
  return total;
}
```

На LeetCode функция называется `findPoisonedDuration` — переименуй перед отправкой.

## Why it works

Секунды объединения разбиваются по ударам: секунда принадлежит последнему удару не позже неё. Удару i принадлежат секунды от `hits[i]` до начала следующего удара или до конца его действия — что раньше, то есть ровно `min(duration, hits[i + 1] - hits[i])`.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Сумма `duration` по всем ударам без учёта перекрытий.
- Забыть последний удар: он всегда даёт полные `duration` секунд.
- Два удара в одну секунду: разность 0, вклад первого 0 — так и должно быть.
