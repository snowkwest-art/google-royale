---
id: w04-03
title: First Broken Build
source: { site: LeetCode, title: First Bad Version, url: https://leetcode.com/problems/first-bad-version/, difficulty: easy }
week: W4
date: "2027-01-27"
phase: 1
format: solo
patterns: [binary-search]
prerequisites: [big-o]
timer_minutes: 40
function: firstBrokenBuild
signature: "firstBrokenBuild(n: number, isBroken: (build: number) => boolean): number"
verified: true
---

## Statement

Nightly builds are numbered from `1` to `n`. At some point a regression slipped in: that build and every later build fail the test suite, while every earlier build passes.

You can call `isBroken(build)`, but each call runs the full suite, so make as few calls as possible. Return the number of the first broken build.

In the examples, the input is described by `n` and `firstBroken`; the checker builds `isBroken` from them. Your function receives `n` and the `isBroken` function.

## Examples

**Example 1**

```
Input:  n = 6, firstBroken = 4
Output: 4
```

One possible sequence of calls: `isBroken(3) → false`, `isBroken(5) → true`, `isBroken(4) → true`.

**Example 2**

```
Input:  n = 2, firstBroken = 2
Output: 2
```

**Example 3**

```
Input:  n = 10, firstBroken = 1
Output: 1
```

Every build is broken.

## Constraints

- `1 <= firstBroken <= n <= 2^31 - 1`
- The checker counts calls to `isBroken`: for `n = 2^31 - 1` at most 40 calls are allowed.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Ответы `isBroken(1), isBroken(2), …, isBroken(n)` выглядят как «false … false true … true». Что именно мы ищем в этой последовательности?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Бинарный поиск границы — первого `true` — а не конкретного значения.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

`lo = 1`, `hi = n`. Пока `lo < hi`: середина `mid`; если `isBroken(mid)`, то `hi = mid` (mid может быть ответом), иначе `lo = mid + 1`. Ответ — `lo`. Середину считай так, чтобы сумма не переполнялась.

</details>

## Solution

### 1. Полный перебор

Проверяем сборки по порядку до первой сломанной. До 2·10⁹ вызовов, а разрешено 40.

```js
function firstBrokenBuild(n, isBroken) {
  for (let build = 1; build <= n; build++) {
    if (isBroken(build)) return build;
  }
  return n;
}
```

### 2. Оптимизация

Предикат монотонный: если сборка сломана, сломаны и все следующие. Значит, по ответу на середину можно отбросить половину: сломана — ответ не правее середины, цела — строго правее. Это бинарный поиск по ответу: log₂(2³¹) = 31 вызов.

### 3. Итоговое решение

```js
export function firstBrokenBuild(n, isBroken) {
  let lo = 1;
  let hi = n;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (isBroken(mid)) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}
```

## Why it works

Инвариант: ответ лежит в `[lo, hi]`. Если `isBroken(mid)`, ответ не больше `mid` — оставляем `[lo, mid]`. Если нет, ответ больше `mid` — оставляем `[mid + 1, hi]`. Пока `lo < hi`, середина с округлением вниз строго меньше `hi`, поэтому отрезок сужается на каждом шаге. Цикл заканчивается при `lo === hi`, и по инварианту это ответ.

## Complexity

- Время: O(log n) вызовов `isBroken` — не больше 31 при n = 2³¹ − 1.
- Память: O(1).

## Common mistakes

- `(lo + hi) >> 1`: оператор `>>` работает с 32-битными знаковыми целыми. При n = 2³¹ − 1 сумма `lo + hi` превышает 2³¹ − 1, становится отрицательной — цикл ломается. Перф-тест с n = 2³¹ − 1 это ловит. Безопасно: `lo + Math.floor((hi - lo) / 2)` или `(lo + hi) >>> 1` (пока сумма меньше 2³²).
- `hi = mid − 1`, когда `mid` сломана: сам `mid` мог быть ответом.
- `while (lo <= hi)` вместе с `hi = mid`: при `lo === hi` цикл не заканчивается.
- Повторно вызывать `isBroken(mid)` в одной итерации: лишние вызовы тратят лимит.

## Follow-ups

<details>
<summary>Each test run takes 10 minutes, and you have k machines running in parallel. How fast can you find the build?</summary>

Делим отрезок не на две, а на k + 1 части и за один раунд проверяем k точек одновременно. Раундов — log по основанию k + 1 от n. Так снижается время, а не число вызовов.

</details>

<details>
<summary>The tests are flaky: isBroken sometimes returns the wrong answer. What would you do?</summary>

Сначала уточнить модель ошибок. Простой подход — повторять запрос и брать большинство, увеличив число вызовов в константу раз. Есть и «шумный» бинарный поиск с вероятностными гарантиями, но на интервью обычно хватает обсуждения компромисса.

</details>

<details>
<summary>Where else do you search over a monotonic predicate?</summary>

Бинарный поиск по ответу: минимальная скорость, чтобы успеть за H часов (Koko Eating Bananas), минимальная вместимость судна (Capacity To Ship Packages), целая часть квадратного корня. Схема одна: ответ x подходит → подходит и любой больший, ищем первую точку, где предикат true.

</details>

## Re-solve checklist

- **Идея:** монотонный предикат → бинарный поиск первого `true`: `hi = mid`, `lo = mid + 1`.
- **Главный краевой случай:** первая сломанная — 1 или n; n = 2³¹ − 1 и середина без `>> 1`.
- **Сложность:** O(log n) вызовов, O(1) памяти.
