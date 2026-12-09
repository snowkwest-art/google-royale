---
id: linked-list-l1-2
title: Mirror Chain
source: { site: LeetCode, title: "Palindrome Linked List", url: https://leetcode.com/problems/palindrome-linked-list/, difficulty: easy }
pattern: linked-list
level: 1
order: 2
optional: true
timer_minutes: 20
function: isMirrorChain
signature: "isMirrorChain(head: ListNode): boolean"
verified: true
---

## Statement

Return `true` if the values of a singly linked list read the same from head to tail and from tail to head.

Follow-up: can you do it in O(n) time and O(1) extra memory?

## Examples

**Example 1**

```
Input:  head = [3, 7, 3]
Output: true
```

**Example 2**

```
Input:  head = [4, 4, 5]
Output: false
```

## Constraints

- `1 <= number of nodes <= 10^5`
- `0 <= Node.val <= 9`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Простой путь — скопировать значения в массив. Для O(1) памяти: какую половину списка нужно прочитать задом наперёд?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Быстрый и медленный указатели, затем разворот второй половины.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Найди середину (slow/fast), разверни список от середины, сравни узлы с начала и с конца развёрнутой половины, пока она не кончится.

</details>

## Solution

### 1. Массив

Скопировать значения в массив и проверить палиндром двумя указателями. O(n) памяти — для интервью нормальный первый ответ.

### 2. O(1) памяти

1. `slow` идёт на шаг, `fast` на два; когда `fast` дошёл до конца, `slow` — в середине (для нечётной длины средний узел уходит во вторую половину, сравнение его не задевает).
2. Разворачиваем список от `slow` (задача w03-03).
3. Сравниваем первую половину и развёрнутую вторую, пока вторая не кончится.

Хорошая привычка — вернуть список в исходный вид вторым разворотом, если вызывающий код его ещё использует.

```js
export function isMirrorChain(head) {
  let slow = head;
  let fast = head;
  while (fast !== null && fast.next !== null) {
    slow = slow.next;
    fast = fast.next.next;
  }
  let left = head;
  let right = reverse(slow);
  while (right !== null) {
    if (left.val !== right.val) return false;
    left = left.next;
    right = right.next;
  }
  return true;
}

function reverse(head) {
  let prev = null;
  while (head !== null) {
    const next = head.next;
    head.next = prev;
    prev = head;
    head = next;
  }
  return prev;
}
```

На LeetCode функция называется `isPalindrome` — переименуй перед отправкой.

## Why it works

После разворота вторая половина читается с конца исходного списка. Узел первой половины, на который указывает `left`, всё ещё ведёт в середину, поэтому сравнение идёт пара за парой: k-й с начала против k-го с конца.

## Complexity

- Время: O(n).
- Память: O(1) (вариант с массивом — O(n)).

## Common mistakes

- Сравнивать, пока не кончится `left`: в первой половине на узел больше, и `right` станет `null` раньше.
- Сравнивать строки `JSON.stringify` прямого и обратного массива — работает, но на интервью ждут разбор указателей.
- Рекурсивная проверка с конца: на 10⁵ узлах переполнит стек.
