---
id: w05-03
title: Merge Meeting Blocks
source: { site: LeetCode, title: Merge Intervals, url: https://leetcode.com/problems/merge-intervals/, difficulty: medium }
week: W5
date: "2027-02-02"
phase: 2
format: solo
patterns: [intervals]
prerequisites: [two-pointers]
timer_minutes: 40
function: mergeBlocks
signature: "mergeBlocks(blocks: [number, number][]): [number, number][]"
verified: true
---

## Statement

A shared calendar exports busy time as a list of blocks: `blocks[i] = [start, end]`, both ends inclusive. Blocks come from different people, so they are in no particular order and may overlap.

Merge all overlapping blocks and return the busy periods sorted by start. Two blocks overlap if they share at least one moment, so `[1, 4]` and `[4, 5]` merge into `[1, 5]`.

## Examples

**Example 1**

```
Input:  blocks = [[1, 3], [2, 6], [8, 10], [15, 18]]
Output: [[1, 6], [8, 10], [15, 18]]
```

**Example 2**

```
Input:  blocks = [[1, 4], [4, 5]]
Output: [[1, 5]]
```

Touching blocks share the moment 4.

**Example 3**

```
Input:  blocks = [[9, 12], [1, 2], [3, 5]]
Output: [[1, 2], [3, 5], [9, 12]]
```

Nothing overlaps, but the answer is sorted.

## Constraints

- `1 <= blocks.length <= 10^5`
- `blocks[i].length == 2`
- `0 <= start <= end <= 10^9`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какие блоки могут сливаться с данным, если бы список был упорядочен по началу?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Сортировка по началу и один проход, который сравнивает текущий блок только с последним блоком ответа.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

После сортировки: если начало текущего блока не больше конца последнего в ответе, продли последний до максимума из двух концов. Иначе добавь текущий блок новым элементом.

</details>

## Solution

### 1. Полный перебор

Пока есть пересекающаяся пара, сливать её. Один проход по всем парам — O(n²), а слияний может быть до n, поэтому в худшем случае O(n³).

```js
function mergeBlocks(blocks) {
  const list = blocks.map((b) => [...b]);
  let changed = true;
  while (changed) {
    changed = false;
    outer: for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        if (a[0] <= b[1] && b[0] <= a[1]) {
          list[i] = [Math.min(a[0], b[0]), Math.max(a[1], b[1])];
          list.splice(j, 1);
          changed = true;
          break outer;
        }
      }
    }
  }
  return list.sort((a, b) => a[0] - b[0]);
}
```

### 2. Оптимизация

После сортировки по началу блок может пересекаться с предыдущими, только если пересекается с **объединением** всех предыдущих, которые ещё не закрыты. А это объединение — последний блок ответа: его конец — самый дальний конец среди уже просмотренных. Всё, что левее, закончилось раньше, чем начался последний блок ответа, и с текущим уже не пересечётся. Поэтому достаточно одного сравнения на блок.

Альтернатива без сортировки — отметить занятые моменты на прямой — работает только при маленьком диапазоне значений; здесь концы до 10⁹.

### 3. Итоговое решение

```js
export function mergeBlocks(blocks) {
  const sorted = [...blocks].sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [start, end] of sorted) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}
```

## Why it works

Инвариант: после обработки первых k блоков в порядке сортировки `merged` — отсортированный список непересекающихся объединений этих k блоков. Следующий блок начинается не раньше всех предыдущих. Если его начало не больше конца последнего объединения, он с ним пересекается и расширяет его. Если больше — он не пересекается и со всеми более ранними объединениями: они закончились ещё до начала последнего. Тогда он открывает новое объединение, и список остаётся отсортированным.

## Complexity

- Время: O(n log n) на сортировку, проход — O(n).
- Память: O(n) на копию для сортировки и на ответ.

## Common mistakes

- `blocks.sort()` без компаратора: массивы сравниваются как строки, и `[10, 11]` окажется раньше `[2, 3]`.
- `last[1] = end` вместо `Math.max(last[1], end)`: на `[[1, 10], [2, 3]]` ответ станет `[[1, 3]]`.
- `start < last[1]` вместо `<=`: касающиеся блоки `[1, 4]` и `[4, 5]` не сольются, а по условию должны.
- Положить в ответ сам входной блок (`merged.push(block)`) и потом менять `last[1]`: это незаметно испортит входные данные.
- Сортировать входной массив на месте, если вызывающий код ещё будет им пользоваться: отсюда копия `[...blocks]`.

## Follow-ups

<details>
<summary>Blocks arrive one by one, and after each one you must report the merged calendar.</summary>

Хранить объединения в отсортированной структуре по началу (сбалансированное дерево или отсортированный массив с бинарным поиском). Новый блок находит соседей за O(log n), поглощает пересекающиеся и вставляется. На массиве вставка O(n), на дереве O(log n) плюс число поглощённых. Похожая задача — Data Stream as Disjoint Intervals.

</details>

<details>
<summary>Return the free gaps between the busy periods instead.</summary>

Слить, как здесь, и вернуть промежутки между соседями: `[merged[i][1], merged[i + 1][0]]`. Для расписаний нескольких людей сначала объединить все их списки — это разминка BFE 82 и задача Employee Free Time.

</details>

<details>
<summary>What is the minimum number of meeting rooms needed for all blocks?</summary>

Не слияние, а максимум одновременных встреч. Отсортировать начала и концы отдельно и пройти двумя указателями: встретили начало — комнат +1, конец — −1. Или куча концов (W7). O(n log n). Касание `[1, 4]` и `[4, 5]` здесь обычно не считается пересечением — уточни у интервьюера.

</details>

## Re-solve checklist

- **Идея:** сортировка по началу; сравниваем только с последним в ответе; конец — `Math.max`.
- **Главный краевой случай:** вложенный блок `[[1, 10], [2, 3]]`, касание `[1, 4]` и `[4, 5]`, сортировка без компаратора.
- **Сложность:** O(n log n) по времени, O(n) по памяти.
