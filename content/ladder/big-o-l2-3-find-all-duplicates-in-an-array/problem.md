---
id: big-o-l2-3
title: Double-Booked Rooms
source: { site: LeetCode, title: "Find All Duplicates in an Array", url: https://leetcode.com/problems/find-all-duplicates-in-an-array/, difficulty: medium }
pattern: big-o
level: 2
order: 3
optional: true
timer_minutes: 35
function: doubleBooked
signature: "doubleBooked(bookings: number[]): number[]"
verified: true
---

## Statement

A hotel has `n` rooms numbered `1` to `n`. The array `bookings` of length `n` lists the room of every booking; each room appears at most twice.

Return all rooms that were booked twice, in any order. Use O(n) time and O(1) extra memory besides the answer; you may modify `bookings`.

## Examples

**Example 1**

```
Input:  bookings = [3, 1, 3, 4, 1]
Output: [3, 1]
```

**Example 2**

```
Input:  bookings = [5, 4, 2, 1, 3]
Output: []
```

## Constraints

- `n == bookings.length`
- `1 <= n <= 10^5`
- `1 <= bookings[i] <= n`
- Each value appears once or twice.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Значения лежат в диапазоне 1..n — их можно использовать как индексы.

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Пометка знаком: элемент с индексом v − 1 делаем отрицательным, когда встречаем v.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого v = |x|: если элемент с индексом v − 1 уже отрицательный — v встречается второй раз, добавь в ответ; иначе сделай его отрицательным.

</details>

## Solution

### Идея

С `Set` задача простая: встретили номер второй раз — в ответ. Но это O(n) памяти. Без памяти выручает диапазон значений: номер v однозначно указывает на ячейку v − 1, а знак этой ячейки может хранить один бит — «номер v уже встречался». Само значение ячейки при этом не теряется: читаем его через `Math.abs`.

```js
export function doubleBooked(bookings) {
  const twice = [];
  for (let i = 0; i < bookings.length; i++) {
    const room = Math.abs(bookings[i]);
    if (bookings[room - 1] < 0) twice.push(room);
    else bookings[room - 1] = -bookings[room - 1];
  }
  return twice;
}
```

На LeetCode функция называется `findDuplicates` — переименуй перед отправкой.

## Why it works

Каждый номер v при первой встрече переворачивает знак ячейки v − 1, при второй — находит её отрицательной. Номер встречается не больше двух раз, поэтому в ответ он попадает ровно один раз. `Math.abs` нужен, потому что текущая ячейка могла уже стать отрицательной из-за другого номера.

## Complexity

- Время: O(n).
- Память: O(1) дополнительно.

## Common mistakes

- Забыть `Math.abs`: отрицательное значение даёт отрицательный индекс.
- Не сказать интервьюеру, что вход портится. Если нужно, в конце верните знаки обратно вторым проходом.
- Использовать `Set` и называть решение O(1) по памяти.
