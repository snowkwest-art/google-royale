---
id: stack-l1-3
title: Strip Outer Brackets
source: { site: LeetCode, title: "Remove Outermost Parentheses", url: https://leetcode.com/problems/remove-outermost-parentheses/, difficulty: easy }
pattern: stack
level: 1
order: 3
optional: true
timer_minutes: 20
function: stripOuter
signature: "stripOuter(s: string): string"
verified: true
---

## Statement

`s` is a balanced string of `(` and `)`. Split it into primitive groups — the shortest non-empty balanced pieces that follow one another — and remove the outermost pair of brackets from every group. Return the result.

## Examples

**Example 1**

```
Input:  s = "(())()"
Output: "()"
```

**Example 2**

```
Input:  s = "((()))"
Output: "(())"
```

## Constraints

- `1 <= s.length <= 10^5`
- `s` is a balanced parentheses string.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как понять, что скобка — внешняя для своей группы?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Счётчик глубины вместо стека.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Записывай `(` в ответ, только если до неё глубина была больше 0; записывай `)`, только если после неё глубина больше 0.

</details>

## Solution

### Идея

Внешняя открывающая скобка группы — та, что открывается на глубине 0; внешняя закрывающая — та, после которой глубина снова 0. Все остальные скобки оставляем. Глубина — размер воображаемого стека, хватает счётчика.

```js
export function stripOuter(s) {
  let depth = 0;
  let out = '';
  for (const ch of s) {
    if (ch === '(') {
      if (depth > 0) out += ch;
      depth++;
    } else {
      depth--;
      if (depth > 0) out += ch;
    }
  }
  return out;
}
```

На LeetCode функция называется `removeOuterParentheses` — переименуй перед отправкой.

## Why it works

Группа начинается, когда глубина 0 переходит в 1, и заканчивается, когда глубина возвращается к 0. Ровно эти две скобки не попадают в ответ.

## Complexity

- Время: O(n) (конкатенация строк в V8 оптимизирована; для надёжности можно копить массив и `join`).
- Память: O(n).

## Common mistakes

- Проверять глубину до изменения для обеих скобок одинаково: у `)` нужно сначала уменьшить.
- Искать группы через `indexOf` и `slice` — легко ошибиться в границах.
