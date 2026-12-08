---
id: w04-01
title: Find the Timestamp
source: { site: LeetCode, title: Binary Search, url: https://leetcode.com/problems/binary-search/, difficulty: easy }
week: W4
date: "2027-01-25"
phase: 1
format: solo
patterns: [binary-search]
prerequisites: [big-o]
timer_minutes: 40
function: findTimestamp
signature: "findTimestamp(stamps: number[], target: number): number"
verified: true
---

## Statement

A log index stores event timestamps in strictly increasing order. Return the position of `target` in `stamps`, or `-1` if that timestamp is not in the index.

The index is large, and every read is expensive: your solution should look at only O(log n) entries.

## Examples

**Example 1**

```
Input:  stamps = [3, 8, 15, 21, 40], target = 21
Output: 3
```

**Example 2**

```
Input:  stamps = [3, 8, 15, 21, 40], target = 10
Output: -1
```

**Example 3**

```
Input:  stamps = [-6], target = -6
Output: 0
```

## Constraints

- `0 <= stamps.length <= 2 * 10^5`
- `-10^9 <= stamps[i], target <= 10^9`
- `stamps` is strictly increasing.
- The checker counts reads of `stamps[i]`: on the largest inputs at most 100 reads are allowed.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Одно сравнение с серединой позволяет отбросить половину кандидатов. Какую?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Бинарный поиск на отрезке `[lo, hi]` с инвариантом «если ответ есть, он внутри отрезка».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока `lo <= hi`: возьми середину `mid`. Нашёл — верни `mid`. Значение меньше target — сдвинь `lo = mid + 1`, больше — `hi = mid − 1`. Отрезок опустел — верни −1.

</details>

## Solution

### 1. Полный перебор

Линейный проход: O(n) чтений. На 2·10⁵ элементах это до 2·10⁵ обращений, а проверка разрешает 100.

```js
function findTimestamp(stamps, target) {
  for (let i = 0; i < stamps.length; i++) {
    if (stamps[i] === target) return i;
  }
  return -1;
}
```

### 2. Оптимизация

Массив отсортирован. Если `stamps[mid] < target`, то все элементы левее `mid` тоже меньше target — их можно не смотреть. Симметрично для `>`. Каждое сравнение делит отрезок пополам: log₂(2·10⁵) ≈ 18 шагов.

### 3. Итоговое решение

```js
export function findTimestamp(stamps, target) {
  let lo = 0;
  let hi = stamps.length - 1;
  while (lo <= hi) {
    const mid = lo + ((hi - lo) >> 1);
    const value = stamps[mid];
    if (value === target) return mid;
    if (value < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}
```

Здесь `>> 1` безопасен: `hi − lo` меньше 2³¹. Для суммы `lo + hi` это не так — см. задачу w04-03.

## Why it works

Инвариант: если target есть в массиве, его индекс лежит в `[lo, hi]`. Сравнение с `stamps[mid]` исключает `mid` и одну из половин, не нарушая инварианта. Отрезок каждый раз уменьшается хотя бы на один элемент, поэтому цикл конечен. Когда `lo > hi`, отрезок пуст, и по инварианту target в массиве нет.

## Complexity

- Время: O(log n).
- Память: O(1).

## Common mistakes

- `while (lo < hi)` при `hi = n − 1`: последний кандидат не проверяется, на массиве из одного элемента ответ −1.
- `lo = mid` вместо `lo = mid + 1`: на двух элементах цикл не заканчивается.
- `stamps.indexOf(target)` или `includes`: O(n), проверка чтений это поймает.
- `(lo + hi) >> 1` на очень больших индексах: сумма выходит за 2³¹ и становится отрицательной. Здесь индексы малы, но привычку лучше выработать сразу.

## Follow-ups

<details>
<summary>Timestamps may repeat. Return the first occurrence, or where target would be inserted.</summary>

Нижняя граница (lower bound): ищем первый индекс со значением ≥ target. Цикл `while (lo < hi)` на полуинтервале `[0, n)`: если `stamps[mid] >= target`, то `hi = mid`, иначе `lo = mid + 1`. Ответ — `lo`. Это разминка BFE 48–51 этой недели.

</details>

<details>
<summary>The index is a stream whose length you do not know. How do you search?</summary>

Экспоненциальный поиск: увеличиваем `hi` вдвое (1, 2, 4, …), пока `stamps[hi] >= target` или не кончились данные, затем бинарный поиск на `[hi/2, hi]`. O(log p), где p — позиция ответа.

</details>

<details>
<summary>Return the timestamp closest to target instead of an exact match.</summary>

Находим нижнюю границу `i`, затем сравниваем `stamps[i]` и `stamps[i − 1]` (если они есть) и берём ближайший. Правило при равном расстоянии — уточнить у интервьюера.

</details>

## Re-solve checklist

- **Идея:** отрезок `[lo, hi]`, середина, отбрасываем половину; инвариант «ответ внутри отрезка».
- **Главный краевой случай:** пустой массив, target меньше первого или больше последнего, `lo <= hi` против `lo < hi`.
- **Сложность:** O(log n) по времени, O(1) по памяти.
