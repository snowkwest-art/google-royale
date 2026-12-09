---
id: stack-l1-4
title: Typed With Backspaces
source: { site: LeetCode, title: "Backspace String Compare", url: https://leetcode.com/problems/backspace-string-compare/, difficulty: easy }
pattern: stack
level: 1
order: 4
optional: true
timer_minutes: 20
function: sameAfterTyping
signature: "sameAfterTyping(a: string, b: string): boolean"
verified: true
---

## Statement

Two people typed on a keyboard where `#` means backspace: it deletes the previous character, if there is one. `a` and `b` are their keystrokes. Return `true` if both end up with the same text.

## Examples

**Example 1**

```
Input:  a = "xy#z", b = "xz"
Output: true
```

**Example 2**

```
Input:  a = "#a", b = "a"
Output: true
```

## Constraints

- `1 <= a.length, b.length <= 200`
- Strings contain lowercase letters and `#`.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какой символ удаляет backspace? Какая структура данных так работает?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Стек: буква — `push`, `#` — `pop`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Построй итоговый текст для обеих строк стеком и сравни. Follow-up на O(1) памяти: идти с конца и считать пропуски.

</details>

## Solution

### Идея

Backspace удаляет последний напечатанный символ — это `pop` стека. Строим итоговый текст каждой строки и сравниваем. `#` на пустом стеке ничего не делает — `pop()` пустого массива безопасен.

Вариант с O(1) памяти: идти по обеим строкам с конца, считая, сколько символов нужно пропустить из-за `#`, и сравнивать оставшиеся символы попарно.

```js
export function sameAfterTyping(a, b) {
  return typed(a) === typed(b);
}

function typed(keys) {
  const stack = [];
  for (const ch of keys) {
    if (ch === '#') stack.pop();
    else stack.push(ch);
  }
  return stack.join('');
}
```

На LeetCode функция называется `backspaceCompare` — переименуй перед отправкой.

## Why it works

Стек после обработки префикса совпадает с текстом на экране: буква дописывается в конец, `#` стирает последний символ.

## Complexity

- Время: O(n + m).
- Память: O(n + m); с проходом с конца — O(1).

## Common mistakes

- Забыть, что `#` в начале строки ничего не стирает.
- Удалять символы через `slice` и строки — лишние копии.
