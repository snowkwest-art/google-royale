---
id: two-pointers-l2-2
title: Kayak Rental
source: { site: LeetCode, title: "Boats to Save People", url: https://leetcode.com/problems/boats-to-save-people/, difficulty: medium }
pattern: two-pointers
level: 2
order: 2
optional: true
timer_minutes: 35
function: minKayaks
signature: "minKayaks(weights: number[], limit: number): number"
verified: true
---

## Statement

A group rents kayaks. Each kayak carries at most two people, and their total weight must not exceed `limit`. `weights[i]` is the weight of person `i`; nobody is heavier than `limit`.

Return the minimum number of kayaks needed for the whole group.

## Examples

**Example 1**

```
Input:  weights = [70, 50, 80, 50], limit = 100
Output: 3
```

**Example 2**

```
Input:  weights = [40, 60], limit = 100
Output: 1
```

## Constraints

- `1 <= weights.length <= 5 * 10^4`
- `1 <= weights[i] <= limit <= 3 * 10^4`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

С кем выгоднее всего посадить самого тяжёлого человека?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Сортировка и два указателя: самый лёгкий и самый тяжёлый.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Тяжёлый плывёт всегда. Если лёгкий помещается к нему — сажай обоих и сдвигай оба указателя, иначе тяжёлый плывёт один. Считай каяки.

</details>

## Solution

### Идея

Самый тяжёлый человек точно занимает каяк. Посадить к нему стоит самого лёгкого: если не влезает лёгкий, не влезет никто. Если влезает — выгоднее отдать его именно тяжёлому, чем кому-то, кто и так поместился бы с другими. Сортируем с компаратором и идём двумя указателями.

```js
export function minKayaks(weights, limit) {
  const w = [...weights].sort((a, b) => a - b);
  let light = 0;
  let heavy = w.length - 1;
  let kayaks = 0;
  while (light <= heavy) {
    if (w[light] + w[heavy] <= limit) light++;
    heavy--;
    kayaks++;
  }
  return kayaks;
}
```

На LeetCode функция называется `numRescueBoats` — переименуй перед отправкой.

## Why it works

Жадный выбор безопасен: в любом оптимальном решении можно поменять напарника самого тяжёлого на самого лёгкого, не увеличив число каяков. Значит, каждый шаг не хуже оптимального, и в сумме получается минимум.

## Complexity

- Время: O(n log n) на сортировку, сам проход O(n).
- Память: O(n) на копию; O(1), если сортировать вход на месте.

## Common mistakes

- `sort()` без компаратора: веса сортируются как строки.
- `light < heavy` вместо `<=`: последний человек без пары не получает каяк.
- Сажать вместе двух самых лёгких: это не минимизирует общее число каяков.
