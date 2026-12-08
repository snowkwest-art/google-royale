---
id: w04-04
title: Drum Rhythms
source: { site: LeetCode, title: Climbing Stairs, url: https://leetcode.com/problems/climbing-stairs/, difficulty: easy }
week: W4
date: "2027-01-28"
phase: 1
format: group
patterns: [recursion]
prerequisites: [big-o, hash-map]
timer_minutes: 25
function: countRhythms
signature: "countRhythms(beats: number): number"
verified: true
---

## Statement

A drummer fills a bar that lasts `beats` beats using only two kinds of notes: a short note that lasts 1 beat and a long note that lasts 2 beats.

Two rhythms are different when their sequences of note lengths differ, so `1 + 2` and `2 + 1` are two different rhythms. Count how many distinct rhythms fill the bar exactly.

## Examples

**Example 1**

```
Input:  beats = 4
Output: 5
```

The rhythms are 1+1+1+1, 1+1+2, 1+2+1, 2+1+1 and 2+2.

**Example 2**

```
Input:  beats = 6
Output: 13
```

**Example 3**

```
Input:  beats = 1
Output: 1
```

## Constraints

- `1 <= beats <= 70`
- The answer fits in a safe JavaScript integer (below `2^53`).

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Посмотри на последнюю ноту такта. Какой она может быть и что остаётся перед ней?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Рекуррентное соотношение `f(n) = f(n − 1) + f(n − 2)` и мемоизация — или сразу подсчёт снизу вверх.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

База: `f(1) = 1`, `f(2) = 2`. Иди от 3 до n и храни только два последних значения: новое равно их сумме.

</details>

## Solution

### 1. Полный перебор

Прямая рекурсия по определению. Каждый вызов порождает два, и одни и те же подзадачи считаются заново: время растёт как φⁿ ≈ 1,618ⁿ. Для n = 70 это около 10¹⁴ вызовов.

```js
function countRhythms(beats) {
  if (beats <= 2) return beats;
  return countRhythms(beats - 1) + countRhythms(beats - 2);
}
```

### 2. Оптимизация

Подзадач всего n: «сколько ритмов на k долей» для k от 1 до n. Запоминаем ответ для каждого k в `Map` или массиве — это мемоизация, O(n) времени и O(n) памяти. Глубина рекурсии здесь не больше 70, стеку это не страшно.

Дальше замечаем, что каждому значению нужны только два предыдущих. Значит, можно считать снизу вверх и хранить две переменные.

### 3. Итоговое решение

```js
export function countRhythms(beats) {
  if (beats <= 2) return beats;
  let prev = 1; // f(1)
  let curr = 2; // f(2)
  for (let i = 3; i <= beats; i++) {
    const next = prev + curr;
    prev = curr;
    curr = next;
  }
  return curr;
}
```

## Why it works

Любой ритм на n долей заканчивается либо нотой в 1 долю, либо нотой в 2 доли. Если убрать последнюю ноту, останется ритм на n − 1 или на n − 2 доли. Эти два множества не пересекаются (последние ноты разные) и вместе покрывают все ритмы, поэтому `f(n) = f(n − 1) + f(n − 2)`. Это последовательность Фибоначчи со сдвигом: `f(n) = F(n + 1)`.

## Complexity

- Наивная рекурсия: O(φⁿ) времени, O(n) стека.
- Мемоизация: O(n) времени и памяти.
- Итоговое решение: O(n) времени, O(1) памяти.

## Common mistakes

- Наивная рекурсия без мемоизации: n = 45 считается секунды, n = 70 — никогда.
- Неверная база: например, `f(0) = 0` вместо `f(0) = 1`, если идти от нуля; проще начать с `f(1) = 1`, `f(2) = 2`.
- Создавать `memo` внутри рекурсивной функции: на каждом вызове он новый, и мемоизация не работает.
- Не думать о переполнении: при n больше 77 ответ выходит за `2^53` и теряет точность — нужен `BigInt`.

## Follow-ups

<details>
<summary>Notes can now last 1, 2 or 3 beats.</summary>

`f(n) = f(n − 1) + f(n − 2) + f(n − 3)`, база `f(0) = 1`, `f(<0) = 0`. Для произвольного набора длительностей — сумма `f(n − d)` по всем d из набора. Это та же схема, что подсчёт способов набрать сумму монетами с учётом порядка.

</details>

<details>
<summary>beats can be up to 10^18; return the answer modulo 10^9 + 7.</summary>

Возведение матрицы `[[1, 1], [1, 0]]` в степень за O(log n) умножений. В JS произведения по модулю 10⁹ + 7 превышают 2⁵³, поэтому умножать нужно в `BigInt` или разбивать множители на части.

</details>

<details>
<summary>Two long notes in a row are forbidden. How many rhythms now?</summary>

Динамика с состоянием «чем закончился ритм»: `a(n)` — ритмы на n долей, заканчивающиеся короткой нотой, `b(n)` — длинной. `a(n) = a(n − 1) + b(n − 1)`, `b(n) = a(n − 2)`. Ответ — `a(n) + b(n)`.

</details>

## Re-solve checklist

- **Идея:** последняя нота — 1 или 2 доли, поэтому `f(n) = f(n − 1) + f(n − 2)`; снизу вверх на двух переменных.
- **Главный краевой случай:** `f(1) = 1`, `f(2) = 2`; наивная рекурсия на n = 70 не закончится.
- **Сложность:** O(n) по времени, O(1) по памяти.
