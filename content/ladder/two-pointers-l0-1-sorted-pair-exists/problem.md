---
id: two-pointers-l0-1
title: Sorted Pair Exists
source: { site: Original, title: "Sorted Pair Exists", url: null, difficulty: easy }
pattern: two-pointers
level: 0
order: 1
optional: true
timer_minutes: 10
function: hasPairWithSum
signature: "hasPairWithSum(sorted: number[], target: number): boolean"
verified: true
---

## Statement

`sorted` is an array of integers in non-decreasing order. Decide whether two elements at different positions add up to `target`.

Solve it with two pointers that start at both ends and move towards each other, using O(1) extra memory. This drill is the template behind many two-pointer problems.

## Examples

**Example 1**

```
Input:  sorted = [1, 3, 4, 6, 9], target = 10
Output: true
```

**Example 2**

```
Input:  sorted = [2, 5, 8], target = 4
Output: false
```

## Constraints

- `0 <= sorted.length <= 10^5`
- `-10^9 <= sorted[i], target <= 10^9`
- `sorted` is non-decreasing.

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Возьми самый маленький и самый большой элементы. Что делать, если их сумма меньше target? А если больше?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя навстречу: `left = 0`, `right = n − 1`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока `left < right`: сумма равна target — `true`; меньше — сдвинь `left` вправо; больше — сдвинь `right` влево. Встретились — `false`.

</details>

## Solution

### Идея

Если сумма крайних элементов меньше target, левый элемент не подходит ни в какую пару: даже с самым большим элементом сумма мала. Его можно выбросить — сдвигаем `left`. Если сумма больше, по той же логике выбрасываем правый элемент. Каждый шаг исключает один элемент, поэтому проход линейный.

```js
export function hasPairWithSum(sorted, target) {
  let left = 0;
  let right = sorted.length - 1;
  while (left < right) {
    const sum = sorted[left] + sorted[right];
    if (sum === target) return true;
    if (sum < target) left++;
    else right--;
  }
  return false;
}
```

## Why it works

Инвариант: если подходящая пара есть, оба её элемента лежат в `[left, right]`. Когда сумма меньше target, `sorted[left]` не может быть в паре ни с одним элементом отрезка — все они не больше `sorted[right]`. Симметрично для `right`. Отрезок сужается, пока пара не найдена или не кончилась.

## Complexity

- Время: O(n).
- Память: O(1).

## Common mistakes

- `left <= right`: элемент складывается сам с собой, и для `[5]` и target 10 получится `true`.
- Двигать не тот указатель: при маленькой сумме уменьшать `right` — сумма станет ещё меньше.
- Двойной цикл O(n²) там, где массив уже отсортирован.
