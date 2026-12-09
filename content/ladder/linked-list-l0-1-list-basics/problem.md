---
id: linked-list-l0-1
title: Walk the Chain
source: { site: Original, title: "Linked List Basics", url: null, difficulty: easy }
pattern: linked-list
level: 0
order: 1
optional: true
timer_minutes: 10
function: lengthAndSum
signature: "lengthAndSum(head: ListNode | null): [number, number]"
verified: true
---

## Statement

A singly linked list is made of `ListNode` objects with fields `val` and `next` (see `lib/structures.js`); `head` is its first node or `null` for an empty list.

Walk the list once and return a pair `[length, sum]`: the number of nodes and the sum of their values. Do not convert the list to an array.

In examples the list is written as an array of values from head to tail.

## Examples

**Example 1**

```
Input:  head = [3, 1, 4]
Output: [3, 8]
```

**Example 2**

```
Input:  head = []
Output: [0, 0]
```

## Constraints

- `0 <= number of nodes <= 10^4`
- `-1000 <= Node.val <= 1000`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как перейти от одного узла к следующему и как понять, что список кончился?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Указатель `node`, который идёт от `head` по `next`, пока не станет `null`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Цикл `while (node !== null)`: увеличь счётчик, добавь `node.val` к сумме, сдвинь `node = node.next`.

</details>

## Solution

### Идея

Базовый обход списка: указатель начинается с `head` и сдвигается по `next`. Конец списка — `null`, поэтому пустой список (`head === null`) обрабатывается тем же циклом без отдельной ветки.

Этот цикл — каркас почти всех задач на списки: меняется только то, что делаем с текущим узлом.

```js
export function lengthAndSum(head) {
  let length = 0;
  let sum = 0;
  for (let node = head; node !== null; node = node.next) {
    length++;
    sum += node.val;
  }
  return [length, sum];
}
```

## Why it works

Перед каждой итерацией `node` — первый ещё не посчитанный узел, а `length` и `sum` описывают все узлы до него. Когда `node` становится `null`, посчитаны все.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Условие `node.next !== null`: последний узел не попадёт в подсчёт, а на пустом списке будет TypeError.
- Рекурсивный обход: на 10⁴ узлах близко к пределу стека вызовов V8.
