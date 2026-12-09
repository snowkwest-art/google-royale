---
id: sliding-window-l1-1
title: Paint the Fence
source: { site: LeetCode, title: "Minimum Recolors to Get K Consecutive Black Blocks", url: https://leetcode.com/problems/minimum-recolors-to-get-k-consecutive-black-blocks/, difficulty: easy }
pattern: sliding-window
level: 1
order: 1
optional: true
timer_minutes: 20
function: minRepaints
signature: "minRepaints(fence: string, k: number): number"
verified: true
---

## Statement

A fence is a row of boards described by `fence`: `'B'` is a black board, `'W'` a white one. A painter can repaint a white board black in one operation.

Return the minimum number of repaints needed to get at least one run of `k` consecutive black boards.

## Examples

**Example 1**

```
Input:  fence = "WBBWWBBWBW", k = 7
Output: 3
```

**Example 2**

```
Input:  fence = "WBWBBBW", k = 2
Output: 0
```

## Constraints

- `1 <= k <= fence.length <= 100`
- `fence[i]` is `'W'` or `'B'`.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если выбрать, где будет чёрный отрезок, сколько перекрашиваний понадобится?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно фиксированной ширины k, состояние — число белых досок в окне.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Посчитай белые в первом окне, затем при сдвиге прибавляй вошедшую белую и вычитай вышедшую; ответ — минимум по окнам.

</details>

## Solution

### Идея

Для выбранного отрезка из k досок перекрасить нужно ровно его белые доски. Значит, ответ — минимальное число белых досок среди всех окон ширины k. Счётчик белых обновляется при сдвиге за O(1), как сумма в шаблоне 1 конспекта «Скользящее окно».

```js
export function minRepaints(fence, k) {
  let white = 0;
  for (let i = 0; i < k; i++) if (fence[i] === 'W') white++;
  let best = white;
  for (let right = k; right < fence.length; right++) {
    if (fence[right] === 'W') white++;
    if (fence[right - k] === 'W') white--;
    best = Math.min(best, white);
  }
  return best;
}
```

На LeetCode функция называется `minimumRecolors` — переименуй перед отправкой.

## Why it works

Счётчик `white` после каждого шага равен числу белых досок в окне `[right - k + 1, right]`, а перекрасить нужно ровно их. Минимум по всем окнам — минимум по всем возможным положениям чёрного отрезка.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Не учесть первое окно в минимуме: если лучшее окно — самое левое, ответ получится больше.
- Считать чёрные доски и возвращать максимум, забыв вычесть из k.
- Окно шириной k + 1 из-за индекса `right - k + 1` при вычитании.
