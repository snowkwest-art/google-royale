---
id: hash-map-l2-3
title: Lucky Draw
source: { site: LeetCode, title: "Insert Delete GetRandom O(1)", url: https://leetcode.com/problems/insert-delete-getrandom-o1/, difficulty: medium }
pattern: hash-map
level: 2
order: 3
optional: true
timer_minutes: 35
class: LuckyDraw
signature: "new LuckyDraw(); add(id: number): boolean; remove(id: number): boolean; draw(): number"
verified: true
---

## Statement

A giveaway keeps a set of participant IDs. Implement the class:

- `add(id)` adds the participant if absent and returns `true`; returns `false` if the ID is already in.
- `remove(id)` removes the participant if present and returns `true`; returns `false` otherwise.
- `draw()` returns a random current participant; every participant must be equally likely. It is called only when the set is non-empty.

Every operation must run in O(1) on average.

## Examples

**Example 1**

```
Input:
  ["LuckyDraw", "add", "add", "add", "remove", "draw"]
  [[], [5], [5], [8], [5], []]
Output:
  [null, true, false, true, true, 8]
```

Only participant 8 is left, so the draw is certain.

**Example 2**

```
Input:
  ["LuckyDraw", "remove", "add", "remove", "remove"]
  [[], [3], [3], [3], [3]]
Output:
  [null, false, true, true, false]
```

## Constraints

- `-2^31 <= id <= 2^31 - 1`
- At most `2 * 10^5` calls in total.
- `draw` is called only on a non-empty set.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Массив даёт случайный элемент по индексу за O(1), но удаление из середины стоит O(n). Как удалять быстрее?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Массив значений плюс `Map` «значение → индекс в массиве».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

При удалении поставь последний элемент массива на место удаляемого, обнови его индекс в `Map` и сделай `pop()`.

</details>

## Solution

### Идея

`Set` умеет добавлять и удалять за O(1), но случайный элемент из него не достать без перебора. Массив, наоборот, даёт случайный элемент по индексу, но удаление из середины сдвигает хвост. Объединяем: массив хранит значения, а `Map` — индекс каждого значения в массиве.

Ключевой приём удаления: порядок в массиве не важен, поэтому удаляемый элемент заменяем последним и делаем `pop()` — никаких сдвигов. Важно обновить индекс в `Map` до удаления ключа: если удаляется сам последний элемент, порядок «сначала set, потом delete» оставляет таблицу верной.

```js
export class LuckyDraw {
  #values = [];
  #indexOf = new Map();

  add(id) {
    if (this.#indexOf.has(id)) return false;
    this.#indexOf.set(id, this.#values.length);
    this.#values.push(id);
    return true;
  }

  remove(id) {
    if (!this.#indexOf.has(id)) return false;
    const i = this.#indexOf.get(id);
    const last = this.#values[this.#values.length - 1];
    this.#values[i] = last;
    this.#indexOf.set(last, i);
    this.#values.pop();
    this.#indexOf.delete(id);
    return true;
  }

  draw() {
    return this.#values[Math.floor(Math.random() * this.#values.length)];
  }
}
```

На LeetCode класс называется `RandomizedSet` — переименуй перед отправкой.

## Why it works

Инвариант: массив содержит ровно текущих участников, а `Map` хранит для каждого его индекс в массиве. `add` дописывает в конец, `remove` переносит последний элемент в освободившуюся ячейку и исправляет его индекс — инвариант сохраняется. Случайный индекс равновероятно выбирает любого участника.

## Complexity

- `add`, `remove`, `draw`: O(1) в среднем.
- Память: O(n).

## Common mistakes

- `splice(i, 1)` при удалении — сдвиг хвоста, O(n).
- Удалить ключ из `Map` до обновления индекса последнего элемента: когда удаляется последний элемент, его запись «воскресает».
- `Array.from(set)` внутри `draw` — O(n) на каждый вызов.
