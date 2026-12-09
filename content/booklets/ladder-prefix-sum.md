# Ступени: Префиксные суммы

Дополнительные задачи к теме W2. Решать их необязательно: они не входят в 62 задачи плана, не влияют на КТ и не перерешиваются. Уровни открываются по очереди, любой можно пропустить.

- **Разогрев** (3) — когда открыт узел паттерна: пройдены предпосылки или началась его неделя, что раньше.
- **Лёгкие** (4) — после 2 решённых задач разогрева.
- **Вход в medium** (3) — после 2 решённых лёгких задач.

Конспект темы: [Префиксные суммы](../theory/prefix-sum.md)

## Разогрев

### prefix-sum-l0-1 · Prefix Array

Ориентир: 10 мин · своя задача-разминка

`buildPrefix(nums: number[]): number[]`

Build the prefix-sum array of `nums`: an array `prefix` of length `n + 1` where `prefix[0] = 0` and `prefix[i]` is the sum of the first `i` elements of `nums`.

This drill is the template behind every prefix-sum problem: with it, the sum of any range `nums[l..r]` is `prefix[r + 1] − prefix[l]`.

#### Examples

**Example 1**

```
Input:  nums = [3, 1, 4]
Output: [0, 3, 4, 8]
```

**Example 2**

```
Input:  nums = []
Output: [0]
```

#### Constraints

- `0 <= nums.length <= 10^5`
- `-10^4 <= nums[i] <= 10^4`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как получить сумму первых i + 1 элементов, если уже известна сумма первых i?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Массив длины n + 1 с нулём в начале.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

`prefix[i + 1] = prefix[i] + nums[i]` для i от 0 до n − 1.

</details>

### prefix-sum-l0-2 · Running Balance

Ориентир: 10 мин · оригинал: [Running Sum of 1d Array](https://leetcode.com/problems/running-sum-of-1d-array/) (LeetCode, easy)

`runningBalance(changes: number[]): number[]`

A bank account starts at `0`. `changes[i]` is the i-th transaction: a deposit if positive, a withdrawal if negative. Return the balance after each transaction.

#### Examples

**Example 1**

```
Input:  changes = [50, -20, 5]
Output: [50, 30, 35]
```

**Example 2**

```
Input:  changes = [7]
Output: [7]
```

#### Constraints

- `1 <= changes.length <= 10^5`
- `-10^6 <= changes[i] <= 10^6`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Баланс после транзакции i — это баланс после транзакции i − 1 плюс что?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Одна бегущая переменная-сумма.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Иди по массиву, прибавляй транзакцию к балансу и записывай баланс в ответ.

</details>

### prefix-sum-l0-3 · Highest Point of the Hike

Ориентир: 10 мин · оригинал: [Find the Highest Altitude](https://leetcode.com/problems/find-the-highest-altitude/) (LeetCode, easy)

`highestPoint(gains: number[]): number`

A hiker starts at altitude `0`. `gains[i]` is the change of altitude on the i-th segment of the trail. Return the highest altitude reached during the hike, including the starting point.

#### Examples

**Example 1**

```
Input:  gains = [3, -1, 4, -10]
Output: 6
```

**Example 2**

```
Input:  gains = [-2, -3]
Output: 0
```

#### Constraints

- `1 <= gains.length <= 10^5`
- `-100 <= gains[i] <= 100`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какая высота после каждого отрезка?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Бегущая сумма и бегущий максимум.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Начни с `altitude = 0` и `best = 0`; на каждом отрезке прибавь изменение и обнови максимум.

</details>

## Лёгкие

### prefix-sum-l1-1 · Balance Point

Ориентир: 20 мин · оригинал: [Find Pivot Index](https://leetcode.com/problems/find-pivot-index/) (LeetCode, easy)

`balancePoint(weights: number[]): number`

Weights hang on a bar at positions `0..n−1`. A position is a balance point if the total weight strictly to its left equals the total weight strictly to its right (an empty side weighs `0`).

Return the leftmost balance point, or `-1` if there is none. Weights can be negative.

#### Examples

**Example 1**

```
Input:  weights = [3, 5, 1, 2]
Output: 1
```

**Example 2**

```
Input:  weights = [1, 2, 4]
Output: -1
```

#### Constraints

- `1 <= weights.length <= 10^4`
- `-1000 <= weights[i] <= 1000`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если известна общая сумма и сумма слева от позиции, как найти сумму справа?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Общая сумма плюс бегущая сумма слева.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждой позиции i: справа = total − left − weights[i]; если left равно правой сумме — ответ i; иначе прибавь weights[i] к left.

</details>

### prefix-sum-l1-2 · Minimum Starting Fuel

Ориентир: 20 мин · оригинал: [Minimum Value to Get Positive Step by Step Sum](https://leetcode.com/problems/minimum-value-to-get-positive-step-by-step-sum/) (LeetCode, easy)

`minStartFuel(changes: number[]): number`

A drone starts with a positive integer amount of fuel `start`. Along its route the fuel changes by `changes[i]` at each checkpoint. The fuel must stay at least `1` after every checkpoint.

Return the minimum positive `start` that keeps the drone flying through the whole route.

#### Examples

**Example 1**

```
Input:  changes = [-2, 5, -6]
Output: 4
```

**Example 2**

```
Input:  changes = [4, -1]
Output: 1
```

#### Constraints

- `1 <= changes.length <= 10^5`
- `-100 <= changes[i] <= 100`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Запас после checkpoint i равен start плюс префиксная сумма. Какая из префиксных сумм опаснее всего?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Минимальная префиксная сумма.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Найди минимум префиксных сумм `low`; ответ `max(1, 1 − low)`.

</details>

### prefix-sum-l1-3 · Odd-Length Window Sums

Ориентир: 20 мин · оригинал: [Sum of All Odd Length Subarrays](https://leetcode.com/problems/sum-of-all-odd-length-subarrays/) (LeetCode, easy)

`oddWindowsTotal(arr: number[]): number`

Add up the sums of all contiguous subarrays of `arr` that have an odd length (1, 3, 5, …) and return the total.

#### Examples

**Example 1**

```
Input:  arr = [2, 1, 3]
Output: 12
```

**Example 2**

```
Input:  arr = [5]
Output: 5
```

#### Constraints

- `1 <= arr.length <= 1000`
- `1 <= arr[i] <= 1000`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сумму одного подмассива можно получить за O(1). Какой приём для этого нужен?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Префиксные суммы: сумма `arr[l..r]` — разность двух префиксов.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Перебери все пары (l, r) с нечётной длиной `r − l + 1` и складывай `prefix[r + 1] − prefix[l]`.

</details>

### prefix-sum-l1-4 · Left-Right Gap

Ориентир: 20 мин · оригинал: [Left and Right Sum Differences](https://leetcode.com/problems/left-and-right-sum-differences/) (LeetCode, easy)

`leftRightGaps(nums: number[]): number[]`

For every position `i`, let `left` be the sum of elements strictly before `i` and `right` the sum of elements strictly after `i` (an empty side sums to `0`). Return the array of `|left − right|` for every position.

#### Examples

**Example 1**

```
Input:  nums = [2, 5, 1]
Output: [6, 1, 7]
```

**Example 2**

```
Input:  nums = [7]
Output: [0]
```

#### Constraints

- `1 <= nums.length <= 10^5`
- `1 <= nums[i] <= 10^5`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как получить сумму справа, зная общую сумму и сумму слева?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Общая сумма плюс бегущая сумма слева — как в Balance Point.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

На позиции i: right = total − left − nums[i]; запиши `Math.abs(left − right)`, затем прибавь nums[i] к left.

</details>

## Вход в medium

### prefix-sum-l2-1 · Balanced Coin Flips

Ориентир: 35 мин · оригинал: [Contiguous Array](https://leetcode.com/problems/contiguous-array/) (LeetCode, medium)

`longestBalanced(flips: number[]): number`

`flips` records coin flips: `1` for heads, `0` for tails. Return the length of the longest contiguous stretch with as many heads as tails.

#### Examples

**Example 1**

```
Input:  flips = [1, 1, 0, 1, 0, 0, 1]
Output: 6
```

**Example 2**

```
Input:  flips = [1, 1, 1]
Output: 0
```

#### Constraints

- `1 <= flips.length <= 10^5`
- `flips[i]` is `0` or `1`.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Замени 0 на −1. Что тогда означает «поровну орлов и решек» для суммы отрезка?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Префиксные суммы плюс `Map` «значение суммы → первый индекс, где оно встретилось».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Если та же сумма встречалась на индексе j, отрезок `(j, i]` сбалансирован. Храни только первое появление суммы, чтобы отрезок был самым длинным. Начальная запись: сумма 0 на индексе −1.

</details>

### prefix-sum-l2-2 · Divisible Streaks

Ориентир: 35 мин · оригинал: [Subarray Sums Divisible by K](https://leetcode.com/problems/subarray-sums-divisible-by-k/) (LeetCode, medium)

`countDivisible(nums: number[], k: number): number`

Count the non-empty contiguous subarrays of `nums` whose sum is divisible by `k`. Values can be negative.

#### Examples

**Example 1**

```
Input:  nums = [3, 1, 2], k = 3
Output: 3
```

**Example 2**

```
Input:  nums = [-1, 2, 9], k = 2
Output: 2
```

#### Constraints

- `1 <= nums.length <= 3 * 10^4`
- `-10^4 <= nums[i] <= 10^4`
- `2 <= k <= 10^4`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Когда разность двух префиксных сумм делится на k?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Префиксные суммы по модулю k плюс `Map` (или массив) «остаток → сколько раз встречался».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого префикса с остатком r прибавь к ответу число ранее увиденных префиксов с тем же r. В JS остаток отрицательного числа отрицательный — нормализуй: `((x % k) + k) % k`.

</details>

### prefix-sum-l2-3 · Bundle of k

Ориентир: 35 мин · оригинал: [Continuous Subarray Sum](https://leetcode.com/problems/continuous-subarray-sum/) (LeetCode, medium)

`hasBundle(nums: number[], k: number): boolean`

Products come in boxes; `nums[i]` is the number of items in box `i`. Decide whether some run of **at least two** consecutive boxes holds a total number of items that is a multiple of `k` (`0` counts as a multiple).

#### Examples

**Example 1**

```
Input:  nums = [5, 1, 3], k = 4
Output: true
```

**Example 2**

```
Input:  nums = [1, 2], k = 5
Output: false
```

#### Constraints

- `1 <= nums.length <= 10^5`
- `0 <= nums[i] <= 10^9`
- `1 <= k <= 2^31 - 1`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Тот же приём, что в Divisible Streaks: одинаковые остатки префиксов. Что добавляет условие «не меньше двух коробок»?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

`Map` «остаток → первый индекс, где он встретился».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Если остаток уже встречался на индексе j и `i − j ≥ 2`, ответ `true`. Храни первый индекс; пустой префикс — остаток 0 на индексе −1.

</details>

---

## Разборы

Открывать после попытки.

### prefix-sum-l0-1 · Prefix Array

#### Solution

##### Идея

Каждая следующая префиксная сумма — предыдущая плюс один элемент. Ведущий ноль — это сумма пустого префикса; благодаря ему формула суммы отрезка работает и для отрезков, начинающихся с индекса 0.

```js
export function buildPrefix(nums) {
  const prefix = new Array(nums.length + 1);
  prefix[0] = 0;
  for (let i = 0; i < nums.length; i++) prefix[i + 1] = prefix[i] + nums[i];
  return prefix;
}
```

#### Why it works

По индукции: `prefix[0]` — сумма пустого префикса, и каждый шаг добавляет ровно следующий элемент.

#### Complexity

- Время: O(n).
- Память: O(n).

#### Common mistakes

- Массив длины n без ведущего нуля: дальше в формуле отрезка придётся разбирать особый случай `l = 0`.
- Записать `prefix[i] = prefix[i − 1] + nums[i]` и запутаться в сдвиге индексов.

### prefix-sum-l0-2 · Running Balance

#### Solution

##### Идея

Это префиксные суммы без ведущего нуля: держим текущий баланс и записываем его после каждой транзакции.

```js
export function runningBalance(changes) {
  const out = [];
  let balance = 0;
  for (const change of changes) {
    balance += change;
    out.push(balance);
  }
  return out;
}
```

На LeetCode функция называется `runningSum` — переименуй перед отправкой.

#### Why it works

После обработки i-й транзакции `balance` равен сумме транзакций 0..i, и именно его мы записываем.

#### Complexity

- Время: O(n).
- Память: O(n) на ответ.

#### Common mistakes

- Пересчитывать сумму с начала для каждой позиции — O(n²).
- Записывать баланс до прибавления транзакции: ответ сдвинется на одну позицию.

### prefix-sum-l0-3 · Highest Point of the Hike

#### Solution

##### Идея

Высота после каждого отрезка — префиксная сумма изменений. Ответ — максимум среди этих сумм и стартовой высоты 0. Стартовую точку легко забыть: если тропа только спускается, ответ 0.

```js
export function highestPoint(gains) {
  let altitude = 0;
  let best = 0;
  for (const g of gains) {
    altitude += g;
    if (altitude > best) best = altitude;
  }
  return best;
}
```

На LeetCode функция называется `largestAltitude` — переименуй перед отправкой.

#### Why it works

`altitude` после каждого шага — точная высота, а `best` хранит максимум по всем пройденным точкам, начиная со старта.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Начать `best` с `-Infinity` или с первой высоты после отрезка: забыта стартовая точка 0.
- Искать максимум среди изменений, а не среди высот.

### prefix-sum-l1-1 · Balance Point

#### Solution

##### Идея

Не нужно считать сумму справа отдельно: она равна общей сумме минус сумма слева минус сам элемент. Один проход для общей суммы и второй — с бегущей суммой слева.

```js
export function balancePoint(weights) {
  let total = 0;
  for (const w of weights) total += w;
  let left = 0;
  for (let i = 0; i < weights.length; i++) {
    if (left === total - left - weights[i]) return i;
    left += weights[i];
  }
  return -1;
}
```

На LeetCode функция называется `pivotIndex` — переименуй перед отправкой.

#### Why it works

Во втором проходе `left` — сумма элементов строго левее i, а `total − left − weights[i]` — строго правее. Проверка идёт слева направо, поэтому первая найденная позиция — самая левая.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Включать сам элемент в сумму слева или справа.
- Прибавлять `weights[i]` к `left` до проверки.
- Считать суммы слева и справа циклом для каждой позиции — O(n²).

### prefix-sum-l1-2 · Minimum Starting Fuel

#### Solution

##### Идея

Запас после каждого пункта — `start + prefix[i]`. Условие «не меньше 1» должно выполняться для самой маленькой префиксной суммы — значит, `start ≥ 1 − min(prefix)`. Ещё `start` должен быть положительным, поэтому ответ не меньше 1.

```js
export function minStartFuel(changes) {
  let sum = 0;
  let low = 0;
  for (const c of changes) {
    sum += c;
    if (sum < low) low = sum;
  }
  return 1 - low;
}
```

На LeetCode функция называется `minStartValue` — переименуй перед отправкой.

#### Why it works

`low` начинается с 0, поэтому `1 − low` не меньше 1 — положительность учтена. Если `start = 1 − low`, самая низкая точка маршрута даёт ровно 1, а меньший старт опускает её до 0.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Начать `low` с `-Infinity` или с первой суммы: для маршрута только с положительными изменениями ответ станет меньше 1.
- Перебирать стартовые значения по одному — работает, но медленно и без понимания.

### prefix-sum-l1-3 · Odd-Length Window Sums

#### Solution

##### Идея

Подмассивов O(n²); если каждую сумму считать циклом, выходит O(n³). Префиксные суммы дают сумму отрезка за O(1), и решение становится O(n²) — для n ≤ 1000 это нормально.

Есть и O(n): посчитать, в скольких нечётных подмассивах участвует каждый элемент. Левых концов i + 1, правых n − i; из всех пар концов нечётных подмассивов — `ceil((i + 1)(n − i) / 2)`. Это хорошая тема для follow-up.

```js
export function oddWindowsTotal(arr) {
  const n = arr.length;
  const prefix = [0];
  for (const x of arr) prefix.push(prefix[prefix.length - 1] + x);
  let total = 0;
  for (let l = 0; l < n; l++) {
    for (let r = l; r < n; r += 2) total += prefix[r + 1] - prefix[l];
  }
  return total;
}
```

На LeetCode функция называется `sumOddLengthSubarrays` — переименуй перед отправкой.

#### Why it works

Внутренний цикл шагает на 2, поэтому длина `r − l + 1` всегда нечётная, и перебираются все такие отрезки. Сумма каждого берётся из префиксов точно.

#### Complexity

- Время: O(n²); вариант с подсчётом вклада — O(n).
- Память: O(n).

#### Common mistakes

- Считать сумму каждого подмассива циклом — O(n³).
- Начинать внутренний цикл с `r = l + 1`: подмассивы длины 1 пропадут.

### prefix-sum-l1-4 · Left-Right Gap

#### Solution

##### Идея

Тот же приём, что в Balance Point (prefix-sum-l1-1): сумма справа выражается через общую сумму и сумму слева, поэтому хватает двух проходов и O(1) дополнительной памяти.

```js
export function leftRightGaps(nums) {
  let total = 0;
  for (const x of nums) total += x;
  const out = [];
  let left = 0;
  for (const x of nums) {
    const right = total - left - x;
    out.push(Math.abs(left - right));
    left += x;
  }
  return out;
}
```

На LeetCode функция называется `leftRightDifference` — переименуй перед отправкой.

#### Why it works

На каждой позиции `left` — сумма строго левее, `right` — строго правее, и разность берётся по модулю, как требует условие.

#### Complexity

- Время: O(n).
- Память: O(n) на ответ.

#### Common mistakes

- Включить текущий элемент в одну из сумм.
- Забыть модуль.

### prefix-sum-l2-1 · Balanced Coin Flips

#### Solution

##### Идея

Если считать решку за −1, сбалансированный отрезок — это отрезок с суммой 0. Сумма отрезка `(j, i]` равна `prefix[i] − prefix[j]` и равна нулю, когда префиксы совпадают. Значит, для каждого i нужен самый ранний j с той же префиксной суммой — его хранит `Map`. Запись «0 → −1» учитывает отрезки, которые начинаются с начала массива.

```js
export function longestBalanced(flips) {
  const firstSeen = new Map([[0, -1]]);
  let sum = 0;
  let best = 0;
  for (let i = 0; i < flips.length; i++) {
    sum += flips[i] === 1 ? 1 : -1;
    if (firstSeen.has(sum)) best = Math.max(best, i - firstSeen.get(sum));
    else firstSeen.set(sum, i);
  }
  return best;
}
```

На LeetCode функция называется `findMaxLength` — переименуй перед отправкой.

#### Why it works

Для каждого конца i самый длинный сбалансированный отрезок начинается сразу после самого раннего индекса с той же префиксной суммой. `Map` хранит именно ранний индекс, потому что значение не перезаписывается.

#### Complexity

- Время: O(n).
- Память: O(n).

#### Common mistakes

- Перезаписывать индекс суммы при повторной встрече: отрезки станут короче.
- Забыть начальную запись `0 → −1`: отрезки от начала массива не найдутся.
- Скользящее окно: при «поровну» нет монотонности, окно здесь не работает.

### prefix-sum-l2-2 · Divisible Streaks

#### Solution

##### Идея

Сумма отрезка `(j, i]` делится на k тогда и только тогда, когда `prefix[i]` и `prefix[j]` дают одинаковый остаток. Значит, считаем остатки префиксов и для каждого нового префикса прибавляем, сколько раз этот остаток уже встречался. Пустой префикс (остаток 0) учитываем с самого начала.

Ловушка JS: `-7 % 5` равно `-2`, а не `3`. Без нормализации остатки −2 и 3 считаются разными.

```js
export function countDivisible(nums, k) {
  const seen = new Array(k).fill(0);
  seen[0] = 1; // empty prefix
  let sum = 0;
  let count = 0;
  for (const x of nums) {
    sum += x;
    const r = ((sum % k) + k) % k;
    count += seen[r];
    seen[r]++;
  }
  return count;
}
```

На LeetCode функция называется `subarraysDivByK` — переименуй перед отправкой.

#### Why it works

Каждая пара префиксов с одинаковым остатком задаёт ровно один подходящий отрезок, и каждый подходящий отрезок даёт такую пару. Счётчик складывает пары в момент появления второго префикса.

#### Complexity

- Время: O(n).
- Память: O(k).

#### Common mistakes

- Отрицательный остаток без нормализации.
- Забыть пустой префикс `seen[0] = 1`: теряются отрезки от начала массива.
- Перебор всех отрезков — O(n²); для 3·10⁴ это на грани.

### prefix-sum-l2-3 · Bundle of k

#### Solution

##### Идея

Отрезок `(j, i]` — кратная k сумма, если префиксы на j и i дают одинаковый остаток. Его длина `i − j` должна быть не меньше 2, поэтому храним самый ранний индекс каждого остатка: он даёт самый длинный отрезок. Значения неотрицательные, поэтому нормализация остатка не нужна.

```js
export function hasBundle(nums, k) {
  const firstSeen = new Map([[0, -1]]);
  let sum = 0;
  for (let i = 0; i < nums.length; i++) {
    sum = (sum + nums[i]) % k;
    if (firstSeen.has(sum)) {
      if (i - firstSeen.get(sum) >= 2) return true;
    } else {
      firstSeen.set(sum, i);
    }
  }
  return false;
}
```

На LeetCode функция называется `checkSubarraySum` — переименуй перед отправкой.

#### Why it works

Для каждого конца i проверяется самый ранний префикс с тем же остатком — если даже он даёт отрезок короче двух, более поздние тем более. Остаток берётся на каждом шаге, поэтому сумма не растёт до неточных значений.

#### Complexity

- Время: O(n).
- Память: O(min(n, k)).

#### Common mistakes

- Обновлять индекс остатка при повторе: отрезок длины 1 «загородит» более длинный.
- Забыть условие длины ≥ 2: `[6]` при k = 6 даёт `false`.
- Копить сумму без взятия остатка: при больших значениях сумма теряет точность.
