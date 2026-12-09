---
id: intervals-l1-3
title: Full Shift Coverage
source: { site: LeetCode, title: "Check if All the Integers in a Range Are Covered", url: https://leetcode.com/problems/check-if-all-the-integers-in-a-range-are-covered/, difficulty: easy }
pattern: intervals
level: 1
order: 3
optional: true
timer_minutes: 20
function: shiftCovered
signature: "shiftCovered(shifts: [number, number][], left: number, right: number): boolean"
verified: true
---

## Statement

A help desk must be staffed every hour from `left` to `right`, inclusive. `shifts[i] = [start, end]` means some agent works every hour from `start` to `end`, inclusive.

Return `true` if every hour in `[left, right]` is covered by at least one shift.

## Examples

**Example 1**

```
Input:  shifts = [[1, 2], [3, 4], [5, 6]], left = 2, right = 5
Output: true
```

**Example 2**

```
Input:  shifts = [[1, 10], [10, 20]], left = 21, right = 21
Output: false
```

## Constraints

- `1 <= shifts.length <= 50`
- `1 <= start <= end <= 50`
- `1 <= left <= right <= 50`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Достаточно найти хотя бы один непокрытый час. Как пройти по часам, не проверяя каждую смену на каждом часе заново?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Сортировка смен по началу и «покрыто до» — правая граница, до которой всё уже закрыто.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Держи `need = left`. Иди по сменам в порядке начала: если смена начинается не позже `need` — сдвинь `need` за её конец; если начинается позже `need` — час `need` не покрыт.

</details>

## Solution

### Идея

Держим первый ещё не покрытый час `need`. Смены идут по возрастанию начала: если смена начинается не позже `need`, она закрывает всё до своего конца, и `need` сдвигается за конец. Если начинается позже — час `need` уже никто не закроет, потому что следующие смены начинаются ещё позже. Это слияние из конспекта «Интервалы», но только до первой дыры.

```js
export function shiftCovered(shifts, left, right) {
  const sorted = [...shifts].sort((a, b) => a[0] - b[0]);
  let need = left; // first hour not covered yet
  for (const [start, end] of sorted) {
    if (start > need) break;
    need = Math.max(need, end + 1);
    if (need > right) return true;
  }
  return need > right;
}
```

На LeetCode функция называется `isCovered` — переименуй перед отправкой.

## Why it works

Инвариант: все часы `[left, need − 1]` покрыты сменами, которые уже просмотрены. Смена с началом не позже `need` продлевает покрытие до своего конца. Если очередная смена начинается позже `need`, то и все следующие тоже, и час `need` остаётся непокрытым.

## Complexity

- Время: O(n log n).
- Память: O(n) на копию.

## Common mistakes

- `need = end + 1` без `Math.max`: короткая смена внутри уже покрытого отрезка отодвинет `need` назад.
- Условие `start >= need` вместо `start > need`: смена, начинающаяся ровно в часе `need`, его покрывает.
- Не учесть, что смены могут начинаться раньше `left`: они тоже покрывают нужные часы.
