---
id: two-pointers-l1-4
title: Hidden in the Message
source: { site: LeetCode, title: "Is Subsequence", url: https://leetcode.com/problems/is-subsequence/, difficulty: easy }
pattern: two-pointers
level: 1
order: 4
optional: true
timer_minutes: 20
function: isHidden
signature: "isHidden(code: string, message: string): boolean"
verified: true
---

## Statement

A secret `code` is hidden in a `message` if you can delete some characters of the message (possibly none) without reordering the rest and get exactly the code.

Return `true` if `code` is hidden in `message`, and `false` otherwise.

## Examples

**Example 1**

```
Input:  code = "cat", message = "xcxaxt"
Output: true
```

**Example 2**

```
Input:  code = "tac", message = "cat"
Output: false
```

## Constraints

- `0 <= code.length <= 100`
- `0 <= message.length <= 10^4`
- Both strings consist of lowercase English letters.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какой символ сообщения стоит использовать для первой буквы кода?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя: по коду и по сообщению. Жадно берём первое подходящее совпадение.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Идём по сообщению; если символ совпал с текущим символом кода — сдвигаем указатель кода. Ответ — дошёл ли указатель кода до конца.

</details>

## Solution

### Идея

Жадность: для очередной буквы кода выгодно взять самое раннее её вхождение в сообщении — так для остальных букв остаётся больше места. Поэтому один проход по сообщению с указателем на текущую букву кода.

```js
export function isHidden(code, message) {
  let i = 0;
  for (let j = 0; j < message.length && i < code.length; j++) {
    if (message[j] === code[i]) i++;
  }
  return i === code.length;
}
```

На LeetCode функция называется `isSubsequence` — переименуй перед отправкой.

## Why it works

Если код можно найти в сообщении, то и с самыми ранними совпадениями тоже: замена любого совпадения на более раннее не мешает следующим буквам. Значит, жадный проход находит код всякий раз, когда это возможно.

## Complexity

- Время: O(n), где n — длина сообщения.
- Память: O(1).

## Common mistakes

- Искать каждую букву через `indexOf` с начала сообщения: порядок букв теряется.
- Забыть, что пустой код спрятан в любом сообщении.
