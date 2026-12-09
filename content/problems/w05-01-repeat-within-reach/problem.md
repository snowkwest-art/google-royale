---
id: w05-01
title: Repeat Within Reach
source: { site: LeetCode, title: Contains Duplicate II, url: https://leetcode.com/problems/contains-duplicate-ii/, difficulty: easy }
week: W5
date: "2027-02-01"
phase: 2
format: solo
patterns: [sliding-window, hash-map]
prerequisites: [two-pointers, hash-map]
timer_minutes: 40
function: repeatWithinReach
signature: "repeatWithinReach(plates: number[], k: number): boolean"
verified: true
---

## Statement

A toll gate camera logs the plate number of every car that passes, in order: `plates[i]` is the i-th reading. A car that passes twice within a short stretch of readings may be circling the block.

Return `true` if some plate appears twice at positions `i` and `j` with `i !== j` and `|i - j| <= k`, otherwise `false`.

## Examples

**Example 1**

```
Input:  plates = [7, 3, 9, 7], k = 3
Output: true
```

Plate 7 is at positions 0 and 3, exactly 3 apart.

**Example 2**

```
Input:  plates = [7, 3, 9, 7], k = 2
Output: false
```

The same pair is now too far apart, and there are no other repeats.

**Example 3**

```
Input:  plates = [4, 4], k = 1
Output: true
```

## Constraints

- `1 <= plates.length <= 10^5`
- `-10^9 <= plates[i] <= 10^9`
- `0 <= k <= 10^5`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Для позиции j важны только k предыдущих показаний. Что про них нужно знать, чтобы ответить «да» или «нет» за O(1)?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно фиксированной ширины k, а состояние окна — множество номеров внутри него.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Идём слева направо: если текущий номер уже в множестве — ответ `true`. Иначе добавляем его, и если в множестве стало больше k номеров, удаляем тот, что вышел из окна: `plates[i - k]`.

</details>

## Solution

### 1. Полный перебор

Для каждой позиции проверить следующие k позиций. O(n·k): при n = k = 10⁵ это 10¹⁰ сравнений.

```js
function repeatWithinReach(plates, k) {
  for (let i = 0; i < plates.length; i++) {
    for (let j = i + 1; j <= i + k && j < plates.length; j++) {
      if (plates[i] === plates[j]) return true;
    }
  }
  return false;
}
```

### 2. Оптимизация

Внутренний цикл каждый раз заново просматривает почти те же k элементов, что и на прошлом шаге: окно сдвинулось на одну позицию. Значит, их можно держать в структуре, которая отвечает на вопрос «есть ли такой номер» за O(1), — в `Set`. При сдвиге окна в него входит один номер и выходит один.

Другой вариант — `Map` «номер → последняя позиция»: на позиции j проверяем `j - last.get(x) <= k`. Тоже O(n), но память O(n), а не O(k).

### 3. Итоговое решение

```js
export function repeatWithinReach(plates, k) {
  const window = new Set();
  for (let i = 0; i < plates.length; i++) {
    if (window.has(plates[i])) return true;
    window.add(plates[i]);
    if (window.size > k) window.delete(plates[i - k]);
  }
  return false;
}
```

## Why it works

Инвариант: перед проверкой позиции i множество содержит ровно номера с позиций `[i - k, i - 1]` (или с начала массива, если i < k). Все они различны, иначе мы бы уже вернули `true`, поэтому размер множества равен числу позиций, и удаление `plates[i - k]` убирает ровно вышедший номер. Повтор на расстоянии не больше k — это как раз совпадение `plates[i]` с одним из номеров окна.

## Complexity

- Время: O(n) — каждый номер один раз добавляется и не больше одного раза удаляется, операции `Set` в среднем O(1).
- Память: O(min(n, k)) — в множестве не больше k номеров.

## Common mistakes

- Окно шириной k + 1 или k − 1: проверь на `[8, 1, 2, 8]` с k = 3 (ответ `true`) и `[8, 1, 2, 3, 8]` с k = 3 (ответ `false`).
- Удалять не тот элемент: `plates[i - k - 1]` вместо `plates[i - k]` делает окно на одну позицию шире, и пара на расстоянии k + 1 засчитывается.
- k = 0: ни одна пара не подходит, но решение без проверки размера может вернуть `true` для `[5, 5]`.
- Хранить только факт «видели номер», без позиции и без удаления: старый повтор далеко слева даст ложный `true`.

## Follow-ups

<details>
<summary>Now also require |plates[i] - plates[j]| <= t, not equality. What changes?</summary>

Это Contains Duplicate III. Множество меняется на «вёдра» шириной t + 1: номер x кладём в ведро `Math.floor(x / (t + 1))`. Два номера из одного ведра подходят сразу, кандидаты есть ещё только в соседних вёдрах. Окно по-прежнему ширины k, O(n) в среднем.

</details>

<details>
<summary>The log is a stream that never ends. How much memory do you need?</summary>

Ровно окно: O(k) номеров в `Set` плюс сами последние k показаний в кольцевом буфере, чтобы знать, какой номер удалить. Вариант с `Map` последних позиций без очистки растёт бесконечно.

</details>

<details>
<summary>Return the smallest distance between two equal plates instead.</summary>

`Map` «номер → последняя позиция»: на каждой позиции считаем расстояние до прошлого вхождения и обновляем минимум. O(n) времени и памяти. Окно тут не помогает, потому что ширина заранее неизвестна.

</details>

## Re-solve checklist

- **Идея:** окно ширины k как `Set`; проверить, добавить, удалить вышедший `plates[i - k]`.
- **Главный краевой случай:** k = 0; расстояние ровно k (подходит) и k + 1 (не подходит).
- **Сложность:** O(n) по времени, O(min(n, k)) по памяти.
