---
id: stack-l0-2
title: Pop the Bubbles
source: { site: LeetCode, title: "Remove All Adjacent Duplicates In String", url: https://leetcode.com/problems/remove-all-adjacent-duplicates-in-string/, difficulty: easy }
pattern: stack
level: 0
order: 2
optional: true
timer_minutes: 10
function: popBubbles
signature: "popBubbles(s: string): string"
verified: true
---

## Statement

In a bubble game, two adjacent bubbles of the same color pop and disappear, and the neighbours of the popped pair become adjacent. This repeats while any adjacent equal pair exists.

`s` lists the bubble colors as letters. Return the final string after all pops (the result is the same in whatever order pairs pop).

## Examples

**Example 1**

```
Input:  s = "xyyxz"
Output: "z"
```

`yy` pops, then the new pair `xx` pops, leaving `z`.

**Example 2**

```
Input:  s = "aabb"
Output: ""
```

## Constraints

- `0 <= s.length <= 10^5`
- `s` consists of lowercase English letters.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

После лопания пары рядом оказываются новые соседи. Какую букву нужно сравнивать с текущей?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Стек уже обработанных букв.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Если вершина стека равна текущей букве — сними вершину (пара лопнула), иначе положи букву в стек. Ответ — стек, склеенный в строку.

</details>

## Solution

### Идея

Стек хранит пузыри, которые остались после обработки префикса. Новый пузырь может лопнуть только с последним оставшимся — вершиной стека. Совпали — снимаем вершину, иначе кладём новый пузырь.

```js
export function popBubbles(s) {
  const stack = [];
  for (const ch of s) {
    if (stack.length > 0 && stack[stack.length - 1] === ch) stack.pop();
    else stack.push(ch);
  }
  return stack.join('');
}
```

На LeetCode функция называется `removeDuplicates` — переименуй перед отправкой.

## Why it works

Инвариант: стек — результат всех лопаний для обработанного префикса, и в нём нет соседних одинаковых букв. Новая буква может образовать пару только с вершиной.

## Complexity

- Время: O(n).
- Память: O(n).

## Common mistakes

- `replace` пар в цикле, пока строка меняется: O(n²) на длинных цепочках.
- Строка в роли стека с `slice(0, -1)`: каждое удаление копирует строку.
