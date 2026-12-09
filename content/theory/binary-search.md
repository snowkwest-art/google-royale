---
id: binary-search
title: Бинарный поиск
week: W4
prerequisites: [big-o]
anchor_problems: [w04-01, w04-02, w04-03]
unlocks: []
---

# Бинарный поиск

Главная идея: если после одной проверки можно отбросить половину кандидатов, ответ находится за O(log n). Работает не только на отсортированном массиве, но и на любом монотонном условии: «если x подходит, то подходит и любой больший».

## Как узнать по условию

| Признак в условии | Вариант |
| --- | --- |
| отсортированный массив, найти элемент | точный поиск, `lo <= hi` |
| первое или последнее вхождение, место вставки | нижняя или верхняя граница, `lo < hi` |
| «найди первую сломанную версию», переход false → true | первый `true` монотонного предиката |
| «минимальная скорость, вместимость, время, при которой…» | бинарный поиск по ответу |
| диапазон ответа до 10⁹, а проверка одного кандидата — O(n) | бинарный поиск по ответу за O(n log C) |
| «за O(log n)», массив повёрнут или почти отсортирован | модифицированный поиск: какая половина отсортирована |

## Шаблоны кода на JS

**1. Точный поиск.**

```js
let lo = 0;
let hi = arr.length - 1;
while (lo <= hi) {
  const mid = lo + ((hi - lo) >> 1);
  if (arr[mid] === target) return mid;
  if (arr[mid] < target) lo = mid + 1;
  else hi = mid - 1;
}
return -1;
```

**2. Первый `true` монотонного предиката** — универсальный шаблон. Нижняя граница — частный случай с `ok = (i) => arr[i] >= target` на `[0, n]`.

```js
function firstTrue(lo, hi, ok) { // answer in [lo, hi]; ok is false...false true...true
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (ok(mid)) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}
```

**3. Бинарный поиск по ответу.**

```js
const minSpeed = firstTrue(1, maxPossible, (speed) => canFinish(speed));
```

## Сложность

- Время: O(log n) проверок; по ответу — O(log C · стоимость проверки).
- Память: O(1).

## Частые ошибки

- `lo = mid` при `mid` с округлением вниз — бесконечный цикл на двух элементах.
- Перепутанные пары: `lo <= hi` идёт с `hi = mid − 1`, а `lo < hi` — с `hi = mid`. Смешивать их нельзя.
- Середина через `(lo + hi) >> 1`: `>>` работает с 32-битными знаковыми числами, сумма больше 2³¹ − 1 становится отрицательной. Безопасно: `lo + Math.floor((hi - lo) / 2)` или `(lo + hi) >>> 1`.
- `indexOf` и `includes` — это линейный поиск.
- В повёрнутом массиве строгое `<` вместо `<=` при выборе отсортированной половины.

## Опорные задачи

- [w04-01 Find the Timestamp](../problems/w04-01-find-the-timestamp/problem.md) — точный поиск.
- [w04-02 Rotated Roster Lookup](../problems/w04-02-rotated-roster-lookup/problem.md) — какая половина отсортирована.
- [w04-03 First Broken Build](../problems/w04-03-first-broken-build/problem.md) — первый `true` и переполнение середины.

Дальше в плане: Random Pick with Weight (W10) и Time Based Key-Value Store (W11). Проверка в тестах считает чтения массива и вызовы функции, поэтому линейный проход не пройдёт независимо от скорости машины.

Дополнительные ступени темы, по желанию: [разогрев, лёгкие и вход в medium](../booklets/ladder-binary-search.md).

## Теория из плана

- [Видео Фатина, 29:23 — бинарный поиск](https://www.youtube.com/watch?v=cpuRbnWEPio&t=1763s)
- [Tech Interview Handbook: Sorting and searching](https://www.techinterviewhandbook.org/algorithms/sorting-searching/) — часть про бинарный поиск.
- [Beyond Cracking the Coding Interview: глава Binary Search](https://interviewing.io/blog/nine-free-chapters-of-beyond-cracking-the-coding-interview) — одна из двух бесплатных технических глав.
- Разминка W4: BFE 48–51 — варианты с дубликатами (нижняя и верхняя граница).

## Связи в карте паттернов

- **Предпосылки:** `big-o`.
- **Открывает:** узлов-наследников нет, но паттерн используется внутри `prefix-sum` (взвешенный выбор), `hash-map` (Time Based Key-Value Store) и `dp` (Maximum Profit in Job Scheduling из пула).
