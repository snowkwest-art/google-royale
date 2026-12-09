---
id: hash-map-l1-4
title: Pattern of Words
source: { site: LeetCode, title: "Word Pattern", url: https://leetcode.com/problems/word-pattern/, difficulty: easy }
pattern: hash-map
level: 1
order: 4
optional: true
timer_minutes: 20
function: followsPattern
signature: "followsPattern(pattern: string, sentence: string): boolean"
verified: true
---

## Statement

A `pattern` is a string of letters, and `sentence` is a string of lowercase words separated by single spaces. The sentence follows the pattern when letters and words match one to one: the same letter always stands for the same word, and different letters always stand for different words.

Return `true` if `sentence` follows `pattern`, and `false` otherwise.

## Examples

**Example 1**

```
Input:  pattern = "xyx", sentence = "red blue red"
Output: true
```

**Example 2**

```
Input:  pattern = "xyx", sentence = "red red red"
Output: false
```

**Example 3**

```
Input:  pattern = "xx", sentence = "go go go"
Output: false
```

## Constraints

- `1 <= pattern.length <= 300`
- `1 <= sentence.length <= 3000`
- Words are separated by single spaces; no leading or trailing spaces.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Это та же задача, что Cipher Pattern (hash-map-l1-3), только символам строки соответствуют слова.

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два `Map`: «буква → слово» и «слово → буква».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Раздели предложение по пробелам. Разное число букв и слов — сразу `false`. Дальше на каждой позиции проверь обе таблицы.

</details>

## Solution

### Идея

Соответствие должно быть взаимно однозначным, поэтому таблиц две. Одна ловит «одна буква — разные слова», другая — «разные буквы — одно слово». Слова удобно получить через `sentence.split(' ')`. В `Map` ключом может быть любое слово, в том числе `constructor`, — с обычным объектом так не выйдет.

```js
export function followsPattern(pattern, sentence) {
  const words = sentence.split(' ');
  if (words.length !== pattern.length) return false;
  const letterToWord = new Map();
  const wordToLetter = new Map();
  for (let i = 0; i < words.length; i++) {
    const letter = pattern[i];
    const word = words[i];
    if (letterToWord.has(letter) && letterToWord.get(letter) !== word) return false;
    if (wordToLetter.has(word) && wordToLetter.get(word) !== letter) return false;
    letterToWord.set(letter, word);
    wordToLetter.set(word, letter);
  }
  return true;
}
```

На LeetCode функция называется `wordPattern` — переименуй перед отправкой.

## Why it works

Первая таблица гарантирует, что каждая буква всегда соответствует одному слову, вторая — что каждое слово соответствует одной букве. Вместе это и есть взаимно однозначное соответствие из условия.

## Complexity

- Время: O(n + L), где L — длина предложения.
- Память: O(n + L).

## Common mistakes

- Забыть сравнить число букв и слов.
- Одна таблица вместо двух: `"ab"` и `"go go"` пройдут.
- Объект вместо `Map`: слово `constructor` уже есть у `{}` как унаследованный ключ.
