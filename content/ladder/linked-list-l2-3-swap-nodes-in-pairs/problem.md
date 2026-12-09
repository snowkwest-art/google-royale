---
id: linked-list-l2-3
title: Swap Neighbours
source: { site: LeetCode, title: "Swap Nodes in Pairs", url: https://leetcode.com/problems/swap-nodes-in-pairs/, difficulty: medium }
pattern: linked-list
level: 2
order: 3
optional: true
timer_minutes: 35
function: swapNeighbours
signature: "swapNeighbours(head: ListNode | null): ListNode | null"
verified: true
---

## Statement

Swap every two adjacent nodes of a singly linked list — the 1st with the 2nd, the 3rd with the 4th, and so on — and return the new head. A last node without a pair stays in place. Rearrange the nodes themselves; changing `val` fields is not allowed.

## Examples

**Example 1**

```
Input:  head = [5, 6, 7, 8, 9]
Output: [6, 5, 8, 7, 9]
```

**Example 2**

```
Input:  head = [4, 2]
Output: [2, 4]
```

## Constraints

- `0 <= number of nodes <= 100`
- `0 <= Node.val <= 100`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сколько ссылок `next` меняется при обмене одной пары и чья ссылка указывает на эту пару?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

`dummy` и указатель `prev` на узел перед текущей парой.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пара `first = prev.next`, `second = first.next`: `first.next = second.next`, `second.next = first`, `prev.next = second`; затем `prev = first`.

</details>

## Solution

### Идея

Обмен пары меняет три ссылки: у узла перед парой, у первого и у второго узла пары. Узел перед первой парой — `dummy`. После обмена `first` стоит вторым, он и становится «узлом перед следующей парой».

Рисуй стрелки на бумаге: в задачах на перешивку порядок присваиваний — главный источник ошибок.

```js
export function swapNeighbours(head) {
  const dummy = new ListNode(0, head);
  let prev = dummy;
  while (prev.next !== null && prev.next.next !== null) {
    const first = prev.next;
    const second = first.next;
    first.next = second.next;
    second.next = first;
    prev.next = second;
    prev = first;
  }
  return dummy.next;
}
```

На LeetCode функция называется `swapPairs` — переименуй перед отправкой.

## Why it works

Инвариант: до `prev` включительно все пары уже обменяны, а `prev.next` — начало необработанной части. Три присваивания обменивают одну пару и сохраняют связь с остатком списка.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Порядок присваиваний: если сначала `second.next = first`, ссылка на остаток списка теряется.
- Менять местами `val` вместо узлов — запрещено условием.
