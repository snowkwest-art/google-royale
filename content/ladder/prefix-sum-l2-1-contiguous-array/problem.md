---
id: prefix-sum-l2-1
title: Balanced Coin Flips
source: { site: LeetCode, title: "Contiguous Array", url: https://leetcode.com/problems/contiguous-array/, difficulty: medium }
pattern: prefix-sum
level: 2
order: 1
optional: true
timer_minutes: 35
function: longestBalanced
signature: "longestBalanced(flips: number[]): number"
verified: true
---

## Statement

`flips` records coin flips: `1` for heads, `0` for tails. Return the length of the longest contiguous stretch with as many heads as tails.

## Examples

**Example 1**

```
Input:  flips = [1, 1, 0, 1, 0, 0, 1]
Output: 6
```

**Example 2**

```
Input:  flips = [1, 1, 1]
Output: 0
```

## Constraints

- `1 <= flips.length <= 10^5`
- `flips[i]` is `0` or `1`.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Замени 0 на −1. Что тогда означает «поровну орлов и решек» для суммы отрезка?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Префиксные суммы плюс `Map` «значение суммы → первый индекс, где оно встретилось».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Если та же сумма встречалась на индексе j, отрезок `(j, i]` сбалансирован. Храни только первое появление суммы, чтобы отрезок был самым длинным. Начальная запись: сумма 0 на индексе −1.

</details>

## Solution

### Идея

Если считать решку за −1, сбалансированный отрезок — это отрезок с суммой 0. Сумма отрезка `(j, i]` равна `prefix[i] − prefix[j]` и равна нулю, когда префиксы совпадают. Значит, для каждого i нужен самый ранний j с той же префиксной суммой — его хранит `Map`. Запись «0 → −1» учитывает отрезки, которые начинаются с начала массива.

```js
export function longestBalanced(flips) {
  const firstSeen = new Map([[0, -1]]);
  let sum = 0;
  let best = 0;
  for (let i = 0; i < flips.length; i++) {
    sum += flips[i] === 1 ? 1 : -1;
    if (firstSeen.has(sum)) best = Math.max(best, i - firstSeen.get(sum));
    else firstSeen.set(sum, i);
  }
  return best;
}
```

На LeetCode функция называется `findMaxLength` — переименуй перед отправкой.

## Why it works

Для каждого конца i самый длинный сбалансированный отрезок начинается сразу после самого раннего индекса с той же префиксной суммой. `Map` хранит именно ранний индекс, потому что значение не перезаписывается.

## Complexity

- Время: O(n).
- Память: O(n).

## Common mistakes

- Перезаписывать индекс суммы при повторной встрече: отрезки станут короче.
- Забыть начальную запись `0 → −1`: отрезки от начала массива не найдутся.
- Скользящее окно: при «поровну» нет монотонности, окно здесь не работает.
