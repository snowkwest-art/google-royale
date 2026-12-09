---
id: two-pointers-l0-2
title: Reverse in Place
source: { site: LeetCode, title: "Reverse String", url: https://leetcode.com/problems/reverse-string/, difficulty: easy }
pattern: two-pointers
level: 0
order: 2
optional: true
timer_minutes: 10
function: reverseInPlace
signature: "reverseInPlace(chars: string[]): void"
verified: true
---

## Statement

`chars` is an array of single-character strings. Reverse it **in place**: change the array itself, return nothing, and use O(1) extra memory.

## Examples

**Example 1**

```
Input:  chars = ["c", "o", "d", "e"]
Output: chars = ["e", "d", "o", "c"]  (after the call)
```

**Example 2**

```
Input:  chars = ["x"]
Output: chars = ["x"]  (after the call)
```

## Constraints

- `0 <= chars.length <= 10^5`
- Each element is one printable ASCII character.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какие элементы должны поменяться местами первыми?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя с концов, обмен элементов.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Меняй местами `chars[left]` и `chars[right]`, сдвигай указатели навстречу, пока `left < right`.

</details>

## Solution

### Идея

Первый элемент меняется с последним, второй — с предпоследним и так далее до середины. Обмен в JS удобно писать деструктуризацией: `[a[i], a[j]] = [a[j], a[i]]`. Встроенный `chars.reverse()` делает то же самое, но цель упражнения — шаблон двух указателей.

```js
export function reverseInPlace(chars) {
  let left = 0;
  let right = chars.length - 1;
  while (left < right) {
    [chars[left], chars[right]] = [chars[right], chars[left]];
    left++;
    right--;
  }
}
```

На LeetCode функция называется `reverseString` — переименуй перед отправкой.

## Why it works

Каждая итерация ставит на финальные места пару симметричных элементов, а внутренняя часть ещё не тронута. Когда указатели встречаются, все пары обменяны.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- Вернуть новый массив вместо изменения исходного.
- Идти до конца массива, а не до середины: каждая пара поменяется дважды, и массив вернётся к исходному виду.
