---
id: big-o-l2-2
title: Unlimited Flips
source: { site: LeetCode, title: "Best Time to Buy and Sell Stock II", url: https://leetcode.com/problems/best-time-to-buy-and-sell-stock-ii/, difficulty: medium }
pattern: big-o
level: 2
order: 2
optional: true
timer_minutes: 35
function: unlimitedFlips
signature: "unlimitedFlips(prices: number[]): number"
verified: true
---

## Statement

The sneaker collector from the diagnostic problem (w00-01) changes her rules. She may now buy and sell as many times as she likes, but she can hold at most one pair at a time. Selling and buying again on the same day is allowed.

`prices[i]` is the price on day `i`. Return the largest total profit.

## Examples

**Example 1**

```
Input:  prices = [12, 9, 14, 10, 17, 11]
Output: 12
```

**Example 2**

```
Input:  prices = [30, 25, 25, 18]
Output: 0
```

**Example 3**

```
Input:  prices = [1, 3, 6]
Output: 5
```

## Constraints

- `0 <= prices.length <= 2 * 10^5`
- `0 <= prices[i] <= 10^9`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Цена растёт три дня подряд. Есть ли разница между одной длинной сделкой и тремя короткими?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Жадный алгоритм: забираем каждый подъём цены.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Ответ — сумма всех положительных разностей соседних дней.

</details>

## Solution

### Идея

Полный перебор — рекурсия «купить / продать / пропустить» в каждый день — экспоненциален. Динамика с двумя состояниями («держу пару» и «не держу») даёт O(n).

Ещё проще жадно: прибыль сделки от дня a до дня b равна сумме дневных изменений цены между ними. Отрицательные изменения можно не брать, а все положительные взять можно: купить перед каждым днём роста и продать после него. Сравни с w00-01: на тех же ценах `[12, 9, 14, 10, 17, 11]` одна сделка давала 8, а здесь выходит 12.

```js
export function unlimitedFlips(prices) {
  let profit = 0;
  for (let i = 1; i < prices.length; i++) {
    if (prices[i] > prices[i - 1]) profit += prices[i] - prices[i - 1];
  }
  return profit;
}
```

На LeetCode функция называется `maxProfit` — переименуй перед отправкой.

## Why it works

Любой набор непересекающихся сделок даёт прибыль не больше суммы положительных дневных изменений, потому что каждая сделка — это сумма дневных изменений внутри неё. Эту сумму можно получить, торгуя каждый день роста, — значит, она и есть максимум.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Искать «впадины» и «пики» с ручным движением индексов: работает, но в таком коде легко ошибиться.
- Взять решение w00-01 с одной сделкой: здесь сделок может быть много.
- Начать цикл с i = 0 и читать `prices[-1]`: в JS это `undefined`, ошибки не будет, но логика неверна.
