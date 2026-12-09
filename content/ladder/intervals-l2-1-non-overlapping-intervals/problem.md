---
id: intervals-l2-1
title: Cancel the Fewest
source: { site: LeetCode, title: "Non-overlapping Intervals", url: https://leetcode.com/problems/non-overlapping-intervals/, difficulty: medium }
pattern: intervals
level: 2
order: 1
optional: true
timer_minutes: 35
function: cancelFewest
signature: "cancelFewest(meetings: [number, number][]): number"
verified: true
---

## Statement

A room has requests `meetings[i] = [start, end]`. Here a meeting occupies `[start, end)`: one meeting may start exactly when another ends.

Return the minimum number of requests to cancel so that the remaining meetings do not overlap.

## Examples

**Example 1**

```
Input:  meetings = [[1, 2], [2, 3], [3, 4], [1, 3]]
Output: 1
```

**Example 2**

```
Input:  meetings = [[1, 2], [1, 2], [1, 2]]
Output: 2
```

**Example 3**

```
Input:  meetings = [[1, 2], [2, 3]]
Output: 0
```

## Constraints

- `1 <= meetings.length <= 10^5`
- `-5 * 10^4 <= start < end <= 5 * 10^4`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Отменить как можно меньше — значит оставить как можно больше. Какую встречу выгоднее всего оставить первой?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Жадный выбор: сортировка по **концу**.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Отсортируй по концу; оставляй встречу, если она начинается не раньше конца последней оставленной, иначе отменяй. Ответ — число отменённых.

</details>

## Solution

### Идея

Минимум отмен = n − максимум непересекающихся встреч. Максимум набирается жадно: среди всех встреч лучше всего оставить ту, что **раньше всех кончается** — она оставляет больше всего времени для остальных. Затем то же для встреч, начинающихся после неё. Это шаблон 4 конспекта «Интервалы». Касание здесь не пересечение, поэтому сравнение `start >= lastEnd`.

Сортировка по началу не работает: длинная встреча с ранним началом вытеснит несколько коротких.

```js
export function cancelFewest(meetings) {
  const sorted = [...meetings].sort((a, b) => a[1] - b[1]);
  let kept = 0;
  let lastEnd = -Infinity;
  for (const [start, end] of sorted) {
    if (start >= lastEnd) {
      kept++;
      lastEnd = end;
    }
  }
  return meetings.length - kept;
}
```

На LeetCode функция называется `eraseOverlapIntervals` — переименуй перед отправкой.

## Why it works

Обмен: в любом оптимальном наборе первую встречу можно заменить встречей с самым ранним концом — она кончается не позже, поэтому с остальными не пересечётся, а размер набора не изменится. Дальше то же рассуждение применяется к встречам, начинающимся после неё.

## Complexity

- Время: O(n log n).
- Память: O(n) на копию.

## Common mistakes

- Сортировать по началу: на `[[1, 100], [2, 3], [4, 5]]` оставится одна встреча вместо двух.
- `start > lastEnd`: касающиеся встречи `[1, 2]` и `[2, 3]` по условию совместимы.
- Считать оставленные и вернуть их число вместо числа отменённых.
