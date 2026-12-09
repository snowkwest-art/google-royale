---
id: linked-list-l0-3
title: Dedupe a Sorted Chain
source: { site: LeetCode, title: "Remove Duplicates from Sorted List", url: https://leetcode.com/problems/remove-duplicates-from-sorted-list/, difficulty: easy }
pattern: linked-list
level: 0
order: 3
optional: true
timer_minutes: 10
function: dedupeSorted
signature: "dedupeSorted(head: ListNode | null): ListNode | null"
verified: true
---

## Statement

`head` is a singly linked list sorted in non-decreasing order. Remove nodes so that every value appears once, keeping the list sorted, and return the head. Change `next` links; do not create new nodes.

## Examples

**Example 1**

```
Input:  head = [2, 2, 2, 5]
Output: [2, 5]
```

**Example 2**

```
Input:  head = [1, 4, 4, 6, 6]
Output: [1, 4, 6]
```

## Constraints

- `0 <= number of nodes <= 300`
- `-100 <= Node.val <= 100`
- The list is sorted in non-decreasing order.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Где в отсортированном списке стоят одинаковые значения?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Один указатель `node` и перешивка `node.next`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока `node.next` существует: если его значение равно `node.val` — выкинь его (`node.next = node.next.next`), иначе сдвинь `node`.

</details>

## Solution

### Идея

В отсортированном списке дубликаты стоят подряд. Стоим на узле и смотрим на следующий: совпал — пропускаем его перешивкой `next` и **не сдвигаемся**, потому что за ним может быть ещё один такой же. Не совпал — идём дальше.

```js
export function dedupeSorted(head) {
  let node = head;
  while (node !== null && node.next !== null) {
    if (node.next.val === node.val) node.next = node.next.next;
    else node = node.next;
  }
  return head;
}
```

На LeetCode функция называется `deleteDuplicates` — переименуй перед отправкой.

## Why it works

Инвариант: от `head` до `node` все значения уникальны. Узел-дубликат выбрасывается сразу, поэтому, когда `node` сдвигается, его следующий узел точно больше.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Сдвигать `node` после удаления: из трёх одинаковых подряд останутся два.
- Не проверить `head === null` перед обращением к `head.next`.
