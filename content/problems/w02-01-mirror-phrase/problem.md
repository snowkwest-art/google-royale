---
id: w02-01
title: Mirror Phrase
source: { site: LeetCode, title: Valid Palindrome, url: https://leetcode.com/problems/valid-palindrome/, difficulty: easy }
week: W2
date: "2027-01-11"
phase: 1
format: solo
patterns: [two-pointers]
prerequisites: [big-o]
timer_minutes: 40
function: isMirrorPhrase
signature: "isMirrorPhrase(text: string): boolean"
verified: true
---

## Statement

A sign maker prints only phrases that read the same in both directions. For this check, only English letters and digits matter: letter case, spaces and punctuation are ignored.

Given `text`, decide whether its letters and digits, compared case-insensitively, form the same sequence from left to right as from right to left. A phrase with no letters or digits at all counts as a mirror phrase.

## Examples

**Example 1**

```
Input:  text = "Step on no pets!"
Output: true
```

The letters read `steponnopets` in both directions.

**Example 2**

```
Input:  text = "Top spot? Not quite."
Output: false
```

**Example 3**

```
Input:  text = ".,! ?"
Output: true
```

Nothing is left after dropping punctuation and spaces.

## Constraints

- `0 <= text.length <= 2 * 10^5`
- `text` consists of printable ASCII characters.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сравнивать нужно символы с двух концов фразы — но только значимые.

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя навстречу друг другу. Каждый пропускает всё, что не буква и не цифра.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока `left < right`: сдвигай `left` вперёд до буквы или цифры, `right` назад так же. Сравни символы без учёта регистра: не совпали — `false`, совпали — сдвинь оба указателя.

</details>

## Solution

### 1. Полный перебор

Собираем очищенную строку в нижнем регистре и сравниваем с её разворотом. Время O(n), но две копии строки — O(n) памяти.

```js
function isMirrorPhrase(text) {
  const clean = text.toLowerCase().replace(/[^a-z0-9]/g, '');
  return clean === [...clean].reverse().join('');
}
```

### 2. Оптимизация

По времени перебор уже линейный, поэтому интервьюер почти наверняка спросит про память: можно ли без копий? Можно. Очищенная строка нужна только для того, чтобы сравнивать симметричные символы, а их можно сравнивать прямо в исходной строке, пропуская мусор на лету.

### 3. Итоговое решение

```js
export function isMirrorPhrase(text) {
  let left = 0;
  let right = text.length - 1;
  while (left < right) {
    while (left < right && !isAlnum(text.charCodeAt(left))) left++;
    while (left < right && !isAlnum(text.charCodeAt(right))) right--;
    if (lower(text.charCodeAt(left)) !== lower(text.charCodeAt(right))) return false;
    left++;
    right--;
  }
  return true;
}

function isAlnum(code) {
  return (code >= 48 && code <= 57) || (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

function lower(code) {
  return code >= 65 && code <= 90 ? code + 32 : code;
}
```

На интервью вместо кодов символов можно написать `/[a-z0-9]/i.test(ch)` и `ch.toLowerCase()` — так читаемее, а сложность та же.

## Why it works

Инвариант: все значимые символы левее `left` и правее `right` уже попарно совпали. Пропуск незначимых символов не меняет очищенную последовательность, поэтому каждая проверка сравнивает ровно ту пару, которую сравнило бы решение с копией. Указатели сходятся, значит, цикл закончится не больше чем за n шагов.

## Complexity

- Время: O(n) — каждый указатель проходит строку не больше одного раза.
- Память: O(1).

## Common mistakes

- `\w` вместо `[a-z0-9]`: в `\w` входит `_`. На строке `"ab_a"` ответ должен быть `true`, а с `\w` получится `false`.
- Забыть цифры: `"9b9"` — зеркальная фраза.
- Нет проверки `left < right` во внутренних циклах: на строке из одной пунктуации указатели выходят за границы.
- Сравнение с учётом регистра: `"RaceCar"` должен давать `true`.

## Follow-ups

<details>
<summary>You may delete at most one character. Can the phrase become a mirror phrase?</summary>

Идём двумя указателями до первого несовпадения. Дальше пробуем два варианта: пропустить левый символ или правый, и для каждого проверяем остаток обычным образом. Итого O(n).

</details>

<details>
<summary>The text is Unicode: Cyrillic, accented letters, emoji. What changes?</summary>

Уточни, что считать буквой: например, `/[\p{L}\p{N}]/u`. Регистр — `toLocaleLowerCase()`. Акценты — `normalize('NFD')` и удаление диакритики, если интервьюер так хочет. Индексы строки в JS — это UTF-16 единицы, поэтому указатели проще гонять по массиву кодовых точек `[...text]`, а он стоит O(n) памяти.

</details>

<details>
<summary>The phrase arrives as a stream that does not fit in memory. Can you still check it?</summary>

Двумя указателями — нет, конец строки недоступен. Вероятностный вариант: считать полиномиальный хэш значимых символов «вперёд» и «назад» (как в Rabin–Karp) и сравнить в конце. Память O(1), но возможны коллизии.

</details>

## Re-solve checklist

- **Идея:** два указателя навстречу, пропуская всё, кроме букв и цифр; сравнение без учёта регистра.
- **Главный краевой случай:** строка без букв и цифр — `true`; `_` не буква, хотя входит в `\w`.
- **Сложность:** O(n) по времени, O(1) по памяти.
