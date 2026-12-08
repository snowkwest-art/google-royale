---
id: w03-04
title: Looping Playlist
source: { site: LeetCode, title: Linked List Cycle, url: https://leetcode.com/problems/linked-list-cycle/, difficulty: easy }
week: W3
date: "2027-01-21"
phase: 1
format: group
patterns: [linked-list, two-pointers]
prerequisites: [big-o]
timer_minutes: 25
function: playlistLoops
signature: "playlistLoops(head: ListNode | null): boolean"
verified: true
---

## Statement

A music app keeps a playlist as a singly linked list of tracks. Because of a bug, the `next` link of some track may point back to an earlier track, and then playback never ends.

Given the head of the playlist, decide whether it loops. Try to use O(1) extra memory.

In the examples, the input is described by `values` and `pos`: the tail node links back to the node at index `pos`, or to nothing when `pos = -1`. Your function only receives the head node; `pos` is used to build the input.

## Examples

**Example 1**

```
Input:  values = [4, 7, 1, 9], pos = 1
Output: true
```

The last track (9) links back to track 7.

**Example 2**

```
Input:  values = [6, 2], pos = -1
Output: false
```

**Example 3**

```
Input:  values = [8], pos = 0
Output: true
```

A single track that links to itself.

## Constraints

- The number of nodes is in `[0, 2 * 10^5]`.
- `-10^9 <= Node.val <= 10^9`
- `pos` is `-1` or a valid index of the list.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если цикл есть, обход по `next` никогда не закончится. Как это заметить, не запоминая все пройденные узлы?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя с разной скоростью: медленный и быстрый (алгоритм Флойда, «черепаха и заяц»).

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

`slow` делает 1 шаг, `fast` — 2. Если `fast` или `fast.next` стал null, цикла нет. Если после шага `slow === fast`, цикл есть.

</details>

## Solution

### 1. Полный перебор

Запоминаем пройденные узлы в `Set` (по ссылке, не по значению). Встретили узел повторно — цикл. O(n) времени и O(n) памяти.

```js
function playlistLoops(head) {
  const seen = new Set();
  for (let node = head; node; node = node.next) {
    if (seen.has(node)) return true;
    seen.add(node);
  }
  return false;
}
```

### 2. Оптимизация

Чтобы обойтись без памяти, пустим по списку двух бегунов. Если цикла нет, быстрый просто упрётся в конец. Если цикл есть, оба рано или поздно окажутся внутри него, и там быстрый догоняет медленного на один узел за шаг — встреча неизбежна.

### 3. Итоговое решение

```js
export function playlistLoops(head) {
  let slow = head;
  let fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) return true;
  }
  return false;
}
```

## Why it works

Без цикла `fast` доходит до null примерно за n/2 шагов, и мы возвращаем `false`. С циклом длины L: когда оба указателя внутри цикла, расстояние от `slow` до `fast` по ходу движения каждый шаг уменьшается на 1 по модулю L. Значит, не позже чем через L шагов оно станет нулём, и указатели встретятся. Всего шагов O(n).

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Сравнивать значения вместо ссылок: на списке `[5, 5, 5]` без цикла такое решение ответит `true`.
- Обращаться к `fast.next.next`, не проверив `fast.next`: `TypeError` на списке чётной длины.
- Начать с `fast = head.next` и сравнивать до первого шага, не продумав условие цикла, — легко получить ошибку на единицу.
- Помечать посещённые узлы полем `node.visited = true`: работает, но портит входные данные.

## Follow-ups

<details>
<summary>Return the node where the cycle begins.</summary>

Вторая фаза Флойда: после встречи ставим один указатель в `head` и двигаем оба по одному шагу — они встретятся в начале цикла. Почему: если до цикла a шагов, а встреча на расстоянии b от его начала, то a ≡ L − b (mod L), где L — длина цикла.

</details>

<details>
<summary>What is the length of the cycle?</summary>

От точки встречи идём одним указателем, пока не вернёмся в неё же, и считаем шаги. O(L).

</details>

<details>
<summary>Where else does Floyd's algorithm apply without an explicit list?</summary>

В любой последовательности вида x → f(x) на конечном множестве: «счастливые числа», поиск повторяющегося числа в массиве из чисел 1..n без дополнительной памяти (Find the Duplicate Number), генераторы псевдослучайных чисел.

</details>

## Re-solve checklist

- **Идея:** медленный на 1, быстрый на 2; встретились — цикл, быстрый упёрся в null — цикла нет.
- **Главный краевой случай:** пустой список, один узел с петлёй на себя, одинаковые значения без цикла — сравниваем ссылки.
- **Сложность:** O(n) по времени, O(1) по памяти.
