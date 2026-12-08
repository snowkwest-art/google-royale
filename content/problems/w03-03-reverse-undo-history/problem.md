---
id: w03-03
title: Reverse Undo History
source: { site: LeetCode, title: Reverse Linked List, url: https://leetcode.com/problems/reverse-linked-list/, difficulty: easy }
week: W3
date: "2027-01-20"
phase: 1
format: solo
patterns: [linked-list]
prerequisites: [big-o]
timer_minutes: 40
function: reverseHistory
signature: "reverseHistory(head: ListNode | null): ListNode | null"
verified: true
---

## Statement

A text editor stores its undo history as a singly linked list, from the oldest action to the newest. To display the most recent actions first, the list has to be reversed.

Reverse the list in place by changing the `next` links, and return the new head. Do not rewrite node values.

`ListNode` has the fields `val` and `next`. In the examples, a list is written as an array of its values.

## Examples

**Example 1**

```
Input:  head = [3, 8, 1, 6]
Output: [6, 1, 8, 3]
```

**Example 2**

```
Input:  head = [42]
Output: [42]
```

**Example 3**

```
Input:  head = [9, 4]
Output: [4, 9]
```

## Constraints

- The number of nodes is in `[0, 2 * 10^5]`.
- `-10^9 <= Node.val <= 10^9`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Что должно случиться с указателем `next` каждого узла?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Три указателя — `prev`, `curr`, `next` — итеративный разворот по одной стрелке за шаг.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока `curr` не null: запомни `next = curr.next`, разверни стрелку `curr.next = prev`, сдвинь `prev = curr` и `curr = next`. Новая голова — `prev`.

</details>

## Solution

### 1. Полный перебор

Складываем значения в массив и записываем их обратно в обратном порядке. O(n) времени, но O(n) памяти, и мы переписываем значения, а условие это запрещает: на интервью почти всегда просят перецепить узлы.

```js
function reverseHistory(head) {
  const values = [];
  for (let node = head; node; node = node.next) values.push(node.val);
  let node = head;
  while (node) {
    node.val = values.pop();
    node = node.next;
  }
  return head;
}
```

### 2. Оптимизация

Рекурсивный разворот: развернуть хвост `head.next`, потом сделать `head.next.next = head` и `head.next = null`. Решение короткое, но тратит O(n) стека: на 2·10⁵ узлах JS упадёт с `RangeError`, хвостовой оптимизации в V8 нет. Итеративная версия разворачивает стрелки по одной и тратит O(1) памяти.

### 3. Итоговое решение

```js
export function reverseHistory(head) {
  let prev = null;
  let curr = head;
  while (curr) {
    const next = curr.next;
    curr.next = prev;
    prev = curr;
    curr = next;
  }
  return prev;
}
```

## Why it works

Инвариант: `prev` — голова уже развёрнутой части, `curr` — голова ещё не тронутой части, и эти части не пересекаются. Каждый шаг переносит один узел из нетронутой части в начало развёрнутой. Когда `curr` становится null, развёрнута вся цепочка, и её голова — `prev`.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Не сохранить `curr.next` до перестановки стрелки — остаток списка теряется.
- Вернуть `head` вместо `prev`: старая голова теперь хвост.
- Рекурсия на длинном списке — переполнение стека.
- В рекурсивной версии забыть `head.next = null`: два последних узла образуют цикл.

## Follow-ups

<details>
<summary>Reverse only the nodes from position left to position right.</summary>

Доходим до узла перед `left` (фиктивная голова убирает особый случай `left = 1`), разворачиваем `right − left + 1` узлов тем же циклом и подшиваем оба конца: узел перед отрезком указывает на новую голову отрезка, старая голова отрезка — на узел после него. O(n), O(1).

</details>

<details>
<summary>Reverse the list in groups of k nodes; a shorter tail stays as is.</summary>

Повторяем разворот отрезка: сначала проверяем, что впереди есть k узлов, затем разворачиваем их и подшиваем к предыдущей группе. O(n), O(1). На LeetCode это hard (Reverse Nodes in k-Group).

</details>

<details>
<summary>Write the recursive version. What is its memory cost in JavaScript?</summary>

O(n) на стек вызовов. В V8 (Chrome, Node) хвостовой оптимизации нет, а стек вмещает порядка 10⁴ вызовов, так что на длинных списках будет `RangeError`. Для интервью — хорошая тема: показать, что знаешь, когда рекурсия опасна.

</details>

## Re-solve checklist

- **Идея:** `prev` / `curr` / `next`; разворачиваем по одной стрелке.
- **Главный краевой случай:** пустой список и один узел; сохранить `next` до перестановки.
- **Сложность:** O(n) по времени, O(1) по памяти.
