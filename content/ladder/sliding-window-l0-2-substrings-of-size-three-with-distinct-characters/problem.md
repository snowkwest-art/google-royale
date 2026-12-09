---
id: sliding-window-l0-2
title: Distinct Triples
source: { site: LeetCode, title: "Substrings of Size Three with Distinct Characters", url: https://leetcode.com/problems/substrings-of-size-three-with-distinct-characters/, difficulty: easy }
pattern: sliding-window
level: 0
order: 2
optional: true
timer_minutes: 10
function: distinctTriples
signature: "distinctTriples(s: string): number"
verified: true
---

## Statement

A password checker scans a string `s` and counts its "good" triples: substrings of length 3 whose three characters are all different. Equal substrings at different positions are counted separately.

Return the number of good triples in `s`.

## Examples

**Example 1**

```
Input:  s = "xyzzaz"
Output: 1
```

**Example 2**

```
Input:  s = "aababcabc"
Output: 4
```

## Constraints

- `1 <= s.length <= 100`
- `s` consists of lowercase English letters.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сколько всего подстрок длины 3 в строке длины n?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно фиксированной ширины 3: для каждой позиции проверяешь только три символа.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого `i` от 2 до конца сравни `s[i - 2]`, `s[i - 1]` и `s[i]` попарно; если все различны — увеличь счётчик.

</details>

## Solution

### Идея

Подстрок длины 3 ровно n − 2, и у каждой всего три символа. Для такой маленькой ширины состояние окна — это сами три символа: три попарных сравнения. Для большой ширины k понадобилась бы `Map` частот (шаблон с частотами из конспекта «Скользящее окно»).

```js
export function distinctTriples(s) {
  let count = 0;
  for (let i = 2; i < s.length; i++) {
    const a = s[i - 2];
    const b = s[i - 1];
    const c = s[i];
    if (a !== b && b !== c && a !== c) count++;
  }
  return count;
}
```

На LeetCode функция называется `countGoodSubstrings` — переименуй перед отправкой.

## Why it works

Каждая подстрока длины 3 однозначно задаётся последним индексом i ≥ 2, поэтому цикл перебирает каждую ровно один раз, а три сравнения точно проверяют, что символы различны.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Проверить только соседей (`a !== b && b !== c`): `"aba"` посчитается, хотя первый и третий символы равны.
- Начать цикл с 0 и прочитать `s[-1]`: это `undefined`, и сравнение будет «различны».
- Строка короче 3: ответ 0, цикл не должен выполняться.
