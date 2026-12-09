---
id: binary-search-l1-3
title: Square Tiles
source: { site: LeetCode, title: "Valid Perfect Square", url: https://leetcode.com/problems/valid-perfect-square/, difficulty: easy }
pattern: binary-search
level: 1
order: 3
optional: true
timer_minutes: 20
function: isSquareNumber
signature: "isSquareNumber(tiles: number): boolean"
verified: true
---

## Statement

You have `tiles` identical square tiles. Return `true` if they can be laid out as one complete square (`k × k` for some integer `k`). `Math.sqrt`, `**` and `Math.pow` are not allowed.

## Examples

**Example 1**

```
Input:  tiles = 49
Output: true
```

**Example 2**

```
Input:  tiles = 50
Output: false
```

## Constraints

- `1 <= tiles <= 2^31 - 1`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как свести задачу к поиску k с `k * k === tiles`?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Бинарный поиск по k на `[1, tiles]`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Классический поиск: `mid * mid` равно — true, меньше — вправо, больше — влево. Отрезок опустел — false.

</details>

## Solution

### Идея

`k * k` растёт вместе с k, поэтому ищем k бинарным поиском, как элемент в отсортированном массиве квадратов, только сам массив не строим. Достаточно искать до `min(tiles, 46341)`, но и `[1, tiles]` — всего ~31 шаг.

```js
export function isSquareNumber(tiles) {
  let lo = 1;
  let hi = tiles;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const square = mid * mid;
    if (square === tiles) return true;
    if (square < tiles) lo = mid + 1;
    else hi = mid - 1;
  }
  return false;
}
```

На LeetCode функция называется `isPerfectSquare` — переименуй перед отправкой.

## Why it works

Если подходящее k существует, оно всегда внутри `[lo, hi]`: отбрасываются только значения, чей квадрат точно меньше или точно больше. Пустой отрезок значит, что k нет.

## Complexity

- Время: O(log n).
- Память: O(1).

## Common mistakes

- Сравнивать вещественные числа: `Math.sqrt` запрещён, а `Number.isInteger(x ** 0.5)` — тоже обход условия.
- Перебор k до n — O(√n), на интервью ждут O(log n).
