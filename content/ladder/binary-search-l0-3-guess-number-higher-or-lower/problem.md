---
id: binary-search-l0-3
title: Guess the Price
source: { site: LeetCode, title: "Guess Number Higher or Lower", url: https://leetcode.com/problems/guess-number-higher-or-lower/, difficulty: easy }
pattern: binary-search
level: 0
order: 3
optional: true
timer_minutes: 10
function: guessPrice
signature: "guessPrice(n: number, guess: (x: number) => -1 | 0 | 1): number"
verified: true
---

## Statement

A game show host picked a secret price `pick` from `1` to `n`. You can call `guess(x)`, which answers:

- `-1` if the secret price is lower than `x`;
- `1` if it is higher than `x`;
- `0` if `x` is the secret price.

Return the secret price. Each call costs time on air, so use at most about `log2(n) + 1` calls. In examples, `pick` is shown only to describe the hidden answer; your function receives `n` and `guess`.

## Examples

**Example 1**

```
Input:  n = 100, pick = 37
Output: 37
```

**Example 2**

```
Input:  n = 2147483647, pick = 2147483647
Output: 2147483647
```

## Constraints

- `1 <= pick <= n <= 2^31 - 1`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какой ответ хоста позволяет выбросить половину оставшихся цен?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Бинарный поиск по отрезку `[1, n]` с ответом-сравнением вместо массива.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока `lo <= hi`: `mid` — середина, `r = guess(mid)`; 0 — ответ, −1 — `hi = mid - 1`, 1 — `lo = mid + 1`. Середину считай без переполнения `>>`.

</details>

## Solution

### Идея

Массива нет, но есть упорядоченный отрезок `[1, n]` и сравнение через `guess`. Каждый ответ отрезает половину — это бинарный поиск.

Ловушка JS: `(lo + hi) >> 1` переводит сумму в 32-битное целое со знаком. При `n = 2^31 − 1` сумма больше `2^31 − 1`, и середина становится отрицательной. Безопасно: `lo + Math.floor((hi - lo) / 2)` (`hi - lo` не превышает `2^31 − 1`, поэтому и `lo + ((hi - lo) >> 1)` тоже работает).

```js
export function guessPrice(n, guess) {
  let lo = 1;
  let hi = n;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const answer = guess(mid);
    if (answer === 0) return mid;
    if (answer < 0) hi = mid - 1;
    else lo = mid + 1;
  }
  return -1; // unreachable when pick is in [1, n]
}
```

На LeetCode функция называется `guessNumber` — переименуй перед отправкой.

## Why it works

Инвариант: секретная цена всегда в `[lo, hi]`. Ответ −1 исключает `mid` и всё правее, ответ 1 — `mid` и всё левее. Отрезок сокращается вдвое, поэтому вызовов не больше ⌊log₂ n⌋ + 1.

## Complexity

- Время: O(log n) вызовов `guess`.
- Память: O(1).

## Common mistakes

- `(lo + hi) >> 1` при больших n: отрицательная середина и бесконечный цикл.
- Перепутать смысл −1 и 1: −1 значит «загаданное меньше твоего x».
- Линейный перебор: 2·10⁹ вызовов.
