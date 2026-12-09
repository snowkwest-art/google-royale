---
id: linked-list-l0-2
title: Bits on a Chain
source: { site: LeetCode, title: "Convert Binary Number in a Linked List to Integer", url: https://leetcode.com/problems/convert-binary-number-in-a-linked-list-to-integer/, difficulty: easy }
pattern: linked-list
level: 0
order: 2
optional: true
timer_minutes: 10
function: bitsToNumber
signature: "bitsToNumber(head: ListNode): number"
verified: true
---

## Statement

A sensor sends a binary number one bit at a time, most significant bit first, and the bits are stored in a singly linked list in arrival order. Return the decimal value of the number.

## Examples

**Example 1**

```
Input:  head = [1, 1, 0]
Output: 6
```

**Example 2**

```
Input:  head = [0, 0, 1, 1]
Output: 3
```

## Constraints

- `1 <= number of nodes <= 30`
- `Node.val` is `0` or `1`.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Ты не знаешь длину заранее. Как меняется число, когда справа дописывают ещё одну цифру?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Накопитель: одно число, которое обновляется на каждом узле.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

`value = value * 2 + node.val` для каждого узла слева направо.

</details>

## Solution

### Идея

Дописать бит справа — значит умножить текущее значение на 2 и прибавить бит (как дописать десятичную цифру: умножить на 10). Поэтому длина списка не нужна: идём от головы и обновляем накопитель.

```js
export function bitsToNumber(head) {
  let value = 0;
  for (let node = head; node !== null; node = node.next) {
    value = value * 2 + node.val;
  }
  return value;
}
```

На LeetCode функция называется `getDecimalValue` — переименуй перед отправкой.

## Why it works

После обработки k узлов `value` равно числу, записанному первыми k битами. Новый бит сдвигает их на разряд влево и занимает младший разряд.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Сначала считать длину и степени двойки — лишний проход.
- `(value << 1) | bit` работает только до 31 бита: побитовые операции в JS 32-битные со знаком.
