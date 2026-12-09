---
id: sliding-window-l0-1
title: Window Sums
source: { site: Original, title: "Window Sums", url: null, difficulty: easy }
pattern: sliding-window
level: 0
order: 1
optional: true
timer_minutes: 10
function: windowSums
signature: "windowSums(nums: number[], k: number): number[]"
verified: true
---

## Statement

A step counter stores the steps of each minute in `nums`. The app shows a rolling total: for every block of `k` consecutive minutes, the sum of their steps.

Return an array of length `n - k + 1` where element `i` is `nums[i] + nums[i + 1] + … + nums[i + k - 1]`. Do not recompute each block from scratch.

## Examples

**Example 1**

```
Input:  nums = [1, 3, 2, 6, -1, 4], k = 3
Output: [6, 11, 7, 9]
```

**Example 2**

```
Input:  nums = [5, 5], k = 2
Output: [10]
```

## Constraints

- `1 <= k <= nums.length <= 10^5`
- `-10^4 <= nums[i] <= 10^4`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Чем отличаются суммы двух соседних блоков?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно фиксированной ширины: одна бегущая сумма вместо k сложений на каждый блок.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Посчитай сумму первых k элементов, затем для каждого `right` от k до конца прибавь `nums[right]` и вычти `nums[right - k]`.

</details>

## Solution

### Идея

Соседние блоки делят k − 1 элементов. При сдвиге на одну позицию в блок входит один элемент справа и выходит один слева, поэтому новую сумму получаем из старой за O(1). Это шаблон 1 из конспекта «Скользящее окно».

```js
export function windowSums(nums, k) {
  let sum = 0;
  for (let i = 0; i < k; i++) sum += nums[i];
  const out = [sum];
  for (let right = k; right < nums.length; right++) {
    sum += nums[right] - nums[right - k];
    out.push(sum);
  }
  return out;
}
```

## Why it works

Перед каждым `push` переменная `sum` равна сумме окна `[right - k + 1, right]`: прибавление `nums[right]` и вычитание `nums[right - k]` переводит сумму прошлого окна ровно в сумму нового.

## Complexity

- Время: O(n) вместо O(n·k).
- Память: O(n − k + 1) на ответ.

## Common mistakes

- Вычитать `nums[right - k + 1]`: выбрасывается не тот элемент, и окно становится шириной k − 1.
- Забыть первое окно в ответе: массив окажется на один элемент короче.
- Пересчитывать сумму каждого окна через `slice` и `reduce` — верно, но O(n·k).
