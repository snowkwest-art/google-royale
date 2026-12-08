---
id: w02-03
title: Squared Offsets
source: { site: LeetCode, title: Squares of a Sorted Array, url: https://leetcode.com/problems/squares-of-a-sorted-array/, difficulty: easy }
week: W2
date: "2027-01-13"
phase: 1
format: solo
patterns: [two-pointers]
prerequisites: [big-o]
timer_minutes: 40
function: squaredOffsets
signature: "squaredOffsets(offsets: number[]): number[]"
verified: true
---

## Statement

A sensor reports its calibration offsets sorted in non-decreasing order. Offsets can be negative.

The dashboard plots squared offsets and needs them sorted as well. Return a new array with the square of every offset, in non-decreasing order. Aim for O(n) time.

## Examples

**Example 1**

```
Input:  offsets = [-5, -2, 0, 3, 4]
Output: [0, 4, 9, 16, 25]
```

**Example 2**

```
Input:  offsets = [-9, -6, -1]
Output: [1, 36, 81]
```

All offsets are negative, so the order of squares is reversed.

**Example 3**

```
Input:  offsets = [2, 2, 7]
Output: [4, 4, 49]
```

## Constraints

- `0 <= offsets.length <= 2 * 10^5`
- `-10^4 <= offsets[i] <= 10^4`
- `offsets` is sorted in non-decreasing order.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Где в отсортированном массиве лежат элементы с самыми большими квадратами?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя с концов: самый большой из оставшихся квадратов всегда у одного из краёв.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Заполняй ответ с конца. На каждом шаге сравни квадраты элементов под левым и правым указателями, больший запиши в текущую позицию и сдвинь его указатель внутрь.

</details>

## Solution

### 1. Полный перебор

Возводим всё в квадрат и сортируем. O(n log n) — не перебор в строгом смысле, но интервьюер на этом не остановится. Компаратор обязателен.

```js
function squaredOffsets(offsets) {
  return offsets.map((x) => x * x).sort((a, b) => a - b);
}
```

### 2. Оптимизация

Сортировка выбрасывает информацию, которая у нас уже есть: вход отсортирован. Квадраты убывают на отрицательной части и возрастают на положительной — получается «галочка». Самые большие значения — по краям, поэтому собирать ответ удобно от больших к меньшим, сливая две стороны навстречу друг другу.

### 3. Итоговое решение

```js
export function squaredOffsets(offsets) {
  const n = offsets.length;
  const out = new Array(n);
  let left = 0;
  let right = n - 1;
  for (let write = n - 1; write >= 0; write--) {
    const l = offsets[left] * offsets[left];
    const r = offsets[right] * offsets[right];
    if (l > r) {
      out[write] = l;
      left++;
    } else {
      out[write] = r;
      right--;
    }
  }
  return out;
}
```

## Why it works

Квадрат растёт вместе с `|x|`. В отсортированном массиве максимум `|x|` на оставшемся отрезке `[left, right]` достигается на одном из концов. Значит, наибольший из оставшихся квадратов — `l` или `r`, и его место — последняя свободная позиция ответа. Каждый шаг ставит один элемент на финальное место и сужает отрезок, так что за n шагов ответ заполнен.

## Complexity

- Время: O(n).
- Память: O(n) на ответ, O(1) дополнительно.

## Common mistakes

- `sort()` без компаратора: квадраты `[1, 4, 9, 16, 25, 100]` отсортируются как строки в `[1, 100, 16, 25, 4, 9]`.
- Собирать ответ через `unshift`: каждый вызов сдвигает массив, итого O(n²).
- Заполнять с начала: самый маленький квадрат лежит в середине, и сначала нужно найти точку перехода через ноль. Это возможно, но кода больше и ошибок тоже.
- Сравнивать `offsets[left]` и `offsets[right]` без модуля или квадрата.

## Follow-ups

<details>
<summary>Can you do it in place, with O(1) extra memory?</summary>

За O(n) без дополнительной памяти — нет простого способа: нужно слить две отсортированные части на месте, а линейные in-place слияния сложны. Честный ответ: O(n log n) сортировка на месте или O(n) с буфером.

</details>

<details>
<summary>Now apply f(x) = a·x² + b·x + c to the sorted array and return sorted results.</summary>

Это парабола. При a ≥ 0 наибольшие значения на краях — заполняем с конца, как здесь. При a < 0 на краях наименьшие — заполняем с начала. При a = 0 функция монотонна: порядок сохраняется или разворачивается в зависимости от знака b.

</details>

<details>
<summary>Return only the k smallest squares.</summary>

Бинарным поиском находим первый неотрицательный элемент, затем расходимся двумя указателями от этой точки наружу k шагов. O(log n + k).

</details>

## Re-solve checklist

- **Идея:** наибольший квадрат на одном из краёв; два указателя, заполнение ответа с конца.
- **Главный краевой случай:** все числа отрицательные или все положительные; `sort()` без компаратора.
- **Сложность:** O(n) по времени, O(n) на ответ.
