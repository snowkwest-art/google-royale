---
id: w05-04
title: Book Into the Calendar
source: { site: LeetCode, title: Insert Interval, url: https://leetcode.com/problems/insert-interval/, difficulty: medium }
week: W5
date: "2027-02-03"
phase: 2
format: solo
patterns: [intervals]
prerequisites: [two-pointers]
timer_minutes: 40
function: insertBooking
signature: "insertBooking(bookings: [number, number][], booking: [number, number]): [number, number][]"
verified: true
---

## Statement

A meeting room keeps its bookings as a list of blocks `[start, end]` with inclusive ends. The list is sorted by start, and no two blocks overlap or touch.

Add the new `booking` to the calendar: merge it with every block it overlaps or touches, and return the updated list, still sorted and without overlaps. Do not change the input arrays.

## Examples

**Example 1**

```
Input:  bookings = [[1, 3], [6, 9]], booking = [2, 5]
Output: [[1, 5], [6, 9]]
```

**Example 2**

```
Input:  bookings = [[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]], booking = [4, 8]
Output: [[1, 2], [3, 10], [12, 16]]
```

The new booking overlaps `[3, 5]`, `[6, 7]` and `[8, 10]`.

**Example 3**

```
Input:  bookings = [], booking = [5, 7]
Output: [[5, 7]]
```

## Constraints

- `0 <= bookings.length <= 10^5`
- `0 <= start <= end <= 10^9` for every block and for `booking`
- `bookings` is sorted by start, and `bookings[i][1] < bookings[i + 1][0]`.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Список уже отсортирован и без пересечений. Нужна ли сортировка заново? На какие три группы делятся блоки относительно новой брони?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Один проход с указателем по списку, три фазы: целиком левее, пересекаются с бронью, целиком правее.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока конец блока меньше начала брони — копируй блок в ответ. Пока начало блока не больше конца брони — расширяй бронь до минимума начал и максимума концов. Добавь бронь, затем скопируй оставшиеся блоки.

</details>

## Solution

### 1. Полный перебор

Добавить бронь в конец и решить задачу слияния с нуля: сортировка и проход. O(n log n). По времени это проходит, но выбрасывает главное свойство входа — он уже отсортирован.

```js
function insertBooking(bookings, booking) {
  const all = [...bookings.map((b) => [...b]), [...booking]].sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [start, end] of all) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}
```

### 2. Оптимизация

Раз список отсортирован и без пересечений, блоки, пересекающиеся с бронью, идут подряд. Левее них — блоки, которые кончаются до начала брони, правее — блоки, которые начинаются после её конца. Значит, хватает одного прохода без сортировки: O(n).

Можно найти границы групп бинарным поиском за O(log n), но ответ — новый массив длины до n + 1, так что общая сложность всё равно O(n). Бинарный поиск окупается только при изменении на месте (см. follow-up).

### 3. Итоговое решение

```js
export function insertBooking(bookings, booking) {
  const out = [];
  let i = 0;
  while (i < bookings.length && bookings[i][1] < booking[0]) out.push([...bookings[i++]]);
  let [start, end] = booking;
  while (i < bookings.length && bookings[i][0] <= end) {
    start = Math.min(start, bookings[i][0]);
    end = Math.max(end, bookings[i][1]);
    i++;
  }
  out.push([start, end]);
  while (i < bookings.length) out.push([...bookings[i++]]);
  return out;
}
```

## Why it works

Блок с концом меньше начала брони не пересекается с ней, и все блоки перед ним тоже: они кончаются ещё раньше. Первый блок, который кончается не раньше начала брони, пересекается с ней, если начинается не позже её конца. Каждый поглощённый блок может продлить бронь влево или вправо, поэтому итоговые границы — минимум начал и максимум концов. Как только начало блока больше текущего конца, этот блок и все следующие лежат правее. Три группы идут в исходном порядке, поэтому ответ отсортирован.

## Complexity

- Время: O(n) — один проход.
- Память: O(n) на ответ.

## Common mistakes

- Записать в ответ `[start, booking[1]]`, а не расширенный конец: при `bookings = [[1, 3], [6, 9]]` и брони `[2, 7]` получится `[1, 7]` вместо `[1, 9]`.
- `bookings[i][1] <= booking[0]` в первой фазе: касающийся слева блок `[1, 3]` при брони `[3, 4]` не сольётся, а по условию должен.
- Забыть третью фазу или случай пустого списка.
- `out.push(bookings[i])` без копии: ответ и вход делят массивы, и последующие изменения ответа испортят календарь.
- Сортировать заново: O(n log n) вместо O(n) — на собеседовании это прямой вопрос «зачем, если вход уже отсортирован?».

## Follow-ups

<details>
<summary>The calendar is huge and you may modify it in place. Can you beat O(n)?</summary>

Бинарным поиском найти первый блок с концом не меньше начала брони и первый блок с началом больше её конца — O(log n). Затем один `splice` заменяет диапазон одним блоком. Сам `splice` сдвигает хвост массива, поэтому на массиве всё равно O(n) в худшем случае; O(log n) даёт только сбалансированное дерево.

</details>

<details>
<summary>Reject the booking if it overlaps anything instead of merging.</summary>

Это My Calendar I. Бинарным поиском найти соседей слева и справа и проверить, что бронь кончается раньше начала правого и начинается позже конца левого. На отсортированном массиве проверка O(log n), вставка O(n); на дереве — O(log n) на обе операции.

</details>

<details>
<summary>Insert many bookings at once.</summary>

Отсортировать новые брони и слить два отсортированных списка двумя указателями, как в Merge Sorted Array, поглощая пересечения по пути. O((n + m) + m log m) вместо m отдельных вставок по O(n).

</details>

## Re-solve checklist

- **Идея:** три фазы без сортировки — левее, поглощаем пересекающиеся, правее.
- **Главный краевой случай:** касание слева и справа, пустой календарь, бронь покрывает всё.
- **Сложность:** O(n) по времени, O(n) по памяти.
