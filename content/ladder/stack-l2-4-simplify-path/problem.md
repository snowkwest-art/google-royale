---
id: stack-l2-4
title: Normalize the Path
source: { site: LeetCode, title: "Simplify Path", url: https://leetcode.com/problems/simplify-path/, difficulty: medium }
pattern: stack
level: 2
order: 4
optional: true
timer_minutes: 35
function: normalizePath
signature: "normalizePath(path: string): string"
verified: true
---

## Statement

`path` is an absolute Unix-style path. Return its canonical form:

- it starts with a single `/`, and directory names are separated by single slashes;
- it has no trailing slash, except for the root `/` itself;
- `.` means the current directory and is dropped; `..` moves to the parent directory, and at the root it stays at the root;
- any other name, including `...`, is a regular directory name.

## Examples

**Example 1**

```
Input:  path = "/app//src/./components/../hooks/"
Output: "/app/src/hooks"
```

**Example 2**

```
Input:  path = "/../.."
Output: "/"
```

## Constraints

- `1 <= path.length <= 3000`
- `path` starts with `/` and contains letters, digits, `.`, `/` and `_`.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как разбить путь на части и какие части что делают?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Стек имён каталогов.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Раздели по `/`; пустые части и `.` пропусти, `..` — `pop`, остальное — `push`. Ответ — `/` + стек через `/`.

</details>

## Solution

### Идея

После `split('/')` подряд идущие слэши дают пустые строки — их просто пропускаем. Стек хранит текущий путь от корня: обычное имя углубляется (`push`), `..` поднимается (`pop`, на пустом стеке ничего не делает). Знакомая фронтенду задача: так же нормализуют URL и пути импортов.

```js
export function normalizePath(path) {
  const stack = [];
  for (const part of path.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') stack.pop();
    else stack.push(part);
  }
  return '/' + stack.join('/');
}
```

На LeetCode функция называется `simplifyPath` — переименуй перед отправкой.

## Why it works

Стек после обработки каждой части — канонический путь до текущего каталога. Пустые части и `.` его не меняют, `..` убирает последний каталог, имя добавляет новый.

## Complexity

- Время: O(n).
- Память: O(n).

## Common mistakes

- Считать `...` специальным именем: это обычный каталог.
- Не обработать `..` в корне.
- Оставить завершающий слэш или двойные слэши в ответе.
