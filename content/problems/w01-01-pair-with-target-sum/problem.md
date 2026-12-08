---
id: w01-01
title: Pair With Target Sum
source: { site: LeetCode, title: Two Sum, url: https://leetcode.com/problems/two-sum/, difficulty: easy }
week: W1
date: "2027-01-04"
phase: 1
format: solo
patterns: [hash-map]
prerequisites: [big-o]
timer_minutes: 40
function: pairWithTargetSum
signature: "pairWithTargetSum(nums: number[], target: number): [number, number]"
verified: true
---

## Statement

A hiking app stores the elevation change of every trail segment in `nums`: positive values are climbs, negative values are descents.

A route planner wants two different segments whose changes add up to exactly `target`. Give back the indices of those two segments.

The input is guaranteed to contain exactly one such pair. A segment cannot be paired with itself. Either index order is accepted.

## Examples

**Example 1**

```
Input:  nums = [8, 3, 14, 6], target = 9
Output: [1, 3]
```

3 + 6 = 9.

**Example 2**

```
Input:  nums = [-4, 10, 1, -4], target = -8
Output: [0, 3]
```

Equal values at different indices form a valid pair.

**Example 3**

```
Input:  nums = [0, 25], target = 25
Output: [0, 1]
```

## Constraints

- `2 <= nums.length <= 10^5`
- `-10^9 <= nums[i] <= 10^9`
- `-2 * 10^9 <= target <= 2 * 10^9`
- Exactly one valid pair exists.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Ты стоишь на элементе x. Какое ровно значение должно найтись среди остальных, чтобы пара сложилась?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Хэш-таблица «значение → индекс» отвечает на вопрос «встречалось ли такое значение» за O(1).

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Один проход. Для каждого x проверь, есть ли `target − x` среди уже просмотренных. Есть — это ответ. Нет — запиши x с его индексом. Порядок «сначала проверить, потом записать» не даёт сложить элемент с самим собой.

</details>

## Solution

### 1. Полный перебор

Проверяем все пары (i, j), i < j. O(n²): на 10⁵ элементов это около 5·10⁹ пар.

```js
function pairWithTargetSum(nums, target) {
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] + nums[j] === target) return [i, j];
    }
  }
  return [-1, -1];
}
```

### 2. Оптимизация

Внутренний цикл для каждого `nums[i]` ищет одно конкретное значение — `target − nums[i]`. Поиск значения — работа для хэш-таблицы, а не для линейного прохода.

Промежуточный вариант — отсортировать пары `[значение, индекс]` и идти двумя указателями с концов. Это O(n log n): сортировку нужно делать по парам, иначе исходные индексы потеряются. Хэш-таблица даёт O(n) без сортировки.

### 3. Итоговое решение

```js
export function pairWithTargetSum(nums, target) {
  const indexOf = new Map(); // value -> index
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (indexOf.has(need)) return [indexOf.get(need), i];
    indexOf.set(nums[i], i);
  }
  return [-1, -1]; // unreachable: exactly one pair is guaranteed
}
```

## Why it works

Пусть ответ — пара (i, j), i < j. Когда цикл доходит до j, значение `nums[i]` уже лежит в `Map`, потому что i < j. Проверка `target − nums[j] = nums[i]` срабатывает, и мы возвращаем пару. Раньше j цикл остановиться не может: это означало бы вторую пару, а она по условию одна.

Если значение повторяется, `Map` хранит его последний индекс. На ответ это не влияет: проверка идёт до записи, поэтому пара из двух равных значений находится на втором из них.

## Complexity

- Время: O(n) в среднем — один проход, операции `Map` за O(1).
- Память: O(n) — в худшем случае в `Map` попадают все элементы.
- Вариант с сортировкой: O(n log n) по времени, O(n) памяти на пары.

## Common mistakes

- Записать элемент в `Map` до проверки: при `target = 2·x` вернётся `[i, i]` (тест `same-segment-trap`).
- `if (indexOf.get(need))`: индекс 0 ложный, и пара с первым элементом теряется. Нужен `has`.
- Отсортировать сам массив: исходные индексы потеряны.
- Перебирать `Map` в поисках дополнения — это снова O(n²).

## Follow-ups

<details>
<summary>What if the array is already sorted?</summary>

Два указателя с концов: сумма меньше target — двигаем левый, больше — правый. O(n) по времени, O(1) по памяти. Это тема W2.

</details>

<details>
<summary>Return all distinct value pairs that add up to the target.</summary>

Сортировка и два указателя с пропуском одинаковых значений или `Set` для дедупликации пар по значениям. Оттуда прямой путь к 3Sum на W12.

</details>

<details>
<summary>Numbers arrive as a stream with many add(x) and find(target) calls. How would you design it?</summary>

Компромисс. Вариант 1: `Map` частот — `add` за O(1), `find` за O(n); при `x = target − x` нужна частота не меньше 2. Вариант 2: хранить все попарные суммы — `add` за O(n), `find` за O(1). Выбор зависит от того, каких вызовов больше: спроси интервьюера.

</details>

## Re-solve checklist

- **Идея:** `Map` «значение → индекс», ищем `target − x` среди уже увиденных.
- **Главный краевой случай:** пара из равных значений и `target = 2·x` — сначала проверка, потом запись.
- **Сложность:** O(n) по времени, O(n) по памяти.
