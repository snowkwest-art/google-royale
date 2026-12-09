---
id: linked-list-l1-3
title: Where the Routes Merge
source: { site: LeetCode, title: "Intersection of Two Linked Lists", url: https://leetcode.com/problems/intersection-of-two-linked-lists/, difficulty: easy }
pattern: linked-list
level: 1
order: 3
optional: true
timer_minutes: 20
function: mergePoint
signature: "mergePoint(headA: ListNode | null, headB: ListNode | null): ListNode | null"
verified: true
---

## Statement

Two singly linked lists may merge: from some node on, they share the same node objects up to the end. Return the first shared node, or `null` if the lists never merge. Do not change the lists.

Examples describe the lists by three arrays: list A is `a` followed by `shared`, list B is `b` followed by `shared`, and the `shared` part is the same nodes in both lists. Your function receives only the two heads. Equal values do not mean a shared node — compare nodes, not values.

## Examples

**Example 1**

```
Input:  a = [3, 7], b = [9], shared = [2, 6]
Output: the node with value 2
```

**Example 2**

```
Input:  a = [6, 2], b = [2], shared = [9]
Output: the node with value 9
```

The `2` in list A and the `2` in list B are different nodes; the first shared node holds `9`.

## Constraints

- `0 <= a.length, b.length, shared.length <= 3 · 10^4`
- `1 <= Node.val <= 10^5`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если бы списки были одинаковой длины, как найти общий узел за один проход?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Выравнивание длин: либо посчитать длины, либо два указателя, которые меняют список в конце.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

`p` идёт по A, затем перескакивает на голову B; `q` — по B, затем на голову A. Оба пройдут `a + b + shared` шагов и встретятся на первом общем узле (или оба станут `null`).

</details>

## Solution

### 1. Set

Положить все узлы A в `Set` (узлы, не значения), идти по B до первого узла из множества. O(n + m) времени и O(n) памяти.

### 2. Два указателя, O(1) памяти

Длины частей до слияния — `a` и `b`. Указатель `p` проходит A (`a + shared`), затем начинает B и через `b` шагов оказывается на первом общем узле — всего `a + shared + b` шагов. Указатель `q` симметрично проходит то же число шагов. Поэтому они приходят на первый общий узел одновременно. Если общего нет, оба одновременно станут `null`.

```js
export function mergePoint(headA, headB) {
  let p = headA;
  let q = headB;
  while (p !== q) {
    p = p === null ? headB : p.next;
    q = q === null ? headA : q.next;
  }
  return p;
}
```

На LeetCode функция называется `getIntersectionNode` — переименуй перед отправкой.

## Why it works

Оба указателя делают одинаковое число шагов `a + b + shared` до первого общего узла. До этого они не могут совпасть: совпадение означало бы общий узел раньше. Без общей части оба через `a + b` шагов (плюс переходы) равны `null`, и цикл заканчивается.

## Complexity

- Время: O(n + m).
- Память: O(1) (вариант с `Set` — O(n)).

## Common mistakes

- Сравнивать значения `p.val === q.val`: одинаковые значения бывают и до слияния.
- Перескакивать на чужую голову с `p.next === null` вместо `p === null`: без общей части цикл не закончится.
