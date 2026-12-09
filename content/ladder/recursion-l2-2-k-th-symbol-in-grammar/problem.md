---
id: recursion-l2-2
title: Signal Rows
source: { site: LeetCode, title: "K-th Symbol in Grammar", url: https://leetcode.com/problems/k-th-symbol-in-grammar/, difficulty: medium }
pattern: recursion
level: 2
order: 2
optional: true
timer_minutes: 35
function: kthSignal
signature: "kthSignal(n: number, k: number): number"
verified: true
---

## Statement

A signal generator builds rows of bits. Row 1 is `0`. Each next row is made from the previous one by replacing every `0` with `01` and every `1` with `10`. So row 2 is `01` and row 3 is `0110`.

Return the `k`-th bit (1-indexed) of row `n`. Row 30 has more than 500 million bits, so do not build it.

## Examples

**Example 1**

```
Input:  n = 4, k = 5
Output: 1
```

Row 4 is `01101001`; its 5th bit is `1`.

**Example 2**

```
Input:  n = 3, k = 3
Output: 1
```

## Constraints

- `1 <= n <= 30`
- `1 <= k <= 2^(n - 1)`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как первая половина строки n связана со строкой n − 1? А вторая половина?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Рекурсия по n: позиция в строке n сводится к позиции в строке n − 1.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Длина строки n — `2^(n−1)`, половина — `2^(n−2)`. Если k в первой половине — ответ как в строке n − 1 на позиции k; иначе — инвертированный бит строки n − 1 на позиции `k − half`.

</details>

## Solution

### Идея

Строка n — это строка n − 1, за которой идёт её инверсия (проверь на `0110` → `01101001`). Значит, k-й бит строки n:

- в первой половине — тот же, что k-й бит строки n − 1;
- во второй — инверсия бита на позиции `k − half` строки n − 1.

Каждый шаг уменьшает n на 1 — глубина не больше 30, и строку строить не нужно. Follow-up для любопытных: ответ равен чётности числа единиц в двоичной записи `k − 1`.

```js
export function kthSignal(n, k) {
  if (n === 1) return 0;
  const half = 2 ** (n - 2);
  if (k <= half) return kthSignal(n - 1, k);
  return 1 - kthSignal(n - 1, k - half);
}
```

На LeetCode функция называется `kthGrammar` — переименуй перед отправкой.

## Why it works

Индукция по n с наблюдением «строка n = строка n − 1 + её инверсия»: первая половина копирует предыдущую строку, вторая её инвертирует, поэтому сведение позиции сохраняет ответ.

## Complexity

- Время: O(n).
- Память: O(n) на стек.

## Common mistakes

- Строить строку целиком: 2²⁹ символов не поместятся в память и время.
- Индексация с нуля вместо единицы.
- Сводить к позиции `Math.ceil(k / 2)` без учёта, левый это бит пары или правый, — частая ошибка в альтернативном решении через родителя.
