---
id: w00-02
title: Repeated Badge Scan
source: { site: LeetCode, title: Contains Duplicate, url: https://leetcode.com/problems/contains-duplicate/, difficulty: easy }
week: W0
date: "2026-12-17"
phase: 1
format: timed
patterns: [big-o, hash-map]
prerequisites: []
timer_minutes: 30
function: hasRepeatedBadge
signature: "hasRepeatedBadge(scans: number[]): boolean"
verified: true
---

## Statement

A conference door scanner records badge IDs in the order they were tapped. Every attendee is supposed to come in exactly once.

Given the log `scans`, report whether it contains a repeated badge: the answer is `true` when some ID occurs more than once and `false` when all IDs differ.

## Examples

**Example 1**

```
Input:  scans = [104, 7, 33, 7]
Output: true
```

Badge 7 was tapped twice.

**Example 2**

```
Input:  scans = [-5, 0, 5, 10]
Output: false
```

**Example 3**

```
Input:  scans = []
Output: false
```

An empty log has nothing to repeat.

## Constraints

- `0 <= scans.length <= 2 * 10^5`
- `-2^31 <= scans[i] <= 2^31 - 1`

## Hints

<details>
<summary>Подсказка 1 · направление</summary>

Что нужно помнить об уже просмотренных элементах, чтобы на каждом новом сразу ответить «такой уже был или нет»?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Множество (`Set`): проверка и добавление в среднем за O(1). Другой путь — сортировка: после неё одинаковые значения оказываются рядом.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Один проход. Если текущий ID уже есть в множестве — сразу `true`. Если нет — добавь его. Дошёл до конца — `false`.

</details>

## Solution

### 1. Полный перебор

Сравниваем каждую пару элементов. O(n²): на 2·10⁵ элементов это около 2·10¹⁰ сравнений.

```js
function hasRepeatedBadge(scans) {
  for (let i = 0; i < scans.length; i++) {
    for (let j = i + 1; j < scans.length; j++) {
      if (scans[i] === scans[j]) return true;
    }
  }
  return false;
}
```

### 2. Оптимизация

Отсортируем копию массива: одинаковые ID встанут рядом, и хватит одного прохода по соседям. Это O(n log n) по времени. Копия нужна, чтобы не менять входные данные: `[...scans].sort((a, b) => a - b)`. Компаратор обязателен: без него `sort()` сравнивает числа как строки.

Ещё быстрее — не сортировать, а помнить уже увиденные ID в хэш-множестве.

### 3. Итоговое решение

```js
export function hasRepeatedBadge(scans) {
  const seen = new Set();
  for (const id of scans) {
    if (seen.has(id)) return true;
    seen.add(id);
  }
  return false;
}
```

Однострочник `new Set(scans).size !== scans.length` тоже верен. Но он всегда строит множество целиком, даже если повтор нашёлся во втором элементе. На интервью лучше показать цикл с ранним выходом, а однострочник упомянуть.

## Why it works

Инвариант: перед обработкой элемента с индексом j в `seen` лежат ровно элементы `scans[0..j-1]`. Повтор существует тогда и только тогда, когда для какого-то j значение `scans[j]` уже встречалось раньше. Цикл проверяет это условие для каждого j, поэтому ни один повтор не пропускается и ложных срабатываний нет.

## Complexity

- `Set`: время O(n) в среднем, память O(n).
- Сортировка: время O(n log n), дополнительная память O(1), если можно сортировать сам вход, или O(n) на копию.

## Common mistakes

- Двойной цикл: на сотне элементов работает, на 2·10⁵ — нет.
- Сортировать сам `scans`: вызывающий код получает изменённый массив. Спроси интервьюера или сортируй копию.
- `sort()` без компаратора. Здесь равные числа всё равно окажутся рядом, но привычка ломает другие задачи: `[10, 9, 1].sort()` даёт `[1, 10, 9]`.
- Объект `{}` вместо `Set`: ключи приводятся к строкам, и `1` с `"1"` становятся одним ключом. Для чисел работает, но `Set` честнее и быстрее.

## Follow-ups

<details>
<summary>The log has billions of scans and does not fit in memory. How do you detect a repeat?</summary>

Разбиваем лог по хэшу ID на k файлов: одинаковые ID всегда попадают в один файл. Затем проверяем каждый файл отдельно через `Set` или внешнюю сортировку. Для 32-битных ID подходит битовая карта на 2³² бит — 512 МБ. Bloom filter даёт ложные срабатывания и годится только как предфильтр.

</details>

<details>
<summary>Solve it with O(1) extra memory.</summary>

Сортировка на месте за O(n log n), затем проверка соседей — если вход можно менять. Если нельзя, без дополнительной памяти остаётся только O(n²).

</details>

<details>
<summary>Now every badge appears exactly twice except one badge that appears once. Find it with O(1) memory.</summary>

XOR всех значений: `a ^ a = 0`, `a ^ 0 = a`, порядок не важен. Пары взаимно уничтожаются, остаётся одиночный ID. В JS `^` работает с 32-битными знаковыми целыми; ID лежат в этом диапазоне, поэтому результат корректен (см. TIH Binary в теории W0).

</details>

## Re-solve checklist

- **Идея:** `Set` уже увиденных ID; встретили ID повторно — `true`.
- **Главный краевой случай:** пустой лог и лог из одного элемента — `false`; крайние значения int32.
- **Сложность:** O(n) по времени и O(n) по памяти; с сортировкой — O(n log n) и O(1) дополнительной памяти.
