---
id: stack-l0-1
title: Stack Simulator
source: { site: Original, title: "Stack and Queue Basics", url: null, difficulty: easy }
pattern: stack
level: 0
order: 1
optional: true
timer_minutes: 10
function: runStack
signature: "runStack(commands: string[]): (number | null)[]"
verified: true
---

## Statement

Simulate a stack of integers. Each command is one of:

- `"push x"` — put the integer `x` on top;
- `"pop"` — remove the top element and report it;
- `"peek"` — report the top element without removing it.

Return the reported values in order. When `pop` or `peek` meets an empty stack, report `null` and change nothing. Use a plain array as the stack.

## Examples

**Example 1**

```
Input:  commands = ["push 3", "push 5", "pop", "peek"]
Output: [5, 3]
```

**Example 2**

```
Input:  commands = ["pop"]
Output: [null]
```

## Constraints

- `0 <= commands.length <= 10^4`
- `-10^9 <= x <= 10^9`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какой конец массива удобен для вершины стека, чтобы операции были O(1)?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Массив: `push` и `pop` работают с концом за O(1); вершина — последний элемент.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Раздели команду по пробелу; для `pop` и `peek` сначала проверь, что стек не пуст.

</details>

## Solution

### Идея

Конец массива — вершина стека: `push` и `pop` там стоят O(1). `peek` — это чтение `stack[stack.length - 1]`. Пустой стек проверяем явно: `pop()` на пустом массиве возвращает `undefined`, а по условию нужен `null`.

Очередь на массиве устроена иначе: `shift()` сдвигает весь массив за O(n), поэтому очередь держат как массив плюс индекс головы (см. конспект «Стек»).

```js
export function runStack(commands) {
  const stack = [];
  const out = [];
  for (const command of commands) {
    const [op, value] = command.split(' ');
    if (op === 'push') {
      stack.push(Number(value));
    } else if (stack.length === 0) {
      out.push(null);
    } else if (op === 'pop') {
      out.push(stack.pop());
    } else {
      out.push(stack[stack.length - 1]);
    }
  }
  return out;
}
```

## Why it works

Последний элемент массива всегда — последний положенный и ещё не снятый элемент, то есть вершина стека. Каждая команда меняет массив ровно так, как определена операция.

## Complexity

- Время: O(1) на команду, O(n) всего.
- Память: O(n).

## Common mistakes

- Вершина в начале массива: `unshift` и `shift` — O(n) на операцию.
- Вернуть `undefined` вместо `null` для пустого стека.
- Забыть `Number(value)`: в стек попадёт строка.
