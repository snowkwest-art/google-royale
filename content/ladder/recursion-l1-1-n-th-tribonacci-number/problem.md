---
id: recursion-l1-1
title: Three-Step Sequence
source: { site: LeetCode, title: "N-th Tribonacci Number", url: https://leetcode.com/problems/n-th-tribonacci-number/, difficulty: easy }
pattern: recursion
level: 1
order: 1
optional: true
timer_minutes: 20
function: nthTribonacci
signature: "nthTribonacci(n: number): number"
verified: true
---

## Statement

A sequence starts with `T(0) = 0`, `T(1) = 1`, `T(2) = 1`, and every next term is the sum of the three before it. Return `T(n)`.

## Examples

**Example 1**

```
Input:  n = 5
Output: 7
```

**Example 2**

```
Input:  n = 10
Output: 149
```

## Constraints

- `0 <= n <= 37`
- The answer fits in a 32-bit integer.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Чем это отличается от Фибоначчи и сколько здесь различных подзадач?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Рекурсия с мемоизацией по n.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Три базовых случая (0, 1, 2), шаг `T(n−1) + T(n−2) + T(n−3)` с кэшем.

</details>

## Solution

### Идея

Та же схема, что у Фибоначчи, только ветвление на три вызова — без кэша дерево растёт ещё быстрее (≈ 1.84ⁿ). С мемоизацией каждое n считается один раз.

Снизу вверх хватает трёх переменных — полезно показать как follow-up.

```js
export function nthTribonacci(n, memo = new Map()) {
  if (n === 0) return 0;
  if (n <= 2) return 1;
  if (memo.has(n)) return memo.get(n);
  const value = nthTribonacci(n - 1, memo) + nthTribonacci(n - 2, memo) + nthTribonacci(n - 3, memo);
  memo.set(n, value);
  return value;
}
```

На LeetCode функция называется `tribonacci` — переименуй перед отправкой.

## Why it works

Рекурсия повторяет определение последовательности, а кэш гарантирует, что каждое из n + 1 значений вычисляется один раз.

## Complexity

- Время: O(n).
- Память: O(n).

## Common mistakes

- Перепутать базовые случаи: T(2) = 1, а не 2.
- Без кэша T(37) — больше миллиарда вызовов.
