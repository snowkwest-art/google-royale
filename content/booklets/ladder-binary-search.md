# Ступени: Бинарный поиск

Дополнительные задачи к теме W4. Решать их необязательно: они не входят в 62 задачи плана, не влияют на КТ и не перерешиваются. Уровни открываются по очереди, любой можно пропустить.

- **Разогрев** (3) — когда открыт узел паттерна: пройдены предпосылки или началась его неделя, что раньше.
- **Лёгкие** (4) — после 2 решённых задач разогрева.
- **Вход в medium** (3) — после 2 решённых лёгких задач.

Конспект темы: [Бинарный поиск](../theory/binary-search.md)

## Разогрев

### binary-search-l0-1 · First Not Smaller

Ориентир: 10 мин · своя задача-разминка

`lowerBound(sorted: number[], target: number): number`

`sorted` is an array in non-decreasing order, possibly with repeats. Return the smallest index `i` such that `sorted[i] >= target`. If every element is smaller than `target`, return `sorted.length`.

Use binary search; a linear scan does not count. This function is the template for the whole topic.

#### Examples

**Example 1**

```
Input:  sorted = [1, 3, 3, 5], target = 3
Output: 1
```

**Example 2**

```
Input:  sorted = [1, 3, 3, 5], target = 4
Output: 3
```

#### Constraints

- `0 <= sorted.length <= 10^5`
- `-10^9 <= sorted[i], target <= 10^9`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Условие `sorted[i] >= target` ложно на префиксе массива и истинно на суффиксе. Что именно ищем на этой границе?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Полуинтервал `[lo, hi)` с `hi = sorted.length`: ответ всегда лежит внутри него.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока `lo < hi`: `mid = lo + ((hi - lo) >> 1)`; если `sorted[mid] < target`, ответ правее — `lo = mid + 1`, иначе `hi = mid`. Верни `lo`.

</details>

### binary-search-l0-2 · Where Would It Go

Ориентир: 10 мин · оригинал: [Search Insert Position](https://leetcode.com/problems/search-insert-position/) (LeetCode, easy)

`insertPosition(prices: number[], price: number): number`

A shop keeps its distinct price tags sorted in ascending order. Return the index of `price` if it is already in `prices`; otherwise return the index where it would be inserted to keep the array sorted. Aim for O(log n).

#### Examples

**Example 1**

```
Input:  prices = [10, 20, 30], price = 25
Output: 2
```

**Example 2**

```
Input:  prices = [10, 20, 30], price = 10
Output: 0
```

#### Constraints

- `1 <= prices.length <= 10^4`
- `-10^4 <= prices[i], price <= 10^4`
- `prices` has distinct values sorted in ascending order.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Индекс существующей цены и место вставки — одна и та же граница. Какая?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Это `lowerBound` из предыдущей ступени.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Найди первый индекс с `prices[i] >= price` шаблоном `[lo, hi)`, `hi = prices.length`.

</details>

### binary-search-l0-3 · Guess the Price

Ориентир: 10 мин · оригинал: [Guess Number Higher or Lower](https://leetcode.com/problems/guess-number-higher-or-lower/) (LeetCode, easy)

`guessPrice(n: number, guess: (x: number) => -1 | 0 | 1): number`

A game show host picked a secret price `pick` from `1` to `n`. You can call `guess(x)`, which answers:

- `-1` if the secret price is lower than `x`;
- `1` if it is higher than `x`;
- `0` if `x` is the secret price.

Return the secret price. Each call costs time on air, so use at most about `log2(n) + 1` calls. In examples, `pick` is shown only to describe the hidden answer; your function receives `n` and `guess`.

#### Examples

**Example 1**

```
Input:  n = 100, pick = 37
Output: 37
```

**Example 2**

```
Input:  n = 2147483647, pick = 2147483647
Output: 2147483647
```

#### Constraints

- `1 <= pick <= n <= 2^31 - 1`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какой ответ хоста позволяет выбросить половину оставшихся цен?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Бинарный поиск по отрезку `[1, n]` с ответом-сравнением вместо массива.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока `lo <= hi`: `mid` — середина, `r = guess(mid)`; 0 — ответ, −1 — `hi = mid - 1`, 1 — `lo = mid + 1`. Середину считай без переполнения `>>`.

</details>

## Лёгкие

### binary-search-l1-1 · Integer Square Root

Ориентир: 20 мин · оригинал: [Sqrt(x)](https://leetcode.com/problems/sqrtx/) (LeetCode, easy)

`intSqrt(x: number): number`

Return the square root of a non-negative integer `x`, rounded down. `Math.sqrt`, `**` and `Math.pow` are not allowed.

#### Examples

**Example 1**

```
Input:  x = 15
Output: 3
```

**Example 2**

```
Input:  x = 16
Output: 4
```

#### Constraints

- `0 <= x <= 2^31 - 1`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если `r * r <= x`, то это верно и для всех меньших r. Какую границу ищем?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Бинарный поиск по ответу: последнее r с `r * r <= x`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Ищи на `[0, x]`; если `mid * mid <= x`, запомни `mid` и иди вправо, иначе влево. Для x < 2 ответ — сам x.

</details>

### binary-search-l1-2 · Next Gate Letter

Ориентир: 20 мин · оригинал: [Find Smallest Letter Greater Than Target](https://leetcode.com/problems/find-smallest-letter-greater-than-target/) (LeetCode, easy)

`nextLetter(gates: string[], current: string): string`

An airport marks its gates with letters; `gates` is sorted in non-decreasing order and contains at least two different letters. You are at gate `current`. Return the smallest gate letter strictly greater than `current`. If there is none, the letters wrap around: return `gates[0]`.

#### Examples

**Example 1**

```
Input:  gates = ["b", "d", "d", "k"], current = "d"
Output: "k"
```

**Example 2**

```
Input:  gates = ["b", "d", "k"], current = "m"
Output: "b"
```

#### Constraints

- `2 <= gates.length <= 10^4`
- `gates` and `current` are lowercase English letters.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Строго больше — это граница «≤ current | > current». Чем она отличается от lower bound?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Upper bound: первый индекс с `gates[i] > current`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Шаблон `[lo, hi)` с условием `gates[mid] <= current → lo = mid + 1`. Если ответ равен длине массива, верни `gates[0]`.

</details>

### binary-search-l1-3 · Square Tiles

Ориентир: 20 мин · оригинал: [Valid Perfect Square](https://leetcode.com/problems/valid-perfect-square/) (LeetCode, easy)

`isSquareNumber(tiles: number): boolean`

You have `tiles` identical square tiles. Return `true` if they can be laid out as one complete square (`k × k` for some integer `k`). `Math.sqrt`, `**` and `Math.pow` are not allowed.

#### Examples

**Example 1**

```
Input:  tiles = 49
Output: true
```

**Example 2**

```
Input:  tiles = 50
Output: false
```

#### Constraints

- `1 <= tiles <= 2^31 - 1`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как свести задачу к поиску k с `k * k === tiles`?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Бинарный поиск по k на `[1, tiles]`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Классический поиск: `mid * mid` равно — true, меньше — вправо, больше — влево. Отрезок опустел — false.

</details>

### binary-search-l1-4 · Staircase of Blocks

Ориентир: 20 мин · оригинал: [Arranging Coins](https://leetcode.com/problems/arranging-coins/) (LeetCode, easy)

`completeRows(blocks: number): number`

A child builds a staircase from `blocks` toy blocks: row 1 has 1 block, row 2 has 2 blocks, and so on, each row one block longer than the previous. The last row may stay incomplete. Return the number of complete rows.

#### Examples

**Example 1**

```
Input:  blocks = 10
Output: 4
```

**Example 2**

```
Input:  blocks = 6
Output: 3
```

#### Constraints

- `1 <= blocks <= 2^31 - 1`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сколько блоков нужно на k полных рядов?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Бинарный поиск по ответу: последнее k с `k(k + 1) / 2 <= blocks`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Ищи на `[0, blocks]`, условие `mid * (mid + 1) / 2 <= blocks` — иди вправо и запоминай `mid`.

</details>

## Вход в medium

### binary-search-l2-1 · Rotated Minimum

Ориентир: 35 мин · оригинал: [Find Minimum in Rotated Sorted Array](https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/) (LeetCode, medium)

`rotatedMin(readings: number[]): number`

A sorted array of distinct values was rotated: some prefix was moved to the end (possibly none). Return the minimum value in O(log n).

#### Examples

**Example 1**

```
Input:  readings = [12, 15, 2, 5, 9]
Output: 2
```

**Example 2**

```
Input:  readings = [7, 11, 20]
Output: 7
```

#### Constraints

- `1 <= readings.length <= 5000`
- `-5000 <= readings[i] <= 5000`
- All values are distinct.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

С каким элементом сравнить `readings[mid]`, чтобы понять, в какой части массива стоит минимум?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Сравнение с последним элементом отрезка `readings[hi]`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока `lo < hi`: если `readings[mid] > readings[hi]`, минимум правее (`lo = mid + 1`), иначе `mid` может быть минимумом (`hi = mid`). Ответ — `readings[lo]`.

</details>

### binary-search-l2-2 · Reading Speed

Ориентир: 35 мин · оригинал: [Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/) (LeetCode, medium)

`minReadingSpeed(chapters: number[], hours: number): number`

Before an exam you must read every chapter; `chapters[i]` is the number of pages in chapter `i`. You choose a speed of `k` pages per hour. In each hour you read from one chapter only: if fewer than `k` pages remain in it, you finish it and rest for the rest of the hour.

Return the minimum integer speed `k` that lets you finish all chapters within `hours` hours.

#### Examples

**Example 1**

```
Input:  chapters = [10, 4, 7], hours = 5
Output: 5
```

**Example 2**

```
Input:  chapters = [9], hours = 3
Output: 3
```

#### Constraints

- `1 <= chapters.length <= 10^4`
- `chapters.length <= hours <= 10^9`
- `1 <= chapters[i] <= 10^9`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если скорость k успевает, успевает ли k + 1? Какой отсюда следует поиск?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Бинарный поиск по ответу на `[1, max(chapters)]` с проверкой «успеваю ли».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Часы на скорости k — сумма `Math.ceil(pages / k)`. Ищи первое k, для которого сумма `<= hours` (шаблон lower bound).

</details>

### binary-search-l2-3 · Seat Map Lookup

Ориентир: 35 мин · оригинал: [Search a 2D Matrix](https://leetcode.com/problems/search-a-2d-matrix/) (LeetCode, medium)

`inSeatMap(seats: number[][], ticket: number): boolean`

A concert hall stores the seat numbers still available as a grid `seats`: each row is sorted in ascending order, and the first number of every row is greater than the last number of the previous row. Return `true` if `ticket` is among them. Aim for O(log(m · n)).

#### Examples

**Example 1**

```
Input:  seats = [[2, 4, 8], [10, 12, 15], [21, 22, 30]], ticket = 12
Output: true
```

**Example 2**

```
Input:  seats = [[2, 4, 8], [10, 12, 15], [21, 22, 30]], ticket = 9
Output: false
```

#### Constraints

- `1 <= m, n <= 100`
- `-10^4 <= seats[i][j], ticket <= 10^4`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если выписать строки одну за другой, каким получится массив?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Один бинарный поиск по «виртуальному» плоскому массиву длины `m · n`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Индекс `i` плоского массива — это ячейка `seats[Math.floor(i / n)][i % n]`. Обычный поиск по `[0, m·n − 1]`.

</details>

---

## Разборы

Открывать после попытки.

### binary-search-l0-1 · First Not Smaller

#### Solution

##### Идея

Ищем не «элемент», а **границу**: первый индекс, где условие `sorted[i] >= target` становится истинным. Шаблон с полуинтервалом `[lo, hi)`:

- `hi = sorted.length` — ответ «за концом» тоже допустим;
- если `sorted[mid] < target`, `mid` и всё левее — не ответ: `lo = mid + 1`;
- иначе `mid` может быть ответом: `hi = mid` (не `mid - 1`!).

Цикл заканчивается при `lo === hi` — это и есть граница. Тот же шаблон решает insert position, first bad version, поиск по ответу и большую часть задач темы.

```js
export function lowerBound(sorted, target) {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (sorted[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
```

#### Why it works

Инвариант: все индексы левее `lo` дают `false`, все индексы от `hi` и правее дают `true` (или это конец массива). Интервал строго уменьшается, а при `lo === hi` левее только `false`, начиная с `lo` — только `true`.

#### Complexity

- Время: O(log n).
- Память: O(1).

#### Common mistakes

- `hi = sorted.length - 1`: ответ «после всех элементов» становится недостижим.
- `hi = mid - 1` в шаблоне с `[lo, hi)`: можно перепрыгнуть ответ.
- Возвращать индекс первого найденного равного элемента: при повторах это не обязательно первый.

### binary-search-l0-2 · Where Would It Go

#### Solution

##### Идея

Если цена есть, её индекс — первый, где `prices[i] >= price`. Если нет, вставлять её нужно ровно перед первым большим элементом — та же граница. Значит, ответ — lower bound, без отдельной ветки «нашли/не нашли».

```js
export function insertPosition(prices, price) {
  let lo = 0;
  let hi = prices.length;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (prices[mid] < price) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
```

На LeetCode функция называется `searchInsert` — переименуй перед отправкой.

#### Why it works

Слева от ответа все цены меньше `price`, начиная с ответа — не меньше. Именно туда встаёт новая цена, и именно там стоит существующая.

#### Complexity

- Время: O(log n).
- Память: O(1).

#### Common mistakes

- Классический поиск с возвратом −1, а потом отдельный поиск места вставки.
- Не учесть вставку в самый конец (`price` больше всех).

### binary-search-l0-3 · Guess the Price

#### Solution

##### Идея

Массива нет, но есть упорядоченный отрезок `[1, n]` и сравнение через `guess`. Каждый ответ отрезает половину — это бинарный поиск.

Ловушка JS: `(lo + hi) >> 1` переводит сумму в 32-битное целое со знаком. При `n = 2^31 − 1` сумма больше `2^31 − 1`, и середина становится отрицательной. Безопасно: `lo + Math.floor((hi - lo) / 2)` (`hi - lo` не превышает `2^31 − 1`, поэтому и `lo + ((hi - lo) >> 1)` тоже работает).

```js
export function guessPrice(n, guess) {
  let lo = 1;
  let hi = n;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const answer = guess(mid);
    if (answer === 0) return mid;
    if (answer < 0) hi = mid - 1;
    else lo = mid + 1;
  }
  return -1; // unreachable when pick is in [1, n]
}
```

На LeetCode функция называется `guessNumber` — переименуй перед отправкой.

#### Why it works

Инвариант: секретная цена всегда в `[lo, hi]`. Ответ −1 исключает `mid` и всё правее, ответ 1 — `mid` и всё левее. Отрезок сокращается вдвое, поэтому вызовов не больше ⌊log₂ n⌋ + 1.

#### Complexity

- Время: O(log n) вызовов `guess`.
- Память: O(1).

#### Common mistakes

- `(lo + hi) >> 1` при больших n: отрицательная середина и бесконечный цикл.
- Перепутать смысл −1 и 1: −1 значит «загаданное меньше твоего x».
- Линейный перебор: 2·10⁹ вызовов.

### binary-search-l1-1 · Integer Square Root

#### Solution

##### Идея

Условие `r * r <= x` истинно для маленьких r и ложно для больших — монотонно. Ответ — последнее r, где оно истинно. Это бинарный поиск **по ответу**: массива нет, перебираем значения.

Про переполнение: в Java/C++ `mid * mid` переполнится, в JS — нет, но выше 2⁵³ теряется точность. Здесь `mid ≤ 2^31`, произведение до ~4.6·10¹⁸ неточное, но всё равно намного больше x, так что сравнение верное. Привычка для интервью: `mid <= x / mid`.

```js
export function intSqrt(x) {
  let lo = 0;
  let hi = x;
  let best = 0;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (mid * mid <= x) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}
```

На LeetCode функция называется `mySqrt` — переименуй перед отправкой.

#### Why it works

Инвариант: `best` — наибольшее проверенное r с `r² <= x`, а все непроверенные кандидаты лежат в `[lo, hi]`. Когда отрезок пуст, лучше `best` ничего нет.

#### Complexity

- Время: O(log x).
- Память: O(1).

#### Common mistakes

- Перебор r от 0 вверх: до 46 341 шагов — работает, но это не то, что спрашивают.
- Вернуть `lo` вместо последнего подходящего: после цикла `lo` на единицу больше ответа.

### binary-search-l1-2 · Next Gate Letter

#### Solution

##### Идея

Lower bound ищет первый элемент `>= target`, upper bound — первый `> target`. Отличие в одном знаке сравнения. Если такого элемента нет (граница за концом), ответ «по кругу» — первая буква. Строки в JS сравниваются посимвольно, для одиночных букв `<=` работает как сравнение алфавита.

```js
export function nextLetter(gates, current) {
  let lo = 0;
  let hi = gates.length;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (gates[mid] <= current) lo = mid + 1;
    else hi = mid;
  }
  return lo === gates.length ? gates[0] : gates[lo];
}
```

На LeetCode функция называется `nextGreatestLetter` — переименуй перед отправкой.

#### Why it works

Инвариант: левее `lo` все буквы `<= current`, от `hi` — все `> current`. После цикла `lo` — первая буква больше текущей или конец массива.

#### Complexity

- Время: O(log n).
- Память: O(1).

#### Common mistakes

- Условие `<` вместо `<=`: при повторах вернётся та же буква, а нужна строго большая.
- Забыть заворот по кругу.

### binary-search-l1-3 · Square Tiles

#### Solution

##### Идея

`k * k` растёт вместе с k, поэтому ищем k бинарным поиском, как элемент в отсортированном массиве квадратов, только сам массив не строим. Достаточно искать до `min(tiles, 46341)`, но и `[1, tiles]` — всего ~31 шаг.

```js
export function isSquareNumber(tiles) {
  let lo = 1;
  let hi = tiles;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const square = mid * mid;
    if (square === tiles) return true;
    if (square < tiles) lo = mid + 1;
    else hi = mid - 1;
  }
  return false;
}
```

На LeetCode функция называется `isPerfectSquare` — переименуй перед отправкой.

#### Why it works

Если подходящее k существует, оно всегда внутри `[lo, hi]`: отбрасываются только значения, чей квадрат точно меньше или точно больше. Пустой отрезок значит, что k нет.

#### Complexity

- Время: O(log n).
- Память: O(1).

#### Common mistakes

- Сравнивать вещественные числа: `Math.sqrt` запрещён, а `Number.isInteger(x ** 0.5)` — тоже обход условия.
- Перебор k до n — O(√n), на интервью ждут O(log n).

### binary-search-l1-4 · Staircase of Blocks

#### Solution

##### Идея

На k полных рядов уходит `1 + 2 + … + k = k(k + 1) / 2` блоков — значение растёт с k. Ответ — последнее k, где оно не больше `blocks`: бинарный поиск по ответу, как в «Integer Square Root».

Перебор рядов по одному даёт O(√n) — около 65 тысяч шагов на максимуме; это работает, но интервьюер спросит про O(log n). Есть и формула через квадратный корень, но бинарный поиск надёжнее объяснить.

```js
export function completeRows(blocks) {
  let lo = 0;
  let hi = blocks;
  let best = 0;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if ((mid * (mid + 1)) / 2 <= blocks) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}
```

На LeetCode функция называется `arrangeCoins` — переименуй перед отправкой.

#### Why it works

Условие монотонно: если хватает на k рядов, хватает и на меньшее число. Поиск сохраняет инвариант «`best` — лучший проверенный ответ, остальные кандидаты в `[lo, hi]`».

#### Complexity

- Время: O(log n).
- Память: O(1).

#### Common mistakes

- Вернуть `lo` после цикла: он на единицу больше ответа.
- Посчитать неполный ряд как полный.

### binary-search-l2-1 · Rotated Minimum

#### Solution

##### Идея

Повёрнутый массив — две возрастающие части, вторая целиком меньше первой. Минимум — начало второй части. Элемент `x` во второй части, если `x <= readings[hi]`: это условие ложно на первой части и истинно на второй — снова граница, как в lower bound.

Почему сравниваем с правым концом, а не с левым: без поворота `readings[mid] > readings[lo]`, и левое сравнение не отличает «повёрнут» от «не повёрнут». Правое работает в обоих случаях.

```js
export function rotatedMin(readings) {
  let lo = 0;
  let hi = readings.length - 1;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (readings[mid] > readings[hi]) lo = mid + 1;
    else hi = mid;
  }
  return readings[lo];
}
```

На LeetCode функция называется `findMin` — переименуй перед отправкой.

#### Why it works

Инвариант: минимум всегда в `[lo, hi]`. Если `readings[mid] > readings[hi]`, между ними есть «обрыв», и минимум правее `mid`. Иначе от `mid` до `hi` всё возрастает, и минимум — `mid` или левее.

#### Complexity

- Время: O(log n).
- Память: O(1).

#### Common mistakes

- Сравнивать с `readings[0]`: ломается на неповёрнутом массиве.
- `hi = mid - 1` при `readings[mid] <= readings[hi]`: можно выбросить сам минимум.
- `Math.min(...readings)` — O(n).

### binary-search-l2-2 · Reading Speed

#### Solution

##### Идея

Ответ — число, и проверка «успеваю на скорости k» монотонна: чем быстрее, тем меньше часов. Значит, ищем **первое** k, где проверка истинна — lower bound по значениям, а не по индексам.

- Нижняя граница: 1 страница в час.
- Верхняя: `max(chapters)` — на этой скорости каждая глава занимает час, а часов не меньше, чем глав.
- Проверка: `sum(Math.ceil(p / k)) <= hours`, O(n).

Этот шаблон («поиск по ответу + функция проверки») — самая частая форма бинарного поиска на интервью.

```js
export function minReadingSpeed(chapters, hours) {
  let lo = 1;
  let hi = Math.max(...chapters);
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (hoursNeeded(chapters, mid) <= hours) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

function hoursNeeded(chapters, speed) {
  let total = 0;
  for (const pages of chapters) total += Math.ceil(pages / speed);
  return total;
}
```

На LeetCode функция называется `minEatingSpeed` — переименуй перед отправкой.

#### Why it works

Инвариант: скорости ниже `lo` не успевают, скорость `hi` успевает. Монотонность гарантирует, что граница одна, и при `lo === hi` это минимальная успевающая скорость.

#### Complexity

- Время: O(n · log(max)), около 30 проверок по n глав.
- Память: O(1).

#### Common mistakes

- Перебор скорости от 1: до 10⁹ проверок.
- `Math.floor` вместо `Math.ceil` при подсчёте часов.
- `Math.max(...chapters)` на очень больших массивах может упереться в лимит аргументов; при 10⁴ элементов — безопасно, но для 10⁵+ лучше цикл.

### binary-search-l2-3 · Seat Map Lookup

#### Solution

##### Идея

Условия гарантируют, что строки, выписанные подряд, дают один отсортированный массив. Не копируем его (O(m·n) памяти и времени), а переводим индекс на лету: строка `Math.floor(i / n)`, столбец `i % n`.

Альтернатива — два поиска: сначала строка (последняя, чьё начало `<= ticket`), потом внутри неё. Тоже O(log m + log n) = O(log(m·n)).

```js
export function inSeatMap(seats, ticket) {
  const m = seats.length;
  const n = seats[0].length;
  let lo = 0;
  let hi = m * n - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const value = seats[Math.floor(mid / n)][mid % n];
    if (value === ticket) return true;
    if (value < ticket) lo = mid + 1;
    else hi = mid - 1;
  }
  return false;
}
```

На LeetCode функция называется `searchMatrix` — переименуй перед отправкой.

#### Why it works

Отображение `i → (⌊i/n⌋, i mod n)` сохраняет порядок: оно перечисляет ячейки строка за строкой, а по условию это возрастающая последовательность. Поэтому обычный бинарный поиск по индексам корректен.

#### Complexity

- Время: O(log(m · n)).
- Память: O(1).

#### Common mistakes

- Делить индекс на `m` вместо `n` (число столбцов).
- `seats.flat()` — O(m·n), теряется смысл поиска.
- Поиск только в первом столбце без второго шага.
