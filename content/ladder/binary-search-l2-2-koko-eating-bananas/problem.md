---
id: binary-search-l2-2
title: Reading Speed
source: { site: LeetCode, title: "Koko Eating Bananas", url: https://leetcode.com/problems/koko-eating-bananas/, difficulty: medium }
pattern: binary-search
level: 2
order: 2
optional: true
timer_minutes: 35
function: minReadingSpeed
signature: "minReadingSpeed(chapters: number[], hours: number): number"
verified: true
---

## Statement

Before an exam you must read every chapter; `chapters[i]` is the number of pages in chapter `i`. You choose a speed of `k` pages per hour. In each hour you read from one chapter only: if fewer than `k` pages remain in it, you finish it and rest for the rest of the hour.

Return the minimum integer speed `k` that lets you finish all chapters within `hours` hours.

## Examples

**Example 1**

```
Input:  chapters = [10, 4, 7], hours = 5
Output: 5
```

**Example 2**

```
Input:  chapters = [9], hours = 3
Output: 3
```

## Constraints

- `1 <= chapters.length <= 10^4`
- `chapters.length <= hours <= 10^9`
- `1 <= chapters[i] <= 10^9`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если скорость k успевает, успевает ли k + 1? Какой отсюда следует поиск?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Бинарный поиск по ответу на `[1, max(chapters)]` с проверкой «успеваю ли».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Часы на скорости k — сумма `Math.ceil(pages / k)`. Ищи первое k, для которого сумма `<= hours` (шаблон lower bound).

</details>

## Solution

### Идея

Ответ — число, и проверка «успеваю на скорости k» монотонна: чем быстрее, тем меньше часов. Значит, ищем **первое** k, где проверка истинна — lower bound по значениям, а не по индексам.

- Нижняя граница: 1 страница в час.
- Верхняя: `max(chapters)` — на этой скорости каждая глава занимает час, а часов не меньше, чем глав.
- Проверка: `sum(Math.ceil(p / k)) <= hours`, O(n).

Этот шаблон («поиск по ответу + функция проверки») — самая частая форма бинарного поиска на интервью.

```js
export function minReadingSpeed(chapters, hours) {
  let lo = 1;
  let hi = Math.max(...chapters);
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (hoursNeeded(chapters, mid) <= hours) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

function hoursNeeded(chapters, speed) {
  let total = 0;
  for (const pages of chapters) total += Math.ceil(pages / speed);
  return total;
}
```

На LeetCode функция называется `minEatingSpeed` — переименуй перед отправкой.

## Why it works

Инвариант: скорости ниже `lo` не успевают, скорость `hi` успевает. Монотонность гарантирует, что граница одна, и при `lo === hi` это минимальная успевающая скорость.

## Complexity

- Время: O(n · log(max)), около 30 проверок по n глав.
- Память: O(1).

## Common mistakes

- Перебор скорости от 1: до 10⁹ проверок.
- `Math.floor` вместо `Math.ceil` при подсчёте часов.
- `Math.max(...chapters)` на очень больших массивах может упереться в лимит аргументов; при 10⁴ элементов — безопасно, но для 10⁵+ лучше цикл.
