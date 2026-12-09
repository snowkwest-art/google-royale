---
id: intervals-l1-1
title: Clashing Events
source: { site: LeetCode, title: "Determine if Two Events Have Conflict", url: https://leetcode.com/problems/determine-if-two-events-have-conflict/, difficulty: easy }
pattern: intervals
level: 1
order: 1
optional: true
timer_minutes: 20
function: eventsClash
signature: "eventsClash(event1: [string, string], event2: [string, string]): boolean"
verified: true
---

## Statement

Two events on the same day are given as `[start, end]` with times in `"HH:MM"` format (24-hour clock, inclusive ends). They clash if there is at least one minute that belongs to both.

Return `true` if the events clash.

## Examples

**Example 1**

```
Input:  event1 = ["01:15", "02:00"], event2 = ["02:00", "03:00"]
Output: true
```

**Example 2**

```
Input:  event1 = ["01:00", "02:00"], event2 = ["01:20", "03:00"]
Output: true
```

**Example 3**

```
Input:  event1 = ["10:00", "11:00"], event2 = ["14:00", "15:00"]
Output: false
```

## Constraints

- Times are valid `"HH:MM"` strings from `"00:00"` to `"23:59"`.
- `start <= end` for each event.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Можно ли сравнивать время в формате `"HH:MM"` прямо как строки?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Проверка пересечения двух отрезков: каждый начинается не позже конца другого.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Верни `event1[0] <= event2[1] && event2[0] <= event1[1]` — строки одинаковой длины с ведущими нулями сравниваются лексикографически в том же порядке, что и время.

</details>

## Solution

### Идея

Строки `"HH:MM"` одинаковой длины с ведущими нулями, поэтому лексикографический порядок совпадает с порядком времени: `"09:30" < "10:00"`. Значит, проверка пересечения отрезков из шаблона 1 конспекта «Интервалы» работает без перевода в минуты. Если формат может быть без ведущих нулей (`"9:30"`), переводи в минуты: `h * 60 + m`.

```js
export function eventsClash(event1, event2) {
  return event1[0] <= event2[1] && event2[0] <= event1[1];
}
```

На LeetCode функция называется `haveConflict` — переименуй перед отправкой.

## Why it works

Два отрезка с включёнными концами пересекаются тогда и только тогда, когда каждый начинается не позже конца другого. Сравнение строк фиксированного формата даёт тот же результат, что сравнение минут.

## Complexity

- Время: O(1).
- Память: O(1).

## Common mistakes

- `<` вместо `<=`: события, которые касаются (`"02:00"` и `"02:00"`), по условию конфликтуют.
- Сравнивать строки разной длины, например `"9:30"` и `"10:00"`: `"9:30" > "10:00"` лексикографически.
- Проверять только одно условие — пропускается случай, когда второе событие целиком раньше первого.
