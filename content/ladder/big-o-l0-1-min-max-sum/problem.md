---
id: big-o-l0-1
title: Min, Max and Sum
source: { site: Original, title: "Min, Max and Sum", url: null, difficulty: easy }
pattern: big-o
level: 0
order: 1
optional: true
timer_minutes: 10
function: minMaxSum
signature: "minMaxSum(nums: number[]): [number, number, number]"
verified: true
---

## Statement

A fitness tracker stores one day of heart-rate readings in `nums`. Return the array `[min, max, sum]`: the lowest reading, the highest reading and the total of all readings.

Walk through the array yourself and do not use `Math.min`, `Math.max` or `reduce`: the point of this drill is a single pass with running variables.

## Examples

**Example 1**

```
Input:  nums = [72, 65, 90, 81]
Output: [65, 90, 308]
```

**Example 2**

```
Input:  nums = [60]
Output: [60, 60, 60]
```

## Constraints

- `1 <= nums.length <= 2 * 10^5`
- `-10^5 <= nums[i] <= 10^5`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сколько раз нужно пройти по массиву, чтобы узнать все три числа?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Три «бегущие» переменные, которые обновляются на каждом элементе.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Начни с `min = max = nums[0]` и `sum = 0`, затем на каждом элементе обнови все три.

</details>

## Solution

### Идея

Один проход слева направо. Держим три переменные: минимум, максимум и сумму уже просмотренной части массива. Каждый новый элемент может обновить минимум или максимум и всегда добавляется к сумме.

```js
export function minMaxSum(nums) {
  let min = nums[0];
  let max = nums[0];
  let sum = 0;
  for (const x of nums) {
    if (x < min) min = x;
    if (x > max) max = x;
    sum += x;
  }
  return [min, max, sum];
}
```

## Why it works

После обработки первых k элементов переменные хранят минимум, максимум и сумму именно этих k элементов. Новый элемент меняет их ровно так, как требует определение, поэтому после последнего элемента ответ верен для всего массива.

## Complexity

- Время: O(n) — один проход.
- Память: O(1).

## Common mistakes

- Начать с `min = 0` или `max = 0`: для массива из положительных чисел минимум окажется 0, для отрицательных — максимум 0.
- `Math.max(...nums)` передаёт весь массив аргументами функции и на очень больших массивах может упасть с `RangeError`.
- Три отдельных прохода — не ошибка, но привычка «один проход» пригодится в каждой следующей теме.
