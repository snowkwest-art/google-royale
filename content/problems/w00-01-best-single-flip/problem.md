---
id: w00-01
title: Best Single Flip
source: { site: LeetCode, title: Best Time to Buy and Sell Stock, url: https://leetcode.com/problems/best-time-to-buy-and-sell-stock/, difficulty: easy }
week: W0
date: "2026-12-15"
phase: 1
format: timed
patterns: [big-o]
prerequisites: []
timer_minutes: 30
function: bestSingleFlip
signature: "bestSingleFlip(prices: number[]): number"
verified: true
---

## Statement

A collector follows the resale price of one limited sneaker model. `prices[i]` is the price on day `i`.

She can buy one pair on some day and sell it on a strictly later day — one purchase and one sale at most. Compute the largest profit she can lock in. When no such trade makes money, she simply does not trade, and the answer is `0`.

## Examples

**Example 1**

```
Input:  prices = [12, 9, 14, 10, 17, 11]
Output: 8
```

Buy on day 1 for 9, sell on day 4 for 17.

**Example 2**

```
Input:  prices = [30, 25, 25, 18]
Output: 0
```

The price never goes up, so the best move is not to trade.

**Example 3**

```
Input:  prices = [3, 50, 1, 4]
Output: 47
```

The cheapest day (price 1) comes after the most expensive one (price 50), so "highest minus lowest" is not the answer. Buying for 3 and selling for 50 is.

## Constraints

- `0 <= prices.length <= 2 * 10^5`
- `0 <= prices[i] <= 10^9`
- The sale day must come strictly after the purchase day.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Зафиксируй день продажи. Что нужно знать о прошлых днях, чтобы сразу назвать лучшую сделку с продажей именно сегодня?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Хватает одного числа — минимальной цены среди уже пройденных дней. Паттерн: один проход с бегущим минимумом.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Иди слева направо и держи две переменные: минимум до текущего дня и лучший результат. На каждом дне сначала посчитай прибыль «продать сегодня», затем обнови минимум.

</details>

## Solution

### 1. Полный перебор

Перебираем все пары «купил в день i, продал в день j > i» и берём максимум разницы. Это O(n²): при n = 2·10⁵ получается около 2·10¹⁰ пар, тест на производительность такое решение не пропустит.

```js
function bestSingleFlip(prices) {
  let best = 0;
  for (let i = 0; i < prices.length; i++) {
    for (let j = i + 1; j < prices.length; j++) {
      best = Math.max(best, prices[j] - prices[i]);
    }
  }
  return best;
}
```

### 2. Оптимизация

Посмотри, что делает внутренний цикл, если переставить циклы: для фиксированного дня продажи j он ищет минимум на `prices[0..j-1]`. Этот минимум не нужно пересчитывать каждый раз: он меняется, только когда появляется новая цена ниже. Значит, вместо двух вложенных циклов хватит одного прохода и одной переменной.

### 3. Итоговое решение

```js
export function bestSingleFlip(prices) {
  let minSoFar = Infinity;
  let best = 0;
  for (const price of prices) {
    best = Math.max(best, price - minSoFar);
    minSoFar = Math.min(minSoFar, price);
  }
  return best;
}
```

`Infinity` в начале убирает отдельную ветку для первого дня и для пустого массива: `price - Infinity` равно `-Infinity` и проигрывает нулю.

## Why it works

Любая сделка — это пара (день покупки i, день продажи j), где i < j. Для фиксированного j лучшая покупка — самая низкая цена на отрезке `[0, j)`. Проход перебирает все j и в каждый момент знает этот минимум, поэтому максимум по всем j и есть оптимум.

Порядок строк важен: сначала прибыль, потом минимум. Так минимум всегда относится к дням строго раньше текущего, и условие «продать позже покупки» выполняется само.

## Complexity

- Время: O(n) — один проход.
- Память: O(1) — две переменные.

## Common mistakes

- Ответ `Math.max(...prices) - Math.min(...prices)`: порядок дней не учитывается. На примере 3 это даёт 49 вместо 47.
- Отрицательный ответ, когда цена только падает: по условию нужно 0.
- Минимум инициализирован как `prices[0]` без проверки на пустой массив: получится `undefined` и `NaN`.
- `Math.min(...prices)` на 2·10⁵ элементах: spread передаёт аргументы через стек и на больших массивах может упасть с `RangeError`.

## Follow-ups

<details>
<summary>Prices now arrive as a live stream. After every tick, report the best profit so far. What changes?</summary>

Ничего: алгоритм уже работает онлайн. На каждый тик — O(1) времени и памяти, после обновления возвращаем `best`.

</details>

<details>
<summary>She may now make any number of trades, holding at most one pair at a time. What is the maximum total profit?</summary>

Жадно: сумма всех положительных разниц соседних дней. Любой рост можно разбить на ежедневные шаги, и каждый шаг вверх выгоден. O(n) времени, O(1) памяти.

</details>

<details>
<summary>Return the actual purchase and sale days, not just the profit.</summary>

Храни индекс текущего минимума. Когда `best` обновляется, запоминай пару (индекс минимума, текущий индекс). Если несколько пар дают одинаковую прибыль, уточни у интервьюера, какую вернуть: самую раннюю, самую короткую и т. п.

</details>

## Re-solve checklist

- **Идея:** один проход; для каждого дня продажи лучшая покупка — бегущий минимум слева.
- **Главный краевой случай:** цена только падает или массив пуст — ответ 0; минимум после максимума: `[3, 50, 1, 4]` → 47.
- **Сложность:** O(n) по времени, O(1) по памяти.
