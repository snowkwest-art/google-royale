---
id: hash-map-l0-1
title: Most Frequent Word
source: { site: Original, title: "Most Frequent Word", url: null, difficulty: easy }
pattern: hash-map
level: 0
order: 1
optional: true
timer_minutes: 10
function: mostFrequentWord
signature: "mostFrequentWord(words: string[]): string"
verified: true
---

## Statement

A chat app wants to know which word its members type most often. Given a non-empty list `words`, return the word that occurs the most times. If several words share the top count, return the one that comes first alphabetically.

This drill is about counting with a `Map`.

## Examples

**Example 1**

```
Input:  words = ["ok", "lol", "ok", "brb"]
Output: "ok"
```

**Example 2**

```
Input:  words = ["yes", "no", "no", "yes"]
Output: "no"
```

Both words appear twice; "no" comes first alphabetically.

## Constraints

- `1 <= words.length <= 10^5`
- `1 <= words[i].length <= 12`
- Words consist of lowercase English letters.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сначала посчитай, сколько раз встречается каждое слово, потом выбирай.

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

`Map` «слово → сколько раз».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Второй проход по `Map`: берём слово с большим счётчиком, при равенстве — меньшее по алфавиту (`<` для строк).

</details>

## Solution

### Идея

Два этапа. Сначала один проход по словам с подсчётом в `Map`. Затем проход по записям `Map`: лучшее слово — с наибольшим счётчиком, а при равных счётчиках — меньшее по алфавиту. Обычный объект здесь опасен: у `{}` есть унаследованные ключи вроде `constructor`.

```js
export function mostFrequentWord(words) {
  const counts = new Map();
  for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
  let best = '';
  let bestCount = 0;
  for (const [w, c] of counts) {
    if (c > bestCount || (c === bestCount && w < best)) {
      best = w;
      bestCount = c;
    }
  }
  return best;
}
```

## Why it works

После первого прохода `counts` хранит точное число вхождений каждого слова. Второй проход сравнивает все слова по паре (счётчик, алфавит), поэтому выбирается ровно то слово, которое требует условие.

## Complexity

- Время: O(n · L), где L — длина слова (хэширование строки).
- Память: O(k · L) для k различных слов.

## Common mistakes

- `counts[w]++` без инициализации даёт `NaN`.
- Объект вместо `Map`: для слова `constructor` значение `counts['constructor']` уже существует — это функция (тест `inherited-key-trap`).
- Забыть правило при равенстве: вернуть первое встреченное слово, а не первое по алфавиту.
