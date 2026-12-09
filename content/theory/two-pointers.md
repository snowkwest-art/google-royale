---
id: two-pointers
title: Два указателя
week: W2
prerequisites: [big-o]
anchor_problems: [w02-01, w02-03, w03-04]
unlocks: [sliding-window, intervals]
---

# Два указателя

Главная идея: два индекса двигаются по данным по правилу, и каждый шаг навсегда исключает часть вариантов. Вместо перебора пар за O(n²) получается один проход за O(n), часто с O(1) памяти.

## Как узнать по условию

| Признак в условии | Вариант |
| --- | --- |
| отсортированный массив, ищем пару или тройку с условием на сумму | навстречу с концов |
| палиндром, симметрия, «читается одинаково в обе стороны» | навстречу с концов |
| результат тоже должен быть отсортирован, а наибольшие значения — по краям | заполнение ответа с конца |
| слить два отсортированных массива или списка | по указателю на каждый вход |
| «на месте», «O(1) памяти»: удалить, сжать, переставить | читатель и писатель |
| связный список: середина, цикл, k-й с конца | медленный и быстрый |
| «сдвигаем меньшую сторону» — площадь, вода между стенками | навстречу с жадным выбором |

Анти-признак: если вход не отсортирован и сортировка ломает ответ (нужны исходные индексы, как в Two Sum), сначала подумай о хэш-таблице.

## Шаблоны кода на JS

**1. Навстречу с концов.**

```js
let left = 0;
let right = arr.length - 1;
while (left < right) {
  if (shouldMoveLeft(arr[left], arr[right])) left++;
  else right--;
}
```

**2. Заполнение ответа с конца** — когда наибольший элемент всегда на одном из краёв.

```js
const out = new Array(n);
let left = 0;
let right = n - 1;
for (let write = n - 1; write >= 0; write--) {
  if (key(arr[left]) > key(arr[right])) out[write] = key(arr[left++]);
  else out[write] = key(arr[right--]);
}
```

**3. Читатель и писатель** — сжатие на месте, например удаление дубликатов из отсортированного массива.

```js
let write = 0;
for (let read = 0; read < arr.length; read++) {
  if (read === 0 || arr[read] !== arr[read - 1]) arr[write++] = arr[read];
}
arr.length = write;
```

**4. Медленный и быстрый.**

```js
let slow = head;
let fast = head;
while (fast && fast.next) {
  slow = slow.next;
  fast = fast.next.next;
  // slow === fast — cycle; when the loop ends, slow is the middle
}
```

## Сложность

- Время: O(n) — каждый указатель проходит данные не больше одного раза.
- Память: O(1) дополнительно, если ответ не считать.
- Если ради указателей приходится сортировать — O(n log n).

## Частые ошибки

- `left <= right` там, где элемент не может быть в паре сам с собой, или наоборот `<` там, где средний элемент тоже нужно обработать.
- Ветка, в которой ни один указатель не сдвигается, — бесконечный цикл.
- Внутренние циклы пропуска (`while (left < right && …)`) без проверки границ: выход за массив.
- Сортировка теряет исходные индексы, если их нужно вернуть.
- `fast.next.next` без проверки `fast.next`.

## Опорные задачи

- [w02-01 Mirror Phrase](../problems/w02-01-mirror-phrase/problem.md) — навстречу с пропуском мусора.
- [w02-03 Squared Offsets](../problems/w02-03-squared-offsets/problem.md) — заполнение с конца.
- [w03-04 Looping Playlist](../problems/w03-04-looping-playlist/problem.md) — медленный и быстрый.

Дальше в плане: Container With Most Water (W5), 3Sum и Longest Palindromic Substring (W12), Trapping Rain Water (W14).

Дополнительные ступени темы, по желанию: [разогрев, лёгкие и вход в medium](../booklets/ladder-two-pointers.md).

## Теория из плана

- [Видео Фатина, 0:40 — два указателя](https://www.youtube.com/watch?v=cpuRbnWEPio&t=40s)
- [Tech Interview Handbook: Array](https://www.techinterviewhandbook.org/algorithms/array/) — раздел о приёмах работы с массивами.
- Beyond Cracking the Coding Interview: отдельной бесплатной главы нет. Бесплатная глава Sliding Windows продолжает тему на W5.

## Связи в карте паттернов

- **Предпосылки:** `big-o`.
- **Открывает:** `sliding-window` и `intervals` (W5).
- **Используется внутри:** `linked-list` (быстрый и медленный указатели).
