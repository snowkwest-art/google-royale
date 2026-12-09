---
id: stack-l2-2
title: Expand the Template
source: { site: LeetCode, title: "Decode String", url: https://leetcode.com/problems/decode-string/, difficulty: medium }
pattern: stack
level: 2
order: 2
optional: true
timer_minutes: 35
function: expandTemplate
signature: "expandTemplate(s: string): string"
verified: true
---

## Statement

A compact template uses `k[text]` to mean "`text` repeated `k` times". Templates can be nested, `k` is a positive integer that may have several digits, and letters can also stand outside any brackets.

Return the expanded string.

## Examples

**Example 1**

```
Input:  s = "2[xy]z"
Output: "xyxyz"
```

**Example 2**

```
Input:  s = "2[k3[ab]]"
Output: "kabababkababab"
```

## Constraints

- `1 <= s.length <= 30`
- `s` is a valid template of lowercase letters, digits and square brackets.
- The expanded string has at most `10^5` characters.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Встретив `]`, что нужно знать, чтобы раскрыть текущий блок?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Стек пар «строка до блока, число повторов».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Цифры копи в число. На `[` положи в стек (текущая строка, число) и начни новую строку. На `]` сними пару: строка = сохранённая + текущая.repeat(число).

</details>

## Solution

### Идея

Вложенность — работа для стека. Пока идём внутри блока, собираем его текст в `current`. На `[` запоминаем то, что было собрано до блока, и число повторов, и начинаем с пустой строки. На `]` текущий блок готов: повторяем его и приклеиваем к сохранённому префиксу. Число может быть многозначным: `num = num * 10 + digit`.

```js
export function expandTemplate(s) {
  const stack = [];
  let current = '';
  let num = 0;
  for (const ch of s) {
    if (ch >= '0' && ch <= '9') {
      num = num * 10 + Number(ch);
    } else if (ch === '[') {
      stack.push([current, num]);
      current = '';
      num = 0;
    } else if (ch === ']') {
      const [before, times] = stack.pop();
      current = before + current.repeat(times);
    } else {
      current += ch;
    }
  }
  return current;
}
```

На LeetCode функция называется `decodeString` — переименуй перед отправкой.

## Why it works

Стек хранит контексты всех открытых блоков снаружи внутрь. `]` всегда закрывает самый внутренний блок, его текст в `current` уже полностью раскрыт, поэтому повторение даёт верный результат.

## Complexity

- Время: O(длина результата).
- Память: O(длина результата).

## Common mistakes

- Читать число как одну цифру: `10[q]` раскроется как `0[q]`.
- Не обнулять `num` после `[`.
- Рекурсивный разбор без возврата позиции — легко потерять, где закончился вложенный блок.
