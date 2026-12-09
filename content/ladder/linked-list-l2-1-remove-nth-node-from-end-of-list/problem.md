---
id: linked-list-l2-1
title: Drop From the End
source: { site: LeetCode, title: "Remove Nth Node From End of List", url: https://leetcode.com/problems/remove-nth-node-from-end-of-list/, difficulty: medium }
pattern: linked-list
level: 2
order: 1
optional: true
timer_minutes: 35
function: dropFromEnd
signature: "dropFromEnd(head: ListNode, k: number): ListNode | null"
verified: true
---

## Statement

Remove the `k`-th node from the end of a singly linked list (`k = 1` is the last node) and return the head.

Follow-up: do it in one pass.

## Examples

**Example 1**

```
Input:  head = [6, 7, 8, 9], k = 4
Output: [7, 8, 9]
```

**Example 2**

```
Input:  head = [6, 7, 8, 9], k = 1
Output: [6, 7, 8]
```

## Constraints

- `1 <= number of nodes <= 30`
- `1 <= k <= number of nodes`
- `0 <= Node.val <= 100`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как за один проход узнать, где стоит k-й с конца, не зная длины?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя на фиксированном расстоянии плюс `dummy`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Передний указатель уходит на k шагов вперёд от `dummy`. Потом оба идут вместе, пока передний не дойдёт до последнего узла. Задний стоит перед удаляемым — перешей его `next`.

</details>

## Solution

### 1. Два прохода

Посчитать длину `n`, затем дойти до узла номер `n − k` (перед удаляемым) и перешить ссылку.

### 2. Один проход

Держим два указателя с разрывом k узлов. Когда передний стоит на последнем узле, задний — ровно перед k-м с конца. `dummy` перед головой нужен на случай `k = n`: удаляется голова, и у неё нет предыдущего узла.

```js
export function dropFromEnd(head, k) {
  const dummy = new ListNode(0, head);
  let front = dummy;
  let back = dummy;
  for (let i = 0; i < k; i++) front = front.next;
  while (front.next !== null) {
    front = front.next;
    back = back.next;
  }
  back.next = back.next.next;
  return dummy.next;
}
```

На LeetCode функция называется `removeNthFromEnd` — переименуй перед отправкой.

## Why it works

Между `back` и `front` всегда k узлов. Когда `front` — последний узел, после `back` идут ровно k узлов, и первый из них — k-й с конца.

## Complexity

- Время: O(n), один проход.
- Память: O(1).

## Common mistakes

- Без `dummy`: при `k = n` (удалить голову) код падает или удаляет не тот узел.
- Ошибка на единицу в разрыве: проверь на списке из одного узла с `k = 1`.
