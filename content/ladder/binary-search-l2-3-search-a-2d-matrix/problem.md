---
id: binary-search-l2-3
title: Seat Map Lookup
source: { site: LeetCode, title: "Search a 2D Matrix", url: https://leetcode.com/problems/search-a-2d-matrix/, difficulty: medium }
pattern: binary-search
level: 2
order: 3
optional: true
timer_minutes: 35
function: inSeatMap
signature: "inSeatMap(seats: number[][], ticket: number): boolean"
verified: true
---

## Statement

A concert hall stores the seat numbers still available as a grid `seats`: each row is sorted in ascending order, and the first number of every row is greater than the last number of the previous row. Return `true` if `ticket` is among them. Aim for O(log(m · n)).

## Examples

**Example 1**

```
Input:  seats = [[2, 4, 8], [10, 12, 15], [21, 22, 30]], ticket = 12
Output: true
```

**Example 2**

```
Input:  seats = [[2, 4, 8], [10, 12, 15], [21, 22, 30]], ticket = 9
Output: false
```

## Constraints

- `1 <= m, n <= 100`
- `-10^4 <= seats[i][j], ticket <= 10^4`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если выписать строки одну за другой, каким получится массив?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Один бинарный поиск по «виртуальному» плоскому массиву длины `m · n`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Индекс `i` плоского массива — это ячейка `seats[Math.floor(i / n)][i % n]`. Обычный поиск по `[0, m·n − 1]`.

</details>

## Solution

### Идея

Условия гарантируют, что строки, выписанные подряд, дают один отсортированный массив. Не копируем его (O(m·n) памяти и времени), а переводим индекс на лету: строка `Math.floor(i / n)`, столбец `i % n`.

Альтернатива — два поиска: сначала строка (последняя, чьё начало `<= ticket`), потом внутри неё. Тоже O(log m + log n) = O(log(m·n)).

```js
export function inSeatMap(seats, ticket) {
  const m = seats.length;
  const n = seats[0].length;
  let lo = 0;
  let hi = m * n - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const value = seats[Math.floor(mid / n)][mid % n];
    if (value === ticket) return true;
    if (value < ticket) lo = mid + 1;
    else hi = mid - 1;
  }
  return false;
}
```

На LeetCode функция называется `searchMatrix` — переименуй перед отправкой.

## Why it works

Отображение `i → (⌊i/n⌋, i mod n)` сохраняет порядок: оно перечисляет ячейки строка за строкой, а по условию это возрастающая последовательность. Поэтому обычный бинарный поиск по индексам корректен.

## Complexity

- Время: O(log(m · n)).
- Память: O(1).

## Common mistakes

- Делить индекс на `m` вместо `n` (число столбцов).
- `seats.flat()` — O(m·n), теряется смысл поиска.
- Поиск только в первом столбце без второго шага.
