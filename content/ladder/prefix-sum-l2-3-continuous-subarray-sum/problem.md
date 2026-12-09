---
id: prefix-sum-l2-3
title: Bundle of k
source: { site: LeetCode, title: "Continuous Subarray Sum", url: https://leetcode.com/problems/continuous-subarray-sum/, difficulty: medium }
pattern: prefix-sum
level: 2
order: 3
optional: true
timer_minutes: 35
function: hasBundle
signature: "hasBundle(nums: number[], k: number): boolean"
verified: true
---

## Statement

Products come in boxes; `nums[i]` is the number of items in box `i`. Decide whether some run of **at least two** consecutive boxes holds a total number of items that is a multiple of `k` (`0` counts as a multiple).

## Examples

**Example 1**

```
Input:  nums = [5, 1, 3], k = 4
Output: true
```

**Example 2**

```
Input:  nums = [1, 2], k = 5
Output: false
```

## Constraints

- `1 <= nums.length <= 10^5`
- `0 <= nums[i] <= 10^9`
- `1 <= k <= 2^31 - 1`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Тот же приём, что в Divisible Streaks: одинаковые остатки префиксов. Что добавляет условие «не меньше двух коробок»?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

`Map` «остаток → первый индекс, где он встретился».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Если остаток уже встречался на индексе j и `i − j ≥ 2`, ответ `true`. Храни первый индекс; пустой префикс — остаток 0 на индексе −1.

</details>

## Solution

### Идея

Отрезок `(j, i]` — кратная k сумма, если префиксы на j и i дают одинаковый остаток. Его длина `i − j` должна быть не меньше 2, поэтому храним самый ранний индекс каждого остатка: он даёт самый длинный отрезок. Значения неотрицательные, поэтому нормализация остатка не нужна.

```js
export function hasBundle(nums, k) {
  const firstSeen = new Map([[0, -1]]);
  let sum = 0;
  for (let i = 0; i < nums.length; i++) {
    sum = (sum + nums[i]) % k;
    if (firstSeen.has(sum)) {
      if (i - firstSeen.get(sum) >= 2) return true;
    } else {
      firstSeen.set(sum, i);
    }
  }
  return false;
}
```

На LeetCode функция называется `checkSubarraySum` — переименуй перед отправкой.

## Why it works

Для каждого конца i проверяется самый ранний префикс с тем же остатком — если даже он даёт отрезок короче двух, более поздние тем более. Остаток берётся на каждом шаге, поэтому сумма не растёт до неточных значений.

## Complexity

- Время: O(n).
- Память: O(min(n, k)).

## Common mistakes

- Обновлять индекс остатка при повторе: отрезок длины 1 «загородит» более длинный.
- Забыть условие длины ≥ 2: `[6]` при k = 6 даёт `false`.
- Копить сумму без взятия остатка: при больших значениях сумма теряет точность.
