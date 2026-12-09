---
id: recursion-l2-3
title: Last One in the Circle
source: { site: LeetCode, title: "Find the Winner of the Circular Game", url: https://leetcode.com/problems/find-the-winner-of-the-circular-game/, difficulty: medium }
pattern: recursion
level: 2
order: 3
optional: true
timer_minutes: 35
function: lastPlayer
signature: "lastPlayer(n: number, k: number): number"
verified: true
---

## Statement

`n` players numbered `1` to `n` stand in a circle. Counting starts at player 1: count `k` players clockwise, including the one you start from; the `k`-th player leaves the circle. Counting continues from the player right after the one who left. The last remaining player wins. Return the winner's number.

## Examples

**Example 1**

```
Input:  n = 7, k = 3
Output: 4
```

**Example 2**

```
Input:  n = 4, k = 1
Output: 4
```

With `k = 1` players leave in order 1, 2, 3, so player 4 wins.

## Constraints

- `1 <= k <= n <= 500`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Симуляция массивом работает за O(n · k) или O(n²). Как связан победитель для n игроков с победителем для n − 1?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Рекурсия с перенумерацией: после первого выбывания остаётся та же игра на n − 1 игроков, только с другим началом счёта.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Нумерация с нуля: `f(1) = 0`, `f(n) = (f(n − 1) + k) % n`. Ответ — `f(n) + 1`.

</details>

## Solution

### 1. Симуляция

Массив игроков и индекс; выбывший удаляется `splice`, следующий счёт начинается с того же индекса. O(n²) из-за `splice` — для n ≤ 500 нормально и хороший первый ответ.

### 2. Рекурсия

Нумеруем с нуля. После выбывания игрока `(k − 1) % n` остаётся круг из n − 1 игроков, и счёт начинается с позиции `k % n`. Это та же задача размера n − 1, сдвинутая на k позиций. Если в меньшей игре побеждает позиция `f(n − 1)`, в исходной это `(f(n − 1) + k) % n`. Это задача Иосифа Флавия.

```js
export function lastPlayer(n, k) {
  return josephus(n, k) + 1;
}

function josephus(n, k) {
  if (n === 1) return 0;
  return (josephus(n - 1, k) + k) % n;
}
```

На LeetCode функция называется `findTheWinner` — переименуй перед отправкой.

## Why it works

Индукция по n: для одного игрока победитель — позиция 0. Для n игроков после первого выбывания нумерация меньшей игры сдвинута на k относительно исходной, поэтому перевод `(f(n − 1) + k) % n` даёт позицию победителя в исходном круге.

## Complexity

- Время: O(n).
- Память: O(n) на стек (итеративно — O(1)).

## Common mistakes

- Смешать нумерацию с нуля и с единицы: прибавлять 1 нужно один раз, в самом конце.
- В симуляции начинать следующий счёт с индекса `i + 1`: после `splice` следующий игрок уже стоит на `i`.
