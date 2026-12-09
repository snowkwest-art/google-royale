---
id: stack-l2-1
title: Days Until Warmer
source: { site: LeetCode, title: "Daily Temperatures", url: https://leetcode.com/problems/daily-temperatures/, difficulty: medium }
pattern: stack
level: 2
order: 1
optional: true
timer_minutes: 35
function: daysUntilWarmer
signature: "daysUntilWarmer(temps: number[]): number[]"
verified: true
---

## Statement

`temps[i]` is the temperature on day `i`. For each day, return how many days you have to wait for a strictly warmer day, or `0` if no warmer day comes.

## Examples

**Example 1**

```
Input:  temps = [10, 8, 12, 9, 15]
Output: [2, 1, 2, 1, 0]
```

**Example 2**

```
Input:  temps = [5, 5, 5]
Output: [0, 0, 0]
```

## Constraints

- `1 <= temps.length <= 10^5`
- `-50 <= temps[i] <= 50`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Это «следующий больший элемент» (stack-l1-1), только ответ — расстояние, а не значение.

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Монотонный стек индексов.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока текущая температура выше температуры дня на вершине стека, сними этот день и запиши ответ `i − j`. Потом положи i.

</details>

## Solution

### Идея

Стек хранит индексы дней, для которых тёплый день ещё не найден; температуры этих дней убывают снизу вверх. Новый день «закрывает» все более холодные дни на вершине. Индексы нужны, чтобы посчитать расстояние.

```js
export function daysUntilWarmer(temps) {
  const answer = new Array(temps.length).fill(0);
  const stack = []; // indices with decreasing temperatures
  for (let i = 0; i < temps.length; i++) {
    while (stack.length > 0 && temps[stack[stack.length - 1]] < temps[i]) {
      const j = stack.pop();
      answer[j] = i - j;
    }
    stack.push(i);
  }
  return answer;
}
```

На LeetCode функция называется `dailyTemperatures` — переименуй перед отправкой.

## Why it works

День снимается со стека в первый же день, который теплее него, — это и есть ответ. Дни, оставшиеся в стеке до конца, тёплого дня не дождались, и у них остаётся 0.

## Complexity

- Время: O(n) — каждый индекс кладётся и снимается один раз.
- Память: O(n).

## Common mistakes

- Перебор вперёд для каждого дня — O(n²), на 10⁵ дней не уложиться.
- `<=` вместо `<`: равная температура не считается теплее.
- Хранить в стеке температуры вместо индексов — расстояние не посчитать.
