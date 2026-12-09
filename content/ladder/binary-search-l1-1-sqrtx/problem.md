---
id: binary-search-l1-1
title: Integer Square Root
source: { site: LeetCode, title: "Sqrt(x)", url: https://leetcode.com/problems/sqrtx/, difficulty: easy }
pattern: binary-search
level: 1
order: 1
optional: true
timer_minutes: 20
function: intSqrt
signature: "intSqrt(x: number): number"
verified: true
---

## Statement

Return the square root of a non-negative integer `x`, rounded down. `Math.sqrt`, `**` and `Math.pow` are not allowed.

## Examples

**Example 1**

```
Input:  x = 15
Output: 3
```

**Example 2**

```
Input:  x = 16
Output: 4
```

## Constraints

- `0 <= x <= 2^31 - 1`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если `r * r <= x`, то это верно и для всех меньших r. Какую границу ищем?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Бинарный поиск по ответу: последнее r с `r * r <= x`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Ищи на `[0, x]`; если `mid * mid <= x`, запомни `mid` и иди вправо, иначе влево. Для x < 2 ответ — сам x.

</details>

## Solution

### Идея

Условие `r * r <= x` истинно для маленьких r и ложно для больших — монотонно. Ответ — последнее r, где оно истинно. Это бинарный поиск **по ответу**: массива нет, перебираем значения.

Про переполнение: в Java/C++ `mid * mid` переполнится, в JS — нет, но выше 2⁵³ теряется точность. Здесь `mid ≤ 2^31`, произведение до ~4.6·10¹⁸ неточное, но всё равно намного больше x, так что сравнение верное. Привычка для интервью: `mid <= x / mid`.

```js
export function intSqrt(x) {
  let lo = 0;
  let hi = x;
  let best = 0;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (mid * mid <= x) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}
```

На LeetCode функция называется `mySqrt` — переименуй перед отправкой.

## Why it works

Инвариант: `best` — наибольшее проверенное r с `r² <= x`, а все непроверенные кандидаты лежат в `[lo, hi]`. Когда отрезок пуст, лучше `best` ничего нет.

## Complexity

- Время: O(log x).
- Память: O(1).

## Common mistakes

- Перебор r от 0 вверх: до 46 341 шагов — работает, но это не то, что спрашивают.
- Вернуть `lo` вместо последнего подходящего: после цикла `lo` на единицу больше ответа.
