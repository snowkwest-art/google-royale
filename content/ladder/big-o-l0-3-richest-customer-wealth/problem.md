---
id: big-o-l0-3
title: Wealthiest Customer
source: { site: LeetCode, title: "Richest Customer Wealth", url: https://leetcode.com/problems/richest-customer-wealth/, difficulty: easy }
pattern: big-o
level: 0
order: 3
optional: true
timer_minutes: 10
function: maxWealth
signature: "maxWealth(accounts: number[][]): number"
verified: true
---

## Statement

A bank aggregator stores `accounts[i][j]`: how much money customer `i` keeps in bank `j`. A customer's wealth is the total across all their banks.

Return the wealth of the richest customer.

## Examples

**Example 1**

```
Input:  accounts = [[3, 5], [9, 1], [2, 2]]
Output: 10
```

**Example 2**

```
Input:  accounts = [[7]]
Output: 7
```

## Constraints

- `1 <= accounts.length, accounts[i].length <= 1000`
- `1 <= accounts[i][j] <= 1000`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сначала посчитай богатство одного клиента. Что это за операция над строкой матрицы?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два вложенных цикла: внешний по клиентам, внутренний по банкам.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждой строки посчитай сумму и сравни её с лучшим результатом.

</details>

## Solution

### Идея

Матрица — это массив строк. Богатство клиента — сумма его строки. Проходим по строкам, для каждой считаем сумму внутренним циклом и держим максимум.

```js
export function maxWealth(accounts) {
  let best = 0;
  for (const row of accounts) {
    let wealth = 0;
    for (const money of row) wealth += money;
    if (wealth > best) best = wealth;
  }
  return best;
}
```

На LeetCode функция называется `maximumWealth` — переименуй перед отправкой.

## Why it works

Каждая строка суммируется полностью, и максимум сравнивается со всеми суммами, поэтому найденное значение — наибольшее богатство.

## Complexity

- Время: O(m · n) — каждый элемент матрицы читается один раз.
- Память: O(1).

## Common mistakes

- Перепутать строки и столбцы: суммировать `accounts[j][i]` и получить сумму по банку, а не по клиенту.
- Обнулять `wealth` вне внешнего цикла: суммы клиентов сложатся друг с другом.
- Сравнивать с лучшим результатом внутри внутреннего цикла: работает, но лишние сравнения и легко ошибиться.
