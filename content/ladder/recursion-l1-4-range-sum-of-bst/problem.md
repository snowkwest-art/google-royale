---
id: recursion-l1-4
title: Prices in a Range
source: { site: LeetCode, title: "Range Sum of BST", url: https://leetcode.com/problems/range-sum-of-bst/, difficulty: easy }
pattern: recursion
level: 1
order: 4
optional: true
timer_minutes: 20
function: rangeTotal
signature: "rangeTotal(root: TreeNode | null, low: number, high: number): number"
verified: true
---

## Statement

A binary search tree stores distinct prices: for every node, all values in its left subtree are smaller and all values in its right subtree are larger. Return the sum of all prices `p` with `low <= p <= high`. In examples the tree is written in level order.

## Examples

**Example 1**

```
Input:  root = [8, 4, 12, 2, 6, 10, 14], low = 5, high = 11
Output: 24
```

6 + 8 + 10 = 24.

**Example 2**

```
Input:  root = [8, 4, 12, 2, 6, 10, 14], low = 1, high = 3
Output: 2
```

## Constraints

- `1 <= number of nodes <= 2 · 10^4`
- `1 <= Node.val, low, high <= 10^5`
- `low <= high`
- The tree is a valid BST; the tree height is at most 1000.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какие поддеревья можно не посещать, зная свойство BST?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Рекурсия по дереву с отсечением веток.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Если `val < low` — ответ только в правом поддереве; если `val > high` — только в левом; иначе `val` + оба поддерева. Пустое дерево — 0.

</details>

## Solution

### Идея

Простая рекурсия обходит все узлы и суммирует подходящие — O(n), уже верно. Свойство BST позволяет отсекать ветки: если цена узла меньше `low`, всё его левое поддерево ещё меньше — туда не идём. Симметрично для `high`. В худшем случае это всё ещё O(n), но на узких диапазонах обход гораздо короче.

```js
export function rangeTotal(root, low, high) {
  if (root === null) return 0;
  if (root.val < low) return rangeTotal(root.right, low, high);
  if (root.val > high) return rangeTotal(root.left, low, high);
  return root.val + rangeTotal(root.left, low, high) + rangeTotal(root.right, low, high);
}
```

На LeetCode функция называется `rangeSumBST` — переименуй перед отправкой.

## Why it works

Отсекаются только поддеревья, где по свойству BST все значения вне диапазона. Все остальные узлы посещаются, и каждый подходящий учитывается ровно один раз.

## Complexity

- Время: O(n) в худшем случае.
- Память: O(h) на стек.

## Common mistakes

- Отсекать не ту сторону: при `val < low` уходить влево.
- Не учитывать границы включительно.
- Рекурсия на вырожденном дереве глубиной 2·10⁴ переполнит стек — поэтому в условии высота ограничена; в общем случае нужен явный стек.
