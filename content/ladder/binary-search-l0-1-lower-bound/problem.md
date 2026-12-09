---
id: binary-search-l0-1
title: First Not Smaller
source: { site: Original, title: "Lower Bound", url: null, difficulty: easy }
pattern: binary-search
level: 0
order: 1
optional: true
timer_minutes: 10
function: lowerBound
signature: "lowerBound(sorted: number[], target: number): number"
verified: true
---

## Statement

`sorted` is an array in non-decreasing order, possibly with repeats. Return the smallest index `i` such that `sorted[i] >= target`. If every element is smaller than `target`, return `sorted.length`.

Use binary search; a linear scan does not count. This function is the template for the whole topic.

## Examples

**Example 1**

```
Input:  sorted = [1, 3, 3, 5], target = 3
Output: 1
```

**Example 2**

```
Input:  sorted = [1, 3, 3, 5], target = 4
Output: 3
```

## Constraints

- `0 <= sorted.length <= 10^5`
- `-10^9 <= sorted[i], target <= 10^9`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Условие `sorted[i] >= target` ложно на префиксе массива и истинно на суффиксе. Что именно ищем на этой границе?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Полуинтервал `[lo, hi)` с `hi = sorted.length`: ответ всегда лежит внутри него.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока `lo < hi`: `mid = lo + ((hi - lo) >> 1)`; если `sorted[mid] < target`, ответ правее — `lo = mid + 1`, иначе `hi = mid`. Верни `lo`.

</details>

## Solution

### Идея

Ищем не «элемент», а **границу**: первый индекс, где условие `sorted[i] >= target` становится истинным. Шаблон с полуинтервалом `[lo, hi)`:

- `hi = sorted.length` — ответ «за концом» тоже допустим;
- если `sorted[mid] < target`, `mid` и всё левее — не ответ: `lo = mid + 1`;
- иначе `mid` может быть ответом: `hi = mid` (не `mid - 1`!).

Цикл заканчивается при `lo === hi` — это и есть граница. Тот же шаблон решает insert position, first bad version, поиск по ответу и большую часть задач темы.

```js
export function lowerBound(sorted, target) {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (sorted[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
```

## Why it works

Инвариант: все индексы левее `lo` дают `false`, все индексы от `hi` и правее дают `true` (или это конец массива). Интервал строго уменьшается, а при `lo === hi` левее только `false`, начиная с `lo` — только `true`.

## Complexity

- Время: O(log n).
- Память: O(1).

## Common mistakes

- `hi = sorted.length - 1`: ответ «после всех элементов» становится недостижим.
- `hi = mid - 1` в шаблоне с `[lo, hi)`: можно перепрыгнуть ответ.
- Возвращать индекс первого найденного равного элемента: при повторах это не обязательно первый.
