---
id: big-o-l1-3
title: Bronze Score
source: { site: LeetCode, title: "Third Maximum Number", url: https://leetcode.com/problems/third-maximum-number/, difficulty: easy }
pattern: big-o
level: 1
order: 3
optional: true
timer_minutes: 20
function: bronzeScore
signature: "bronzeScore(scores: number[]): number"
verified: true
---

## Statement

A competition awards gold, silver and bronze to the three highest distinct scores; equal scores share a place.

Return the bronze score: the third largest distinct value in `scores`. When there are fewer than three distinct values, return the largest one.

## Examples

**Example 1**

```
Input:  scores = [40, 75, 75, 60, 90]
Output: 60
```

**Example 2**

```
Input:  scores = [8, 8, 3]
Output: 8
```

**Example 3**

```
Input:  scores = [-1, -2, -3, -4]
Output: -3
```

## Constraints

- `1 <= scores.length <= 2 * 10^5`
- `-2^31 <= scores[i] <= 2^31 - 1`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Повторы не считаются. Как учитывать только различные значения?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Три переменные — первое, второе и третье место — или `Set` плюс сортировка как запасной путь.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого числа: равно одному из трёх — пропусти; больше первого — сдвинь всех вниз; иначе сравни со вторым, затем с третьим.

</details>

## Solution

### Идея

Простой путь — `new Set(scores)`, сортировка по убыванию и третий элемент: O(n log n). Без сортировки держим три лучших различных значения и обновляем их одним проходом. Начальные значения — `-Infinity`: ни одно число из входа с ним не совпадёт.

```js
export function bronzeScore(scores) {
  let first = -Infinity;
  let second = -Infinity;
  let third = -Infinity;
  for (const x of scores) {
    if (x === first || x === second || x === third) continue;
    if (x > first) {
      [first, second, third] = [x, first, second];
    } else if (x > second) {
      [second, third] = [x, second];
    } else if (x > third) {
      third = x;
    }
  }
  return third === -Infinity ? first : third;
}
```

На LeetCode функция называется `thirdMax` — переименуй перед отправкой.

## Why it works

Инвариант: `first > second > third` — три наибольших различных значения среди просмотренных (недостающие места равны `-Infinity`). Новое значение либо уже занимает место, либо встаёт на своё и сдвигает остальных вниз.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Начальное значение `-2147483648` вместо `-Infinity`: если это число есть во входе, его не отличить от «места нет» (тест `min-int-is-third`).
- `Number.MIN_VALUE` — это не самое маленькое число, а наименьшее положительное, около 5·10⁻³²⁴.
- Не пропускать повторы: `[5, 5, 4]` даст бронзу 4 вместо золота 5.
- `sort()` без компаратора сравнивает строки: `[10, 9, 1].sort()` даёт `[1, 10, 9]`.
