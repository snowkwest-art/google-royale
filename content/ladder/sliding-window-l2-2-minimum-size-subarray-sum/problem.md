---
id: sliding-window-l2-2
title: Shortest Fundraiser
source: { site: LeetCode, title: "Minimum Size Subarray Sum", url: https://leetcode.com/problems/minimum-size-subarray-sum/, difficulty: medium }
pattern: sliding-window
level: 2
order: 2
optional: true
timer_minutes: 35
function: shortestFundraiser
signature: "shortestFundraiser(target: number, donations: number[]): number"
verified: true
---

## Statement

A charity stream logs `donations` in order; every donation is positive. The organisers want the shortest run of consecutive donations whose total reaches at least `target`.

Return the length of that run, or `0` if even all donations together fall short.

## Examples

**Example 1**

```
Input:  target = 7, donations = [2, 3, 1, 2, 4, 3]
Output: 2
```

**Example 2**

```
Input:  target = 4, donations = [1, 4, 4]
Output: 1
```

**Example 3**

```
Input:  target = 11, donations = [1, 1, 1, 1, 1, 1, 1, 1]
Output: 0
```

## Constraints

- `1 <= target <= 10^9`
- `1 <= donations.length <= 10^5`
- `1 <= donations[i] <= 10^4`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Все числа положительны. Что происходит с суммой, когда окно расширяется вправо и когда сужается слева?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно переменной ширины для самого короткого отрезка: растим, пока сумма не дойдёт до цели, затем сжимаем.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Добавляй `donations[right]` к сумме; пока сумма ≥ target — обнови минимум длиной `right - left + 1`, вычти `donations[left]` и сдвинь `left`.

</details>

## Solution

### Идея

Числа положительные, поэтому сумма окна растёт при расширении и падает при сужении — условие монотонно. Для каждой правой границы нам нужна самая правая левая граница, при которой сумма ещё ≥ target. Это шаблон 3 конспекта «Скользящее окно»: минимум обновляется **внутри** цикла сжатия, пока окно допустимо.

С отрицательными числами окно не работает; тогда нужны префиксные суммы и монотонная очередь (Shortest Subarray with Sum at Least K, hard).

```js
export function shortestFundraiser(target, donations) {
  let left = 0;
  let sum = 0;
  let best = Infinity;
  for (let right = 0; right < donations.length; right++) {
    sum += donations[right];
    while (sum >= target) {
      best = Math.min(best, right - left + 1);
      sum -= donations[left++];
    }
  }
  return best === Infinity ? 0 : best;
}
```

На LeetCode функция называется `minSubArrayLen` — переименуй перед отправкой.

## Why it works

Для каждого `right` цикл сжатия перебирает все допустимые окна с этим концом, пока они остаются допустимыми, и останавливается на первом недопустимом. Сдвинутая левая граница не нужна следующим `right`: окно с тем же началом и большим концом длиннее уже учтённого.

## Complexity

- Время: O(n) — каждый индекс один раз входит и один раз выходит.
- Память: O(1).

## Common mistakes

- Обновлять минимум после цикла `while`: в этот момент сумма окна уже меньше цели, и посчитается недопустимое окно.
- Вернуть `Infinity`, когда подходящего окна нет: по условию ответ 0.
- Применять окно, когда в данных бывают отрицательные числа: условие перестаёт быть монотонным.
