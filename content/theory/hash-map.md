---
id: hash-map
title: Хэш-таблицы
week: W1
prerequisites: [big-o]
anchor_problems: [w01-01, w01-02, w01-03]
unlocks: [sliding-window, trie]
---

# Хэш-таблицы

Главная идея: заменить поиск перебором на поиск за O(1). Если в переборе есть внутренний цикл, который ищет конкретное значение, почти всегда его заменяет `Map` или `Set`.

## Как узнать по условию

| Признак в условии | Что делать |
| --- | --- |
| «найди два элемента, которые вместе дают X», «есть ли дополнение к текущему» | `Map` «значение → индекс», ищем `X − текущий` среди уже увиденных |
| «встречалось ли раньше», «есть ли повтор», «первый повторяющийся» | `Set` увиденного, ранний выход |
| «тот же набор букв», «можно ли собрать одно из другого», «перестановка» | частоты: массив на 26 или `Map` |
| «сгруппируй по признаку» | `Map` «канонический ключ → список» |
| «сколько подмассивов с суммой k» | `Map` «префиксная сумма → сколько раз встречалась» (связка с префиксными суммами, W2) |
| n до 10⁵, перебор пар O(n²) не проходит, а сортировка теряет индексы | хэш-таблица вместо сортировки |

Анти-признак: если нужен порядок — минимум, k-й по величине, ближайший больший, — хэш-таблица не поможет. Это задачи на кучу, сортировку или дерево.

## Шаблоны кода на JS

**1. Дополнение за один проход.** Сначала проверяем, потом записываем: так элемент не встанет в пару с самим собой.

```js
function findPair(nums, target) {
  const indexOf = new Map(); // value -> index
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (indexOf.has(need)) return [indexOf.get(need), i];
    indexOf.set(nums[i], i);
  }
  return null;
}
```

**2. Подсчёт частот.** Для строчных латинских букв массив на 26 быстрее и проще `Map`. Для произвольных символов — `Map` и `for…of`.

```js
// lowercase a-z
const counts = new Array(26).fill(0);
for (let i = 0; i < s.length; i++) counts[s.charCodeAt(i) - 97]++;

// any values
const freq = new Map();
for (const x of items) freq.set(x, (freq.get(x) ?? 0) + 1);
```

**3. Множество увиденного с ранним выходом.**

```js
const seen = new Set();
for (const x of items) {
  if (seen.has(x)) return true;
  seen.add(x);
}
return false;
```

**4. Составной ключ.** Массив как ключ `Map` сравнивается по ссылке, поэтому `map.get([r, c])` всегда вернёт `undefined`. Нужен примитивный ключ: строка `` `${r},${c}` `` или число `r * cols + c`.

## Сложность

- `get`, `set`, `has`, `delete` в `Map` и `Set`: O(1) в среднем, O(n) в худшем случае при коллизиях. На интервью говорим «в среднем O(1)».
- Память: O(n) для n ключей. Массив на 26 счётчиков — O(1), алфавит фиксирован.
- `Map` перебирается в порядке вставки — это гарантирует спецификация. Пригодится в LRU Cache (W11).

## Частые ошибки

- `if (map.get(k))` вместо `map.has(k)`: значения `0`, `''` и `false` ложные. Классический баг Two Sum — потерянный индекс 0.
- `obj[k]++` без инициализации даёт `NaN`. Правильно: `map.set(k, (map.get(k) ?? 0) + 1)`.
- Обычный объект как словарь: ключи приводятся к строкам (`1` и `"1"` совпадают), а у `{}` есть унаследованные ключи вроде `constructor`. Используй `Map` или `Object.create(null)`.
- Массив или объект в роли ключа: сравнение по ссылке (см. шаблон 4).
- Запись в `Map` до проверки: элемент в паре с самим собой.
- `Set` там, где важны количества: `"aab"` и `"abb"` дают одинаковые множества.
- `map.size()` или `map.length`: `size` — свойство, а `length` у `Map` нет.
- `str.split('')` режет эмодзи на половинки. Для Unicode — `[...str]` или `for…of`.

## Опорные задачи

- [w01-01 Pair With Target Sum](../problems/w01-01-pair-with-target-sum/problem.md) — дополнение за один проход.
- [w01-02 Tile Rearrangement Check](../problems/w01-02-tile-rearrangement-check/problem.md) — равенство частот.
- [w01-03 Sticker Slogan](../problems/w01-03-sticker-slogan/problem.md) — частоты как ограниченный ресурс.

Дополнительные ступени темы, по желанию: [разогрев, лёгкие и вход в medium](../booklets/ladder-hash-map.md).

Где паттерн встретится дальше: w00-02 (`Set`), окно с `Map` на W5, Top K Frequent на W7, LRU Cache и Time Based Key-Value Store на W11, Find All Anagrams на W14.

## Теория из плана

- [Видео Фатина, 16:22 — хэш-таблицы](https://www.youtube.com/watch?v=cpuRbnWEPio&t=982s)
- [Tech Interview Handbook: Hash Table](https://www.techinterviewhandbook.org/algorithms/hash-table/)
- [The Odin Project: HashMap Data Structure](https://www.theodinproject.com/lessons/javascript-hashmap-data-structure) и [Project: HashMap](https://www.theodinproject.com/lessons/javascript-hashmap) — как устроены бакеты, хэш-функция и рост таблицы. Это материал для follow-up «как работает `Map` внутри».
- Beyond Cracking the Coding Interview: в бесплатных главах хэш-таблиц нет, бесплатны только Sliding Windows и Binary Search. Если книга будет куплена, добавлю ссылку на главу.

## Связи в карте паттернов

- **Предпосылки:** `big-o`.
- **Открывает:** `sliding-window` (W5) и `trie` (W9).
- **Используется внутри:** `prefix-sum` (подмассивы с суммой k), `heap` (частоты для top-K), `graph` (множество посещённых вершин).
