---
id: w03-01
title: Template Bracket Check
source: { site: LeetCode, title: Valid Parentheses, url: https://leetcode.com/problems/valid-parentheses/, difficulty: easy }
week: W3
date: "2027-01-18"
phase: 1
format: solo
patterns: [stack]
prerequisites: [big-o]
timer_minutes: 40
function: isWellNested
signature: "isWellNested(s: string): boolean"
verified: true
---

## Statement

A templating engine accepts a template only if its brackets are balanced. The template has already been reduced to its bracket characters: `(`, `)`, `[`, `]`, `{`, `}`.

The brackets are balanced when every opening bracket is closed by a bracket of the same type, and pairs close in the reverse order of opening, so pairs never cross. Return `true` for a balanced string and `false` otherwise.

## Examples

**Example 1**

```
Input:  s = "{[()()]}"
Output: true
```

**Example 2**

```
Input:  s = "[(])"
Output: false
```

The pairs cross: `(` opens inside `[`, but `]` comes before `)`.

**Example 3**

```
Input:  s = "(("
Output: false
```

Two brackets are opened and never closed.

## Constraints

- `0 <= s.length <= 2 * 10^5`
- `s` consists only of the characters `()[]{}`.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какая из открытых скобок должна закрыться первой?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Стек: последняя открытая скобка закрывается первой (LIFO).

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Открывающую скобку клади в стек. На закрывающей сними вершину и проверь, что тип совпадает; если стек пуст или тип другой — `false`. В конце стек должен быть пуст.

</details>

## Solution

### 1. Полный перебор

Раз за разом удаляем соседние пары `()`, `[]`, `{}`, пока строка меняется. Строка верная, если в итоге стала пустой. Один проход — O(n), а при глубокой вложенности за проход уходит одна пара, итого O(n²).

```js
function isWellNested(s) {
  let prev;
  do {
    prev = s;
    s = s.replaceAll('()', '').replaceAll('[]', '').replaceAll('{}', '');
  } while (s !== prev);
  return s === '';
}
```

### 2. Оптимизация

Посмотри, какую пару перебор удаляет первой: самую внутреннюю, то есть ту, где открывающая скобка открыта последней. «Последний пришёл — первый ушёл» — это стек. Вместо повторных проходов держим стек ещё не закрытых скобок и сверяемся с его вершиной.

### 3. Итоговое решение

```js
const OPENER = { ')': '(', ']': '[', '}': '{' };

export function isWellNested(s) {
  if (s.length % 2 === 1) return false;
  const stack = [];
  for (const ch of s) {
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push(ch);
    } else if (stack.pop() !== OPENER[ch]) {
      return false;
    }
  }
  return stack.length === 0;
}
```

`pop()` на пустом массиве возвращает `undefined`, а он не равен ни одной открывающей скобке, поэтому лишняя закрывающая скобка тоже даёт `false`.

## Why it works

Инвариант: в стеке лежат все ещё не закрытые открывающие скобки в порядке открытия. Закрывающая скобка может закрыть только последнюю из них — любая более ранняя дала бы пересечение пар. Если тип не совпал или закрывать нечего, строка неверна. Если строка кончилась, а стек не пуст, какие-то скобки не закрыты.

## Complexity

- Время: O(n).
- Память: O(n) на стек в худшем случае — например, n/2 открывающих подряд.

## Common mistakes

- Считать только количество скобок каждого типа: `"[(])"` проходит такую проверку, хотя пары пересекаются.
- Забыть проверить пустоту стека в конце: `"(("` вернёт `true`.
- Использовать строку как стек и удалять последний символ через `slice`: каждое удаление копирует строку, итого O(n²).
- Проверять закрывающую скобку по `stack[stack.length - 1]`, но забыть её снять.

## Follow-ups

<details>
<summary>Only one bracket type, (). Can you use O(1) memory?</summary>

Да: счётчик баланса. `(` даёт +1, `)` даёт −1. Если счётчик ушёл в минус — `false`; в конце он должен быть равен нулю.

</details>

<details>
<summary>Return the minimum number of brackets to insert to make a ()-only string valid.</summary>

Идём со счётчиком открытых. На `)` при нулевом счётчике нужна вставка `(` — увеличиваем ответ. В конце добавляем к ответу оставшиеся открытые скобки. O(n), O(1).

</details>

<details>
<summary>The template also contains text and string literals; brackets inside quotes do not count.</summary>

Конечный автомат: флаг «внутри кавычек», обработка экранирования, всё внутри литерала пропускаем. Прежде чем писать код, задай уточняющие вопросы: какие кавычки, как экранируются, бывают ли многострочные литералы.

</details>

## Re-solve checklist

- **Идея:** стек открытых скобок; закрывающая должна совпасть с вершиной.
- **Главный краевой случай:** пересечение `"[(])"`, незакрытые `"(("`, лишняя закрывающая на пустом стеке.
- **Сложность:** O(n) по времени, O(n) по памяти.
