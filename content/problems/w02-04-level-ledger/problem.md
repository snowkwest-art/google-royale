---
id: w02-04
title: Level Ledger
source: { site: LeetCode, title: Range Sum Query - Immutable, url: https://leetcode.com/problems/range-sum-query-immutable/, difficulty: easy }
week: W2
date: "2027-01-14"
phase: 1
format: group
patterns: [prefix-sum]
prerequisites: [big-o]
timer_minutes: 25
class: LevelLedger
signature: "new LevelLedger(changes: number[]); netChange(from: number, to: number): number"
verified: true
---

## Statement

A reservoir logs the daily change of its water level in millimetres; a change can be negative. The log for the season is fixed and never edited.

Analysts ask the same kind of question many times: what was the net change from day `from` to day `to`, both inclusive? Implement the class:

- `new LevelLedger(changes)` stores the season log, where `changes[i]` is the change on day `i`.
- `netChange(from, to)` returns `changes[from] + changes[from + 1] + … + changes[to]`.

Queries must be fast, because there can be as many of them as there are days.

## Examples

**Example 1**

```
Input:
  ["LevelLedger", "netChange", "netChange", "netChange"]
  [[[4, -2, 7, 0, -5]], [0, 2], [1, 4], [2, 4]]
Output:
  [null, 9, 0, 2]
```

Days 0..2: 4 − 2 + 7 = 9. Days 1..4: −2 + 7 + 0 − 5 = 0. Days 2..4: 7 + 0 − 5 = 2.

**Example 2**

```
Input:
  ["LevelLedger", "netChange"]
  [[[-8]], [0, 0]]
Output:
  [null, -8]
```

## Constraints

- `1 <= changes.length <= 10^5`
- `-10^5 <= changes[i] <= 10^5`
- `0 <= from <= to < changes.length`
- At most `10^5` calls to `netChange`.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если на каждый запрос отвечать циклом, сколько это стоит при 10⁵ запросах по 10⁵ дней?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Префиксные суммы: один раз посчитать в конструкторе, потом отвечать за O(1).

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Сделай массив `prefix` длины n + 1: `prefix[0] = 0`, `prefix[i + 1] = prefix[i] + changes[i]`. Ответ на запрос — `prefix[to + 1] − prefix[from]`.

</details>

## Solution

### 1. Полный перебор

Храним лог и на каждый запрос суммируем отрезок циклом. Запрос — O(n), а 10⁵ запросов по всему логу — 10¹⁰ сложений.

```js
class LevelLedger {
  constructor(changes) {
    this.changes = changes;
  }

  netChange(from, to) {
    let sum = 0;
    for (let i = from; i <= to; i++) sum += this.changes[i];
    return sum;
  }
}
```

### 2. Оптимизация

Можно заранее посчитать ответы для всех пар (from, to), но это O(n²) памяти. Лучше заметить, что сумма отрезка — это разность двух сумм от начала: `sum(from..to) = sum(0..to) − sum(0..from−1)`. Сумм от начала всего n, их можно посчитать одним проходом.

### 3. Итоговое решение

```js
export class LevelLedger {
  #prefix;

  constructor(changes) {
    this.#prefix = new Array(changes.length + 1);
    this.#prefix[0] = 0;
    for (let i = 0; i < changes.length; i++) {
      this.#prefix[i + 1] = this.#prefix[i] + changes[i];
    }
  }

  netChange(from, to) {
    return this.#prefix[to + 1] - this.#prefix[from];
  }
}
```

На LeetCode класс называется `NumArray`, а метод — `sumRange`; переименуй перед отправкой.

## Why it works

`prefix[k]` — сумма первых k элементов, то есть дней 0..k−1. Тогда `prefix[to + 1]` покрывает дни 0..to, а `prefix[from]` — дни 0..from−1. Разность оставляет ровно дни from..to. Лишний ноль в `prefix[0]` убирает особый случай `from = 0`.

## Complexity

- Конструктор: O(n) времени и O(n) памяти.
- `netChange`: O(1).

## Common mistakes

- Префикс длины n без ведущего нуля: для `from = 0` нужна отдельная ветка, и в ней легко ошибиться на единицу.
- `prefix[to] − prefix[from]` вместо `prefix[to + 1] − prefix[from]`: теряется последний день.
- Считать префиксы внутри `netChange`: снова O(n) на запрос.
- Хранить только ссылку на входной массив и надеяться, что его не изменят. Здесь лог неизменяем по условию, но при изменяемых данных нужна другая структура (см. follow-up).

## Follow-ups

<details>
<summary>Now values can be updated between queries. What do you use?</summary>

Дерево Фенвика (BIT) или дерево отрезков: обновление и запрос суммы за O(log n). Префиксный массив при обновлении пришлось бы пересчитывать за O(n).

</details>

<details>
<summary>The log becomes a 2D grid, and queries ask for the sum of a rectangle.</summary>

Двумерные префиксные суммы: `P[r][c]` — сумма прямоугольника от (0, 0) до (r−1, c−1). Сумма прямоугольника — по формуле включений-исключений: `P[r2+1][c2+1] − P[r1][c2+1] − P[r2+1][c1] + P[r1][c1]`.

</details>

<details>
<summary>Count how many contiguous ranges of days have a net change of exactly k.</summary>

Префиксные суммы плюс `Map` «значение префикса → сколько раз встречалось». Для каждого нового префикса p добавляем к ответу число ранее увиденных префиксов, равных p − k. O(n). Это разминка W2 с learnersbucket.

</details>

## Re-solve checklist

- **Идея:** префиксные суммы длины n + 1 в конструкторе; запрос — разность двух префиксов.
- **Главный краевой случай:** `from = 0` (нужен `prefix[0] = 0`) и `from = to`.
- **Сложность:** построение O(n), запрос O(1), память O(n).
