---
id: prefix-sum-l0-2
title: Running Balance
source: { site: LeetCode, title: "Running Sum of 1d Array", url: https://leetcode.com/problems/running-sum-of-1d-array/, difficulty: easy }
pattern: prefix-sum
level: 0
order: 2
optional: true
timer_minutes: 10
function: runningBalance
signature: "runningBalance(changes: number[]): number[]"
verified: true
---

## Statement

A bank account starts at `0`. `changes[i]` is the i-th transaction: a deposit if positive, a withdrawal if negative. Return the balance after each transaction.

## Examples

**Example 1**

```
Input:  changes = [50, -20, 5]
Output: [50, 30, 35]
```

**Example 2**

```
Input:  changes = [7]
Output: [7]
```

## Constraints

- `1 <= changes.length <= 10^5`
- `-10^6 <= changes[i] <= 10^6`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Баланс после транзакции i — это баланс после транзакции i − 1 плюс что?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Одна бегущая переменная-сумма.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Иди по массиву, прибавляй транзакцию к балансу и записывай баланс в ответ.

</details>

## Solution

### Идея

Это префиксные суммы без ведущего нуля: держим текущий баланс и записываем его после каждой транзакции.

```js
export function runningBalance(changes) {
  const out = [];
  let balance = 0;
  for (const change of changes) {
    balance += change;
    out.push(balance);
  }
  return out;
}
```

На LeetCode функция называется `runningSum` — переименуй перед отправкой.

## Why it works

После обработки i-й транзакции `balance` равен сумме транзакций 0..i, и именно его мы записываем.

## Complexity

- Время: O(n).
- Память: O(n) на ответ.

## Common mistakes

- Пересчитывать сумму с начала для каждой позиции — O(n²).
- Записывать баланс до прибавления транзакции: ответ сдвинется на одну позицию.
