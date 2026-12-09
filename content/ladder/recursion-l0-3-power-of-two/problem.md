---
id: recursion-l0-3
title: Halving to One
source: { site: LeetCode, title: "Power of Two", url: https://leetcode.com/problems/power-of-two/, difficulty: easy }
pattern: recursion
level: 0
order: 3
optional: true
timer_minutes: 10
function: isTwoPower
signature: "isTwoPower(n: number): boolean"
verified: true
---

## Statement

Return `true` if the integer `n` equals `2^k` for some integer `k >= 0`.

## Examples

**Example 1**

```
Input:  n = 64
Output: true
```

**Example 2**

```
Input:  n = 0
Output: false
```

## Constraints

- `-2^31 <= n <= 2^31 - 1`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если n — степень двойки и n > 1, что можно сказать про n / 2?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Рекурсия с делением на 2 и тремя базовыми случаями.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

n === 1 → true; n < 1 или нечётное → false; иначе проверь n / 2.

</details>

## Solution

### 1. Рекурсия

Степень двойки больше 1 чётна, и её половина — тоже степень двойки. Делим, пока не дойдём до 1 (да) или до нечётного/неположительного числа (нет). Глубина — не больше 31.

### 2. Битовый трюк

У степени двойки в двоичной записи ровно одна единица, поэтому `n & (n - 1)` обнуляет её: `n > 0 && (n & (n - 1)) === 0`. Проверка `n > 0` обязательна: для `n = -2^31` выражение `n & (n - 1)` в JS тоже даёт 0.

```js
export function isTwoPower(n) {
  if (n === 1) return true;
  if (n < 1 || n % 2 !== 0) return false;
  return isTwoPower(n / 2);
}
```

На LeetCode функция называется `isPowerOfTwo` — переименуй перед отправкой.

## Why it works

Если n чётное и больше 1, то n — степень двойки тогда и только тогда, когда n / 2 — степень двойки. Каждый вызов уменьшает n вдвое, поэтому рекурсия доходит до базового случая.

## Complexity

- Время: O(log n).
- Память: O(log n) на стек (битовый вариант — O(1)).

## Common mistakes

- Забыть, что 1 = 2⁰ — степень двойки.
- Не отсечь 0 и отрицательные: 0 % 2 === 0, и рекурсия на нуле не закончится.
- Битовый трюк без `n > 0`: −2³¹ считается степенью двойки.
