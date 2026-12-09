---
id: prefix-sum-l2-2
title: Divisible Streaks
source: { site: LeetCode, title: "Subarray Sums Divisible by K", url: https://leetcode.com/problems/subarray-sums-divisible-by-k/, difficulty: medium }
pattern: prefix-sum
level: 2
order: 2
optional: true
timer_minutes: 35
function: countDivisible
signature: "countDivisible(nums: number[], k: number): number"
verified: true
---

## Statement

Count the non-empty contiguous subarrays of `nums` whose sum is divisible by `k`. Values can be negative.

## Examples

**Example 1**

```
Input:  nums = [3, 1, 2], k = 3
Output: 3
```

**Example 2**

```
Input:  nums = [-1, 2, 9], k = 2
Output: 2
```

## Constraints

- `1 <= nums.length <= 3 * 10^4`
- `-10^4 <= nums[i] <= 10^4`
- `2 <= k <= 10^4`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Когда разность двух префиксных сумм делится на k?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Префиксные суммы по модулю k плюс `Map` (или массив) «остаток → сколько раз встречался».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого префикса с остатком r прибавь к ответу число ранее увиденных префиксов с тем же r. В JS остаток отрицательного числа отрицательный — нормализуй: `((x % k) + k) % k`.

</details>

## Solution

### Идея

Сумма отрезка `(j, i]` делится на k тогда и только тогда, когда `prefix[i]` и `prefix[j]` дают одинаковый остаток. Значит, считаем остатки префиксов и для каждого нового префикса прибавляем, сколько раз этот остаток уже встречался. Пустой префикс (остаток 0) учитываем с самого начала.

Ловушка JS: `-7 % 5` равно `-2`, а не `3`. Без нормализации остатки −2 и 3 считаются разными.

```js
export function countDivisible(nums, k) {
  const seen = new Array(k).fill(0);
  seen[0] = 1; // empty prefix
  let sum = 0;
  let count = 0;
  for (const x of nums) {
    sum += x;
    const r = ((sum % k) + k) % k;
    count += seen[r];
    seen[r]++;
  }
  return count;
}
```

На LeetCode функция называется `subarraysDivByK` — переименуй перед отправкой.

## Why it works

Каждая пара префиксов с одинаковым остатком задаёт ровно один подходящий отрезок, и каждый подходящий отрезок даёт такую пару. Счётчик складывает пары в момент появления второго префикса.

## Complexity

- Время: O(n).
- Память: O(k).

## Common mistakes

- Отрицательный остаток без нормализации.
- Забыть пустой префикс `seen[0] = 1`: теряются отрезки от начала массива.
- Перебор всех отрезков — O(n²); для 3·10⁴ это на грани.
