---
id: two-pointers-l2-1
title: Sorted Pair Positions
source: { site: LeetCode, title: "Two Sum II - Input Array Is Sorted", url: https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/, difficulty: medium }
pattern: two-pointers
level: 2
order: 1
optional: true
timer_minutes: 35
function: sortedPairPositions
signature: "sortedPairPositions(nums: number[], target: number): [number, number]"
verified: true
---

## Statement

`nums` is sorted in non-decreasing order, and exactly one pair of different positions adds up to `target`. Return the two positions as `[i, j]` with `i < j`, **1-based**.

Use only O(1) extra memory.

## Examples

**Example 1**

```
Input:  nums = [1, 4, 6, 10], target = 10
Output: [2, 3]
```

**Example 2**

```
Input:  nums = [-5, -2, 3, 8], target = 3
Output: [1, 4]
```

## Constraints

- `2 <= nums.length <= 3 * 10^4`
- `-1000 <= nums[i] <= 1000`
- Exactly one valid pair exists.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Это шаблон Sorted Pair Exists из разогрева, только нужно вернуть позиции.

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя с концов.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Сумма меньше target — сдвигай левый, больше — правый, равна — верни `[left + 1, right + 1]`.

</details>

## Solution

### Идея

Хэш-таблица из Two Sum (w01-01) тоже работает, но тратит O(n) памяти. Массив отсортирован, значит, подходит шаблон двух указателей с концов: сумма подсказывает, какой из крайних элементов точно не в паре. Не забудь перевести индексы в счёт с единицы.

```js
export function sortedPairPositions(nums, target) {
  let left = 0;
  let right = nums.length - 1;
  while (left < right) {
    const sum = nums[left] + nums[right];
    if (sum === target) return [left + 1, right + 1];
    if (sum < target) left++;
    else right--;
  }
  return [-1, -1]; // unreachable: exactly one pair exists
}
```

На LeetCode функция называется `twoSum` — переименуй перед отправкой.

## Why it works

Как в разогреве: при маленькой сумме левый элемент не образует пару ни с кем на отрезке, при большой — правый. Ответ единственный, поэтому указатели остановятся ровно на нём.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Вернуть индексы с нуля: условие требует счёт с единицы.
- Хэш-таблица: верно, но нарушает требование O(1) памяти.
- Бинарный поиск второго элемента для каждого первого — O(n log n), работает, но хуже.
