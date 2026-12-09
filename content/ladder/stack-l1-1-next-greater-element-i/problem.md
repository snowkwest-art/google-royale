---
id: stack-l1-1
title: Next Taller Building
source: { site: LeetCode, title: "Next Greater Element I", url: https://leetcode.com/problems/next-greater-element-i/, difficulty: easy }
pattern: stack
level: 1
order: 1
optional: true
timer_minutes: 20
function: nextTaller
signature: "nextTaller(queries: number[], heights: number[]): number[]"
verified: true
---

## Statement

`heights` lists distinct building heights along a street, from west to east. `queries` is a subset of these heights. For every queried building, find the first building to its east that is taller and return that height, or `-1` if there is none. Answers go in the order of `queries`.

## Examples

**Example 1**

```
Input:  queries = [5, 2], heights = [2, 7, 5, 9]
Output: [9, 7]
```

**Example 2**

```
Input:  queries = [9], heights = [2, 7, 5, 9]
Output: [-1]
```

## Constraints

- `1 <= queries.length <= heights.length <= 1000`
- All values in `heights` are distinct; every query occurs in `heights`.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как за один проход по улице найти «следующий выше» сразу для всех зданий?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Монотонный стек плюс `Map` «высота → следующий выше».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Иди по `heights`; пока текущее здание выше вершины стека, снимай вершину и записывай для неё ответ — текущую высоту. Затем положи текущее в стек. Для запросов читай ответы из `Map`, по умолчанию −1.

</details>

## Solution

### Идея

Перебор «для каждого запроса искать справа» — O(n · m). Монотонный стек находит ответ для всех зданий за один проход: в стеке лежат здания, для которых «следующий выше» ещё не найден, по убыванию высоты. Новое здание закрывает все более низкие вершины стека.

```js
export function nextTaller(queries, heights) {
  const next = new Map();
  const stack = [];
  for (const h of heights) {
    while (stack.length > 0 && stack[stack.length - 1] < h) next.set(stack.pop(), h);
    stack.push(h);
  }
  return queries.map((q) => next.get(q) ?? -1);
}
```

На LeetCode функция называется `nextGreaterElement` — переименуй перед отправкой.

## Why it works

Инвариант: стек убывает снизу вверх. Здание снимается в момент, когда встречается первое более высокое справа — это и есть его ответ. Оставшиеся в стеке не имеют более высоких справа.

## Complexity

- Время: O(n + m) — каждое здание кладётся и снимается один раз.
- Память: O(n).

## Common mistakes

- Перебор вправо для каждого запроса: O(n · m), а на похожих задачах с n = 10⁵ — слишком медленно.
- Хранить в стеке индексы и путать их с высотами (здесь удобнее высоты, потому что они различны).
