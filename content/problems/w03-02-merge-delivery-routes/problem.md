---
id: w03-02
title: Merge Delivery Routes
source: { site: LeetCode, title: Merge Two Sorted Lists, url: https://leetcode.com/problems/merge-two-sorted-lists/, difficulty: easy }
week: W3
date: "2027-01-19"
phase: 1
format: group
patterns: [linked-list]
prerequisites: [big-o]
timer_minutes: 25
function: mergeRoutes
signature: "mergeRoutes(a: ListNode | null, b: ListNode | null): ListNode | null"
verified: true
---

## Statement

Two couriers each keep their delivery stops as a singly linked list sorted by scheduled time in non-decreasing order. Node values are the scheduled times.

Merge both routes into one linked list that is also sorted in non-decreasing order, and return its head. Build the result by relinking the existing nodes rather than creating new ones.

`ListNode` has the fields `val` and `next`. In the examples, a list is written as an array of its values.

## Examples

**Example 1**

```
Input:  a = [1, 4, 9], b = [2, 3, 10]
Output: [1, 2, 3, 4, 9, 10]
```

**Example 2**

```
Input:  a = [], b = [5, 5]
Output: [5, 5]
```

**Example 3**

```
Input:  a = [2, 2], b = [2]
Output: [2, 2, 2]
```

Equal times are allowed in both lists.

## Constraints

- The number of nodes in each list is in `[0, 10^5]`.
- `-10^9 <= Node.val <= 10^9`
- Both lists are sorted in non-decreasing order.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какой узел станет первым в результате? А какой будет следующим?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Фиктивная голова (dummy) и указатель на хвост результата — тогда не нужен особый случай для первого узла.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока оба списка непусты, прицепляй к хвосту меньший из двух текущих узлов и сдвигай этот список. Когда один список кончился, прицепи остаток другого целиком.

</details>

## Solution

### 1. Полный перебор

Собираем все значения в массив, сортируем и строим новый список. O(N log N) времени, O(N) памяти, и узлы создаются заново, а условие просит перецеплять существующие.

```js
function mergeRoutes(a, b) {
  const values = [];
  for (let node = a; node; node = node.next) values.push(node.val);
  for (let node = b; node; node = node.next) values.push(node.val);
  values.sort((x, y) => x - y);
  const dummy = new ListNode();
  let tail = dummy;
  for (const v of values) {
    tail.next = new ListNode(v);
    tail = tail.next;
  }
  return dummy.next;
}
```

### 2. Оптимизация

Оба списка уже отсортированы, значит, это шаг слияния из merge sort: наименьший из оставшихся элементов всегда стоит в голове одного из двух списков.

Рекурсивная версия выглядит красиво: `a.next = mergeRoutes(a.next, b)`. Но глубина рекурсии равна длине результата. В JS стек вмещает порядка 10⁴ вызовов, поэтому на 2·10⁵ узлах будет `RangeError: Maximum call stack size exceeded`. Перф-тест это проверяет, так что нужна итеративная версия.

### 3. Итоговое решение

```js
export function mergeRoutes(a, b) {
  const dummy = new ListNode();
  let tail = dummy;
  while (a && b) {
    if (a.val <= b.val) {
      tail.next = a;
      a = a.next;
    } else {
      tail.next = b;
      b = b.next;
    }
    tail = tail.next;
  }
  tail.next = a ?? b;
  return dummy.next;
}
```

## Why it works

Инвариант: цепочка от `dummy` до `tail` отсортирована и содержит все уже взятые узлы, причём каждый из них не больше любого оставшегося. Меньшая из двух голов — минимум среди оставшихся, поэтому, прицепив её, инвариант сохраняем. Когда один список кончился, остаток второго уже отсортирован и не меньше хвоста — его можно прицепить целиком.

## Complexity

- Время: O(n + m).
- Память: O(1) — только перецепляем указатели.

## Common mistakes

- Забыть прицепить остаток после цикла: хвост одного из списков теряется.
- Рекурсия на длинных списках: переполнение стека в JS.
- Создавать новые узлы вместо перецепления существующих — противоречит условию.
- Обойтись без фиктивной головы и запутаться в выборе первого узла.

## Follow-ups

<details>
<summary>Merge k sorted lists instead of two.</summary>

Куча из k голов: достаём минимум, прицепляем, кладём в кучу его `next`. O(N log k). Другой вариант — попарное слияние по принципу «разделяй и властвуй», тоже O(N log k). Эта задача будет на W14.

</details>

<details>
<summary>One route is sorted ascending and the other descending. What changes?</summary>

Разворачиваем убывающий список за O(n) (задача W3 про разворот) и сливаем как обычно. Вся работа остаётся линейной.

</details>

<details>
<summary>Drop duplicate times while merging.</summary>

Перед тем как прицепить узел, сравниваем его значение со значением `tail`. Если равны, узел пропускаем. С фиктивной головой нужно аккуратно обработать самый первый узел: например, сравнивать, только если `tail !== dummy`.

</details>

## Re-solve checklist

- **Идея:** фиктивная голова и хвост; прицепляем меньший из двух узлов, в конце — остаток целиком.
- **Главный краевой случай:** один или оба списка пусты; рекурсия на 2·10⁵ узлах переполняет стек.
- **Сложность:** O(n + m) по времени, O(1) по памяти.
