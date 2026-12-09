---
id: prefix-sum-l1-3
title: Odd-Length Window Sums
source: { site: LeetCode, title: "Sum of All Odd Length Subarrays", url: https://leetcode.com/problems/sum-of-all-odd-length-subarrays/, difficulty: easy }
pattern: prefix-sum
level: 1
order: 3
optional: true
timer_minutes: 20
function: oddWindowsTotal
signature: "oddWindowsTotal(arr: number[]): number"
verified: true
---

## Statement

Add up the sums of all contiguous subarrays of `arr` that have an odd length (1, 3, 5, …) and return the total.

## Examples

**Example 1**

```
Input:  arr = [2, 1, 3]
Output: 12
```

**Example 2**

```
Input:  arr = [5]
Output: 5
```

## Constraints

- `1 <= arr.length <= 1000`
- `1 <= arr[i] <= 1000`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сумму одного подмассива можно получить за O(1). Какой приём для этого нужен?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Префиксные суммы: сумма `arr[l..r]` — разность двух префиксов.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Перебери все пары (l, r) с нечётной длиной `r − l + 1` и складывай `prefix[r + 1] − prefix[l]`.

</details>

## Solution

### Идея

Подмассивов O(n²); если каждую сумму считать циклом, выходит O(n³). Префиксные суммы дают сумму отрезка за O(1), и решение становится O(n²) — для n ≤ 1000 это нормально.

Есть и O(n): посчитать, в скольких нечётных подмассивах участвует каждый элемент. Левых концов i + 1, правых n − i; из всех пар концов нечётных подмассивов — `ceil((i + 1)(n − i) / 2)`. Это хорошая тема для follow-up.

```js
export function oddWindowsTotal(arr) {
  const n = arr.length;
  const prefix = [0];
  for (const x of arr) prefix.push(prefix[prefix.length - 1] + x);
  let total = 0;
  for (let l = 0; l < n; l++) {
    for (let r = l; r < n; r += 2) total += prefix[r + 1] - prefix[l];
  }
  return total;
}
```

На LeetCode функция называется `sumOddLengthSubarrays` — переименуй перед отправкой.

## Why it works

Внутренний цикл шагает на 2, поэтому длина `r − l + 1` всегда нечётная, и перебираются все такие отрезки. Сумма каждого берётся из префиксов точно.

## Complexity

- Время: O(n²); вариант с подсчётом вклада — O(n).
- Память: O(n).

## Common mistakes

- Считать сумму каждого подмассива циклом — O(n³).
- Начинать внутренний цикл с `r = l + 1`: подмассивы длины 1 пропадут.
