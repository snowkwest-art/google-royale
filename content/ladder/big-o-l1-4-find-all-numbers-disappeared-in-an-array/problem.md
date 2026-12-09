---
id: big-o-l1-4
title: Missing Seat Numbers
source: { site: LeetCode, title: "Find All Numbers Disappeared in an Array", url: https://leetcode.com/problems/find-all-numbers-disappeared-in-an-array/, difficulty: easy }
pattern: big-o
level: 1
order: 4
optional: true
timer_minutes: 20
function: missingSeats
signature: "missingSeats(tickets: number[]): number[]"
verified: true
---

## Statement

A theatre has `n` seats numbered `1` to `n`. The door scanner logged `n` tickets, `tickets[i]` being the seat printed on ticket `i`. Because of a printing error some seats appear on several tickets, so other seats appear on none.

Return every seat number from `1` to `n` that is printed on no ticket, in increasing order.

## Examples

**Example 1**

```
Input:  tickets = [2, 2, 5, 1, 5]
Output: [3, 4]
```

**Example 2**

```
Input:  tickets = [3, 3, 3]
Output: [1, 2]
```

## Constraints

- `n == tickets.length`
- `1 <= n <= 10^5`
- `1 <= tickets[i] <= n`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какие номера должны быть? Как быстро узнать, встречался ли номер?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Отметки в массиве длины n + 1 (или `Set`). Для O(1) памяти — пометка знаком в самом массиве.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Отметь каждый номер с билета, затем пройди номера от 1 до n и собери неотмеченные.

</details>

## Solution

### Идея

Заводим массив отметок длины n + 1: `seen[seat] = true` для каждого билета. Потом проходим места 1..n и собираем те, что не отмечены. Индекс совпадает с номером места — поэтому длина n + 1, а нулевой элемент не используется.

Follow-up на интервью — без дополнительной памяти: номера лежат в 1..n, значит, их можно использовать как индексы в самом массиве. Для каждого номера v делаем отрицательным элемент с индексом v − 1; в конце положительные элементы показывают пропущенные места.

```js
export function missingSeats(tickets) {
  const n = tickets.length;
  const seen = new Array(n + 1).fill(false);
  for (const seat of tickets) seen[seat] = true;
  const missing = [];
  for (let seat = 1; seat <= n; seat++) {
    if (!seen[seat]) missing.push(seat);
  }
  return missing;
}
```

На LeetCode функция называется `findDisappearedNumbers` — переименуй перед отправкой.

## Why it works

После первого прохода `seen[seat]` истинно ровно для тех мест, что есть хотя бы на одном билете. Второй проход перебирает все места по возрастанию, поэтому ответ полный и упорядоченный.

## Complexity

- Время: O(n).
- Память: O(n) на отметки; вариант с пометкой знаком — O(1).

## Common mistakes

- Массив отметок длины n: место n не помещается.
- `tickets.includes(seat)` для каждого места — O(n²).
- Сортировка тоже решает задачу, но за O(n log n) и с аккуратной обработкой повторов.
