---
id: stack-l2-3
title: Colliding Carts
source: { site: LeetCode, title: "Asteroid Collision", url: https://leetcode.com/problems/asteroid-collision/, difficulty: medium }
pattern: stack
level: 2
order: 3
optional: true
timer_minutes: 35
function: afterCollisions
signature: "afterCollisions(carts: number[]): number[]"
verified: true
---

## Statement

Carts stand on a track in the order of `carts`. The absolute value is a cart's mass, the sign is its direction: positive moves right, negative moves left. All carts move at the same speed.

When two carts meet, the lighter one is destroyed; equal masses destroy each other. Carts moving in the same direction never meet. Return the carts left after all collisions, in track order.

## Examples

**Example 1**

```
Input:  carts = [4, -7, 7]
Output: [-7, 7]
```

`-7` destroys `4`; the last `7` moves right, away from `-7`.

**Example 2**

```
Input:  carts = [-3, 3]
Output: [-3, 3]
```

## Constraints

- `2 <= carts.length <= 10^4`
- `-1000 <= carts[i] <= 1000`
- `carts[i] != 0`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какие пары тележек вообще могут встретиться?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Стек выживших тележек слева.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Тележка влево сталкивается с вершинами стека, идущими вправо: пока вершина положительная и легче — снимай её; равная — сними и уничтожь текущую; тяжелее — текущая погибает. Если выжила — положи в стек.

</details>

## Solution

### Идея

Встретиться могут только тележка, идущая вправо, и тележка правее неё, идущая влево. Стек хранит выживших слева направо. Новая тележка вправо просто кладётся. Тележка влево сталкивается с вершинами стека, пока там идут тележки вправо, и либо уничтожает их, либо погибает.

```js
export function afterCollisions(carts) {
  const stack = [];
  for (const cart of carts) {
    let alive = true;
    while (alive && cart < 0 && stack.length > 0 && stack[stack.length - 1] > 0) {
      const top = stack[stack.length - 1];
      if (top < -cart) {
        stack.pop();
      } else {
        if (top === -cart) stack.pop();
        alive = false;
      }
    }
    if (alive) stack.push(cart);
  }
  return stack;
}
```

На LeetCode функция называется `asteroidCollision` — переименуй перед отправкой.

## Why it works

Инвариант: в стеке нет пары, которая ещё столкнётся, — то есть нет «вправо», за которым идёт «влево». Новая тележка восстанавливает инвариант: сталкивается только с вершинами, идущими вправо, и только пока она жива.

## Complexity

- Время: O(n) — каждая тележка кладётся и снимается один раз.
- Память: O(n).

## Common mistakes

- Считать, что сталкиваются «влево» и «вправо» в любом порядке: `[-3, 3]` разъезжаются.
- Забыть, что при равной массе гибнут обе.
- Обрабатывать только одно столкновение для новой тележки: она может уничтожить несколько.
