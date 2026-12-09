---
id: binary-search-l0-2
title: Where Would It Go
source: { site: LeetCode, title: "Search Insert Position", url: https://leetcode.com/problems/search-insert-position/, difficulty: easy }
pattern: binary-search
level: 0
order: 2
optional: true
timer_minutes: 10
function: insertPosition
signature: "insertPosition(prices: number[], price: number): number"
verified: true
---

## Statement

A shop keeps its distinct price tags sorted in ascending order. Return the index of `price` if it is already in `prices`; otherwise return the index where it would be inserted to keep the array sorted. Aim for O(log n).

## Examples

**Example 1**

```
Input:  prices = [10, 20, 30], price = 25
Output: 2
```

**Example 2**

```
Input:  prices = [10, 20, 30], price = 10
Output: 0
```

## Constraints

- `1 <= prices.length <= 10^4`
- `-10^4 <= prices[i], price <= 10^4`
- `prices` has distinct values sorted in ascending order.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Индекс существующей цены и место вставки — одна и та же граница. Какая?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Это `lowerBound` из предыдущей ступени.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Найди первый индекс с `prices[i] >= price` шаблоном `[lo, hi)`, `hi = prices.length`.

</details>

## Solution

### Идея

Если цена есть, её индекс — первый, где `prices[i] >= price`. Если нет, вставлять её нужно ровно перед первым большим элементом — та же граница. Значит, ответ — lower bound, без отдельной ветки «нашли/не нашли».

```js
export function insertPosition(prices, price) {
  let lo = 0;
  let hi = prices.length;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (prices[mid] < price) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
```

На LeetCode функция называется `searchInsert` — переименуй перед отправкой.

## Why it works

Слева от ответа все цены меньше `price`, начиная с ответа — не меньше. Именно туда встаёт новая цена, и именно там стоит существующая.

## Complexity

- Время: O(log n).
- Память: O(1).

## Common mistakes

- Классический поиск с возвратом −1, а потом отдельный поиск места вставки.
- Не учесть вставку в самый конец (`price` больше всех).
