---
id: hash-map-l1-3
title: Cipher Pattern
source: { site: LeetCode, title: "Isomorphic Strings", url: https://leetcode.com/problems/isomorphic-strings/, difficulty: easy }
pattern: hash-map
level: 1
order: 3
optional: true
timer_minutes: 20
function: samePattern
signature: "samePattern(s: string, t: string): boolean"
verified: true
---

## Statement

A substitution cipher replaces every character with another character: all occurrences of one character get the same replacement, and two different characters never get the same replacement. A character may stay itself.

Return `true` if some substitution cipher turns `s` into `t`, and `false` otherwise.

## Examples

**Example 1**

```
Input:  s = "abca", t = "zxyz"
Output: true
```

**Example 2**

```
Input:  s = "abca", t = "zxyx"
Output: false
```

**Example 3**

```
Input:  s = "abc", t = "zzz"
Output: false
```

## Constraints

- `0 <= s.length, t.length <= 10^5`
- Both strings consist of English letters and digits.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Соответствие должно работать в обе стороны. Почему одной таблицы мало?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два `Map`: из `s` в `t` и из `t` в `s`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждой позиции проверь обе таблицы: запись есть и не совпадает — `false`; записи нет — создай.

</details>

## Solution

### Идея

Шифр — это взаимно однозначное соответствие символов. Одна таблица `s → t` ловит случай «один символ превращается в разные», но пропускает «разные символы превращаются в один» — например, `"ab"` и `"cc"`. Поэтому держим две таблицы и проверяем обе на каждой позиции. Разная длина строк сразу даёт `false`.

```js
export function samePattern(s, t) {
  if (s.length !== t.length) return false;
  const forward = new Map();
  const backward = new Map();
  for (let i = 0; i < s.length; i++) {
    const a = s[i];
    const b = t[i];
    if (forward.has(a) && forward.get(a) !== b) return false;
    if (backward.has(b) && backward.get(b) !== a) return false;
    forward.set(a, b);
    backward.set(b, a);
  }
  return true;
}
```

На LeetCode функция называется `isIsomorphic` — переименуй перед отправкой.

## Why it works

Таблица `forward` гарантирует, что каждый символ `s` всегда заменяется одинаково, а `backward` — что никакие два разных символа не дают один и тот же символ `t`. Вместе это и есть определение шифра из условия.

## Complexity

- Время: O(n).
- Память: O(k) — по одной записи на различный символ.

## Common mistakes

- Одна таблица вместо двух: `"ab"` и `"cc"` пройдут, хотя `a` и `b` превращаются в один символ (тест `one-direction-trap`).
- Забыть сравнить длины.
- Сравнивать позиции через `indexOf` для каждого символа — O(n²).
