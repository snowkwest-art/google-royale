---
id: big-o-l2-1
title: Rotate the Carousel
source: { site: LeetCode, title: "Rotate Array", url: https://leetcode.com/problems/rotate-array/, difficulty: medium }
pattern: big-o
level: 2
order: 1
optional: true
timer_minutes: 35
function: rotateCarousel
signature: "rotateCarousel(items: number[], k: number): void"
verified: true
---

## Statement

A photo carousel shows `items` in order. Turning it one step to the right moves the last photo to the front.

Turn the carousel `k` steps to the right **in place**: change `items` itself and return nothing. Try to use O(1) extra memory.

## Examples

**Example 1**

```
Input:  items = [10, 20, 30, 40, 50], k = 2
Output: items = [40, 50, 10, 20, 30]  (after the call)
```

**Example 2**

```
Input:  items = [1, 2, 3], k = 4
Output: items = [3, 1, 2]  (after the call)
```

Four steps on three photos is the same as one step.

**Example 3**

```
Input:  items = [6, 9], k = 0
Output: items = [6, 9]  (after the call)
```

## Constraints

- `1 <= items.length <= 10^5`
- `-2^31 <= items[i] <= 2^31 - 1`
- `0 <= k <= 10^9`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Что будет после n шагов? Куда переезжает элемент с индексом i?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Сначала `k %= n`. Дальше — вспомогательный массив за O(n) памяти или три разворота за O(1).

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Разверни весь массив, затем отдельно первые k элементов и отдельно остальные.

</details>

## Solution

### Идея

Полный перебор — k раз сдвигать массив на один шаг: O(n · k). После `k %= n` это всё ещё O(n²).

Со вспомогательным массивом: элемент с индексом i переезжает в позицию `(i + k) % n` — O(n) времени и O(n) памяти.

Без памяти — три разворота. Разворот всего массива переносит последние k элементов в начало, но в обратном порядке. Разворот каждой из двух частей возвращает порядок внутри частей.

```js
export function rotateCarousel(items, k) {
  const n = items.length;
  k %= n;
  reverse(items, 0, n - 1);
  reverse(items, 0, k - 1);
  reverse(items, k, n - 1);
}

function reverse(arr, left, right) {
  while (left < right) {
    [arr[left], arr[right]] = [arr[right], arr[left]];
    left++;
    right--;
  }
}
```

На LeetCode функция называется `rotate` — переименуй перед отправкой.

## Why it works

Пусть массив — это A + B, где B — последние k элементов. Разворот целиком даёт rev(B) + rev(A). Разворот первых k элементов превращает rev(B) в B, а разворот остатка — rev(A) в A. Получаем B + A — ровно поворот на k вправо.

## Complexity

- Время: O(n) — каждый элемент меняется местами не больше двух раз.
- Память: O(1).

## Common mistakes

- Забыть `k %= n`: при k больше n индексы выходят за границы.
- Вернуть новый массив вместо изменения входного: на LeetCode и в тестах проверяется сам `items`.
- `items = [...]` внутри функции не меняет массив вызывающего кода — переназначается только локальная переменная.
- `items.unshift(items.pop())` k раз: каждый `unshift` сдвигает массив, итого O(n · k).
