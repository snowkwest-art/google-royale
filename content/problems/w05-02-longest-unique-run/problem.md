---
id: w05-02
title: Longest Unique Run
source: { site: LeetCode, title: Longest Substring Without Repeating Characters, url: https://leetcode.com/problems/longest-substring-without-repeating-characters/, difficulty: medium }
week: W5
date: "2027-02-02"
phase: 2
format: group
patterns: [sliding-window, hash-map]
prerequisites: [two-pointers, hash-map]
timer_minutes: 25
function: longestUniqueRun
signature: "longestUniqueRun(s: string): number"
verified: true
---

## Statement

A radio station encodes its playlist as a string `s`: each character is one track code, and the same character means the same track. Listeners complain about repeats, so the station wants to know the longest stretch of consecutive tracks in which no track is played twice.

Return the length of the longest substring of `s` without repeating characters. Characters are case-sensitive: `'a'` and `'A'` are different tracks.

## Examples

**Example 1**

```
Input:  s = "abcabcbb"
Output: 3
```

`"abc"` is the longest run; every longer substring repeats a track.

**Example 2**

```
Input:  s = "bbbbb"
Output: 1
```

**Example 3**

```
Input:  s = "pwwkew"
Output: 3
```

`"wke"` works. `"pwke"` is not an answer: it is a subsequence, not a substring.

## Constraints

- `0 <= s.length <= 5 * 10^4`
- `s` consists of English letters, digits, symbols and spaces.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Пусть отрезок `[left, right]` без повторов. Что происходит, когда справа приходит символ, который уже есть внутри? Нужно ли после этого проверять отрезки, начинающиеся левее?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Скользящее окно переменной ширины и `Map` «символ → последняя позиция».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого `right`: если символ уже встречался на позиции `prev >= left`, перенеси `left` на `prev + 1`. Запиши новую позицию символа и обнови ответ длиной `right - left + 1`.

</details>

## Solution

### 1. Полный перебор

Проверить каждую подстроку. Даже с ранним выходом при повторе пар (i, j) — n²/2, это 1,25·10⁹ при n = 5·10⁴.

```js
function longestUniqueRun(s) {
  const allDistinct = (i, j) => {
    const seen = new Set();
    for (let k = i; k <= j; k++) {
      if (seen.has(s[k])) return false;
      seen.add(s[k]);
    }
    return true;
  };
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    for (let j = i; j < s.length; j++) {
      if (allDistinct(i, j)) best = Math.max(best, j - i + 1);
    }
  }
  return best;
}
```

### 2. Оптимизация

Два наблюдения. Если `[i, j]` содержит повтор, то и любой более длинный отрезок с тем же началом тоже — значит, для фиксированного i достаточно растить j до первого повтора. И если `[i, j]` без повторов, то `[i + 1, j]` тоже без повторов — значит, при сдвиге начала не нужно начинать j заново. Это и есть окно: правая граница только растёт, левая только растёт.

Вариант с `Set` и счётчиком: при повторе сдвигаем `left` по одному символу, удаляя их из множества, пока повтор не исчезнет. Тоже O(n), потому что каждый символ один раз входит и один раз выходит. Вариант с `Map` последних позиций прыгает `left` сразу за повтор.

### 3. Итоговое решение

```js
export function longestUniqueRun(s) {
  const lastSeen = new Map(); // char -> last index
  let left = 0;
  let best = 0;
  for (let right = 0; right < s.length; right++) {
    const prev = lastSeen.get(s[right]);
    if (prev !== undefined && prev >= left) left = prev + 1;
    lastSeen.set(s[right], right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}
```

## Why it works

Инвариант: после обработки `right` отрезок `[left, right]` — самый длинный отрезок без повторов, который заканчивается в `right`. Если `s[right]` встречался на позиции `prev` внутри окна, любой отрезок, который начинается не правее `prev`, содержит два одинаковых символа, поэтому начало должно быть хотя бы `prev + 1`. Символы правее `prev` уже были без повторов. Значение `prev < left` означает, что повтор слева от окна и ни на что не влияет. Максимум по всем `right` — ответ.

## Complexity

- Время: O(n) — один проход, операции `Map` в среднем O(1).
- Память: O(min(n, m)), где m — размер алфавита (здесь до 95 печатных символов).

## Common mistakes

- Нет проверки `prev >= left`: на `"abba"` при втором `a` левая граница прыгнет назад на позицию 1, и ответ станет 3 вместо 2.
- `left = prev` вместо `prev + 1`: в окне останется повторяющийся символ.
- `if (lastSeen.get(c))` вместо проверки на `undefined`: позиция 0 ложная, и повтор первого символа не заметят.
- Обновлять ответ до сдвига `left`: длина посчитается с повтором внутри.
- Пустая строка: ответ 0, цикл не выполняется — убедись, что не обращаешься к `s[0]` заранее.

## Follow-ups

<details>
<summary>Allow at most two distinct tracks in the run instead of no repeats.</summary>

Окно с `Map` «символ → сколько раз в окне». Пока разных символов больше двух (`map.size > 2`), сдвигаем `left`, уменьшаем счётчик и удаляем ключ, когда он падает до нуля. Это Longest Substring with At Most K Distinct Characters, для k = 2 — Fruit Into Baskets. O(n).

</details>

<details>
<summary>The alphabet is only lowercase letters. How would you speed it up?</summary>

Вместо `Map` — массив на 26 позиций, `lastSeen[code - 97]`, заполненный `-1`. Асимптотика та же, но без хэширования: на собеседовании стоит сказать, что это константная оптимизация, а память становится O(1).

</details>

<details>
<summary>Return the run itself, not only its length.</summary>

Вместе с `best` запоминать `bestLeft`: когда длина обновляется, `bestLeft = left`. В конце вернуть `s.slice(bestLeft, bestLeft + best)`. Если подходящих отрезков несколько, такой код вернёт самый левый.

</details>

## Re-solve checklist

- **Идея:** окно без повторов; `Map` последних позиций; `left = max(left, prev + 1)`.
- **Главный краевой случай:** `"abba"` (повтор левее окна), пустая строка, позиция 0 в `Map`.
- **Сложность:** O(n) по времени, O(min(n, m)) по памяти.
