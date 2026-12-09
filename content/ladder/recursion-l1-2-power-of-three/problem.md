---
id: recursion-l1-2
title: Divide by Three
source: { site: LeetCode, title: "Power of Three", url: https://leetcode.com/problems/power-of-three/, difficulty: easy }
pattern: recursion
level: 1
order: 2
optional: true
timer_minutes: 20
function: isThreePower
signature: "isThreePower(n: number): boolean"
verified: true
---

## Statement

Return `true` if the integer `n` equals `3^k` for some integer `k >= 0`.

## Examples

**Example 1**

```
Input:  n = 81
Output: true
```

**Example 2**

```
Input:  n = 45
Output: false
```

## Constraints

- `-2^31 <= n <= 2^31 - 1`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сравни с предыдущей ступенью: что меняется, кроме делителя?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Рекурсия с делением на 3.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

n === 1 → true; n < 1 или `n % 3 !== 0` → false; иначе проверь n / 3.

</details>

## Solution

### Идея

Схема из «Halving to One»: степень тройки больше 1 делится на 3, и частное — тоже степень тройки.

Follow-up без циклов и рекурсии: наибольшая степень тройки в 32-битном диапазоне — `3^19 = 1162261467`; n > 0 — степень тройки, если `1162261467 % n === 0` (работает, потому что 3 — простое).

Через `Math.log(n) / Math.log(3)` проверять опасно: погрешность вещественных чисел даёт значения вроде 4.999999999.

```js
export function isThreePower(n) {
  if (n === 1) return true;
  if (n < 1 || n % 3 !== 0) return false;
  return isThreePower(n / 3);
}
```

На LeetCode функция называется `isPowerOfThree` — переименуй перед отправкой.

## Why it works

Если n делится на 3 и больше 1, n — степень тройки тогда и только тогда, когда n / 3 — степень тройки. n уменьшается втрое, и рекурсия доходит до базового случая.

## Complexity

- Время: O(log n).
- Память: O(log n) на стек.

## Common mistakes

- Проверка через логарифмы: ошибки округления.
- Не отсечь n ≤ 0.
