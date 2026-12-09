---
id: recursion-l2-1
title: Fast Power
source: { site: LeetCode, title: "Pow(x, n)", url: https://leetcode.com/problems/powx-n/, difficulty: medium }
pattern: recursion
level: 2
order: 1
optional: true
timer_minutes: 35
function: fastPower
signature: "fastPower(x: number, n: number): number"
verified: true
---

## Statement

Compute `x` raised to the integer power `n`, where `n` may be negative or very large. `Math.pow` and `**` are not allowed. Answers are compared with a small relative tolerance.

## Examples

**Example 1**

```
Input:  x = 3, n = 5
Output: 243
```

**Example 2**

```
Input:  x = 0.5, n = -3
Output: 8
```

## Constraints

- `-100 < x < 100`
- `-2^31 <= n <= 2^31 - 1`
- `n` is an integer; if `x === 0`, then `n > 0`.
- `-10^4 <= x^n <= 10^4`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Умножать x на себя n раз — до 2·10⁹ умножений. Как из `x^(n/2)` получить `x^n`?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Возведение в степень делением пополам (fast exponentiation).

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

`half = pow(x, ⌊n/2⌋)`; для чётного n ответ `half * half`, для нечётного — ещё `* x`. Отрицательное n: `1 / pow(x, -n)`.

</details>

## Solution

### Идея

`x^n = (x^(n/2))²` для чётного n и `x · (x^((n−1)/2))²` для нечётного. Каждый вызов вдвое уменьшает показатель — глубина рекурсии около 31.

Отрицательный показатель: `x^(−n) = 1 / x^n`. В Java/C++ `-n` для `n = −2^31` переполняется; в JS `-n` — обычное число 2147483648, но `n >> 1` для него уже не работает (побитовые операции 32-битные). Поэтому делим через `Math.floor(n / 2)`.

```js
export function fastPower(x, n) {
  if (n < 0) return 1 / fastPower(x, -n);
  if (n === 0) return 1;
  const half = fastPower(x, Math.floor(n / 2));
  return n % 2 === 0 ? half * half : half * half * x;
}
```

На LeetCode функция называется `myPow` — переименуй перед отправкой.

## Why it works

Индукция по n: для n = 0 ответ 1; если `half` равно `x^⌊n/2⌋`, то `half²` равно `x^n` для чётного n и `x^(n−1)` для нечётного, и умножение на x исправляет последний случай.

## Complexity

- Время: O(log n).
- Память: O(log n) на стек.

## Common mistakes

- Цикл из n умножений: до 2·10⁹ шагов.
- Два рекурсивных вызова `pow(x, n/2) * pow(x, n/2)` вместо одного: снова O(n).
- `n >> 1` при `n = 2^31`: побитовый сдвиг даёт отрицательное число.
