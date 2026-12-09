---
id: linked-list-l2-2
title: Add Reversed Digits
source: { site: LeetCode, title: "Add Two Numbers", url: https://leetcode.com/problems/add-two-numbers/, difficulty: medium }
pattern: linked-list
level: 2
order: 2
optional: true
timer_minutes: 35
function: addReversed
signature: "addReversed(l1: ListNode, l2: ListNode): ListNode"
verified: true
---

## Statement

Two non-negative integers are stored as singly linked lists of digits in reverse order: the head holds the ones digit. Return their sum as a list in the same format. The numbers can have up to 100 digits, so do not convert them to `Number`.

## Examples

**Example 1**

```
Input:  l1 = [5, 1], l2 = [7, 2]
Output: [2, 4]
```

15 + 27 = 42.

**Example 2**

```
Input:  l1 = [9, 9], l2 = [1]
Output: [0, 0, 1]
```

99 + 1 = 100.

## Constraints

- `1 <= number of nodes in each list <= 100`
- `0 <= Node.val <= 9`
- No leading zeros, except the number 0 itself.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как складывают числа столбиком и почему обратный порядок цифр здесь удобен?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя, перенос (carry) и `dummy` для результата.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока есть цифры хотя бы в одном списке или перенос: сумма = цифра1 + цифра2 + carry, новый узел `sum % 10`, `carry = Math.floor(sum / 10)`.

</details>

## Solution

### Идея

Сложение столбиком идёт от младших разрядов — а они как раз в голове списков. Идём по обоим спискам одновременно; если один кончился, его цифра — 0. Перенос после последних цифр даёт ещё один узел.

Перевод в `Number` ломается после 2⁵³ (≈ 16 цифр), а через `BigInt` — работает, но обходит суть задачи.

```js
export function addReversed(l1, l2) {
  const dummy = new ListNode(0);
  let tail = dummy;
  let carry = 0;
  while (l1 !== null || l2 !== null || carry > 0) {
    const sum = (l1?.val ?? 0) + (l2?.val ?? 0) + carry;
    tail.next = new ListNode(sum % 10);
    tail = tail.next;
    carry = Math.floor(sum / 10);
    l1 = l1?.next ?? null;
    l2 = l2?.next ?? null;
  }
  return dummy.next;
}
```

На LeetCode функция называется `addTwoNumbers` — переименуй перед отправкой.

## Why it works

После k шагов построенные k узлов — младшие k цифр суммы, а `carry` — перенос в следующий разряд. Цикл не заканчивается, пока остаётся хоть одна цифра или перенос.

## Complexity

- Время: O(max(n, m)).
- Память: O(max(n, m)) на результат.

## Common mistakes

- Забыть последний перенос: `[9,9] + [1]` даст `[0,0]` вместо `[0,0,1]`.
- Перевести списки в `Number`: на длинных числах теряется точность.
