---
id: intervals-l2-3
title: Both Busy
source: { site: LeetCode, title: "Interval List Intersections", url: https://leetcode.com/problems/interval-list-intersections/, difficulty: medium }
pattern: intervals
level: 2
order: 3
optional: true
timer_minutes: 35
function: bothBusy
signature: "bothBusy(first: [number, number][], second: [number, number][]): [number, number][]"
verified: true
---

## Statement

Two people share their busy calendars: `first` and `second` are lists of blocks `[start, end]` with inclusive ends. Each list is sorted by start, and its blocks do not overlap.

Return the list of time blocks when **both** are busy, sorted by start.

## Examples

**Example 1**

```
Input:  first = [[0, 2], [5, 10], [13, 23], [24, 25]], second = [[1, 5], [8, 12], [15, 24], [25, 26]]
Output: [[1, 2], [5, 5], [8, 10], [15, 23], [24, 24], [25, 25]]
```

**Example 2**

```
Input:  first = [[1, 3], [5, 9]], second = []
Output: []
```

## Constraints

- `0 <= first.length, second.length <= 1000`
- `0 <= start <= end <= 10^9`
- Each list is sorted, and its blocks are pairwise disjoint.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Оба списка отсортированы. Нужно ли сравнивать каждый блок первого списка с каждым блоком второго?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя, по одному на каждый список, как при слиянии отсортированных массивов.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пересечение текущих блоков — `[max начал, min концов]`, если оно непусто. Затем сдвинь указатель того блока, который кончается раньше.

</details>

## Solution

### Идея

Указатели `i` и `j` стоят на текущих блоках двух списков. Их пересечение — `[max(начал), min(концов)]`, если начало не больше конца (шаблон 1 конспекта «Интервалы»). Блок, который кончается раньше, больше ни с чем пересечься не может: следующие блоки другого списка начинаются ещё позже. Поэтому его указатель сдвигаем. Это слияние двух отсортированных списков из темы двух указателей.

```js
export function bothBusy(first, second) {
  const out = [];
  let i = 0;
  let j = 0;
  while (i < first.length && j < second.length) {
    const start = Math.max(first[i][0], second[j][0]);
    const end = Math.min(first[i][1], second[j][1]);
    if (start <= end) out.push([start, end]);
    if (first[i][1] < second[j][1]) i++;
    else j++;
  }
  return out;
}
```

На LeetCode функция называется `intervalIntersection` — переименуй перед отправкой.

## Why it works

Блок, который кончается раньше, уже пересечён со всеми блоками другого списка, с которыми мог: предыдущие кончились раньше его начала, а следующие начинаются после конца текущего, который не раньше его конца. Значит, его можно выбросить, и каждая пара пересекающихся блоков будет рассмотрена.

## Complexity

- Время: O(n + m).
- Память: O(n + m) на ответ.

## Common mistakes

- Сравнивать все пары блоков — O(n·m), не используя сортировку.
- Сдвигать оба указателя после пересечения: длинный блок может пересекаться со следующим блоком другого списка.
- `start < end`: пересечение в одну точку `[5, 5]` по условию тоже общее время.
