---
id: recursion-l2-4
title: Describe the Previous
source: { site: LeetCode, title: "Count and Say", url: https://leetcode.com/problems/count-and-say/, difficulty: medium }
pattern: recursion
level: 2
order: 4
optional: true
timer_minutes: 35
function: lookAndSay
signature: "lookAndSay(n: number): string"
verified: true
---

## Statement

A sequence of digit strings starts with `"1"`. Each next term describes the previous one aloud: split it into runs of equal digits and, for every run from left to right, write the run length followed by the digit. For example, `"5553311"` is described as three 5s, two 3s, two 1s → `"352321"`.

Return the `n`-th term (term 1 is `"1"`).

## Examples

**Example 1**

```
Input:  n = 5
Output: "111221"
```

**Example 2**

```
Input:  n = 6
Output: "312211"
```

## Constraints

- `1 <= n <= 30`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как n-й член связан с (n − 1)-м?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Рекурсия по n плюс функция «описать строку» — проход по сериям одинаковых цифр.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

База: n = 1 → "1". Иначе возьми `prev = lookAndSay(n − 1)` и пройди по нему, считая длину каждой серии; дописывай `count + digit`.

</details>

## Solution

### Идея

Рекурсия здесь простая — n-й член определяется через предыдущий, глубина ≤ 30. Вся работа — в описании строки: идём слева направо, пока цифра совпадает с предыдущей — увеличиваем счётчик, иначе дописываем пару «длина, цифра» и начинаем новую серию. Последнюю серию нужно дописать после цикла.

Строки растут примерно в 1.3 раза за шаг; 30-й член — около 4.5 тысяч символов, так что сборка через массив и `join` вполне достаточна.

```js
export function lookAndSay(n) {
  if (n === 1) return '1';
  return describe(lookAndSay(n - 1));
}

function describe(s) {
  const parts = [];
  let count = 1;
  for (let i = 1; i <= s.length; i++) {
    if (i < s.length && s[i] === s[i - 1]) {
      count++;
    } else {
      parts.push(count, s[i - 1]);
      count = 1;
    }
  }
  return parts.join('');
}
```

На LeetCode функция называется `countAndSay` — переименуй перед отправкой.

## Why it works

Рекурсия напрямую следует определению. `describe` закрывает серию в тот момент, когда следующая цифра другая или строка закончилась, поэтому каждая серия записывается ровно один раз и в исходном порядке.

## Complexity

- Время: O(суммарная длина членов до n-го).
- Память: O(длина n-го члена) плюс стек глубины n.

## Common mistakes

- Забыть дописать последнюю серию после цикла.
- Писать сначала цифру, потом длину.
- Считать общее количество каждой цифры вместо серий подряд.
