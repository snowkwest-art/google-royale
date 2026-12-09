---
id: matrix-l0-3
title: Mirror Negative
source: { site: LeetCode, title: "Flipping an Image", url: https://leetcode.com/problems/flipping-an-image/, difficulty: easy }
pattern: matrix
level: 0
order: 3
optional: true
timer_minutes: 10
function: flipAndInvert
signature: "flipAndInvert(image: number[][]): number[][]"
verified: true
---

## Statement

A black-and-white photo is an `n × n` grid `image` of `0` (white) and `1` (black). To print a mirrored negative, first flip every row horizontally (the row is reversed), then invert every pixel (`0` becomes `1`, `1` becomes `0`).

Return the resulting image. You may change `image` in place and return it.

## Examples

**Example 1**

```
Input:  image = [[1, 1, 0], [1, 0, 1], [0, 0, 0]]
Output: [[1, 0, 0], [0, 1, 0], [1, 1, 1]]
```

**Example 2**

```
Input:  image = [[1, 1, 0, 0], [1, 0, 0, 1], [0, 1, 1, 1], [1, 0, 1, 0]]
Output: [[1, 1, 0, 0], [0, 1, 1, 0], [0, 0, 0, 1], [1, 0, 1, 0]]
```

## Constraints

- `1 <= n <= 20`
- `image.length == image[i].length == n`
- `image[i][j]` is `0` or `1`.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Строки обрабатываются независимо. Что происходит с одной строкой?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя с концов строки, как при развороте массива.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Меняй местами `row[l]` и `row[r]` и сразу инвертируй оба (`x ^ 1` или `1 - x`); когда `l === r`, клетку нужно только инвертировать.

</details>

## Solution

### Идея

Каждая строка — отдельная задача «развернуть массив». Разворот делаем двумя указателями, а инверсию — в тот же момент: значение, которое переезжает на новое место, сразу заменяем на противоположное. Средняя клетка строки нечётной длины никуда не переезжает, но инвертируется.

```js
export function flipAndInvert(image) {
  for (const row of image) {
    let l = 0;
    let r = row.length - 1;
    while (l <= r) {
      const left = row[l] ^ 1;
      const right = row[r] ^ 1;
      row[l] = right;
      row[r] = left;
      l++;
      r--;
    }
  }
  return image;
}
```

На LeetCode функция называется `flipAndInvertImage` — переименуй перед отправкой.

## Why it works

После шага с указателями l и r обе клетки стоят на своих итоговых местах с инвертированными значениями. Условие `l <= r` захватывает и среднюю клетку, где обмен с самой собой оставляет только инверсию.

## Complexity

- Время: O(n²) — каждая клетка один раз.
- Память: O(1), меняем на месте.

## Common mistakes

- Условие `l < r`: средняя клетка строки нечётной длины останется неинвертированной.
- Инвертировать до обмена и ещё раз после — двойная инверсия возвращает исходное значение.
- `~x` вместо `x ^ 1`: побитовое НЕ даёт -1 и -2, а не 1 и 0.
