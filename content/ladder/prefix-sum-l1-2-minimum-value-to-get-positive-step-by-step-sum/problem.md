---
id: prefix-sum-l1-2
title: Minimum Starting Fuel
source: { site: LeetCode, title: "Minimum Value to Get Positive Step by Step Sum", url: https://leetcode.com/problems/minimum-value-to-get-positive-step-by-step-sum/, difficulty: easy }
pattern: prefix-sum
level: 1
order: 2
optional: true
timer_minutes: 20
function: minStartFuel
signature: "minStartFuel(changes: number[]): number"
verified: true
---

## Statement

A drone starts with a positive integer amount of fuel `start`. Along its route the fuel changes by `changes[i]` at each checkpoint. The fuel must stay at least `1` after every checkpoint.

Return the minimum positive `start` that keeps the drone flying through the whole route.

## Examples

**Example 1**

```
Input:  changes = [-2, 5, -6]
Output: 4
```

**Example 2**

```
Input:  changes = [4, -1]
Output: 1
```

## Constraints

- `1 <= changes.length <= 10^5`
- `-100 <= changes[i] <= 100`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Запас после checkpoint i равен start плюс префиксная сумма. Какая из префиксных сумм опаснее всего?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Минимальная префиксная сумма.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Найди минимум префиксных сумм `low`; ответ `max(1, 1 − low)`.

</details>

## Solution

### Идея

Запас после каждого пункта — `start + prefix[i]`. Условие «не меньше 1» должно выполняться для самой маленькой префиксной суммы — значит, `start ≥ 1 − min(prefix)`. Ещё `start` должен быть положительным, поэтому ответ не меньше 1.

```js
export function minStartFuel(changes) {
  let sum = 0;
  let low = 0;
  for (const c of changes) {
    sum += c;
    if (sum < low) low = sum;
  }
  return 1 - low;
}
```

На LeetCode функция называется `minStartValue` — переименуй перед отправкой.

## Why it works

`low` начинается с 0, поэтому `1 − low` не меньше 1 — положительность учтена. Если `start = 1 − low`, самая низкая точка маршрута даёт ровно 1, а меньший старт опускает её до 0.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Начать `low` с `-Infinity` или с первой суммы: для маршрута только с положительными изменениями ответ станет меньше 1.
- Перебирать стартовые значения по одному — работает, но медленно и без понимания.
