---
id: big-o-l1-1
title: Odometer Tick
source: { site: LeetCode, title: "Plus One", url: https://leetcode.com/problems/plus-one/, difficulty: easy }
pattern: big-o
level: 1
order: 1
optional: true
timer_minutes: 20
function: tickOdometer
signature: "tickOdometer(digits: number[]): number[]"
verified: true
---

## Statement

A mechanical odometer shows a non-negative integer as an array of digits, most significant digit first. The number has no leading zeros, except for the number 0 itself.

The car drives one more unit. Return the digits of the number plus one. The number can be far longer than `Number.MAX_SAFE_INTEGER`.

## Examples

**Example 1**

```
Input:  digits = [4, 0, 9]
Output: [4, 1, 0]
```

**Example 2**

```
Input:  digits = [9, 9]
Output: [1, 0, 0]
```

**Example 3**

```
Input:  digits = [0]
Output: [1]
```

## Constraints

- `1 <= digits.length <= 10^5`
- `0 <= digits[i] <= 9`
- No leading zeros, except for `[0]`.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как прибавляют единицу столбиком? С какой цифры начинают и когда останавливаются?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Проход с конца массива с переносом.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Иди справа налево: цифра меньше 9 — увеличь её и сразу верни ответ; цифра 9 — она становится 0, перенос идёт дальше. Прошёл все цифры — допиши 1 в начало.

</details>

## Solution

### Идея

Сложение столбиком: единица прибавляется к последней цифре. Девятка превращается в ноль и передаёт перенос влево. Первая цифра меньше 9 поглощает перенос — дальше ничего не меняется. Если все цифры были девятками, получается 1 и n нулей.

Перевести массив в число через `Number(digits.join(''))` нельзя: после 2⁵³ числа теряют точность.

```js
export function tickOdometer(digits) {
  const out = digits.slice();
  for (let i = out.length - 1; i >= 0; i--) {
    if (out[i] < 9) {
      out[i]++;
      return out;
    }
    out[i] = 0;
  }
  out.unshift(1);
  return out;
}
```

На LeetCode функция называется `plusOne` — переименуй перед отправкой.

## Why it works

Перенос распространяется только через девятки справа. Первая цифра меньше 9 при движении справа налево увеличивается на 1, и перенос гаснет — цифры левее не меняются. Если такой цифры нет, все девятки стали нулями, и слева появляется новая единица.

## Complexity

- Время: O(n) в худшем случае (все девятки), часто O(1).
- Память: O(n) на копию; если вход можно менять, O(1) кроме случая «все девятки».

## Common mistakes

- `Number(digits.join('')) + 1`: на числе длиннее 15–16 цифр ответ неверный (тест `precision-trap`).
- Забыть случай «все девятки»: `[9, 9]` должен стать `[1, 0, 0]`.
- Продолжать цикл после того, как перенос погашен, и испортить старшие цифры.
