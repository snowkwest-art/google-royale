---
id: stack
title: Стек, очередь и разбор выражений
week: W3
prerequisites: [big-o]
anchor_problems: [w03-01, w11-04]
unlocks: [tree]
---

# Стек, очередь и разбор выражений

Главная идея: стек отдаёт последний положенный элемент (LIFO), очередь — первый (FIFO). Стек нужен, когда последнее открытое закрывается первым, а очередь — когда элементы обрабатываются в порядке поступления, как в обходе в ширину.

## Как узнать по условию

| Признак в условии | Структура |
| --- | --- |
| вложенность, парность: скобки, теги, блоки | стек |
| отмена действий (undo), возврат по истории | стек |
| вычислить выражение, токены, операторы | стек операндов (и операторов) |
| «следующий больший или меньший элемент», «сколько дней до потепления» | монотонный стек |
| заменить рекурсию циклом: DFS, обход дерева | явный стек |
| обработка по очереди, уровни, кратчайший путь в невзвешенном графе | очередь (BFS) |

## Шаблоны кода на JS

**1. Стек на массиве.** `push` и `pop` — O(1).

```js
const stack = [];
stack.push(x);
const top = stack[stack.length - 1]; // peek
const last = stack.pop();            // undefined if empty
```

**2. Парность.**

```js
const OPENER = { ')': '(', ']': '[', '}': '{' };
for (const ch of s) {
  if (ch in OPENER) {
    if (stack.pop() !== OPENER[ch]) return false;
  } else {
    stack.push(ch);
  }
}
return stack.length === 0;
```

**3. Вычисление в обратной польской записи** — операнды в стек, оператор забирает два верхних.

```js
for (const token of tokens) {
  if (token in OPS) {
    const b = stack.pop();
    const a = stack.pop();
    stack.push(OPS[token](a, b)); // order matters for - and /
  } else {
    stack.push(Number(token));
  }
}
```

**4. Очередь без `shift()`.** `shift()` сдвигает весь массив — O(n). Держим индекс головы.

```js
const queue = [start];
for (let head = 0; head < queue.length; head++) {
  const item = queue[head];
  // queue.push(next) for neighbours
}
```

**5. Монотонный стек** — следующий больший элемент за O(n).

```js
const next = new Array(arr.length).fill(-1);
const stack = []; // indices with decreasing values
for (let i = 0; i < arr.length; i++) {
  while (stack.length && arr[stack[stack.length - 1]] < arr[i]) next[stack.pop()] = arr[i];
  stack.push(i);
}
```

## Сложность

- `push`, `pop`, просмотр вершины: O(1).
- Очередь на массиве с индексом головы: O(1) на операцию, память не освобождается до конца обхода.
- Монотонный стек: O(n) суммарно — каждый индекс кладётся и снимается один раз.

## Частые ошибки

- `queue.shift()` в цикле: O(n²) на больших входах.
- Забыть проверить, что стек пуст в конце.
- `pop()` на пустом стеке в других языках падает, в JS возвращает `undefined` — проверяй явно, если это важно.
- Строка в роли стека с `slice(0, -1)`: каждая операция копирует строку.
- В выражениях перепутать порядок операндов для `-` и `/`: первым снимается правый.

## Опорные задачи

- [w03-01 Template Bracket Check](../problems/w03-01-template-bracket-check/problem.md) — парность.
- w11-04 Evaluate Reverse Polish Notation (W11) — вычисление выражения, добавлена по аудиту.
- Разминки W3: LC 682 Baseball Game (токены и стек) и BFE 13 (очередь через два стека).

Дополнительные ступени темы, по желанию: [разогрев, лёгкие и вход в medium](../booklets/ladder-stack.md).

## Теория из плана

- [Видео Фатина, 34:36 — стек](https://www.youtube.com/watch?v=cpuRbnWEPio&t=2076s)
- [Tech Interview Handbook: Stack](https://www.techinterviewhandbook.org/algorithms/stack/) и [Queue](https://www.techinterviewhandbook.org/algorithms/queue/)
- Beyond Cracking the Coding Interview: в бесплатных главах темы нет.

## Связи в карте паттернов

- **Предпосылки:** `big-o`.
- **Открывает:** `tree` (W6): очередь нужна для обхода в ширину, стек — для итеративного обхода в глубину.
