---
id: two-pointers-l1-2
title: Merge Into the Buffer
source: { site: LeetCode, title: "Merge Sorted Array", url: https://leetcode.com/problems/merge-sorted-array/, difficulty: easy }
pattern: two-pointers
level: 1
order: 2
optional: true
timer_minutes: 20
function: mergeIntoBuffer
signature: "mergeIntoBuffer(a: number[], m: number, b: number[], n: number): void"
verified: true
---

## Statement

`a` has length `m + n`: its first `m` elements are sorted in non-decreasing order, and the last `n` positions are filler zeros. `b` holds `n` sorted elements.

Merge `b` into `a` **in place** so that `a` becomes one sorted array of length `m + n`. Return nothing.

## Examples

**Example 1**

```
Input:  a = [4, 9, 0, 0], m = 2, b = [1, 6], n = 2
Output: a = [1, 4, 6, 9]  (after the call)
```

**Example 2**

```
Input:  a = [5, 0], m = 1, b = [5], n = 1
Output: a = [5, 5]  (after the call)
```

## Constraints

- `a.length == m + n`
- `0 <= m, n <= 10^5`
- `-10^9 <= a[i], b[i] <= 10^9`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если заполнять `a` с начала, что случится с ещё не просмотренными элементами `a`?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Три указателя и заполнение с конца: свободное место как раз в хвосте `a`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Сравни последние непросмотренные элементы `a` и `b`, больший запиши в позицию `write` с конца; когда кончится `b`, остаток `a` уже на месте.

</details>

## Solution

### Идея

Слияние с начала затирало бы элементы `a`, которые ещё не прочитаны. А в конце `a` свободные ячейки. Поэтому сливаем с конца: на каждом шаге самый большой из оставшихся элементов идёт в последнюю свободную позицию. Тот же приём «заполняем с конца», что в Squared Offsets (w02-03).

```js
export function mergeIntoBuffer(a, m, b, n) {
  let i = m - 1;
  let j = n - 1;
  for (let write = m + n - 1; j >= 0; write--) {
    if (i >= 0 && a[i] > b[j]) a[write] = a[i--];
    else a[write] = b[j--];
  }
}
```

На LeetCode функция называется `merge` — переименуй перед отправкой.

## Why it works

Позиция `write` всегда правее или равна `i`, поэтому запись никогда не затирает непрочитанный элемент `a`. Каждый шаг ставит на место наибольший из оставшихся. Когда `b` исчерпан, оставшиеся элементы `a` уже стоят на своих местах.

## Complexity

- Время: O(m + n).
- Память: O(1).

## Common mistakes

- Сливать с начала и затирать элементы `a`.
- Продолжать цикл, пока не кончится `a`, а не `b`: лишняя работа, а при неаккуратных условиях — выход за границы.
- `a.splice(m, n, ...b); a.sort()`: без компаратора сортировка строковая, и это O((m + n) log(m + n)).
