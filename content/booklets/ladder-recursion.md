# Ступени: Рекурсия и мемоизация

Дополнительные задачи к теме W4. Решать их необязательно: они не входят в 62 задачи плана, не влияют на КТ и не перерешиваются. Уровни открываются по очереди, любой можно пропустить.

- **Разогрев** (3) — когда открыт узел паттерна: пройдены предпосылки или началась его неделя, что раньше.
- **Лёгкие** (4) — после 2 решённых задач разогрева.
- **Вход в medium** (4) — после 2 решённых лёгких задач.

Конспект темы: [Рекурсия и мемоизация](../theory/recursion.md)

## Разогрев

### recursion-l0-1 · Sum Without Loops

Ориентир: 10 мин · своя задача-разминка

`recursiveSum(nums: number[]): number`

Return the sum of `nums` using recursion only: no `for`, `while`, `reduce` or other array iteration methods. The sum of an empty array is `0`.

#### Examples

**Example 1**

```
Input:  nums = [1, 2, 3]
Output: 6
```

**Example 2**

```
Input:  nums = []
Output: 0
```

#### Constraints

- `0 <= nums.length <= 1000`
- `-1000 <= nums[i] <= 1000`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как выразить сумму массива через сумму массива покороче?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Базовый случай и рекурсивный шаг; позиция в массиве — параметр функции.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

`sumFrom(i)`: если `i === nums.length`, верни 0; иначе `nums[i] + sumFrom(i + 1)`.

</details>

### recursion-l0-2 · Rabbit Pairs

Ориентир: 10 мин · оригинал: [Fibonacci Number](https://leetcode.com/problems/fibonacci-number/) (LeetCode, easy)

`nthFibonacci(n: number): number`

Fibonacci numbers start with `F(0) = 0`, `F(1) = 1`, and every next one is the sum of the two before it: `F(n) = F(n - 1) + F(n - 2)`. Return `F(n)`.

`n` goes up to 50, so a solution that recomputes the same values again and again will not finish in time.

#### Examples

**Example 1**

```
Input:  n = 7
Output: 13
```

**Example 2**

```
Input:  n = 0
Output: 0
```

#### Constraints

- `0 <= n <= 50`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Нарисуй дерево вызовов для F(5). Какие значения считаются несколько раз?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Мемоизация: `Map` (или массив) «n → F(n)» поверх прямой рекурсии.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Перед вычислением проверь кэш; посчитав, сохрани. Базовые случаи: n < 2 → n.

</details>

### recursion-l0-3 · Halving to One

Ориентир: 10 мин · оригинал: [Power of Two](https://leetcode.com/problems/power-of-two/) (LeetCode, easy)

`isTwoPower(n: number): boolean`

Return `true` if the integer `n` equals `2^k` for some integer `k >= 0`.

#### Examples

**Example 1**

```
Input:  n = 64
Output: true
```

**Example 2**

```
Input:  n = 0
Output: false
```

#### Constraints

- `-2^31 <= n <= 2^31 - 1`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если n — степень двойки и n > 1, что можно сказать про n / 2?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Рекурсия с делением на 2 и тремя базовыми случаями.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

n === 1 → true; n < 1 или нечётное → false; иначе проверь n / 2.

</details>

## Лёгкие

### recursion-l1-1 · Three-Step Sequence

Ориентир: 20 мин · оригинал: [N-th Tribonacci Number](https://leetcode.com/problems/n-th-tribonacci-number/) (LeetCode, easy)

`nthTribonacci(n: number): number`

A sequence starts with `T(0) = 0`, `T(1) = 1`, `T(2) = 1`, and every next term is the sum of the three before it. Return `T(n)`.

#### Examples

**Example 1**

```
Input:  n = 5
Output: 7
```

**Example 2**

```
Input:  n = 10
Output: 149
```

#### Constraints

- `0 <= n <= 37`
- The answer fits in a 32-bit integer.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Чем это отличается от Фибоначчи и сколько здесь различных подзадач?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Рекурсия с мемоизацией по n.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Три базовых случая (0, 1, 2), шаг `T(n−1) + T(n−2) + T(n−3)` с кэшем.

</details>

### recursion-l1-2 · Divide by Three

Ориентир: 20 мин · оригинал: [Power of Three](https://leetcode.com/problems/power-of-three/) (LeetCode, easy)

`isThreePower(n: number): boolean`

Return `true` if the integer `n` equals `3^k` for some integer `k >= 0`.

#### Examples

**Example 1**

```
Input:  n = 81
Output: true
```

**Example 2**

```
Input:  n = 45
Output: false
```

#### Constraints

- `-2^31 <= n <= 2^31 - 1`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сравни с предыдущей ступенью: что меняется, кроме делителя?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Рекурсия с делением на 3.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

n === 1 → true; n < 1 или `n % 3 !== 0` → false; иначе проверь n / 3.

</details>

### recursion-l1-3 · Logic Circuit Tree

Ориентир: 20 мин · оригинал: [Evaluate Boolean Binary Tree](https://leetcode.com/problems/evaluate-boolean-binary-tree/) (LeetCode, easy)

`evaluateCircuit(root: TreeNode): boolean`

A logic circuit is a full binary tree of `TreeNode` objects (`val`, `left`, `right`; see `lib/structures.js`):

- a leaf has value `0` (false) or `1` (true);
- an inner node has value `2` (OR) or `3` (AND) and exactly two children.

Return the boolean value of the root. In examples the tree is written in level order, with `null` for missing children.

#### Examples

**Example 1**

```
Input:  root = [3, 2, 1, 0, 1]
Output: true
```

AND(OR(false, true), true) = true.

**Example 2**

```
Input:  root = [3, 2, 0, 1, 1]
Output: false
```

AND(OR(true, true), false) = false.

#### Constraints

- `1 <= number of nodes <= 1000`
- Every node has 0 or 2 children; leaves hold 0 or 1, inner nodes hold 2 or 3.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Что нужно знать о детях, чтобы вычислить значение узла?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Рекурсия в порядке «сначала дети, потом узел» (post-order).

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Лист — `val === 1`. Иначе посчитай левое и правое поддерево и объедини через `||` (2) или `&&` (3).

</details>

### recursion-l1-4 · Prices in a Range

Ориентир: 20 мин · оригинал: [Range Sum of BST](https://leetcode.com/problems/range-sum-of-bst/) (LeetCode, easy)

`rangeTotal(root: TreeNode | null, low: number, high: number): number`

A binary search tree stores distinct prices: for every node, all values in its left subtree are smaller and all values in its right subtree are larger. Return the sum of all prices `p` with `low <= p <= high`. In examples the tree is written in level order.

#### Examples

**Example 1**

```
Input:  root = [8, 4, 12, 2, 6, 10, 14], low = 5, high = 11
Output: 24
```

6 + 8 + 10 = 24.

**Example 2**

```
Input:  root = [8, 4, 12, 2, 6, 10, 14], low = 1, high = 3
Output: 2
```

#### Constraints

- `1 <= number of nodes <= 2 · 10^4`
- `1 <= Node.val, low, high <= 10^5`
- `low <= high`
- The tree is a valid BST; the tree height is at most 1000.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какие поддеревья можно не посещать, зная свойство BST?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Рекурсия по дереву с отсечением веток.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Если `val < low` — ответ только в правом поддереве; если `val > high` — только в левом; иначе `val` + оба поддерева. Пустое дерево — 0.

</details>

## Вход в medium

### recursion-l2-1 · Fast Power

Ориентир: 35 мин · оригинал: [Pow(x, n)](https://leetcode.com/problems/powx-n/) (LeetCode, medium)

`fastPower(x: number, n: number): number`

Compute `x` raised to the integer power `n`, where `n` may be negative or very large. `Math.pow` and `**` are not allowed. Answers are compared with a small relative tolerance.

#### Examples

**Example 1**

```
Input:  x = 3, n = 5
Output: 243
```

**Example 2**

```
Input:  x = 0.5, n = -3
Output: 8
```

#### Constraints

- `-100 < x < 100`
- `-2^31 <= n <= 2^31 - 1`
- `n` is an integer; if `x === 0`, then `n > 0`.
- `-10^4 <= x^n <= 10^4`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Умножать x на себя n раз — до 2·10⁹ умножений. Как из `x^(n/2)` получить `x^n`?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Возведение в степень делением пополам (fast exponentiation).

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

`half = pow(x, ⌊n/2⌋)`; для чётного n ответ `half * half`, для нечётного — ещё `* x`. Отрицательное n: `1 / pow(x, -n)`.

</details>

### recursion-l2-2 · Signal Rows

Ориентир: 35 мин · оригинал: [K-th Symbol in Grammar](https://leetcode.com/problems/k-th-symbol-in-grammar/) (LeetCode, medium)

`kthSignal(n: number, k: number): number`

A signal generator builds rows of bits. Row 1 is `0`. Each next row is made from the previous one by replacing every `0` with `01` and every `1` with `10`. So row 2 is `01` and row 3 is `0110`.

Return the `k`-th bit (1-indexed) of row `n`. Row 30 has more than 500 million bits, so do not build it.

#### Examples

**Example 1**

```
Input:  n = 4, k = 5
Output: 1
```

Row 4 is `01101001`; its 5th bit is `1`.

**Example 2**

```
Input:  n = 3, k = 3
Output: 1
```

#### Constraints

- `1 <= n <= 30`
- `1 <= k <= 2^(n - 1)`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как первая половина строки n связана со строкой n − 1? А вторая половина?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Рекурсия по n: позиция в строке n сводится к позиции в строке n − 1.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Длина строки n — `2^(n−1)`, половина — `2^(n−2)`. Если k в первой половине — ответ как в строке n − 1 на позиции k; иначе — инвертированный бит строки n − 1 на позиции `k − half`.

</details>

### recursion-l2-3 · Last One in the Circle

Ориентир: 35 мин · оригинал: [Find the Winner of the Circular Game](https://leetcode.com/problems/find-the-winner-of-the-circular-game/) (LeetCode, medium)

`lastPlayer(n: number, k: number): number`

`n` players numbered `1` to `n` stand in a circle. Counting starts at player 1: count `k` players clockwise, including the one you start from; the `k`-th player leaves the circle. Counting continues from the player right after the one who left. The last remaining player wins. Return the winner's number.

#### Examples

**Example 1**

```
Input:  n = 7, k = 3
Output: 4
```

**Example 2**

```
Input:  n = 4, k = 1
Output: 4
```

With `k = 1` players leave in order 1, 2, 3, so player 4 wins.

#### Constraints

- `1 <= k <= n <= 500`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Симуляция массивом работает за O(n · k) или O(n²). Как связан победитель для n игроков с победителем для n − 1?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Рекурсия с перенумерацией: после первого выбывания остаётся та же игра на n − 1 игроков, только с другим началом счёта.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Нумерация с нуля: `f(1) = 0`, `f(n) = (f(n − 1) + k) % n`. Ответ — `f(n) + 1`.

</details>

### recursion-l2-4 · Describe the Previous

Ориентир: 35 мин · оригинал: [Count and Say](https://leetcode.com/problems/count-and-say/) (LeetCode, medium)

`lookAndSay(n: number): string`

A sequence of digit strings starts with `"1"`. Each next term describes the previous one aloud: split it into runs of equal digits and, for every run from left to right, write the run length followed by the digit. For example, `"5553311"` is described as three 5s, two 3s, two 1s → `"352321"`.

Return the `n`-th term (term 1 is `"1"`).

#### Examples

**Example 1**

```
Input:  n = 5
Output: "111221"
```

**Example 2**

```
Input:  n = 6
Output: "312211"
```

#### Constraints

- `1 <= n <= 30`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как n-й член связан с (n − 1)-м?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Рекурсия по n плюс функция «описать строку» — проход по сериям одинаковых цифр.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

База: n = 1 → "1". Иначе возьми `prev = lookAndSay(n − 1)` и пройди по нему, считая длину каждой серии; дописывай `count + digit`.

</details>

---

## Разборы

Открывать после попытки.

### recursion-l0-1 · Sum Without Loops

#### Solution

##### Идея

Каждая рекурсивная функция — два вопроса: **когда остановиться** (базовый случай) и **как свести задачу к меньшей** (рекурсивный шаг). Сумма с позиции `i` — это `nums[i]` плюс сумма с позиции `i + 1`; сумма с позиции «за концом» — 0.

Передаём индекс, а не `nums.slice(1)`: срез копирует массив, и решение становится O(n²) по времени и памяти.

```js
export function recursiveSum(nums, i = 0) {
  if (i === nums.length) return 0;
  return nums[i] + recursiveSum(nums, i + 1);
}
```

#### Why it works

Индукция по длине суффикса: для пустого суффикса ответ 0 верен; если `recursiveSum(nums, i + 1)` верно считает сумму суффикса с `i + 1`, то добавление `nums[i]` даёт сумму суффикса с `i`.

#### Complexity

- Время: O(n).
- Память: O(n) — глубина стека вызовов.

#### Common mistakes

- Нет базового случая или он недостижим: `RangeError: Maximum call stack size exceeded`.
- `nums.slice(1)` на каждом шаге: O(n²).
- Глубина ~10⁴ и больше переполняет стек V8: хвостовые вызовы в JS не оптимизируются, поэтому длинные массивы рекурсией не обходят.

### recursion-l0-2 · Rabbit Pairs

#### Solution

##### 1. Прямая рекурсия

Формула переводится в код один в один, но дерево вызовов растёт как φⁿ ≈ 1.6ⁿ: F(40) — сотни миллионов вызовов, F(50) — десятки миллиардов.

##### 2. Мемоизация

Различных подзадач всего n + 1. Сохраняем ответ для каждого n и при повторном вызове берём из кэша: O(n) вызовов. Это первый шаг к динамическому программированию (W10): та же формула, посчитанная снизу вверх двумя переменными, даёт O(1) памяти.

```js
export function nthFibonacci(n, memo = new Map()) {
  if (n < 2) return n;
  if (memo.has(n)) return memo.get(n);
  const value = nthFibonacci(n - 1, memo) + nthFibonacci(n - 2, memo);
  memo.set(n, value);
  return value;
}
```

На LeetCode функция называется `fib` — переименуй перед отправкой.

#### Why it works

Корректность — та же формула, что и в условии. Скорость: каждое n вычисляется один раз, дальше значение берётся из `memo`, поэтому всего O(n) нетривиальных вызовов.

#### Complexity

- Время: O(n) (без мемоизации — O(φⁿ)).
- Память: O(n) на кэш и стек.

#### Common mistakes

- Прямая рекурсия без кэша: F(40) считается секунды, F(50) — не дождаться.
- Создавать новый `Map` внутри каждого вызова: кэш не переживает рекурсию.
- Забыть F(0) = 0.

### recursion-l0-3 · Halving to One

#### Solution

##### 1. Рекурсия

Степень двойки больше 1 чётна, и её половина — тоже степень двойки. Делим, пока не дойдём до 1 (да) или до нечётного/неположительного числа (нет). Глубина — не больше 31.

##### 2. Битовый трюк

У степени двойки в двоичной записи ровно одна единица, поэтому `n & (n - 1)` обнуляет её: `n > 0 && (n & (n - 1)) === 0`. Проверка `n > 0` обязательна: для `n = -2^31` выражение `n & (n - 1)` в JS тоже даёт 0.

```js
export function isTwoPower(n) {
  if (n === 1) return true;
  if (n < 1 || n % 2 !== 0) return false;
  return isTwoPower(n / 2);
}
```

На LeetCode функция называется `isPowerOfTwo` — переименуй перед отправкой.

#### Why it works

Если n чётное и больше 1, то n — степень двойки тогда и только тогда, когда n / 2 — степень двойки. Каждый вызов уменьшает n вдвое, поэтому рекурсия доходит до базового случая.

#### Complexity

- Время: O(log n).
- Память: O(log n) на стек (битовый вариант — O(1)).

#### Common mistakes

- Забыть, что 1 = 2⁰ — степень двойки.
- Не отсечь 0 и отрицательные: 0 % 2 === 0, и рекурсия на нуле не закончится.
- Битовый трюк без `n > 0`: −2³¹ считается степенью двойки.

### recursion-l1-1 · Three-Step Sequence

#### Solution

##### Идея

Та же схема, что у Фибоначчи, только ветвление на три вызова — без кэша дерево растёт ещё быстрее (≈ 1.84ⁿ). С мемоизацией каждое n считается один раз.

Снизу вверх хватает трёх переменных — полезно показать как follow-up.

```js
export function nthTribonacci(n, memo = new Map()) {
  if (n === 0) return 0;
  if (n <= 2) return 1;
  if (memo.has(n)) return memo.get(n);
  const value = nthTribonacci(n - 1, memo) + nthTribonacci(n - 2, memo) + nthTribonacci(n - 3, memo);
  memo.set(n, value);
  return value;
}
```

На LeetCode функция называется `tribonacci` — переименуй перед отправкой.

#### Why it works

Рекурсия повторяет определение последовательности, а кэш гарантирует, что каждое из n + 1 значений вычисляется один раз.

#### Complexity

- Время: O(n).
- Память: O(n).

#### Common mistakes

- Перепутать базовые случаи: T(2) = 1, а не 2.
- Без кэша T(37) — больше миллиарда вызовов.

### recursion-l1-2 · Divide by Three

#### Solution

##### Идея

Схема из «Halving to One»: степень тройки больше 1 делится на 3, и частное — тоже степень тройки.

Follow-up без циклов и рекурсии: наибольшая степень тройки в 32-битном диапазоне — `3^19 = 1162261467`; n > 0 — степень тройки, если `1162261467 % n === 0` (работает, потому что 3 — простое).

Через `Math.log(n) / Math.log(3)` проверять опасно: погрешность вещественных чисел даёт значения вроде 4.999999999.

```js
export function isThreePower(n) {
  if (n === 1) return true;
  if (n < 1 || n % 3 !== 0) return false;
  return isThreePower(n / 3);
}
```

На LeetCode функция называется `isPowerOfThree` — переименуй перед отправкой.

#### Why it works

Если n делится на 3 и больше 1, n — степень тройки тогда и только тогда, когда n / 3 — степень тройки. n уменьшается втрое, и рекурсия доходит до базового случая.

#### Complexity

- Время: O(log n).
- Память: O(log n) на стек.

#### Common mistakes

- Проверка через логарифмы: ошибки округления.
- Не отсечь n ≤ 0.

### recursion-l1-3 · Logic Circuit Tree

#### Solution

##### Идея

Значение узла зависит только от значений его поддеревьев — классическая рекурсия по дереву. Базовый случай — лист: его значение известно сразу. Это разогрев перед деревьями W6, где почти каждая задача устроена так же.

```js
export function evaluateCircuit(root) {
  if (root.left === null) return root.val === 1;
  const left = evaluateCircuit(root.left);
  const right = evaluateCircuit(root.right);
  return root.val === 2 ? left || right : left && right;
}
```

На LeetCode функция называется `evaluateTree` — переименуй перед отправкой.

#### Why it works

Индукция по высоте дерева: значение листа верно по определению; если значения обоих поддеревьев посчитаны верно, операция узла даёт верное значение для него.

#### Complexity

- Время: O(n).
- Память: O(h) на стек, h — высота дерева.

#### Common mistakes

- Проверять лист по `val < 2`, но забыть, что у листа нет детей, и обращаться к `root.left.val`.
- Вернуть 0/1 вместо `true`/`false`.
- Короткое замыкание `evaluate(left) || evaluate(right)` — верно и даже быстрее, но в разборе важно понимать, что правое поддерево может не вычисляться.

### recursion-l1-4 · Prices in a Range

#### Solution

##### Идея

Простая рекурсия обходит все узлы и суммирует подходящие — O(n), уже верно. Свойство BST позволяет отсекать ветки: если цена узла меньше `low`, всё его левое поддерево ещё меньше — туда не идём. Симметрично для `high`. В худшем случае это всё ещё O(n), но на узких диапазонах обход гораздо короче.

```js
export function rangeTotal(root, low, high) {
  if (root === null) return 0;
  if (root.val < low) return rangeTotal(root.right, low, high);
  if (root.val > high) return rangeTotal(root.left, low, high);
  return root.val + rangeTotal(root.left, low, high) + rangeTotal(root.right, low, high);
}
```

На LeetCode функция называется `rangeSumBST` — переименуй перед отправкой.

#### Why it works

Отсекаются только поддеревья, где по свойству BST все значения вне диапазона. Все остальные узлы посещаются, и каждый подходящий учитывается ровно один раз.

#### Complexity

- Время: O(n) в худшем случае.
- Память: O(h) на стек.

#### Common mistakes

- Отсекать не ту сторону: при `val < low` уходить влево.
- Не учитывать границы включительно.
- Рекурсия на вырожденном дереве глубиной 2·10⁴ переполнит стек — поэтому в условии высота ограничена; в общем случае нужен явный стек.

### recursion-l2-1 · Fast Power

#### Solution

##### Идея

`x^n = (x^(n/2))²` для чётного n и `x · (x^((n−1)/2))²` для нечётного. Каждый вызов вдвое уменьшает показатель — глубина рекурсии около 31.

Отрицательный показатель: `x^(−n) = 1 / x^n`. В Java/C++ `-n` для `n = −2^31` переполняется; в JS `-n` — обычное число 2147483648, но `n >> 1` для него уже не работает (побитовые операции 32-битные). Поэтому делим через `Math.floor(n / 2)`.

```js
export function fastPower(x, n) {
  if (n < 0) return 1 / fastPower(x, -n);
  if (n === 0) return 1;
  const half = fastPower(x, Math.floor(n / 2));
  return n % 2 === 0 ? half * half : half * half * x;
}
```

На LeetCode функция называется `myPow` — переименуй перед отправкой.

#### Why it works

Индукция по n: для n = 0 ответ 1; если `half` равно `x^⌊n/2⌋`, то `half²` равно `x^n` для чётного n и `x^(n−1)` для нечётного, и умножение на x исправляет последний случай.

#### Complexity

- Время: O(log n).
- Память: O(log n) на стек.

#### Common mistakes

- Цикл из n умножений: до 2·10⁹ шагов.
- Два рекурсивных вызова `pow(x, n/2) * pow(x, n/2)` вместо одного: снова O(n).
- `n >> 1` при `n = 2^31`: побитовый сдвиг даёт отрицательное число.

### recursion-l2-2 · Signal Rows

#### Solution

##### Идея

Строка n — это строка n − 1, за которой идёт её инверсия (проверь на `0110` → `01101001`). Значит, k-й бит строки n:

- в первой половине — тот же, что k-й бит строки n − 1;
- во второй — инверсия бита на позиции `k − half` строки n − 1.

Каждый шаг уменьшает n на 1 — глубина не больше 30, и строку строить не нужно. Follow-up для любопытных: ответ равен чётности числа единиц в двоичной записи `k − 1`.

```js
export function kthSignal(n, k) {
  if (n === 1) return 0;
  const half = 2 ** (n - 2);
  if (k <= half) return kthSignal(n - 1, k);
  return 1 - kthSignal(n - 1, k - half);
}
```

На LeetCode функция называется `kthGrammar` — переименуй перед отправкой.

#### Why it works

Индукция по n с наблюдением «строка n = строка n − 1 + её инверсия»: первая половина копирует предыдущую строку, вторая её инвертирует, поэтому сведение позиции сохраняет ответ.

#### Complexity

- Время: O(n).
- Память: O(n) на стек.

#### Common mistakes

- Строить строку целиком: 2²⁹ символов не поместятся в память и время.
- Индексация с нуля вместо единицы.
- Сводить к позиции `Math.ceil(k / 2)` без учёта, левый это бит пары или правый, — частая ошибка в альтернативном решении через родителя.

### recursion-l2-3 · Last One in the Circle

#### Solution

##### 1. Симуляция

Массив игроков и индекс; выбывший удаляется `splice`, следующий счёт начинается с того же индекса. O(n²) из-за `splice` — для n ≤ 500 нормально и хороший первый ответ.

##### 2. Рекурсия

Нумеруем с нуля. После выбывания игрока `(k − 1) % n` остаётся круг из n − 1 игроков, и счёт начинается с позиции `k % n`. Это та же задача размера n − 1, сдвинутая на k позиций. Если в меньшей игре побеждает позиция `f(n − 1)`, в исходной это `(f(n − 1) + k) % n`. Это задача Иосифа Флавия.

```js
export function lastPlayer(n, k) {
  return josephus(n, k) + 1;
}

function josephus(n, k) {
  if (n === 1) return 0;
  return (josephus(n - 1, k) + k) % n;
}
```

На LeetCode функция называется `findTheWinner` — переименуй перед отправкой.

#### Why it works

Индукция по n: для одного игрока победитель — позиция 0. Для n игроков после первого выбывания нумерация меньшей игры сдвинута на k относительно исходной, поэтому перевод `(f(n − 1) + k) % n` даёт позицию победителя в исходном круге.

#### Complexity

- Время: O(n).
- Память: O(n) на стек (итеративно — O(1)).

#### Common mistakes

- Смешать нумерацию с нуля и с единицы: прибавлять 1 нужно один раз, в самом конце.
- В симуляции начинать следующий счёт с индекса `i + 1`: после `splice` следующий игрок уже стоит на `i`.

### recursion-l2-4 · Describe the Previous

#### Solution

##### Идея

Рекурсия здесь простая — n-й член определяется через предыдущий, глубина ≤ 30. Вся работа — в описании строки: идём слева направо, пока цифра совпадает с предыдущей — увеличиваем счётчик, иначе дописываем пару «длина, цифра» и начинаем новую серию. Последнюю серию нужно дописать после цикла.

Строки растут примерно в 1.3 раза за шаг; 30-й член — около 4.5 тысяч символов, так что сборка через массив и `join` вполне достаточна.

```js
export function lookAndSay(n) {
  if (n === 1) return '1';
  return describe(lookAndSay(n - 1));
}

function describe(s) {
  const parts = [];
  let count = 1;
  for (let i = 1; i <= s.length; i++) {
    if (i < s.length && s[i] === s[i - 1]) {
      count++;
    } else {
      parts.push(count, s[i - 1]);
      count = 1;
    }
  }
  return parts.join('');
}
```

На LeetCode функция называется `countAndSay` — переименуй перед отправкой.

#### Why it works

Рекурсия напрямую следует определению. `describe` закрывает серию в тот момент, когда следующая цифра другая или строка закончилась, поэтому каждая серия записывается ровно один раз и в исходном порядке.

#### Complexity

- Время: O(суммарная длина членов до n-го).
- Память: O(длина n-го члена) плюс стек глубины n.

#### Common mistakes

- Забыть дописать последнюю серию после цикла.
- Писать сначала цифру, потом длину.
- Считать общее количество каждой цифры вместо серий подряд.
