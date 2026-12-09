---
id: intervals-l0-2
title: Seat Ranges
source: { site: LeetCode, title: "Summary Ranges", url: https://leetcode.com/problems/summary-ranges/, difficulty: easy }
pattern: intervals
level: 0
order: 2
optional: true
timer_minutes: 10
function: seatRanges
signature: "seatRanges(seats: number[]): string[]"
verified: true
---

## Statement

A theatre sold the seats listed in `seats`: distinct numbers in increasing order. The box office prints them compactly: every maximal run of consecutive seats `a, a + 1, …, b` becomes `"a->b"`, and a run of one seat becomes `"a"`.

Return the list of runs in order.

## Examples

**Example 1**

```
Input:  seats = [0, 1, 2, 4, 5, 7]
Output: ["0->2", "4->5", "7"]
```

**Example 2**

```
Input:  seats = [0, 2, 3, 4, 6, 8, 9]
Output: ["0", "2->4", "6", "8->9"]
```

## Constraints

- `0 <= seats.length <= 20`
- `-2^31 <= seats[i] <= 2^31 - 1`
- `seats` is strictly increasing.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Где кончается одна серия и начинается другая?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Один проход с запоминанием начала текущей серии.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Запомни `start = seats[i]`; пока следующий элемент на 1 больше текущего — иди дальше. Затем запиши `"start"` или `"start->end"` и начни новую серию.

</details>

## Solution

### Идея

Серия рвётся ровно там, где соседние числа отличаются больше чем на 1. Идём по массиву, держим начало текущей серии и закрываем её, когда следующее число не продолжает её (или массив кончился). Это интервалы «наоборот»: из точек собираем отрезки.

```js
export function seatRanges(seats) {
  const out = [];
  let i = 0;
  while (i < seats.length) {
    const start = seats[i];
    while (i + 1 < seats.length && seats[i + 1] === seats[i] + 1) i++;
    out.push(start === seats[i] ? String(start) : `${start}->${seats[i]}`);
    i++;
  }
  return out;
}
```

На LeetCode функция называется `summaryRanges` — переименуй перед отправкой.

## Why it works

Внутренний цикл доходит до последнего элемента серии, начавшейся в `start`: он останавливается на первом разрыве. Следующая итерация начинается сразу после разрыва, поэтому каждая серия выводится ровно один раз и максимальной длины.

## Complexity

- Время: O(n).
- Память: O(1) кроме ответа.

## Common mistakes

- Забыть закрыть последнюю серию после цикла (если серия закрывается только при разрыве).
- Проверять `seats[i + 1] - seats[i] === 1` на больших по модулю числах в языках с переполнением; в JS числа до 2⁵³ точны.
- Выводить `"a->a"` для серии из одного места.
