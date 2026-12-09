---
id: stack-l0-3
title: Deepest Bracket
source: { site: LeetCode, title: "Maximum Nesting Depth of the Parentheses", url: https://leetcode.com/problems/maximum-nesting-depth-of-the-parentheses/, difficulty: easy }
pattern: stack
level: 0
order: 3
optional: true
timer_minutes: 10
function: deepestNesting
signature: "deepestNesting(s: string): number"
verified: true
---

## Statement

`s` is a valid arithmetic expression with digits, the operators `+ - * /` and parentheses. Return the maximum nesting depth of its parentheses: the largest number of pairs that enclose any single character.

## Examples

**Example 1**

```
Input:  s = "((7)+(2*(3)))"
Output: 3
```

**Example 2**

```
Input:  s = "8"
Output: 0
```

## Constraints

- `1 <= s.length <= 100`
- Parentheses in `s` are balanced.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Нужен ли здесь сам стек или достаточно знать его размер?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Счётчик открытых скобок вместо стека.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

`(` увеличивает счётчик и обновляет максимум, `)` уменьшает; остальные символы пропускаем.

</details>

## Solution

### Идея

Скобки сбалансированы, поэтому стек хранил бы одни `(`, и важен только его размер. Размер стека — это текущая глубина. Максимум текущей глубины по всей строке и есть ответ.

```js
export function deepestNesting(s) {
  let depth = 0;
  let best = 0;
  for (const ch of s) {
    if (ch === '(') {
      depth++;
      if (depth > best) best = depth;
    } else if (ch === ')') {
      depth--;
    }
  }
  return best;
}
```

На LeetCode функция называется `maxDepth` — переименуй перед отправкой.

## Why it works

После каждой `(` счётчик равен числу открытых и ещё не закрытых пар вокруг следующего символа, то есть глубине. Максимум счётчика — наибольшая глубина.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Обновлять максимум после `)`: глубина там уже уменьшилась.
- Считать общее число скобок вместо вложенности.
