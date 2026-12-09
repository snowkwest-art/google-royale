---
id: hash-map-l2-1
title: Rearrangement Groups
source: { site: LeetCode, title: "Group Anagrams", url: https://leetcode.com/problems/group-anagrams/, difficulty: medium }
pattern: hash-map
level: 2
order: 1
optional: true
timer_minutes: 35
function: groupRearrangements
signature: "groupRearrangements(words: string[]): string[][]"
verified: true
---

## Statement

A puzzle editor wants to cluster words that are made of exactly the same letters, such as `"listen"` and `"silent"`.

Group `words` so that two words are in the same group if and only if one is a rearrangement of the other. Repeated words stay in the result. The groups, and the words inside each group, may come in any order.

## Examples

**Example 1**

```
Input:  words = ["listen", "enlist", "google", "silent", "gogole"]
Output: [["listen", "enlist", "silent"], ["google", "gogole"]]
```

**Example 2**

```
Input:  words = ["ab", "ba", "c"]
Output: [["ab", "ba"], ["c"]]
```

## Constraints

- `0 <= words.length <= 2 * 10^4`
- `0 <= words[i].length <= 20`
- Words consist of lowercase English letters.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какой «ключ» одинаков у всех перестановок одного слова и различен у разных наборов букв?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

`Map` «канонический ключ → список слов».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Ключ — отсортированные буквы слова или строка из 26 счётчиков с разделителями. Добавляй слово в список своего ключа; ответ — значения `Map`.

</details>

## Solution

### Идея

Полный перебор — сравнивать каждое слово с представителем каждой группы проверкой из w01-02: O(n² · L).

Быстрее дать каждому слову канонический ключ, одинаковый у всех его перестановок. Отсортированные буквы — самый простой ключ, O(L log L). Строка из 26 счётчиков — O(L), но счётчики нужно разделять, например `#`: иначе «11, 1» и «1, 11» склеятся в одну строку.

```js
export function groupRearrangements(words) {
  const groups = new Map();
  for (const w of words) {
    const key = [...w].sort().join('');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(w);
  }
  return [...groups.values()];
}
```

На LeetCode функция называется `groupAnagrams` — переименуй перед отправкой.

## Why it works

Два слова — перестановки друг друга тогда и только тогда, когда их отсортированные буквы совпадают. Значит, слова с одинаковым ключом образуют ровно одну группу, а с разными ключами — разные группы.

## Complexity

- Время: O(n · L log L) с сортировкой букв, O(n · L) со счётчиками.
- Память: O(n · L).

## Common mistakes

- Ключ — отсортированный массив без `join`: массивы сравниваются по ссылке, каждое слово попадёт в свою группу.
- Ключ из счётчиков без разделителя: разные наборы букв дают одинаковую строку.
- Выбрасывать повторяющиеся слова: `["ab", "ab"]` — одна группа из двух слов.
