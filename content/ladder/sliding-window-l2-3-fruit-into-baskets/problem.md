---
id: sliding-window-l2-3
title: Two Baskets
source: { site: LeetCode, title: "Fruit Into Baskets", url: https://leetcode.com/problems/fruit-into-baskets/, difficulty: medium }
pattern: sliding-window
level: 2
order: 3
optional: true
timer_minutes: 35
function: twoBaskets
signature: "twoBaskets(trees: number[]): number"
verified: true
---

## Statement

An orchard is a row of trees; `trees[i]` is the kind of fruit on tree `i`. You have two baskets, and each basket holds only one kind of fruit (as much as you like). Starting at any tree, you walk right and pick exactly one fruit from every tree, and you must stop at the first tree whose fruit fits neither basket.

Return the maximum number of fruits you can pick.

## Examples

**Example 1**

```
Input:  trees = [1, 2, 1]
Output: 3
```

**Example 2**

```
Input:  trees = [0, 1, 2, 2]
Output: 3
```

**Example 3**

```
Input:  trees = [1, 2, 3, 2, 2]
Output: 4
```

## Constraints

- `1 <= trees.length <= 10^5`
- `0 <= trees[i] < trees.length`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Переформулируй через подмассив: какое условие на подмассив разрешает собрать его целиком?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно переменной ширины, состояние — `Map` «вид фрукта → сколько раз в окне».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Добавляй `trees[right]` в `Map`; пока в ней больше двух ключей, уменьшай счётчик `trees[left]`, удаляй ключ при нуле и сдвигай `left`. Длина окна — кандидат.

</details>

## Solution

### Идея

Собрать можно ровно непрерывный отрезок деревьев, где не больше двух видов фруктов. Значит, задача — самый длинный подмассив с не более чем двумя разными значениями. Это шаблон 2 конспекта «Скользящее окно» с `Map` частот: число разных видов в окне — `map.size`, поэтому ключи с нулевым счётчиком нужно удалять.

```js
export function twoBaskets(trees) {
  const count = new Map(); // kind -> how many in the window
  let left = 0;
  let best = 0;
  for (let right = 0; right < trees.length; right++) {
    count.set(trees[right], (count.get(trees[right]) ?? 0) + 1);
    while (count.size > 2) {
      const kind = trees[left++];
      const c = count.get(kind) - 1;
      if (c === 0) count.delete(kind);
      else count.set(kind, c);
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}
```

На LeetCode функция называется `totalFruit` — переименуй перед отправкой.

## Why it works

После `while` окно `[left, right]` — самое длинное окно с концом в `right`, где не больше двух видов: сжатие останавливается на первом допустимом начале. Каждое допустимое окно — это ровно путь, при котором обе корзины подходят ко всем деревьям.

## Complexity

- Время: O(n).
- Память: O(1) — в `Map` не больше трёх ключей.

## Common mistakes

- Не удалять ключ, когда счётчик стал 0: `count.size` продолжит считать ушедший вид, и окно будет сжиматься лишний раз.
- Хранить только «последние два вида» без счётчиков: при сжатии непонятно, ушёл вид из окна или нет.
- Сжимать по одному шагу через `if` вместо `while` — работает здесь случайно (видов становится не больше трёх), но ломается в общем случае «не больше k видов».
