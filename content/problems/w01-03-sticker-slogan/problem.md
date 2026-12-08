---
id: w01-03
title: Sticker Slogan
source: { site: LeetCode, title: Ransom Note, url: https://leetcode.com/problems/ransom-note/, difficulty: easy }
week: W1
date: "2027-01-07"
phase: 1
format: group
patterns: [hash-map]
prerequisites: [big-o]
timer_minutes: 25
function: canBuildSlogan
signature: "canBuildSlogan(slogan: string, pack: string): boolean"
verified: true
---

## Statement

A café owner wants to spell a slogan on the shop window with letter stickers. The stickers come in a pack, written as the string `pack`: every character is one sticker showing that letter.

A sticker can go on the window only once, and leftover stickers are fine. Return `true` if `slogan` can be spelled with stickers from the pack, and `false` otherwise.

## Examples

**Example 1**

```
Input:  slogan = "coffee", pack = "eofcfexz"
Output: true
```

**Example 2**

```
Input:  slogan = "espresso", pack = "pressoe"
Output: false
```

The slogan needs three `s` stickers, and the pack has only two.

**Example 3**

```
Input:  slogan = "", pack = "abc"
Output: true
```

An empty slogan needs no stickers.

## Constraints

- `0 <= slogan.length, pack.length <= 10^5`
- Both strings contain only lowercase English letters.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Что здесь ограниченный ресурс — буквы слогана или стикеры в пачке? С какой строки логичнее начать подсчёт?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Подсчитай, сколько стикеров каждой буквы в пачке: массив на 26 счётчиков или `Map`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пройди по слогану и «трать» стикеры: уменьшай счётчик буквы. Как только счётчик ушёл в минус — `false`. Быстрый отказ до подсчёта: слоган длиннее пачки.

</details>

## Solution

### 1. Полный перебор

Для каждой буквы слогана ищем подходящий стикер и убираем его из пачки. `indexOf` и `splice` — O(m) каждый, итого O(n·m). На 10⁵ букв основное время съедают сдвиги массива при `splice`.

```js
function canBuildSlogan(slogan, pack) {
  const stickers = pack.split('');
  for (const ch of slogan) {
    const i = stickers.indexOf(ch);
    if (i === -1) return false;
    stickers.splice(i, 1);
  }
  return true;
}
```

### 2. Оптимизация

Можно отсортировать обе строки и пройти их двумя указателями, сопоставляя буквы: O((n + m) log(n + m)). Но порядок букв нам не нужен — важно только, сколько стикеров каждой буквы. Это подсчёт частот за линейное время.

### 3. Итоговое решение

```js
export function canBuildSlogan(slogan, pack) {
  if (slogan.length > pack.length) return false;
  const counts = new Array(26).fill(0);
  const A = 'a'.charCodeAt(0);
  for (let i = 0; i < pack.length; i++) counts[pack.charCodeAt(i) - A]++;
  for (let i = 0; i < slogan.length; i++) {
    if (--counts[slogan.charCodeAt(i) - A] < 0) return false;
  }
  return true;
}
```

## Why it works

Слоган собирается тогда и только тогда, когда для каждой буквы c выполнено `need(c) ≤ have(c)`. Счётчик стартует с `have(c)`, и каждая буква слогана уменьшает его на 1. Счётчик уходит в минус ровно в тот момент, когда `need(c)` превысил `have(c)`. Если этого не случилось ни для одной буквы, неравенство выполнено для всех.

## Complexity

- Время: O(n + m), где n — длина слогана, m — длина пачки.
- Память: O(1) — 26 счётчиков.

## Common mistakes

- Проверять только наличие буквы в пачке, без количеств: `"aaa"` и `"aab"` дадут `true`.
- Перепутать роли строк и проверять, можно ли собрать пачку из слогана.
- `indexOf` и `splice` в цикле: решение верное, но квадратичное.
- Забыть краевые случаи: пустой слоган — `true`, непустой слоган с пустой пачкой — `false`.

## Follow-ups

<details>
<summary>The same pack is used to check thousands of slogans. How do you speed this up?</summary>

Посчитать пачку один раз за O(m). На каждый запрос копировать 26 счётчиков и тратить их: O(26 + L) на слоган длины L вместо O(m + L).

</details>

<details>
<summary>The pack is a huge stream that does not fit in memory, and the slogan is short. What now?</summary>

Меняем роли: считаем потребность слогана и число букв, которые ещё не покрыты. Идём по потоку и уменьшаем потребность; когда непокрытых букв не осталось — `true`, поток можно не дочитывать. Память O(26).

</details>

<details>
<summary>How many identical packs must she buy to spell the slogan?</summary>

Максимум по буквам `ceil(need(c) / have(c))`. Если нужная буква в пачке отсутствует, собрать нельзя ни при каком числе пачек.

</details>

## Re-solve checklist

- **Идея:** подсчитать стикеры пачки и тратить их на буквы слогана; минус — `false`.
- **Главный краевой случай:** слоган длиннее пачки — сразу `false`; пустой слоган — `true`.
- **Сложность:** O(n + m) по времени, O(1) по памяти.
