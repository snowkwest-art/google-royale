# Ступени: Big-O и проход по массиву

Дополнительные задачи к теме W0. Решать их необязательно: они не входят в 62 задачи плана, не влияют на КТ и не перерешиваются. Уровни открываются по очереди, любой можно пропустить.

- **Разогрев** (3) — когда открыт узел паттерна: пройдены предпосылки или началась его неделя, что раньше.
- **Лёгкие** (4) — после 2 решённых задач разогрева.
- **Вход в medium** (3) — после 2 решённых лёгких задач.

## Разогрев

### big-o-l0-1 · Min, Max and Sum

Ориентир: 10 мин · своя задача-разминка

`minMaxSum(nums: number[]): [number, number, number]`

A fitness tracker stores one day of heart-rate readings in `nums`. Return the array `[min, max, sum]`: the lowest reading, the highest reading and the total of all readings.

Walk through the array yourself and do not use `Math.min`, `Math.max` or `reduce`: the point of this drill is a single pass with running variables.

#### Examples

**Example 1**

```
Input:  nums = [72, 65, 90, 81]
Output: [65, 90, 308]
```

**Example 2**

```
Input:  nums = [60]
Output: [60, 60, 60]
```

#### Constraints

- `1 <= nums.length <= 2 * 10^5`
- `-10^5 <= nums[i] <= 10^5`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сколько раз нужно пройти по массиву, чтобы узнать все три числа?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Три «бегущие» переменные, которые обновляются на каждом элементе.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Начни с `min = max = nums[0]` и `sum = 0`, затем на каждом элементе обнови все три.

</details>

### big-o-l0-2 · Play It Twice

Ориентир: 10 мин · оригинал: [Concatenation of Array](https://leetcode.com/problems/concatenation-of-array/) (LeetCode, easy)

`playTwice(tracks: number[]): number[]`

A DJ's set is the playlist `tracks`. For a long party, the whole set is played twice in a row.

Return a new array of length `2 * n`: the tracks in their order, followed by the same tracks once more. Do not change the input array.

#### Examples

**Example 1**

```
Input:  tracks = [4, 8, 15]
Output: [4, 8, 15, 4, 8, 15]
```

**Example 2**

```
Input:  tracks = [7]
Output: [7, 7]
```

#### Constraints

- `0 <= tracks.length <= 10^5`
- `1 <= tracks[i] <= 10^9`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какой длины будет ответ и что лежит на позиции `i + n`?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Новый массив длины 2n, который заполняется в одном цикле.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого i запиши `tracks[i]` и в позицию `i`, и в позицию `i + n`.

</details>

### big-o-l0-3 · Wealthiest Customer

Ориентир: 10 мин · оригинал: [Richest Customer Wealth](https://leetcode.com/problems/richest-customer-wealth/) (LeetCode, easy)

`maxWealth(accounts: number[][]): number`

A bank aggregator stores `accounts[i][j]`: how much money customer `i` keeps in bank `j`. A customer's wealth is the total across all their banks.

Return the wealth of the richest customer.

#### Examples

**Example 1**

```
Input:  accounts = [[3, 5], [9, 1], [2, 2]]
Output: 10
```

**Example 2**

```
Input:  accounts = [[7]]
Output: 7
```

#### Constraints

- `1 <= accounts.length, accounts[i].length <= 1000`
- `1 <= accounts[i][j] <= 1000`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сначала посчитай богатство одного клиента. Что это за операция над строкой матрицы?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два вложенных цикла: внешний по клиентам, внутренний по банкам.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждой строки посчитай сумму и сравни её с лучшим результатом.

</details>

## Лёгкие

### big-o-l1-1 · Odometer Tick

Ориентир: 20 мин · оригинал: [Plus One](https://leetcode.com/problems/plus-one/) (LeetCode, easy)

`tickOdometer(digits: number[]): number[]`

A mechanical odometer shows a non-negative integer as an array of digits, most significant digit first. The number has no leading zeros, except for the number 0 itself.

The car drives one more unit. Return the digits of the number plus one. The number can be far longer than `Number.MAX_SAFE_INTEGER`.

#### Examples

**Example 1**

```
Input:  digits = [4, 0, 9]
Output: [4, 1, 0]
```

**Example 2**

```
Input:  digits = [9, 9]
Output: [1, 0, 0]
```

**Example 3**

```
Input:  digits = [0]
Output: [1]
```

#### Constraints

- `1 <= digits.length <= 10^5`
- `0 <= digits[i] <= 9`
- No leading zeros, except for `[0]`.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как прибавляют единицу столбиком? С какой цифры начинают и когда останавливаются?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Проход с конца массива с переносом.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Иди справа налево: цифра меньше 9 — увеличь её и сразу верни ответ; цифра 9 — она становится 0, перенос идёт дальше. Прошёл все цифры — допиши 1 в начало.

</details>

### big-o-l1-2 · Number Pyramid

Ориентир: 20 мин · оригинал: [Pascal's Triangle](https://leetcode.com/problems/pascals-triangle/) (LeetCode, easy)

`numberPyramid(rows: number): number[][]`

A number pyramid starts with a single `1` on top. Every next row is one element longer: it starts and ends with `1`, and each inner element is the sum of the two elements directly above it.

Return the first `rows` rows of the pyramid, top row first.

#### Examples

**Example 1**

```
Input:  rows = 4
Output: [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1]]
```

**Example 2**

```
Input:  rows = 2
Output: [[1], [1, 1]]
```

#### Constraints

- `1 <= rows <= 34`
- All values fit in a 32-bit signed integer.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как строка с номером k получается из строки k − 1?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Двумерный массив: строки строятся по очереди, каждая — по предыдущей.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Новая строка длины k + 1: края равны 1, а `row[j] = prev[j − 1] + prev[j]` для внутренних j.

</details>

### big-o-l1-3 · Bronze Score

Ориентир: 20 мин · оригинал: [Third Maximum Number](https://leetcode.com/problems/third-maximum-number/) (LeetCode, easy)

`bronzeScore(scores: number[]): number`

A competition awards gold, silver and bronze to the three highest distinct scores; equal scores share a place.

Return the bronze score: the third largest distinct value in `scores`. When there are fewer than three distinct values, return the largest one.

#### Examples

**Example 1**

```
Input:  scores = [40, 75, 75, 60, 90]
Output: 60
```

**Example 2**

```
Input:  scores = [8, 8, 3]
Output: 8
```

**Example 3**

```
Input:  scores = [-1, -2, -3, -4]
Output: -3
```

#### Constraints

- `1 <= scores.length <= 2 * 10^5`
- `-2^31 <= scores[i] <= 2^31 - 1`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Повторы не считаются. Как учитывать только различные значения?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Три переменные — первое, второе и третье место — или `Set` плюс сортировка как запасной путь.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого числа: равно одному из трёх — пропусти; больше первого — сдвинь всех вниз; иначе сравни со вторым, затем с третьим.

</details>

### big-o-l1-4 · Missing Seat Numbers

Ориентир: 20 мин · оригинал: [Find All Numbers Disappeared in an Array](https://leetcode.com/problems/find-all-numbers-disappeared-in-an-array/) (LeetCode, easy)

`missingSeats(tickets: number[]): number[]`

A theatre has `n` seats numbered `1` to `n`. The door scanner logged `n` tickets, `tickets[i]` being the seat printed on ticket `i`. Because of a printing error some seats appear on several tickets, so other seats appear on none.

Return every seat number from `1` to `n` that is printed on no ticket, in increasing order.

#### Examples

**Example 1**

```
Input:  tickets = [2, 2, 5, 1, 5]
Output: [3, 4]
```

**Example 2**

```
Input:  tickets = [3, 3, 3]
Output: [1, 2]
```

#### Constraints

- `n == tickets.length`
- `1 <= n <= 10^5`
- `1 <= tickets[i] <= n`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какие номера должны быть? Как быстро узнать, встречался ли номер?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Отметки в массиве длины n + 1 (или `Set`). Для O(1) памяти — пометка знаком в самом массиве.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Отметь каждый номер с билета, затем пройди номера от 1 до n и собери неотмеченные.

</details>

## Вход в medium

### big-o-l2-1 · Rotate the Carousel

Ориентир: 35 мин · оригинал: [Rotate Array](https://leetcode.com/problems/rotate-array/) (LeetCode, medium)

`rotateCarousel(items: number[], k: number): void`

A photo carousel shows `items` in order. Turning it one step to the right moves the last photo to the front.

Turn the carousel `k` steps to the right **in place**: change `items` itself and return nothing. Try to use O(1) extra memory.

#### Examples

**Example 1**

```
Input:  items = [10, 20, 30, 40, 50], k = 2
Output: items = [40, 50, 10, 20, 30]  (after the call)
```

**Example 2**

```
Input:  items = [1, 2, 3], k = 4
Output: items = [3, 1, 2]  (after the call)
```

Four steps on three photos is the same as one step.

**Example 3**

```
Input:  items = [6, 9], k = 0
Output: items = [6, 9]  (after the call)
```

#### Constraints

- `1 <= items.length <= 10^5`
- `-2^31 <= items[i] <= 2^31 - 1`
- `0 <= k <= 10^9`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Что будет после n шагов? Куда переезжает элемент с индексом i?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Сначала `k %= n`. Дальше — вспомогательный массив за O(n) памяти или три разворота за O(1).

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Разверни весь массив, затем отдельно первые k элементов и отдельно остальные.

</details>

### big-o-l2-2 · Unlimited Flips

Ориентир: 35 мин · оригинал: [Best Time to Buy and Sell Stock II](https://leetcode.com/problems/best-time-to-buy-and-sell-stock-ii/) (LeetCode, medium)

`unlimitedFlips(prices: number[]): number`

The sneaker collector from the diagnostic problem (w00-01) changes her rules. She may now buy and sell as many times as she likes, but she can hold at most one pair at a time. Selling and buying again on the same day is allowed.

`prices[i]` is the price on day `i`. Return the largest total profit.

#### Examples

**Example 1**

```
Input:  prices = [12, 9, 14, 10, 17, 11]
Output: 12
```

**Example 2**

```
Input:  prices = [30, 25, 25, 18]
Output: 0
```

**Example 3**

```
Input:  prices = [1, 3, 6]
Output: 5
```

#### Constraints

- `0 <= prices.length <= 2 * 10^5`
- `0 <= prices[i] <= 10^9`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Цена растёт три дня подряд. Есть ли разница между одной длинной сделкой и тремя короткими?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Жадный алгоритм: забираем каждый подъём цены.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Ответ — сумма всех положительных разностей соседних дней.

</details>

### big-o-l2-3 · Double-Booked Rooms

Ориентир: 35 мин · оригинал: [Find All Duplicates in an Array](https://leetcode.com/problems/find-all-duplicates-in-an-array/) (LeetCode, medium)

`doubleBooked(bookings: number[]): number[]`

A hotel has `n` rooms numbered `1` to `n`. The array `bookings` of length `n` lists the room of every booking; each room appears at most twice.

Return all rooms that were booked twice, in any order. Use O(n) time and O(1) extra memory besides the answer; you may modify `bookings`.

#### Examples

**Example 1**

```
Input:  bookings = [3, 1, 3, 4, 1]
Output: [3, 1]
```

**Example 2**

```
Input:  bookings = [5, 4, 2, 1, 3]
Output: []
```

#### Constraints

- `n == bookings.length`
- `1 <= n <= 10^5`
- `1 <= bookings[i] <= n`
- Each value appears once or twice.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Значения лежат в диапазоне 1..n — их можно использовать как индексы.

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Пометка знаком: элемент с индексом v − 1 делаем отрицательным, когда встречаем v.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого v = |x|: если элемент с индексом v − 1 уже отрицательный — v встречается второй раз, добавь в ответ; иначе сделай его отрицательным.

</details>

---

## Разборы

Открывать после попытки.

### big-o-l0-1 · Min, Max and Sum

#### Solution

##### Идея

Один проход слева направо. Держим три переменные: минимум, максимум и сумму уже просмотренной части массива. Каждый новый элемент может обновить минимум или максимум и всегда добавляется к сумме.

```js
export function minMaxSum(nums) {
  let min = nums[0];
  let max = nums[0];
  let sum = 0;
  for (const x of nums) {
    if (x < min) min = x;
    if (x > max) max = x;
    sum += x;
  }
  return [min, max, sum];
}
```

#### Why it works

После обработки первых k элементов переменные хранят минимум, максимум и сумму именно этих k элементов. Новый элемент меняет их ровно так, как требует определение, поэтому после последнего элемента ответ верен для всего массива.

#### Complexity

- Время: O(n) — один проход.
- Память: O(1).

#### Common mistakes

- Начать с `min = 0` или `max = 0`: для массива из положительных чисел минимум окажется 0, для отрицательных — максимум 0.
- `Math.max(...nums)` передаёт весь массив аргументами функции и на очень больших массивах может упасть с `RangeError`.
- Три отдельных прохода — не ошибка, но привычка «один проход» пригодится в каждой следующей теме.

### big-o-l0-2 · Play It Twice

#### Solution

##### Идея

Ответ — массив длины 2n. Первая половина повторяет вход, вторая — тоже. Элемент с индексом i попадает в две позиции: i и i + n. В рабочем коде то же самое делает `tracks.concat(tracks)` или `[...tracks, ...tracks]`, а цикл показывает, что ты понимаешь индексы.

```js
export function playTwice(tracks) {
  const n = tracks.length;
  const out = new Array(2 * n);
  for (let i = 0; i < n; i++) {
    out[i] = tracks[i];
    out[i + n] = tracks[i];
  }
  return out;
}
```

На LeetCode функция называется `getConcatenation` — переименуй перед отправкой.

#### Why it works

Позиции `[0, n)` получают первую копию, позиции `[n, 2n)` — вторую: индекс i во второй копии сдвинут ровно на n. Каждая позиция ответа заполняется один раз.

#### Complexity

- Время: O(n).
- Память: O(n) на ответ.

#### Common mistakes

- `tracks.push(...tracks)` меняет входной массив, а условие это запрещает.
- Вернуть тот же массив, а не новый: вызывающий код увидит изменения.
- Ошибиться на единицу в длине: ответ ровно 2n, не 2n − 1.

### big-o-l0-3 · Wealthiest Customer

#### Solution

##### Идея

Матрица — это массив строк. Богатство клиента — сумма его строки. Проходим по строкам, для каждой считаем сумму внутренним циклом и держим максимум.

```js
export function maxWealth(accounts) {
  let best = 0;
  for (const row of accounts) {
    let wealth = 0;
    for (const money of row) wealth += money;
    if (wealth > best) best = wealth;
  }
  return best;
}
```

На LeetCode функция называется `maximumWealth` — переименуй перед отправкой.

#### Why it works

Каждая строка суммируется полностью, и максимум сравнивается со всеми суммами, поэтому найденное значение — наибольшее богатство.

#### Complexity

- Время: O(m · n) — каждый элемент матрицы читается один раз.
- Память: O(1).

#### Common mistakes

- Перепутать строки и столбцы: суммировать `accounts[j][i]` и получить сумму по банку, а не по клиенту.
- Обнулять `wealth` вне внешнего цикла: суммы клиентов сложатся друг с другом.
- Сравнивать с лучшим результатом внутри внутреннего цикла: работает, но лишние сравнения и легко ошибиться.

### big-o-l1-1 · Odometer Tick

#### Solution

##### Идея

Сложение столбиком: единица прибавляется к последней цифре. Девятка превращается в ноль и передаёт перенос влево. Первая цифра меньше 9 поглощает перенос — дальше ничего не меняется. Если все цифры были девятками, получается 1 и n нулей.

Перевести массив в число через `Number(digits.join(''))` нельзя: после 2⁵³ числа теряют точность.

```js
export function tickOdometer(digits) {
  const out = digits.slice();
  for (let i = out.length - 1; i >= 0; i--) {
    if (out[i] < 9) {
      out[i]++;
      return out;
    }
    out[i] = 0;
  }
  out.unshift(1);
  return out;
}
```

На LeetCode функция называется `plusOne` — переименуй перед отправкой.

#### Why it works

Перенос распространяется только через девятки справа. Первая цифра меньше 9 при движении справа налево увеличивается на 1, и перенос гаснет — цифры левее не меняются. Если такой цифры нет, все девятки стали нулями, и слева появляется новая единица.

#### Complexity

- Время: O(n) в худшем случае (все девятки), часто O(1).
- Память: O(n) на копию; если вход можно менять, O(1) кроме случая «все девятки».

#### Common mistakes

- `Number(digits.join('')) + 1`: на числе длиннее 15–16 цифр ответ неверный (тест `precision-trap`).
- Забыть случай «все девятки»: `[9, 9]` должен стать `[1, 0, 0]`.
- Продолжать цикл после того, как перенос погашен, и испортить старшие цифры.

### big-o-l1-2 · Number Pyramid

#### Solution

##### Идея

Строим строки сверху вниз. Каждая новая строка создаётся заново: края — единицы, внутренние элементы — суммы двух соседних элементов предыдущей строки.

```js
export function numberPyramid(rows) {
  const out = [[1]];
  for (let r = 1; r < rows; r++) {
    const prev = out[r - 1];
    const row = new Array(r + 1).fill(1);
    for (let j = 1; j < r; j++) row[j] = prev[j - 1] + prev[j];
    out.push(row);
  }
  return out;
}
```

На LeetCode функция называется `generate` — переименуй перед отправкой.

#### Why it works

Строка r строится только из строки r − 1, которая к этому моменту уже готова. Края и внутренние элементы заполняются ровно по правилу из условия.

#### Complexity

- Время: O(rows²) — столько чисел в ответе.
- Память: O(rows²) на ответ.

#### Common mistakes

- Менять одну и ту же строку и класть её в ответ несколько раз: все строки окажутся ссылками на один массив.
- Ошибиться в границах внутреннего цикла и перезаписать крайнюю единицу.
- `new Array(rows).fill([])` — все строки ссылаются на один пустой массив (ловушка из теории W0).

### big-o-l1-3 · Bronze Score

#### Solution

##### Идея

Простой путь — `new Set(scores)`, сортировка по убыванию и третий элемент: O(n log n). Без сортировки держим три лучших различных значения и обновляем их одним проходом. Начальные значения — `-Infinity`: ни одно число из входа с ним не совпадёт.

```js
export function bronzeScore(scores) {
  let first = -Infinity;
  let second = -Infinity;
  let third = -Infinity;
  for (const x of scores) {
    if (x === first || x === second || x === third) continue;
    if (x > first) {
      [first, second, third] = [x, first, second];
    } else if (x > second) {
      [second, third] = [x, second];
    } else if (x > third) {
      third = x;
    }
  }
  return third === -Infinity ? first : third;
}
```

На LeetCode функция называется `thirdMax` — переименуй перед отправкой.

#### Why it works

Инвариант: `first > second > third` — три наибольших различных значения среди просмотренных (недостающие места равны `-Infinity`). Новое значение либо уже занимает место, либо встаёт на своё и сдвигает остальных вниз.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Начальное значение `-2147483648` вместо `-Infinity`: если это число есть во входе, его не отличить от «места нет» (тест `min-int-is-third`).
- `Number.MIN_VALUE` — это не самое маленькое число, а наименьшее положительное, около 5·10⁻³²⁴.
- Не пропускать повторы: `[5, 5, 4]` даст бронзу 4 вместо золота 5.
- `sort()` без компаратора сравнивает строки: `[10, 9, 1].sort()` даёт `[1, 10, 9]`.

### big-o-l1-4 · Missing Seat Numbers

#### Solution

##### Идея

Заводим массив отметок длины n + 1: `seen[seat] = true` для каждого билета. Потом проходим места 1..n и собираем те, что не отмечены. Индекс совпадает с номером места — поэтому длина n + 1, а нулевой элемент не используется.

Follow-up на интервью — без дополнительной памяти: номера лежат в 1..n, значит, их можно использовать как индексы в самом массиве. Для каждого номера v делаем отрицательным элемент с индексом v − 1; в конце положительные элементы показывают пропущенные места.

```js
export function missingSeats(tickets) {
  const n = tickets.length;
  const seen = new Array(n + 1).fill(false);
  for (const seat of tickets) seen[seat] = true;
  const missing = [];
  for (let seat = 1; seat <= n; seat++) {
    if (!seen[seat]) missing.push(seat);
  }
  return missing;
}
```

На LeetCode функция называется `findDisappearedNumbers` — переименуй перед отправкой.

#### Why it works

После первого прохода `seen[seat]` истинно ровно для тех мест, что есть хотя бы на одном билете. Второй проход перебирает все места по возрастанию, поэтому ответ полный и упорядоченный.

#### Complexity

- Время: O(n).
- Память: O(n) на отметки; вариант с пометкой знаком — O(1).

#### Common mistakes

- Массив отметок длины n: место n не помещается.
- `tickets.includes(seat)` для каждого места — O(n²).
- Сортировка тоже решает задачу, но за O(n log n) и с аккуратной обработкой повторов.

### big-o-l2-1 · Rotate the Carousel

#### Solution

##### Идея

Полный перебор — k раз сдвигать массив на один шаг: O(n · k). После `k %= n` это всё ещё O(n²).

Со вспомогательным массивом: элемент с индексом i переезжает в позицию `(i + k) % n` — O(n) времени и O(n) памяти.

Без памяти — три разворота. Разворот всего массива переносит последние k элементов в начало, но в обратном порядке. Разворот каждой из двух частей возвращает порядок внутри частей.

```js
export function rotateCarousel(items, k) {
  const n = items.length;
  k %= n;
  reverse(items, 0, n - 1);
  reverse(items, 0, k - 1);
  reverse(items, k, n - 1);
}

function reverse(arr, left, right) {
  while (left < right) {
    [arr[left], arr[right]] = [arr[right], arr[left]];
    left++;
    right--;
  }
}
```

На LeetCode функция называется `rotate` — переименуй перед отправкой.

#### Why it works

Пусть массив — это A + B, где B — последние k элементов. Разворот целиком даёт rev(B) + rev(A). Разворот первых k элементов превращает rev(B) в B, а разворот остатка — rev(A) в A. Получаем B + A — ровно поворот на k вправо.

#### Complexity

- Время: O(n) — каждый элемент меняется местами не больше двух раз.
- Память: O(1).

#### Common mistakes

- Забыть `k %= n`: при k больше n индексы выходят за границы.
- Вернуть новый массив вместо изменения входного: на LeetCode и в тестах проверяется сам `items`.
- `items = [...]` внутри функции не меняет массив вызывающего кода — переназначается только локальная переменная.
- `items.unshift(items.pop())` k раз: каждый `unshift` сдвигает массив, итого O(n · k).

### big-o-l2-2 · Unlimited Flips

#### Solution

##### Идея

Полный перебор — рекурсия «купить / продать / пропустить» в каждый день — экспоненциален. Динамика с двумя состояниями («держу пару» и «не держу») даёт O(n).

Ещё проще жадно: прибыль сделки от дня a до дня b равна сумме дневных изменений цены между ними. Отрицательные изменения можно не брать, а все положительные взять можно: купить перед каждым днём роста и продать после него. Сравни с w00-01: на тех же ценах `[12, 9, 14, 10, 17, 11]` одна сделка давала 8, а здесь выходит 12.

```js
export function unlimitedFlips(prices) {
  let profit = 0;
  for (let i = 1; i < prices.length; i++) {
    if (prices[i] > prices[i - 1]) profit += prices[i] - prices[i - 1];
  }
  return profit;
}
```

На LeetCode функция называется `maxProfit` — переименуй перед отправкой.

#### Why it works

Любой набор непересекающихся сделок даёт прибыль не больше суммы положительных дневных изменений, потому что каждая сделка — это сумма дневных изменений внутри неё. Эту сумму можно получить, торгуя каждый день роста, — значит, она и есть максимум.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Искать «впадины» и «пики» с ручным движением индексов: работает, но в таком коде легко ошибиться.
- Взять решение w00-01 с одной сделкой: здесь сделок может быть много.
- Начать цикл с i = 0 и читать `prices[-1]`: в JS это `undefined`, ошибки не будет, но логика неверна.

### big-o-l2-3 · Double-Booked Rooms

#### Solution

##### Идея

С `Set` задача простая: встретили номер второй раз — в ответ. Но это O(n) памяти. Без памяти выручает диапазон значений: номер v однозначно указывает на ячейку v − 1, а знак этой ячейки может хранить один бит — «номер v уже встречался». Само значение ячейки при этом не теряется: читаем его через `Math.abs`.

```js
export function doubleBooked(bookings) {
  const twice = [];
  for (let i = 0; i < bookings.length; i++) {
    const room = Math.abs(bookings[i]);
    if (bookings[room - 1] < 0) twice.push(room);
    else bookings[room - 1] = -bookings[room - 1];
  }
  return twice;
}
```

На LeetCode функция называется `findDuplicates` — переименуй перед отправкой.

#### Why it works

Каждый номер v при первой встрече переворачивает знак ячейки v − 1, при второй — находит её отрицательной. Номер встречается не больше двух раз, поэтому в ответ он попадает ровно один раз. `Math.abs` нужен, потому что текущая ячейка могла уже стать отрицательной из-за другого номера.

#### Complexity

- Время: O(n).
- Память: O(1) дополнительно.

#### Common mistakes

- Забыть `Math.abs`: отрицательное значение даёт отрицательный индекс.
- Не сказать интервьюеру, что вход портится. Если нужно, в конце верните знаки обратно вторым проходом.
- Использовать `Set` и называть решение O(1) по памяти.
