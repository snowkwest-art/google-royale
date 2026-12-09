---
id: two-pointers-l1-3
title: Unique Readings
source: { site: LeetCode, title: "Remove Duplicates from Sorted Array", url: https://leetcode.com/problems/remove-duplicates-from-sorted-array/, difficulty: easy }
pattern: two-pointers
level: 1
order: 3
optional: true
timer_minutes: 20
function: uniqueReadings
signature: "uniqueReadings(readings: number[]): number"
verified: true
---

## Statement

`readings` is sorted in non-decreasing order and may contain repeats. Remove the repeats **in place**: move the distinct values, in order, to the front of the array and return their count `k`. What stays after the first `k` positions does not matter.

The examples show `k` and the first `k` elements after the call.

## Examples

**Example 1**

```
Input:  readings = [1, 4, 4, 7, 7, 7]
Output: 3, first 3 elements = [1, 4, 7]
```

**Example 2**

```
Input:  readings = [2, 2]
Output: 1, first 1 elements = [2]
```

## Constraints

- `1 <= readings.length <= 10^5`
- `-10^4 <= readings[i] <= 10^4`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

В отсортированном массиве повторы стоят рядом. Как понять, что значение новое?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Читатель и писатель: `write` — куда ставить следующее новое значение.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Значение новое, если оно отличается от последнего записанного; тогда запиши его в `write` и сдвинь `write`. Ответ — `write`.

</details>

## Solution

### Идея

В отсортированном массиве достаточно сравнивать текущее значение с последним записанным: если они разные, значение встречается впервые. Писатель отстаёт от читателя, поэтому перезапись ничего не теряет.

```js
export function uniqueReadings(readings) {
  let write = 1;
  for (let read = 1; read < readings.length; read++) {
    if (readings[read] !== readings[write - 1]) readings[write++] = readings[read];
  }
  return write;
}
```

На LeetCode функция называется `removeDuplicates` — переименуй перед отправкой.

## Why it works

Инвариант: `readings[0..write)` — различные значения из `readings[0..read)` в исходном порядке. Новое значение отличается от последнего записанного, потому что массив отсортирован и все повторы идут подряд.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Сравнивать с соседом `readings[read - 1]` после того, как писатель его перезаписал. Здесь это безопасно, но в варианте «не больше двух раз» (two-pointers-l2-3) уже нет.
- `new Set(readings)`: решает другую задачу — не на месте и с O(n) памяти.
- Вернуть сам массив вместо `k`.
