---
id: hash-map-l0-2
title: Precious Pebbles
source: { site: LeetCode, title: "Jewels and Stones", url: https://leetcode.com/problems/jewels-and-stones/, difficulty: easy }
pattern: hash-map
level: 0
order: 2
optional: true
timer_minutes: 10
function: countPrecious
signature: "countPrecious(precious: string, pebbles: string): number"
verified: true
---

## Statement

A beachcomber sorts pebbles by type; every type is a single letter, and `'a'` and `'A'` are different types. The string `precious` lists the valuable types, each at most once. The string `pebbles` describes the collected pebbles, one letter per pebble.

Return how many of the collected pebbles are valuable.

## Examples

**Example 1**

```
Input:  precious = "xY", pebbles = "xxYyz"
Output: 3
```

**Example 2**

```
Input:  precious = "q", pebbles = "QQQ"
Output: 0
```

## Constraints

- `0 <= precious.length <= 52`
- `0 <= pebbles.length <= 10^5`
- Both strings contain only English letters; letters in `precious` are distinct.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Для каждого камня нужно быстро ответить: ценный ли он?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

`Set` из ценных типов.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Построй `Set` из `precious`, пройди по `pebbles` и считай камни, которые есть в `Set`.

</details>

## Solution

### Идея

Вопрос «есть ли элемент в наборе» — работа для `Set`: проверка за O(1). Строим множество ценных типов и один раз проходим по камням.

```js
export function countPrecious(precious, pebbles) {
  const valuable = new Set(precious);
  let count = 0;
  for (const ch of pebbles) {
    if (valuable.has(ch)) count++;
  }
  return count;
}
```

На LeetCode функция называется `numJewelsInStones` — переименуй перед отправкой.

## Why it works

Каждый камень проверяется ровно один раз, и проверка отвечает точно, входит ли его тип в список ценных.

## Complexity

- Время: O(p + n), где p — длина `precious`, n — длина `pebbles`.
- Память: O(p).

## Common mistakes

- Приводить строки к одному регистру: `'a'` и `'A'` — разные типы.
- `precious.includes(ch)` внутри цикла: здесь `precious` короткий, но привычка даёт O(n · p) на больших данных.
