---
id: w02-02
title: Product of Others
source: { site: LeetCode, title: Product of Array Except Self, url: https://leetcode.com/problems/product-of-array-except-self/, difficulty: medium }
week: W2
date: "2027-01-12"
phase: 1
format: group
patterns: [prefix-sum]
prerequisites: [big-o]
timer_minutes: 25
function: productOfOthers
signature: "productOfOthers(rates: number[]): number[]"
verified: true
---

## Statement

A production line has `n` machines in a row. Machine `i` multiplies its input by `rates[i]`.

For every machine, the planner needs the combined multiplier of all the other machines: `out[i]` is the product of every `rates[j]` with `j != i`. The planner's hardware has no division, so the solution must not divide. Aim for O(n) time.

## Examples

**Example 1**

```
Input:  rates = [3, 1, 4, 2]
Output: [8, 24, 6, 12]
```

For machine 0: 1 · 4 · 2 = 8.

**Example 2**

```
Input:  rates = [5, 0, 2, 3]
Output: [0, 30, 0, 0]
```

Only the machine with rate 0 gets a non-zero product.

**Example 3**

```
Input:  rates = [-2, 3]
Output: [3, -2]
```

## Constraints

- `2 <= rates.length <= 10^5`
- `-20 <= rates[i] <= 20`
- The product of any prefix and of any suffix of `rates` lies in `[-10^9, 10^9]`.
- The division operator must not be used.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

`out[i]` состоит из двух частей: всё, что левее i, и всё, что правее i.

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Префиксные и суффиксные произведения — тот же приём, что префиксные суммы, только с умножением.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Первый проход слева направо: запиши в `out[i]` произведение всех элементов до i, потом домножь бегущий префикс на `rates[i]`. Второй проход справа налево с бегущей переменной `suffix`: домножь `out[i]` на `suffix`, потом домножь `suffix` на `rates[i]`.

</details>

## Solution

### 1. Полный перебор

Для каждого i перемножаем все остальные элементы. O(n²): на 10⁵ элементов это 10¹⁰ умножений.

```js
function productOfOthers(rates) {
  return rates.map((_, i) => {
    let product = 1;
    for (let j = 0; j < rates.length; j++) {
      if (j !== i) product *= rates[j];
    }
    return product;
  });
}
```

### 2. Оптимизация

Первая идея — посчитать общее произведение и делить на `rates[i]`. Деление запрещено, но важнее другое: оно ломается на нулях. С одним нулём делить на него нельзя, с двумя нулями всё обнуляется, и это нужно разбирать отдельными ветками.

Без деления: `out[i] = left[i] · right[i]`, где `left[i]` — произведение элементов до i, `right[i]` — после i. Два вспомогательных массива дают O(n) времени и O(n) памяти. Второй массив можно заменить одной переменной, если идти справа налево и домножать уже готовый ответ.

### 3. Итоговое решение

```js
export function productOfOthers(rates) {
  const n = rates.length;
  const out = new Array(n);
  let prefix = 1;
  for (let i = 0; i < n; i++) {
    out[i] = prefix;
    prefix *= rates[i];
  }
  let suffix = 1;
  for (let i = n - 1; i >= 0; i--) {
    out[i] *= suffix;
    suffix *= rates[i];
  }
  return out;
}
```

## Why it works

После первого прохода `out[i] = rates[0] · … · rates[i-1]`: значение записывается до того, как префикс домножается на `rates[i]`, поэтому сам элемент в него не попадает. Во втором проходе `suffix` в момент обработки i равен `rates[i+1] · … · rates[n-1]` по той же причине. Их произведение — ровно все элементы, кроме i. Нули обрабатываются сами: деления нет.

## Complexity

- Время: O(n) — два прохода.
- Память: O(1) дополнительно; массив ответа по традиции не считается.

## Common mistakes

- Деление на `rates[i]`: запрещено и ломается на нулях.
- Обновить префикс до записи в `out[i]`: в ответ попадает сам элемент.
- Отрицательный ноль: в JS `-2 · 0` даёт `-0`. `JSON.stringify` печатает его как `0`, но `Object.is(-0, 0) === false`. Если сравниваешь вручную, нормализуй: `x || 0`.
- Два вспомогательных массива — не ошибка, но интервьюер спросит про O(1) памяти.

## Follow-ups

<details>
<summary>Why not divide the total product by rates[i]?</summary>

Кроме запрета, ломаются нули. Если ноль один, ненулевой ответ только на его позиции (произведение остальных), остальные — нули. Если нулей два и больше, все ответы нули. Деление требует считать нули и разбирать три случая; префиксы и суффиксы обходятся без этого.

</details>

<details>
<summary>The values are large and products overflow 64 bits. What changes?</summary>

В JS — `BigInt` для точной арифметики. Если ответ нужен по модулю p, префиксы и суффиксы работают без изменений. Деление по модулю потребовало бы обратного элемента, а для нуля его нет — ещё один довод в пользу префиксов.

</details>

<details>
<summary>Values change over time, and queries ask for out[i] between updates.</summary>

Дерево отрезков по произведениям: обновление и запрос за O(log n). Нули удобнее хранить отдельным счётчиком в узлах, чтобы ноль не «съедал» произведение навсегда.

</details>

## Re-solve checklist

- **Идея:** `out[i]` = произведение слева × произведение справа; два прохода, суффикс — одной переменной.
- **Главный краевой случай:** один ноль и два нуля — деление ломается, префиксы нет.
- **Сложность:** O(n) по времени, O(1) дополнительной памяти без учёта ответа.
