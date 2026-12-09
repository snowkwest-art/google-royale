---
id: two-pointers-l1-1
title: Push Empty Slots Back
source: { site: LeetCode, title: "Move Zeroes", url: https://leetcode.com/problems/move-zeroes/, difficulty: easy }
pattern: two-pointers
level: 1
order: 1
optional: true
timer_minutes: 20
function: pushZerosBack
signature: "pushZerosBack(slots: number[]): void"
verified: true
---

## Statement

A parking row is the array `slots`: `0` is an empty slot, any other number is a car's ID. Move all empty slots to the end **in place**, keeping the cars in their original relative order. Return nothing.

## Examples

**Example 1**

```
Input:  slots = [4, 0, 0, 7, 2]
Output: slots = [4, 7, 2, 0, 0]  (after the call)
```

**Example 2**

```
Input:  slots = [0, 0, 1]
Output: slots = [1, 0, 0]  (after the call)
```

## Constraints

- `1 <= slots.length <= 10^5`
- `-2^31 <= slots[i] <= 2^31 - 1`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Куда должна встать первая машина? А вторая?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя «читатель и писатель»: один идёт по всем элементам, другой показывает, куда писать следующую машину.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Переписывай каждую ненулевую машину в позицию `write` и увеличивай `write`; в конце заполни остаток нулями.

</details>

## Solution

### Идея

`read` проходит массив целиком, `write` указывает на первую свободную позицию для машины. Ненулевой элемент копируем в `write` и сдвигаем `write`. Порядок машин сохраняется, потому что копируем слева направо. Хвост от `write` до конца заполняем нулями.

```js
export function pushZerosBack(slots) {
  let write = 0;
  for (let read = 0; read < slots.length; read++) {
    if (slots[read] !== 0) slots[write++] = slots[read];
  }
  while (write < slots.length) slots[write++] = 0;
}
```

На LeetCode функция называется `moveZeroes` — переименуй перед отправкой.

## Why it works

Инвариант: `slots[0..write)` — все машины из `slots[0..read)` в исходном порядке. Писатель никогда не обгоняет читателя, поэтому ничего не затирается до прочтения.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- `splice` нуля и `push(0)` в цикле: каждый `splice` сдвигает массив, итого O(n²), а индексы съезжают.
- Менять местами без сохранения порядка машин: условие требует исходный относительный порядок.
