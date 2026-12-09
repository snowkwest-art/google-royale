---
id: sliding-window-l2-1
title: Patch the Signal
source: { site: LeetCode, title: "Max Consecutive Ones III", url: https://leetcode.com/problems/max-consecutive-ones-iii/, difficulty: medium }
pattern: sliding-window
level: 2
order: 1
optional: true
timer_minutes: 35
function: patchSignal
signature: "patchSignal(bits: number[], k: number): number"
verified: true
---

## Statement

A radio link logs one bit per second in `bits`: `1` means the signal was received, `0` means it was lost. An error-correction code can patch at most `k` lost seconds, turning them into `1`.

Return the length of the longest run of consecutive `1`s you can get after patching at most `k` zeros.

## Examples

**Example 1**

```
Input:  bits = [1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0], k = 2
Output: 6
```

**Example 2**

```
Input:  bits = [0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 1, 1, 1, 1], k = 3
Output: 10
```

## Constraints

- `1 <= bits.length <= 10^5`
- `bits[i]` is `0` or `1`
- `0 <= k <= bits.length`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Переформулируй: какой самый длинный подмассив содержит не больше k нулей?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно переменной ширины, состояние — число нулей в окне.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Растим `right`; если нулей в окне стало больше k, сдвигаем `left`, пока их снова не станет k. После этого длина окна — кандидат.

</details>

## Solution

### Идея

Подлатать k нулей — значит найти самый длинный отрезок, где нулей не больше k. Условие монотонно: если отрезок подходит, подходит и любой его подотрезок. Поэтому работает окно переменной ширины из шаблона 2 конспекта «Скользящее окно»: правая граница растёт, левая догоняет, когда нулей стало слишком много.

```js
export function patchSignal(bits, k) {
  let left = 0;
  let zeros = 0;
  let best = 0;
  for (let right = 0; right < bits.length; right++) {
    if (bits[right] === 0) zeros++;
    while (zeros > k) {
      if (bits[left] === 0) zeros--;
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}
```

На LeetCode функция называется `longestOnes` — переименуй перед отправкой.

## Why it works

После `while` окно `[left, right]` — самое длинное окно с концом в `right`, где нулей не больше k: сдвигать `left` дальше не нужно, а левее его не вернуть, потому что окно с тем же началом и меньшим концом уже нарушало условие. Максимум по всем `right` — ответ.

## Complexity

- Время: O(n) — каждый индекс один раз входит и один раз выходит из окна.
- Память: O(1).

## Common mistakes

- `if (zeros > k)` вместо `while`: окно сдвинется на один шаг, но нулей может остаться больше k (если `bits[left]` был единицей).
- Уменьшать `zeros`, не проверив, что выходящий бит — ноль.
- Переборное решение «попробовать каждый набор k нулей» — экспоненциально.
