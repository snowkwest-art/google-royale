---
id: intervals-l1-2
title: Parking Coverage
source: { site: LeetCode, title: "Points That Intersect With Cars", url: https://leetcode.com/problems/points-that-intersect-with-cars/, difficulty: easy }
pattern: intervals
level: 1
order: 2
optional: true
timer_minutes: 20
function: parkingCoverage
signature: "parkingCoverage(cars: [number, number][]): number"
verified: true
---

## Statement

A street has parking spots numbered by integers. Each parked car covers spots `[start, end]`, both ends inclusive; cars may overlap on the map because the data is noisy.

Return how many distinct spots are covered by at least one car.

## Examples

**Example 1**

```
Input:  cars = [[3, 6], [1, 5], [4, 7]]
Output: 7
```

**Example 2**

```
Input:  cars = [[1, 3], [5, 8]]
Output: 7
```

## Constraints

- `1 <= cars.length <= 100`
- `1 <= start <= end <= 100`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если отрезки пересекаются, простая сумма длин посчитает общие места дважды. Как избавиться от пересечений?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Слияние отрезков (сортировка по началу), затем сумма длин.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Отсортируй по началу, слей пересекающиеся, сложи `end - start + 1` по слитым отрезкам. Для маленьких координат подойдёт и массив отметок.

</details>

## Solution

### Идея

Количество покрытых мест — длина объединения отрезков. После слияния (шаблон 2 конспекта «Интервалы») отрезки не пересекаются, и их длины можно просто сложить. Для координат до 100 работает и массив флагов на 101 место, но слияние не зависит от диапазона координат.

```js
export function parkingCoverage(cars) {
  const sorted = [...cars].sort((a, b) => a[0] - b[0]);
  let total = 0;
  let curStart = -Infinity;
  let curEnd = -Infinity;
  for (const [start, end] of sorted) {
    if (start <= curEnd) {
      curEnd = Math.max(curEnd, end);
    } else {
      if (curEnd !== -Infinity) total += curEnd - curStart + 1;
      curStart = start;
      curEnd = end;
    }
  }
  return total + (curEnd - curStart + 1);
}
```

На LeetCode функция называется `numberOfPoints` — переименуй перед отправкой.

## Why it works

После сортировки слияние собирает непересекающиеся объединения, и каждое место попадает ровно в одно из них. Сумма их длин (`end - start + 1` при включённых концах) — число покрытых мест.

## Complexity

- Время: O(n log n).
- Память: O(n) на копию.

## Common mistakes

- Длина отрезка `end - start` вместо `end - start + 1`: оба конца включены.
- Сложить длины без слияния — общие места посчитаются дважды.
- Забыть добавить последний слитый отрезок после цикла.
