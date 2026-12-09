---
id: intervals-l0-1
title: Common Time
source: { site: Original, title: "Do Two Intervals Overlap", url: null, difficulty: easy }
pattern: intervals
level: 0
order: 1
optional: true
timer_minutes: 10
function: commonTime
signature: "commonTime(a: [number, number], b: [number, number]): [number, number] | null"
verified: true
---

## Statement

Two colleagues each have one free slot: `a = [start, end]` and `b = [start, end]`, both ends inclusive (minutes of the day).

Return the slot when both are free, as `[start, end]`, or `null` if the slots do not share a single minute. Slots that only touch, like `[1, 4]` and `[4, 9]`, share minute 4.

## Examples

**Example 1**

```
Input:  a = [60, 120], b = [90, 180]
Output: [90, 120]
```

**Example 2**

```
Input:  a = [1, 4], b = [4, 9]
Output: [4, 4]
```

**Example 3**

```
Input:  a = [10, 20], b = [30, 40]
Output: null
```

## Constraints

- `0 <= start <= end <= 1440` for both slots

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как выглядит общий отрезок двух отрезков, если он есть? Чем определяются его начало и конец?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Пересечение — от большего из начал до меньшего из концов.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Посчитай `start = max(a[0], b[0])` и `end = min(a[1], b[1])`; если `start <= end` — это ответ, иначе `null`.

</details>

## Solution

### Идея

Общая минута должна быть не раньше обоих начал и не позже обоих концов. Поэтому пересечение — `[max(начал), min(концов)]`, и оно пусто ровно тогда, когда это начало больше конца. Та же формула даёт проверку «пересекаются ли»: `a[0] <= b[1] && b[0] <= a[1]` (шаблон 1 конспекта «Интервалы»).

```js
export function commonTime(a, b) {
  const start = Math.max(a[0], b[0]);
  const end = Math.min(a[1], b[1]);
  return start <= end ? [start, end] : null;
}
```

## Why it works

Минута x свободна у обоих, когда `a[0] <= x <= a[1]` и `b[0] <= x <= b[1]`, то есть `max(a[0], b[0]) <= x <= min(a[1], b[1])`. Такие x есть, только если левая граница не больше правой.

## Complexity

- Время: O(1).
- Память: O(1).

## Common mistakes

- Перебирать четыре случая взаимного расположения вручную: легко пропустить вложенный отрезок.
- `start < end` вместо `<=`: касающиеся слоты `[1, 4]` и `[4, 9]` потеряют общую минуту 4.
- Проверять только `a[0] <= b[1]`: если b целиком левее a, условие истинно, а пересечения нет.
