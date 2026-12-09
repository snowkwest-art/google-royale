---
id: linked-list-l1-1
title: Skip the Closed Stops
source: { site: LeetCode, title: "Remove Linked List Elements", url: https://leetcode.com/problems/remove-linked-list-elements/, difficulty: easy }
pattern: linked-list
level: 1
order: 1
optional: true
timer_minutes: 20
function: removeStops
signature: "removeStops(head: ListNode | null, closed: number): ListNode | null"
verified: true
---

## Statement

A bus route is a singly linked list of stop numbers. Stop `closed` is shut for repairs and may appear several times on the route. Remove every node with value `closed` and return the new head (it may change, and the list may become empty).

## Examples

**Example 1**

```
Input:  head = [5, 3, 5, 8], closed = 5
Output: [3, 8]
```

**Example 2**

```
Input:  head = [9, 9], closed = 9
Output: []
```

## Constraints

- `0 <= number of nodes <= 10^4`
- `1 <= Node.val, closed <= 50`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Чем удаление первого узла отличается от удаления узла в середине?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Фиктивный узел (dummy) перед головой.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Создай `dummy` с `next = head`, иди указателем `prev` от `dummy`: если `prev.next.val === closed` — перешей `prev.next`, иначе сдвинь `prev`. Верни `dummy.next`.

</details>

## Solution

### Идея

Чтобы удалить узел, нужно изменить `next` у его предыдущего. У головы предыдущего нет — отсюда отдельные ветки и ошибки. Фиктивный узел `dummy` перед головой даёт предыдущий узел всем, и голова удаляется тем же кодом. Ответ — `dummy.next`.

```js
export function removeStops(head, closed) {
  const dummy = new ListNode(0, head);
  let prev = dummy;
  while (prev.next !== null) {
    if (prev.next.val === closed) prev.next = prev.next.next;
    else prev = prev.next;
  }
  return dummy.next;
}
```

На LeetCode функция называется `removeElements` — переименуй перед отправкой.

## Why it works

Инвариант: от `dummy` до `prev` закрытых остановок нет. Каждый шаг либо выбрасывает `prev.next`, либо сдвигает `prev` на проверенный узел.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Вернуть исходный `head`, хотя его удалили.
- Сдвигать `prev` после удаления: подряд идущие закрытые остановки останутся.
