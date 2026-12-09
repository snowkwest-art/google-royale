---
id: hash-map-l1-2
title: Common Tags
source: { site: LeetCode, title: "Intersection of Two Arrays", url: https://leetcode.com/problems/intersection-of-two-arrays/, difficulty: easy }
pattern: hash-map
level: 1
order: 2
optional: true
timer_minutes: 20
function: commonTags
signature: "commonTags(a: number[], b: number[]): number[]"
verified: true
---

## Statement

Two articles are tagged with numeric tag IDs; a list may contain the same ID more than once. Return every tag ID that appears in both lists, each ID exactly once. The order of the result does not matter.

## Examples

**Example 1**

```
Input:  a = [3, 8, 8, 1], b = [8, 2, 3, 3]
Output: [3, 8]
```

**Example 2**

```
Input:  a = [5, 6], b = [7]
Output: []
```

## Constraints

- `0 <= a.length, b.length <= 10^5`
- `0 <= a[i], b[i] <= 10^9`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Повторы в ответе не нужны. Какая структура хранит только уникальные значения?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

`Set` из первого массива.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пройди по второму массиву: если элемент есть в `Set`, добавь его в ответ и удали из `Set`, чтобы не добавить второй раз.

</details>

## Solution

### Идея

`Set` из первого списка отвечает на вопрос «есть ли ID в первой статье» за O(1). Проходим по второму списку; найденный ID кладём в ответ и сразу удаляем из множества — так повтор во втором списке не попадёт в ответ дважды.

```js
export function commonTags(a, b) {
  const inA = new Set(a);
  const out = [];
  for (const x of b) {
    if (inA.has(x)) {
      out.push(x);
      inA.delete(x);
    }
  }
  return out;
}
```

На LeetCode функция называется `intersection` — переименуй перед отправкой.

## Why it works

ID попадает в ответ, только если он есть в `a` (проверка `Set`) и встретился в `b`. После добавления он удаляется из множества, поэтому каждый общий ID выводится ровно один раз.

## Complexity

- Время: O(n + m).
- Память: O(n) на множество.

## Common mistakes

- Повторы в ответе: на `[2, 2, 2]` и `[2]` нужно вернуть `[2]`.
- `a.includes(x)` внутри цикла по `b` — O(n · m), перф-тест такое не пропустит.
- Сортировать и сравнивать порядок ответа: порядок по условию не важен.
