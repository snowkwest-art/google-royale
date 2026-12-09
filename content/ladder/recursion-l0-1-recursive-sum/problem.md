---
id: recursion-l0-1
title: Sum Without Loops
source: { site: Original, title: "Recursive Sum", url: null, difficulty: easy }
pattern: recursion
level: 0
order: 1
optional: true
timer_minutes: 10
function: recursiveSum
signature: "recursiveSum(nums: number[]): number"
verified: true
---

## Statement

Return the sum of `nums` using recursion only: no `for`, `while`, `reduce` or other array iteration methods. The sum of an empty array is `0`.

## Examples

**Example 1**

```
Input:  nums = [1, 2, 3]
Output: 6
```

**Example 2**

```
Input:  nums = []
Output: 0
```

## Constraints

- `0 <= nums.length <= 1000`
- `-1000 <= nums[i] <= 1000`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как выразить сумму массива через сумму массива покороче?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Базовый случай и рекурсивный шаг; позиция в массиве — параметр функции.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

`sumFrom(i)`: если `i === nums.length`, верни 0; иначе `nums[i] + sumFrom(i + 1)`.

</details>

## Solution

### Идея

Каждая рекурсивная функция — два вопроса: **когда остановиться** (базовый случай) и **как свести задачу к меньшей** (рекурсивный шаг). Сумма с позиции `i` — это `nums[i]` плюс сумма с позиции `i + 1`; сумма с позиции «за концом» — 0.

Передаём индекс, а не `nums.slice(1)`: срез копирует массив, и решение становится O(n²) по времени и памяти.

```js
export function recursiveSum(nums, i = 0) {
  if (i === nums.length) return 0;
  return nums[i] + recursiveSum(nums, i + 1);
}
```

## Why it works

Индукция по длине суффикса: для пустого суффикса ответ 0 верен; если `recursiveSum(nums, i + 1)` верно считает сумму суффикса с `i + 1`, то добавление `nums[i]` даёт сумму суффикса с `i`.

## Complexity

- Время: O(n).
- Память: O(n) — глубина стека вызовов.

## Common mistakes

- Нет базового случая или он недостижим: `RangeError: Maximum call stack size exceeded`.
- `nums.slice(1)` на каждом шаге: O(n²).
- Глубина ~10⁴ и больше переполняет стек V8: хвостовые вызовы в JS не оптимизируются, поэтому длинные массивы рекурсией не обходят.
