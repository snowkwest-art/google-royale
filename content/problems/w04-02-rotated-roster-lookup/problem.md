---
id: w04-02
title: Rotated Roster Lookup
source: { site: LeetCode, title: Search in Rotated Sorted Array, url: https://leetcode.com/problems/search-in-rotated-sorted-array/, difficulty: medium }
week: W4
date: "2027-01-26"
phase: 1
format: group
patterns: [binary-search]
prerequisites: [big-o]
timer_minutes: 25
function: findInRotated
signature: "findInRotated(ids: number[], target: number): number"
verified: true
---

## Statement

A circular duty roster lists distinct employee IDs. The list was sorted in increasing order and then rotated by an unknown number of positions: for example, `[2, 5, 9, 12, 15]` could become `[12, 15, 2, 5, 9]`. The rotation may also be zero.

Return the index of `target` in `ids`, or `-1` if it is absent. Like any lookup in a sorted structure, it should read only O(log n) entries.

## Examples

**Example 1**

```
Input:  ids = [12, 15, 2, 5, 9], target = 5
Output: 3
```

**Example 2**

```
Input:  ids = [12, 15, 2, 5, 9], target = 13
Output: -1
```

**Example 3**

```
Input:  ids = [7, 11, 20], target = 20
Output: 2
```

The roster was not rotated at all.

## Constraints

- `0 <= ids.length <= 2 * 10^5`
- `-10^9 <= ids[i], target <= 10^9`
- All values in `ids` are distinct.
- `ids` is an increasing array rotated by some amount between `0` and `ids.length - 1`.
- The checker counts reads of `ids[i]`: on the largest inputs at most 200 reads are allowed.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Разрежь массив по середине. Одна из двух половин всегда отсортирована. Как это узнать одним сравнением?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Модифицированный бинарный поиск: определяем отсортированную половину и проверяем, попадает ли target в её диапазон значений.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Если `ids[lo] <= ids[mid]`, отсортирована левая половина: target в `[ids[lo], ids[mid])` — иди влево, иначе вправо. Иначе отсортирована правая: target в `(ids[mid], ids[hi]]` — иди вправо, иначе влево.

</details>

## Solution

### 1. Полный перебор

Линейный проход — O(n) чтений, на больших входах проверка его отклонит.

```js
function findInRotated(ids, target) {
  for (let i = 0; i < ids.length; i++) {
    if (ids[i] === target) return i;
  }
  return -1;
}
```

### 2. Оптимизация

Вариант в два прохода: бинарным поиском найти точку поворота (индекс минимума), затем обычным бинарным поиском искать в нужной из двух отсортированных частей. Это O(log n), но два цикла — два места для ошибки.

В один проход: точка разрыва попадает максимум в одну половину, значит, другая половина отсортирована. В отсортированной половине проверка «target внутри» — простое сравнение с концами.

### 3. Итоговое решение

```js
export function findInRotated(ids, target) {
  let lo = 0;
  let hi = ids.length - 1;
  while (lo <= hi) {
    const mid = lo + ((hi - lo) >> 1);
    const midVal = ids[mid];
    if (midVal === target) return mid;
    const loVal = ids[lo];
    if (loVal <= midVal) {
      // left half [lo, mid] is sorted
      if (loVal <= target && target < midVal) hi = mid - 1;
      else lo = mid + 1;
    } else {
      // right half [mid, hi] is sorted
      const hiVal = ids[hi];
      if (midVal < target && target <= hiVal) lo = mid + 1;
      else hi = mid - 1;
    }
  }
  return -1;
}
```

## Why it works

Инвариант: если target есть, он лежит в `[lo, hi]`, и этот отрезок — повёрнутый отсортированный массив. Условие `ids[lo] <= ids[mid]` означает, что разрыва на `[lo, mid]` нет и эта часть отсортирована; иначе разрыв там, и отсортирована `[mid, hi]`. В отсортированной части принадлежность target проверяется сравнением с её концами. Если target не там, он может быть только в другой части. Каждый шаг отбрасывает половину, не нарушая инварианта.

## Complexity

- Время: O(log n).
- Память: O(1).

## Common mistakes

- `ids[lo] < ids[mid]` вместо `<=`: когда `lo === mid` (отрезок из двух элементов), выбирается не та половина. Тест `[3, 1]`, target 1.
- Нестрогие и строгие границы в проверке диапазона перепутаны: `target < midVal` и `target <= hiVal` — граница с `mid` строгая, потому что `mid` уже проверен.
- Забыть случай без поворота: решение должно работать и на обычном отсортированном массиве.
- Решать только для «настоящего» поворота и падать на массиве из одного элемента.

## Follow-ups

<details>
<summary>IDs may now repeat. What breaks and what is the complexity?</summary>

Когда `ids[lo] === ids[mid] === ids[hi]`, нельзя понять, какая половина отсортирована. Сужаем отрезок: `lo++` и `hi--`. В худшем случае (почти все элементы равны) получается O(n). На LeetCode это Search in Rotated Sorted Array II.

</details>

<details>
<summary>Find by how many positions the roster was rotated.</summary>

Это индекс минимума. Бинарный поиск со сравнением `ids[mid] > ids[hi]`: если да, минимум правее `mid` (`lo = mid + 1`), иначе он в `[lo, mid]` (`hi = mid`). O(log n).

</details>

<details>
<summary>Prove that one half is always sorted.</summary>

В повёрнутом массиве ровно одна точка, где соседний элемент меньше предыдущего (или ни одной при нулевом повороте). `mid` делит отрезок на две части, и эта точка может оказаться только в одной из них. Часть без точки разрыва отсортирована.

</details>

## Re-solve checklist

- **Идея:** одна половина всегда отсортирована; проверяем, попадает ли target в её диапазон.
- **Главный краевой случай:** два элемента (`ids[lo] <= ids[mid]` с равенством), массив без поворота, поворот на n − 1.
- **Сложность:** O(log n) по времени, O(1) по памяти.
