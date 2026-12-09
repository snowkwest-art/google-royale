---
id: recursion-l1-3
title: Logic Circuit Tree
source: { site: LeetCode, title: "Evaluate Boolean Binary Tree", url: https://leetcode.com/problems/evaluate-boolean-binary-tree/, difficulty: easy }
pattern: recursion
level: 1
order: 3
optional: true
timer_minutes: 20
function: evaluateCircuit
signature: "evaluateCircuit(root: TreeNode): boolean"
verified: true
---

## Statement

A logic circuit is a full binary tree of `TreeNode` objects (`val`, `left`, `right`; see `lib/structures.js`):

- a leaf has value `0` (false) or `1` (true);
- an inner node has value `2` (OR) or `3` (AND) and exactly two children.

Return the boolean value of the root. In examples the tree is written in level order, with `null` for missing children.

## Examples

**Example 1**

```
Input:  root = [3, 2, 1, 0, 1]
Output: true
```

AND(OR(false, true), true) = true.

**Example 2**

```
Input:  root = [3, 2, 0, 1, 1]
Output: false
```

AND(OR(true, true), false) = false.

## Constraints

- `1 <= number of nodes <= 1000`
- Every node has 0 or 2 children; leaves hold 0 or 1, inner nodes hold 2 or 3.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Что нужно знать о детях, чтобы вычислить значение узла?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Рекурсия в порядке «сначала дети, потом узел» (post-order).

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Лист — `val === 1`. Иначе посчитай левое и правое поддерево и объедини через `||` (2) или `&&` (3).

</details>

## Solution

### Идея

Значение узла зависит только от значений его поддеревьев — классическая рекурсия по дереву. Базовый случай — лист: его значение известно сразу. Это разогрев перед деревьями W6, где почти каждая задача устроена так же.

```js
export function evaluateCircuit(root) {
  if (root.left === null) return root.val === 1;
  const left = evaluateCircuit(root.left);
  const right = evaluateCircuit(root.right);
  return root.val === 2 ? left || right : left && right;
}
```

На LeetCode функция называется `evaluateTree` — переименуй перед отправкой.

## Why it works

Индукция по высоте дерева: значение листа верно по определению; если значения обоих поддеревьев посчитаны верно, операция узла даёт верное значение для него.

## Complexity

- Время: O(n).
- Память: O(h) на стек, h — высота дерева.

## Common mistakes

- Проверять лист по `val < 2`, но забыть, что у листа нет детей, и обращаться к `root.left.val`.
- Вернуть 0/1 вместо `true`/`false`.
- Короткое замыкание `evaluate(left) || evaluate(right)` — верно и даже быстрее, но в разборе важно понимать, что правое поддерево может не вычисляться.
