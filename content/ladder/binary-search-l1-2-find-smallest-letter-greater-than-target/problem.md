---
id: binary-search-l1-2
title: Next Gate Letter
source: { site: LeetCode, title: "Find Smallest Letter Greater Than Target", url: https://leetcode.com/problems/find-smallest-letter-greater-than-target/, difficulty: easy }
pattern: binary-search
level: 1
order: 2
optional: true
timer_minutes: 20
function: nextLetter
signature: "nextLetter(gates: string[], current: string): string"
verified: true
---

## Statement

An airport marks its gates with letters; `gates` is sorted in non-decreasing order and contains at least two different letters. You are at gate `current`. Return the smallest gate letter strictly greater than `current`. If there is none, the letters wrap around: return `gates[0]`.

## Examples

**Example 1**

```
Input:  gates = ["b", "d", "d", "k"], current = "d"
Output: "k"
```

**Example 2**

```
Input:  gates = ["b", "d", "k"], current = "m"
Output: "b"
```

## Constraints

- `2 <= gates.length <= 10^4`
- `gates` and `current` are lowercase English letters.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Строго больше — это граница «≤ current | > current». Чем она отличается от lower bound?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Upper bound: первый индекс с `gates[i] > current`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Шаблон `[lo, hi)` с условием `gates[mid] <= current → lo = mid + 1`. Если ответ равен длине массива, верни `gates[0]`.

</details>

## Solution

### Идея

Lower bound ищет первый элемент `>= target`, upper bound — первый `> target`. Отличие в одном знаке сравнения. Если такого элемента нет (граница за концом), ответ «по кругу» — первая буква. Строки в JS сравниваются посимвольно, для одиночных букв `<=` работает как сравнение алфавита.

```js
export function nextLetter(gates, current) {
  let lo = 0;
  let hi = gates.length;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (gates[mid] <= current) lo = mid + 1;
    else hi = mid;
  }
  return lo === gates.length ? gates[0] : gates[lo];
}
```

На LeetCode функция называется `nextGreatestLetter` — переименуй перед отправкой.

## Why it works

Инвариант: левее `lo` все буквы `<= current`, от `hi` — все `> current`. После цикла `lo` — первая буква больше текущей или конец массива.

## Complexity

- Время: O(log n).
- Память: O(1).

## Common mistakes

- Условие `<` вместо `<=`: при повторах вернётся та же буква, а нужна строго большая.
- Забыть заворот по кругу.
