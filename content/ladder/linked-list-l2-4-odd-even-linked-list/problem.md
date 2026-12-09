---
id: linked-list-l2-4
title: Odd Positions First
source: { site: LeetCode, title: "Odd Even Linked List", url: https://leetcode.com/problems/odd-even-linked-list/, difficulty: medium }
pattern: linked-list
level: 2
order: 4
optional: true
timer_minutes: 35
function: oddPositionsFirst
signature: "oddPositionsFirst(head: ListNode | null): ListNode | null"
verified: true
---

## Statement

Reorder a singly linked list so that all nodes at odd positions (1st, 3rd, 5th, …) come first, followed by all nodes at even positions. Keep the relative order inside each group. Positions count from 1 and do not depend on values. Use O(1) extra memory.

## Examples

**Example 1**

```
Input:  head = [10, 20, 30, 40]
Output: [10, 30, 20, 40]
```

**Example 2**

```
Input:  head = [9, 1, 9]
Output: [9, 9, 1]
```

## Constraints

- `0 <= number of nodes <= 10^4`
- `-10^6 <= Node.val <= 10^6`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Можно ли собрать две отдельные цепочки и потом их склеить?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два хвоста: `odd` и `even`, плюс запомненная голова чётной цепочки.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока у `even` есть следующий: `odd.next = even.next`, `odd = odd.next`, `even.next = odd.next`, `even = even.next`. В конце `odd.next = evenHead`.

</details>

## Solution

### Идея

Расплетаем список на две цепочки: нечётные позиции и чётные. Узлы идут через один, поэтому каждый хвост цепляет узел, следующий за другим хвостом. Голову чётной цепочки запоминаем заранее и приклеиваем её к хвосту нечётной.

```js
export function oddPositionsFirst(head) {
  if (head === null) return null;
  let odd = head;
  let even = head.next;
  const evenHead = even;
  while (even !== null && even.next !== null) {
    odd.next = even.next;
    odd = odd.next;
    even.next = odd.next;
    even = even.next;
  }
  odd.next = evenHead;
  return head;
}
```

На LeetCode функция называется `oddEvenList` — переименуй перед отправкой.

## Why it works

Инвариант: `odd` — хвост цепочки нечётных позиций, `even` — хвост чётных, и `even.next` — первый необработанный узел (он на нечётной позиции). Каждая итерация переносит один нечётный и один чётный узел в свои цепочки.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Делить по чётности значений, а не позиций.
- Не запомнить `evenHead`: после перешивки до чётной цепочки не добраться.
- Условие цикла только `even !== null`: на нечётной длине упадёт на `even.next.next`.
