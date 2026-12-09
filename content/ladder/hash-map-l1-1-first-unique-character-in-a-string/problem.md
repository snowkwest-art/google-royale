---
id: hash-map-l1-1
title: First Lonely Letter
source: { site: LeetCode, title: "First Unique Character in a String", url: https://leetcode.com/problems/first-unique-character-in-a-string/, difficulty: easy }
pattern: hash-map
level: 1
order: 1
optional: true
timer_minutes: 20
function: firstLonelyIndex
signature: "firstLonelyIndex(s: string): number"
verified: true
---

## Statement

A letter is lonely if it occurs in `s` exactly once. Return the index of the first lonely letter, or `-1` if `s` has none.

## Examples

**Example 1**

```
Input:  s = "racecar"
Output: 3
```

**Example 2**

```
Input:  s = "aabbcdc"
Output: 5
```

**Example 3**

```
Input:  s = "xyxy"
Output: -1
```

## Constraints

- `0 <= s.length <= 10^5`
- `s` consists of lowercase English letters.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Чтобы понять, что буква одинока, нужно знать всю строку. Сколько проходов понадобится?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Подсчёт частот: массив на 26 счётчиков или `Map`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Первый проход считает буквы, второй ищет первый индекс с частотой 1.

</details>

## Solution

### Идея

За один проход по строке нельзя знать, повторится ли буква дальше. Поэтому проходов два: сначала считаем частоты всех букв, затем идём по строке слева направо и возвращаем первый индекс, чья буква встречается один раз.

```js
export function firstLonelyIndex(s) {
  const counts = new Array(26).fill(0);
  for (let i = 0; i < s.length; i++) counts[s.charCodeAt(i) - 97]++;
  for (let i = 0; i < s.length; i++) {
    if (counts[s.charCodeAt(i) - 97] === 1) return i;
  }
  return -1;
}
```

На LeetCode функция называется `firstUniqChar` — переименуй перед отправкой.

## Why it works

После первого прохода частоты точные. Второй проход идёт слева направо, поэтому первая найденная одинокая буква — самая левая.

## Complexity

- Время: O(n).
- Память: O(1) — 26 счётчиков.

## Common mistakes

- Искать одиночные буквы во втором проходе по счётчикам, а не по строке: найдётся первая по алфавиту, а не первая по позиции.
- `s.indexOf(ch) === s.lastIndexOf(ch)` для каждой буквы — O(n) на букву, в худшем случае O(n²).
- Забыть вернуть −1, когда одиноких букв нет.
