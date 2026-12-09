---
id: stack-l1-2
title: Stack From a Queue
source: { site: LeetCode, title: "Implement Stack using Queues", url: https://leetcode.com/problems/implement-stack-using-queues/, difficulty: easy }
pattern: stack
level: 1
order: 2
optional: true
timer_minutes: 20
class: StackFromQueue
signature: "new StackFromQueue(); push(x: number): void; pop(): number; top(): number; empty(): boolean"
verified: true
---

## Statement

Build a stack using only queue operations: add to the back, take from the front, look at the front, and get the size. Implement:

- `push(x)` — put `x` on top;
- `pop()` — remove and return the top element;
- `top()` — return the top element;
- `empty()` — return whether the stack is empty.

`pop` and `top` are called only on a non-empty stack.

## Examples

**Example 1**

```
Input:
  ["StackFromQueue", "push", "push", "top", "pop", "empty"]
  [[], [4], [9], [], [], []]
Output:
  [null, null, null, 9, 9, false]
```

**Example 2**

```
Input:
  ["StackFromQueue", "push", "pop", "empty"]
  [[], [7], [], []]
Output:
  [null, null, 7, true]
```

## Constraints

- `1 <= x <= 9`
- At most 100 calls in total.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Очередь отдаёт самый старый элемент, а стек — самый новый. Как сделать новый элемент самым старым?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Одна очередь и «прокрутка» после каждого `push`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

После добавления x в конец переложи из начала в конец все элементы, кроме x: теперь x стоит первым.

</details>

## Solution

### Идея

Держим очередь так, чтобы её начало было вершиной стека. После `push(x)` элемент x оказывается в конце — прокручиваем очередь: n − 1 раз берём элемент из начала и ставим в конец. Тогда `pop` и `top` — обычные операции с началом очереди.

Очередь здесь — массив и индекс головы: `shift()` в JS стоит O(n).

```js
class Queue {
  #items = [];
  #head = 0;

  enqueue(x) { this.#items.push(x); }
  dequeue() { return this.#items[this.#head++]; }
  front() { return this.#items[this.#head]; }
  get size() { return this.#items.length - this.#head; }
}

export class StackFromQueue {
  #q = new Queue();

  push(x) {
    this.#q.enqueue(x);
    for (let i = 1; i < this.#q.size; i++) this.#q.enqueue(this.#q.dequeue());
  }

  pop() { return this.#q.dequeue(); }

  top() { return this.#q.front(); }

  empty() { return this.#q.size === 0; }
}
```

На LeetCode класс называется `MyStack` — переименуй перед отправкой.

## Why it works

Инвариант: элементы в очереди идут от вершины стека к дну. Прокрутка после `push` ставит новый элемент в начало, сохраняя порядок остальных.

## Complexity

- `push`: O(n); `pop`, `top`, `empty`: O(1).
- Память: O(n).

## Common mistakes

- Использовать `pop()` массива — это операция стека, а не очереди.
- Прокручивать n раз вместо n − 1: новый элемент снова уходит в конец.
- `shift()` для снятия с начала: O(n) на операцию в JS.
