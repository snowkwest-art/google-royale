---
id: hash-map-l0-3
title: Matching Socks
source: { site: LeetCode, title: "Number of Good Pairs", url: https://leetcode.com/problems/number-of-good-pairs/, difficulty: easy }
pattern: hash-map
level: 0
order: 3
optional: true
timer_minutes: 10
function: countMatchingPairs
signature: "countMatchingPairs(colors: number[]): number"
verified: true
---

## Statement

A drawer holds socks; `colors[i]` is the color code of sock `i`. Count how many pairs of positions `(i, j)` with `i < j` hold socks of the same color. Each pair of positions is counted once.

## Examples

**Example 1**

```
Input:  colors = [4, 7, 4, 4]
Output: 3
```

Pairs of positions (0, 2), (0, 3) and (2, 3).

**Example 2**

```
Input:  colors = [5, 6, 7]
Output: 0
```

## Constraints

- `0 <= colors.length <= 10^5`
- `1 <= colors[i] <= 10^9`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Цвет уже встретился k раз. Со сколькими прошлыми носками образует пару новый носок этого цвета?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

`Map` «цвет → сколько носков этого цвета уже видели».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого носка прибавь к ответу текущий счётчик его цвета, потом увеличь счётчик.

</details>

## Solution

### Идея

Перебор всех пар — O(n²). Быстрее заметить, что новый носок цвета c образует пары со всеми уже виденными носками того же цвета. Если держать их число в `Map`, каждый носок обрабатывается за O(1). Другой вариант — посчитать частоты и сложить k · (k − 1) / 2 по каждому цвету.

```js
export function countMatchingPairs(colors) {
  const seen = new Map();
  let pairs = 0;
  for (const c of colors) {
    const k = seen.get(c) ?? 0;
    pairs += k;
    seen.set(c, k + 1);
  }
  return pairs;
}
```

На LeetCode функция называется `numIdenticalPairs` — переименуй перед отправкой.

## Why it works

Каждая пара (i, j) с i < j учитывается ровно один раз — в момент обработки j, когда носок i уже посчитан в `seen`.

## Complexity

- Время: O(n).
- Память: O(k) для k различных цветов.

## Common mistakes

- Двойной цикл: на 10⁵ носках это 5·10⁹ сравнений.
- Сначала увеличить счётчик, потом прибавить: носок образует пару сам с собой.
- Считать упорядоченные пары: ответ получится вдвое больше.
