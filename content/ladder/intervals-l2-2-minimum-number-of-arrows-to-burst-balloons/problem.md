---
id: intervals-l2-2
title: Fewest Sweeps
source: { site: LeetCode, title: "Minimum Number of Arrows to Burst Balloons", url: https://leetcode.com/problems/minimum-number-of-arrows-to-burst-balloons/, difficulty: medium }
pattern: intervals
level: 2
order: 2
optional: true
timer_minutes: 35
function: fewestSweeps
signature: "fewestSweeps(spans: [number, number][]): number"
verified: true
---

## Statement

A drone inspects antennas along a road. Antenna `i` is visible from any point `x` with `spans[i][0] <= x <= spans[i][1]`. One stop of the drone at point `x` inspects every antenna visible from `x`.

Return the minimum number of stops needed to inspect all antennas.

## Examples

**Example 1**

```
Input:  spans = [[10, 16], [2, 8], [1, 6], [7, 12]]
Output: 2
```

**Example 2**

```
Input:  spans = [[1, 2], [3, 4], [5, 6], [7, 8]]
Output: 4
```

**Example 3**

```
Input:  spans = [[1, 2], [2, 3], [3, 4], [4, 5]]
Output: 2
```

## Constraints

- `1 <= spans.length <= 10^5`
- `-2^31 <= spans[i][0] <= spans[i][1] <= 2^31 - 1`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Возьми антенну, видимость которой кончается раньше всех. Где выгоднее всего поставить остановку, чтобы её охватить?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Жадный выбор по концу, как в задаче о непересекающихся отрезках.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Отсортируй по концу; ставь остановку в конце первой непокрытой антенны и пропускай все антенны, которые начинаются не позже этой точки.

</details>

## Solution

### Идея

Антенну с самым ранним концом обязательно нужно охватить, и лучшая точка для этого — её конец: она охватывает и все антенны, которые начинаются не позже. Дальше то же для оставшихся. Это шаблон 4 конспекта «Интервалы», только касание здесь — пересечение (точка на границе видна с обеих сторон), поэтому новая остановка нужна при `start > stop`.

В JS разность `a[1] - b[1]` в компараторе безопасна. В языках с 32-битными целыми она переполняется на таких границах — там сравнивают через `<`.

```js
export function fewestSweeps(spans) {
  const sorted = [...spans].sort((a, b) => a[1] - b[1]);
  let stops = 0;
  let stop = -Infinity;
  for (const [start, end] of sorted) {
    if (start > stop) {
      stops++;
      stop = end;
    }
  }
  return stops;
}
```

На LeetCode функция называется `findMinArrowShots` — переименуй перед отправкой.

## Why it works

Первая остановка в конце антенны с самым ранним концом охватывает её и все антенны, начинающиеся не позже, — любое оптимальное решение можно перестроить так, чтобы первая остановка стояла там же, не увеличив число остановок. Остальные антенны начинаются правее и решаются тем же рассуждением.

## Complexity

- Время: O(n log n).
- Память: O(n) на копию.

## Common mistakes

- `start >= stop`: антенна, начинающаяся ровно в точке остановки, уже охвачена.
- Сортировать по началу и ставить остановку в начале: можно пропустить антенну, вложенную в длинную.
- В других языках — переполнение в компараторе `a[1] - b[1]` на границах 32-битных чисел.
