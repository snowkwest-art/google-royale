---
id: two-pointers-l2-3
title: At Most Twice
source: { site: LeetCode, title: "Remove Duplicates from Sorted Array II", url: https://leetcode.com/problems/remove-duplicates-from-sorted-array-ii/, difficulty: medium }
pattern: two-pointers
level: 2
order: 3
optional: true
timer_minutes: 35
function: atMostTwice
signature: "atMostTwice(nums: number[]): number"
verified: true
---

## Statement

`nums` is sorted in non-decreasing order. Rearrange it **in place** so that every value appears at most twice: keep the first two copies of each value, in order, at the front of the array, and return their count `k`.

The examples show `k` and the first `k` elements after the call.

## Examples

**Example 1**

```
Input:  nums = [4, 4, 4, 4, 9]
Output: 3, first 3 elements = [4, 4, 9]
```

**Example 2**

```
Input:  nums = [1, 2, 2, 2, 3, 3, 3]
Output: 5, first 5 elements = [1, 2, 2, 3, 3]
```

## Constraints

- `1 <= nums.length <= 3 * 10^4`
- `-10^4 <= nums[i] <= 10^4`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Чем отличается от Unique Readings? Сколько последних записанных значений нужно помнить?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Читатель и писатель; сравниваем с элементом на две позиции раньше писателя.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Записывай `nums[read]`, если `write < 2` или `nums[read] !== nums[write − 2]`.

</details>

## Solution

### Идея

Обобщение Unique Readings (two-pointers-l1-3): теперь разрешены две копии. Значение можно дописать, если оно отличается от элемента, записанного две позиции назад. Если совпадает — две копии уже есть. Сравниваем именно с записанной частью: исходные элементы могли быть перезаписаны.

```js
export function atMostTwice(nums) {
  let write = 0;
  for (const x of nums) {
    if (write < 2 || x !== nums[write - 2]) nums[write++] = x;
  }
  return write;
}
```

На LeetCode функция называется `removeDuplicates` — переименуй перед отправкой.

## Why it works

Массив отсортирован, поэтому если `x === nums[write − 2]`, то и `nums[write − 1]` равно x — две копии уже записаны. Иначе копий меньше двух, и x можно дописать. Писатель не обгоняет читателя.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Сравнивать с исходным соседом `nums[read − 2]`: он мог быть перезаписан, и логика ломается.
- Счётчик повторов без сброса при смене значения.
- Решение через `splice` в цикле — O(n²) и сдвиги индексов.
