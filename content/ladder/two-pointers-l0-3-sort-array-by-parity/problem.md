---
id: two-pointers-l0-3
title: Evens First
source: { site: LeetCode, title: "Sort Array By Parity", url: https://leetcode.com/problems/sort-array-by-parity/, difficulty: easy }
pattern: two-pointers
level: 0
order: 3
optional: true
timer_minutes: 10
function: evensFirst
signature: "evensFirst(nums: number[]): number[]"
verified: true
---

## Statement

Rearrange `nums` so that all even numbers come before all odd numbers, and return the array. The order inside the even group and inside the odd group does not matter, so several answers can be correct. Try to do it in place.

## Examples

**Example 1**

```
Input:  nums = [7, 2, 9, 4, 6]
Output: [6, 2, 4, 9, 7]
```

Any order inside the groups is accepted, for example `[4, 2, 6, 9, 7]`.

**Example 2**

```
Input:  nums = [1, 3]
Output: [1, 3]
```

## Constraints

- `1 <= nums.length <= 10^5`
- `0 <= nums[i] <= 10^9`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Где должны оказаться чётные числа? Что делать с нечётным числом, стоящим слева?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя с концов: левый ищет нечётное, правый — чётное.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока `left < right`: если слева чётное — сдвинь `left`; если справа нечётное — сдвинь `right`; иначе поменяй их местами.

</details>

## Solution

### Идея

Левый указатель отвечает за зону чётных, правый — за зону нечётных. Если слева уже чётное, оно на месте. Если справа уже нечётное — тоже. Иначе слева нечётное, а справа чётное: меняем их, и оба встают на свои места. Это разбиение (partition) — тот же приём, что внутри Quick Sort из W2.

```js
export function evensFirst(nums) {
  let left = 0;
  let right = nums.length - 1;
  while (left < right) {
    if (nums[left] % 2 === 0) left++;
    else if (nums[right] % 2 === 1) right--;
    else {
      [nums[left], nums[right]] = [nums[right], nums[left]];
      left++;
      right--;
    }
  }
  return nums;
}
```

На LeetCode функция называется `sortArrayByParity` — переименуй перед отправкой.

## Why it works

Инвариант: всё левее `left` — чётные, всё правее `right` — нечётные. Каждая ветка сохраняет его и сдвигает хотя бы один указатель, так что к встрече указателей массив разбит полностью.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Сортировка с компаратором по чётности: верно, но O(n log n).
- Сравнивать с ожидаемым ответом один-в-один: правильных ответов несколько.
