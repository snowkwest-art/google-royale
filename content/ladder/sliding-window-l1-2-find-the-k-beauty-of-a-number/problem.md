---
id: sliding-window-l1-2
title: Digit Windows
source: { site: LeetCode, title: "Find the K-Beauty of a Number", url: https://leetcode.com/problems/find-the-k-beauty-of-a-number/, difficulty: easy }
pattern: sliding-window
level: 1
order: 2
optional: true
timer_minutes: 20
function: digitWindows
signature: "digitWindows(num: number, k: number): number"
verified: true
---

## Statement

Write `num` in decimal and slide a window of `k` digits over it. Each window reads as a number (leading zeros are allowed, so `"04"` is `4`).

Return how many windows give a non-zero number that divides `num` evenly. Windows at different positions are counted separately even if they read the same.

## Examples

**Example 1**

```
Input:  num = 240, k = 2
Output: 2
```

**Example 2**

```
Input:  num = 430043, k = 2
Output: 2
```

## Constraints

- `1 <= num <= 10^9`
- `1 <= k <= number of digits of num`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сколько окон из k цифр у числа из d цифр, и как получить число из окна?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно фиксированной ширины по строковой записи числа.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого i возьми `Number(str.slice(i, i + k))`; если оно не 0 и `num % value === 0` — увеличь счётчик.

</details>

## Solution

### Идея

Окон всего d − k + 1, где d ≤ 10, поэтому каждое окно можно честно прочитать через `slice`. Скользящее значение (умножить на 10, добавить новую цифру, отнять старшую) тоже работает, но при d ≤ 10 это лишняя сложность. Главное — не делить на ноль: окно `"00"` даёт 0.

```js
export function digitWindows(num, k) {
  const digits = String(num);
  let count = 0;
  for (let i = 0; i + k <= digits.length; i++) {
    const value = Number(digits.slice(i, i + k));
    if (value !== 0 && num % value === 0) count++;
  }
  return count;
}
```

На LeetCode функция называется `divisorSubstrings` — переименуй перед отправкой.

## Why it works

Цикл перебирает каждое окно из k цифр ровно один раз, `Number` читает его с ведущими нулями правильно, а проверка `value !== 0` исключает деление на ноль, которое в JS дало бы `NaN`, а не ошибку.

## Complexity

- Время: O(d·k), d ≤ 10 — фактически O(1).
- Память: O(d) на строку.

## Common mistakes

- Не проверить 0 явно: в JS `num % 0` даёт `NaN`, и окно случайно не посчитается, но на собеседовании и в других языках это деление на ноль.
- Отбрасывать окна с ведущим нулём: `"04"` — это 4, и он может делить число.
- Условие цикла `i + k < digits.length`: последнее окно пропускается.
