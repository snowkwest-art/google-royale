---
id: sliding-window-l1-3
title: Circular Code
source: { site: LeetCode, title: "Defuse the Bomb", url: https://leetcode.com/problems/defuse-the-bomb/, difficulty: easy }
pattern: sliding-window
level: 1
order: 3
optional: true
timer_minutes: 20
function: circularCode
signature: "circularCode(code: number[], k: number): number[]"
verified: true
---

## Statement

A lock shows a circular array `code`: after the last element comes the first one again. To open it, replace every element at the same time:

- if `k > 0`, with the sum of the next `k` elements;
- if `k < 0`, with the sum of the previous `-k` elements;
- if `k == 0`, with `0`.

Return the new array. Do not change `code`.

## Examples

**Example 1**

```
Input:  code = [5, 7, 1, 4], k = 3
Output: [12, 10, 16, 13]
```

**Example 2**

```
Input:  code = [1, 2, 3, 4], k = 0
Output: [0, 0, 0, 0]
```

**Example 3**

```
Input:  code = [2, 4, 9, 3], k = -2
Output: [12, 5, 6, 13]
```

## Constraints

- `1 <= code.length <= 100`
- `1 <= code[i] <= 100`
- `-(n - 1) <= k <= n - 1`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Для соседних позиций суммы почти совпадают. Где начинается и кончается окно для позиции i?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно фиксированной ширины |k| на кольце: индексы по модулю n.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для k > 0 окно позиции 0 — индексы `[1, k]`, для k < 0 — `[n + k, n − 1]`. Посчитай его сумму, затем для каждого следующего i сдвигай обе границы на один шаг по модулю n.

</details>

## Solution

### Идея

Ответ для позиции i — сумма окна из |k| элементов, а окна соседних позиций сдвинуты на один шаг. Кольцо обрабатываем индексами по модулю n: `(j % n + n) % n`. Сначала считаем сумму окна позиции 0, затем при переходе к i + 1 прибавляем элемент, вошедший справа, и вычитаем вышедший слева.

```js
export function circularCode(code, k) {
  const n = code.length;
  const out = new Array(n).fill(0);
  if (k === 0) return out;
  let start = k > 0 ? 1 : n + k; // window of position 0: [start, end]
  let end = k > 0 ? k : n - 1;
  let sum = 0;
  for (let j = start; j <= end; j++) sum += code[j % n];
  for (let i = 0; i < n; i++) {
    out[i] = sum;
    sum -= code[start % n];
    start++;
    end++;
    sum += code[end % n];
  }
  return out;
}
```

На LeetCode функция называется `decrypt` — переименуй перед отправкой.

## Why it works

Перед записью `out[i]` переменная `sum` равна сумме окна `[start, end]` позиции i: на позиции 0 это проверено напрямую, а сдвиг обеих границ на один шаг переводит окно позиции i в окно позиции i + 1. Взятие по модулю отражает кольцо.

## Complexity

- Время: O(n).
- Память: O(n) на ответ.

## Common mistakes

- `j % n` для отрицательного j в JS отрицательно (`-1 % 4 === -1`): для k < 0 окно лучше задавать неотрицательными индексами, как здесь `n + k`.
- Менять `code` на месте: следующие позиции прочитают уже заменённые значения, а замена должна быть одновременной.
- Включить в окно сам элемент i: по условию суммируются только следующие или предыдущие.
