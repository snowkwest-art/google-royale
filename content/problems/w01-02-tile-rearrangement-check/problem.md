---
id: w01-02
title: Tile Rearrangement Check
source: { site: LeetCode, title: Valid Anagram, url: https://leetcode.com/problems/valid-anagram/, difficulty: easy }
week: W1
date: "2027-01-05"
phase: 1
format: group
patterns: [hash-map]
prerequisites: [big-o]
timer_minutes: 25
function: isRearrangement
signature: "isRearrangement(rack: string, word: string): boolean"
verified: true
---

## Statement

In a word game, the player draws a rack of letter tiles, written as the string `rack`, and then proposes a `word`.

The move is legal only when the word uses every tile of the rack exactly once: no tile is left over and no tile is borrowed. Decide whether `word` is a rearrangement of `rack` and return `true` or `false`.

## Examples

**Example 1**

```
Input:  rack = "stone", word = "notes"
Output: true
```

**Example 2**

```
Input:  rack = "teeth", word = "theta"
Output: false
```

The rack has two `e` tiles and no `a`, while the word needs one `e` and one `a`.

**Example 3**

```
Input:  rack = "abc", word = "abcc"
Output: false
```

The word is longer than the rack, so a tile would have to be borrowed.

## Constraints

- `0 <= rack.length, word.length <= 10^5`
- Both strings contain only lowercase English letters.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Что остаётся неизменным, когда буквы переставляют местами?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Подсчёт частот: `Map` или массив на 26 счётчиков — по одному на букву.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Сначала сравни длины. Затем за один проход прибавляй 1 за каждую букву `rack` и вычитай 1 за каждую букву `word`. Ответ `true`, если в конце все счётчики равны нулю.

</details>

## Solution

### 1. Полный перебор

Для каждой буквы `rack` ищем и вычёркиваем одно её вхождение в `word`. `indexOf` и `splice` работают за O(n) каждый, итого O(n²). На 10⁵ букв основное время уходит на сдвиги массива при `splice`.

```js
function isRearrangement(rack, word) {
  if (rack.length !== word.length) return false;
  const pool = word.split('');
  for (const ch of rack) {
    const i = pool.indexOf(ch);
    if (i === -1) return false;
    pool.splice(i, 1);
  }
  return true;
}
```

### 2. Оптимизация

Отсортируем буквы обеих строк: перестановки друг друга после сортировки совпадут. `[...rack].sort().join('') === [...word].sort().join('')` — O(n log n). Здесь `sort()` без компаратора уместен: сравниваем именно строки.

Сортировка делает лишнюю работу: порядок букв нам не нужен, достаточно знать, сколько раз встречается каждая.

### 3. Итоговое решение

```js
export function isRearrangement(rack, word) {
  if (rack.length !== word.length) return false;
  const counts = new Array(26).fill(0);
  const A = 'a'.charCodeAt(0);
  for (let i = 0; i < rack.length; i++) {
    counts[rack.charCodeAt(i) - A]++;
    counts[word.charCodeAt(i) - A]--;
  }
  return counts.every((c) => c === 0);
}
```

## Why it works

Две строки — перестановки друг друга тогда и только тогда, когда каждая буква встречается в них одинаковое число раз: мультимножества букв равны. Счётчик буквы в конце равен «сколько раз в `rack`» минус «сколько раз в `word`». Все счётчики нулевые ровно тогда, когда мультимножества совпадают.

Проверка длин нужна для раннего выхода. Без неё ответ тоже верный: лишняя буква оставит ненулевой счётчик.

## Complexity

- Время: O(n) — один проход по строкам и 26 проверок в конце.
- Память: O(1) — алфавит фиксирован, 26 счётчиков. Для произвольного алфавита с `Map` — O(k), где k — число разных символов.

## Common mistakes

- Сравнивать `new Set(rack)` и `new Set(word)`: количества теряются, и `"aab"` с `"abb"` выглядят одинаково.
- В варианте «сначала посчитать `rack`, потом вычитать `word` и падать на минусе» забыть проверку длин: более короткое слово пройдёт как верное.
- `counts[ch]++` на объекте без инициализации даёт `NaN`. С `Map` нужно `(m.get(ch) ?? 0) + 1`.
- `str.split('')` режет эмодзи и другие символы из двух UTF-16 единиц. Для Unicode используй `[...str]` или `for…of`.

## Follow-ups

<details>
<summary>What if the strings can contain any Unicode characters, including emoji?</summary>

`Map` вместо массива на 26 и итерация через `for…of`: она идёт по кодовым точкам, а не по UTF-16 единицам. Уточни у интервьюера про нормализацию: «é» одним символом и «e» плюс комбинирующий акцент — это разные строки, пока не вызвать `str.normalize('NFC')`.

</details>

<details>
<summary>Given a list of words, group together the ones that are rearrangements of each other.</summary>

Канонический ключ для каждого слова: отсортированные буквы — O(L log L) — или строка из 26 счётчиков — O(L). Дальше `Map` «ключ → список слов». Всего O(N·L) или O(N·L log L).

</details>

<details>
<summary>The rack may contain blank tiles '?' that can stand for any letter. How does the check change?</summary>

Длины по-прежнему должны совпадать. Считаем буквы `rack` без `?`, вычитаем буквы `word` и складываем недостачи по всем буквам, где счётчик ушёл в минус. Ход легален, если сумма недостач не больше числа `?`.

</details>

## Re-solve checklist

- **Идея:** равенство частот букв; массив на 26 счётчиков, +1 за `rack`, −1 за `word`.
- **Главный краевой случай:** разные длины — сразу `false`; одинаковый набор букв с разными количествами: `"aab"` и `"abb"`.
- **Сложность:** O(n) по времени, O(1) по памяти (алфавит фиксирован).
