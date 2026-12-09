---
id: recursion
title: Рекурсия и мемоизация
week: W4
prerequisites: [big-o]
anchor_problems: [w04-04, w03-03]
unlocks: [tree, backtracking]
---

# Рекурсия и мемоизация

Главная идея: решение задачи выражается через решения меньших версий той же задачи, плюс база, где ответ известен сразу. Если одни и те же подзадачи повторяются, их ответы запоминают — это мемоизация, первый шаг к динамическому программированию.

## Как узнать по условию

| Признак в условии | Что делать |
| --- | --- |
| ответ для n выражается через ответ для n − 1, n − 2 | рекуррентное соотношение + база |
| «сколько способов», «минимум шагов» — подзадачи повторяются | мемоизация, затем снизу вверх (DP, W10) |
| дерево, вложенные структуры, JSON, DOM | рекурсивный обход (W6) |
| перечислить все варианты: подмножества, перестановки | перебор с возвратом (W9) |
| «разделяй и властвуй»: половины массива, merge sort | две рекурсивные ветки и слияние |
| глубина может быть больше ~10⁴ (длинный список) | рекурсию заменить циклом или явным стеком |

## Шаблоны кода на JS

**1. Каркас рекурсии.** Сначала база, потом сведение к меньшей задаче.

```js
function solve(n) {
  if (n <= BASE) return baseAnswer(n);
  return combine(solve(n - 1), solve(n - 2));
}
```

**2. Мемоизация.** `Map` создаётся снаружи рекурсивной функции, иначе на каждом вызове он новый.

```js
function countWays(n) {
  const memo = new Map();
  const go = (k) => {
    if (k <= 2) return k;
    if (memo.has(k)) return memo.get(k);
    const value = go(k - 1) + go(k - 2);
    memo.set(k, value);
    return value;
  };
  return go(n);
}
```

**3. Снизу вверх** — без стека, часто с O(1) памяти.

```js
let prev = 1;
let curr = 2;
for (let i = 3; i <= n; i++) [prev, curr] = [curr, prev + curr];
```

**4. Рекурсия → явный стек** — когда глубина может быть большой.

```js
const stack = [root];
while (stack.length) {
  const node = stack.pop();
  // process node; push children
}
```

## Сложность

- Время рекурсии без мемоизации — число вызовов: для двух веток глубины n это O(2ⁿ) (точнее, φⁿ для Фибоначчи).
- С мемоизацией: число различных подзадач × работа на одну.
- Память: глубина рекурсии (стек) плюс размер `memo`.
- В JS стек вмещает порядка 10⁴ вызовов; хвостовой оптимизации в V8 нет.

## Частые ошибки

- Нет базы или база не покрывает все входы: бесконечная рекурсия.
- `memo` объявлен внутри рекурсивной функции.
- `if (memo.get(k))` вместо `memo.has(k)`: ответ 0 считается «не посчитанным».
- Рекурсия на длинном связном списке или вырожденном дереве — `RangeError: Maximum call stack size exceeded`.
- Ответы больше 2⁵³ теряют точность: нужен `BigInt`.

## Опорные задачи

- [w04-04 Drum Rhythms](../problems/w04-04-drum-rhythms/problem.md) — рекуррентное соотношение, мемоизация, снизу вверх.
- [w03-03 Reverse Undo History](../problems/w03-03-reverse-undo-history/problem.md) — рекурсивный разворот в follow-up и его цена по стеку.
- Дальше в плане: Invert Binary Tree (W6), Subsets (W9), House Robber (W10).

Дополнительные ступени темы, по желанию: [разогрев, лёгкие и вход в medium](../booklets/ladder-recursion.md).

## Теория из плана

- [Tech Interview Handbook: Recursion](https://www.techinterviewhandbook.org/algorithms/recursion/)
- [The Odin Project: Recursive Methods](https://www.theodinproject.com/lessons/javascript-recursive-methods) и [Project Recursion](https://www.theodinproject.com/lessons/javascript-recursion) — fibs и mergeSort; по аудиту merge sort пишем здесь, а не на W2.
- Отдельной главы о рекурсии в видео Фатина нет; Beyond Cracking the Coding Interview — в бесплатных главах темы нет.

## Связи в карте паттернов

- **Предпосылки:** `big-o`.
- **Открывает:** `tree` (W6) и `backtracking` (W9); через `backtracking` — `dp` (W10).
