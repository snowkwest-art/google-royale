---
id: prefix-sum-l0-1
title: Prefix Array
source: { site: Original, title: "Prefix Array", url: null, difficulty: easy }
pattern: prefix-sum
level: 0
order: 1
optional: true
timer_minutes: 10
function: buildPrefix
signature: "buildPrefix(nums: number[]): number[]"
verified: true
---

## Statement

Build the prefix-sum array of `nums`: an array `prefix` of length `n + 1` where `prefix[0] = 0` and `prefix[i]` is the sum of the first `i` elements of `nums`.

This drill is the template behind every prefix-sum problem: with it, the sum of any range `nums[l..r]` is `prefix[r + 1] − prefix[l]`.

## Examples

**Example 1**

```
Input:  nums = [3, 1, 4]
Output: [0, 3, 4, 8]
```

**Example 2**

```
Input:  nums = []
Output: [0]
```

## Constraints

- `0 <= nums.length <= 10^5`
- `-10^4 <= nums[i] <= 10^4`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как получить сумму первых i + 1 элементов, если уже известна сумма первых i?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Массив длины n + 1 с нулём в начале.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

`prefix[i + 1] = prefix[i] + nums[i]` для i от 0 до n − 1.

</details>

## Solution

### Идея

Каждая следующая префиксная сумма — предыдущая плюс один элемент. Ведущий ноль — это сумма пустого префикса; благодаря ему формула суммы отрезка работает и для отрезков, начинающихся с индекса 0.

```js
export function buildPrefix(nums) {
  const prefix = new Array(nums.length + 1);
  prefix[0] = 0;
  for (let i = 0; i < nums.length; i++) prefix[i + 1] = prefix[i] + nums[i];
  return prefix;
}
```

## Why it works

По индукции: `prefix[0]` — сумма пустого префикса, и каждый шаг добавляет ровно следующий элемент.

## Complexity

- Время: O(n).
- Память: O(n).

## Common mistakes

- Массив длины n без ведущего нуля: дальше в формуле отрезка придётся разбирать особый случай `l = 0`.
- Записать `prefix[i] = prefix[i − 1] + nums[i]` и запутаться в сдвиге индексов.
