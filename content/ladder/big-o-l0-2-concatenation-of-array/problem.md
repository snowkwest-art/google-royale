---
id: big-o-l0-2
title: Play It Twice
source: { site: LeetCode, title: "Concatenation of Array", url: https://leetcode.com/problems/concatenation-of-array/, difficulty: easy }
pattern: big-o
level: 0
order: 2
optional: true
timer_minutes: 10
function: playTwice
signature: "playTwice(tracks: number[]): number[]"
verified: true
---

## Statement

A DJ's set is the playlist `tracks`. For a long party, the whole set is played twice in a row.

Return a new array of length `2 * n`: the tracks in their order, followed by the same tracks once more. Do not change the input array.

## Examples

**Example 1**

```
Input:  tracks = [4, 8, 15]
Output: [4, 8, 15, 4, 8, 15]
```

**Example 2**

```
Input:  tracks = [7]
Output: [7, 7]
```

## Constraints

- `0 <= tracks.length <= 10^5`
- `1 <= tracks[i] <= 10^9`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какой длины будет ответ и что лежит на позиции `i + n`?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Новый массив длины 2n, который заполняется в одном цикле.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого i запиши `tracks[i]` и в позицию `i`, и в позицию `i + n`.

</details>

## Solution

### Идея

Ответ — массив длины 2n. Первая половина повторяет вход, вторая — тоже. Элемент с индексом i попадает в две позиции: i и i + n. В рабочем коде то же самое делает `tracks.concat(tracks)` или `[...tracks, ...tracks]`, а цикл показывает, что ты понимаешь индексы.

```js
export function playTwice(tracks) {
  const n = tracks.length;
  const out = new Array(2 * n);
  for (let i = 0; i < n; i++) {
    out[i] = tracks[i];
    out[i + n] = tracks[i];
  }
  return out;
}
```

На LeetCode функция называется `getConcatenation` — переименуй перед отправкой.

## Why it works

Позиции `[0, n)` получают первую копию, позиции `[n, 2n)` — вторую: индекс i во второй копии сдвинут ровно на n. Каждая позиция ответа заполняется один раз.

## Complexity

- Время: O(n).
- Память: O(n) на ответ.

## Common mistakes

- `tracks.push(...tracks)` меняет входной массив, а условие это запрещает.
- Вернуть тот же массив, а не новый: вызывающий код увидит изменения.
- Ошибиться на единицу в длине: ответ ровно 2n, не 2n − 1.
