---
id: binary-search-l1-4
title: Staircase of Blocks
source: { site: LeetCode, title: "Arranging Coins", url: https://leetcode.com/problems/arranging-coins/, difficulty: easy }
pattern: binary-search
level: 1
order: 4
optional: true
timer_minutes: 20
function: completeRows
signature: "completeRows(blocks: number): number"
verified: true
---

## Statement

A child builds a staircase from `blocks` toy blocks: row 1 has 1 block, row 2 has 2 blocks, and so on, each row one block longer than the previous. The last row may stay incomplete. Return the number of complete rows.

## Examples

**Example 1**

```
Input:  blocks = 10
Output: 4
```

**Example 2**

```
Input:  blocks = 6
Output: 3
```

## Constraints

- `1 <= blocks <= 2^31 - 1`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сколько блоков нужно на k полных рядов?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Бинарный поиск по ответу: последнее k с `k(k + 1) / 2 <= blocks`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Ищи на `[0, blocks]`, условие `mid * (mid + 1) / 2 <= blocks` — иди вправо и запоминай `mid`.

</details>

## Solution

### Идея

На k полных рядов уходит `1 + 2 + … + k = k(k + 1) / 2` блоков — значение растёт с k. Ответ — последнее k, где оно не больше `blocks`: бинарный поиск по ответу, как в «Integer Square Root».

Перебор рядов по одному даёт O(√n) — около 65 тысяч шагов на максимуме; это работает, но интервьюер спросит про O(log n). Есть и формула через квадратный корень, но бинарный поиск надёжнее объяснить.

```js
export function completeRows(blocks) {
  let lo = 0;
  let hi = blocks;
  let best = 0;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if ((mid * (mid + 1)) / 2 <= blocks) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}
```

На LeetCode функция называется `arrangeCoins` — переименуй перед отправкой.

## Why it works

Условие монотонно: если хватает на k рядов, хватает и на меньшее число. Поиск сохраняет инвариант «`best` — лучший проверенный ответ, остальные кандидаты в `[lo, hi]`».

## Complexity

- Время: O(log n).
- Память: O(1).

## Common mistakes

- Вернуть `lo` после цикла: он на единицу больше ответа.
- Посчитать неполный ряд как полный.
