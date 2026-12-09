---
id: recursion-l0-2
title: Rabbit Pairs
source: { site: LeetCode, title: "Fibonacci Number", url: https://leetcode.com/problems/fibonacci-number/, difficulty: easy }
pattern: recursion
level: 0
order: 2
optional: true
timer_minutes: 10
function: nthFibonacci
signature: "nthFibonacci(n: number): number"
verified: true
---

## Statement

Fibonacci numbers start with `F(0) = 0`, `F(1) = 1`, and every next one is the sum of the two before it: `F(n) = F(n - 1) + F(n - 2)`. Return `F(n)`.

`n` goes up to 50, so a solution that recomputes the same values again and again will not finish in time.

## Examples

**Example 1**

```
Input:  n = 7
Output: 13
```

**Example 2**

```
Input:  n = 0
Output: 0
```

## Constraints

- `0 <= n <= 50`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Нарисуй дерево вызовов для F(5). Какие значения считаются несколько раз?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Мемоизация: `Map` (или массив) «n → F(n)» поверх прямой рекурсии.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Перед вычислением проверь кэш; посчитав, сохрани. Базовые случаи: n < 2 → n.

</details>

## Solution

### 1. Прямая рекурсия

Формула переводится в код один в один, но дерево вызовов растёт как φⁿ ≈ 1.6ⁿ: F(40) — сотни миллионов вызовов, F(50) — десятки миллиардов.

### 2. Мемоизация

Различных подзадач всего n + 1. Сохраняем ответ для каждого n и при повторном вызове берём из кэша: O(n) вызовов. Это первый шаг к динамическому программированию (W10): та же формула, посчитанная снизу вверх двумя переменными, даёт O(1) памяти.

```js
export function nthFibonacci(n, memo = new Map()) {
  if (n < 2) return n;
  if (memo.has(n)) return memo.get(n);
  const value = nthFibonacci(n - 1, memo) + nthFibonacci(n - 2, memo);
  memo.set(n, value);
  return value;
}
```

На LeetCode функция называется `fib` — переименуй перед отправкой.

## Why it works

Корректность — та же формула, что и в условии. Скорость: каждое n вычисляется один раз, дальше значение берётся из `memo`, поэтому всего O(n) нетривиальных вызовов.

## Complexity

- Время: O(n) (без мемоизации — O(φⁿ)).
- Память: O(n) на кэш и стек.

## Common mistakes

- Прямая рекурсия без кэша: F(40) считается секунды, F(50) — не дождаться.
- Создавать новый `Map` внутри каждого вызова: кэш не переживает рекурсию.
- Забыть F(0) = 0.
