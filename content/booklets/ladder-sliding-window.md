# Ступени: Скользящее окно

Дополнительные задачи к теме W5. Решать их необязательно: они не входят в 62 задачи плана, не влияют на КТ и не перерешиваются. Все уровни открыты сразу, любую задачу можно пропустить.

- **Разогрев** — 3
- **Лёгкие** — 4
- **Вход в medium** — 3

Конспект темы: [Скользящее окно](../theory/sliding-window.md)

## Разогрев

### sliding-window-l0-1 · Window Sums

Ориентир: 10 мин · своя задача-разминка

`windowSums(nums: number[], k: number): number[]`

A step counter stores the steps of each minute in `nums`. The app shows a rolling total: for every block of `k` consecutive minutes, the sum of their steps.

Return an array of length `n - k + 1` where element `i` is `nums[i] + nums[i + 1] + … + nums[i + k - 1]`. Do not recompute each block from scratch.

#### Examples

**Example 1**

```
Input:  nums = [1, 3, 2, 6, -1, 4], k = 3
Output: [6, 11, 7, 9]
```

**Example 2**

```
Input:  nums = [5, 5], k = 2
Output: [10]
```

#### Constraints

- `1 <= k <= nums.length <= 10^5`
- `-10^4 <= nums[i] <= 10^4`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Чем отличаются суммы двух соседних блоков?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно фиксированной ширины: одна бегущая сумма вместо k сложений на каждый блок.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Посчитай сумму первых k элементов, затем для каждого `right` от k до конца прибавь `nums[right]` и вычти `nums[right - k]`.

</details>

### sliding-window-l0-2 · Distinct Triples

Ориентир: 10 мин · оригинал: [Substrings of Size Three with Distinct Characters](https://leetcode.com/problems/substrings-of-size-three-with-distinct-characters/) (LeetCode, easy)

`distinctTriples(s: string): number`

A password checker scans a string `s` and counts its "good" triples: substrings of length 3 whose three characters are all different. Equal substrings at different positions are counted separately.

Return the number of good triples in `s`.

#### Examples

**Example 1**

```
Input:  s = "xyzzaz"
Output: 1
```

**Example 2**

```
Input:  s = "aababcabc"
Output: 4
```

#### Constraints

- `1 <= s.length <= 100`
- `s` consists of lowercase English letters.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сколько всего подстрок длины 3 в строке длины n?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно фиксированной ширины 3: для каждой позиции проверяешь только три символа.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого `i` от 2 до конца сравни `s[i - 2]`, `s[i - 1]` и `s[i]` попарно; если все различны — увеличь счётчик.

</details>

### sliding-window-l0-3 · Fairest Team

Ориентир: 10 мин · оригинал: [Minimum Difference Between Highest and Lowest of K Scores](https://leetcode.com/problems/minimum-difference-between-highest-and-lowest-of-k-scores/) (LeetCode, easy)

`fairestTeam(scores: number[], k: number): number`

A coach picks `k` players out of `scores` (one score per player) for a team that should be as even as possible. A team's spread is its highest score minus its lowest score.

Return the smallest possible spread of a team of `k` players.

#### Examples

**Example 1**

```
Input:  scores = [90], k = 1
Output: 0
```

**Example 2**

```
Input:  scores = [9, 4, 1, 7], k = 2
Output: 2
```

#### Constraints

- `1 <= k <= scores.length <= 1000`
- `0 <= scores[i] <= 10^5`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если бы игроки стояли по возрастанию очков, какие k игроков имело бы смысл брать вместе?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Сортировка, а затем окно фиксированной ширины k по отсортированному массиву.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Отсортируй по возрастанию и возьми минимум `scores[i + k - 1] - scores[i]` по всем i.

</details>

## Лёгкие

### sliding-window-l1-1 · Paint the Fence

Ориентир: 20 мин · оригинал: [Minimum Recolors to Get K Consecutive Black Blocks](https://leetcode.com/problems/minimum-recolors-to-get-k-consecutive-black-blocks/) (LeetCode, easy)

`minRepaints(fence: string, k: number): number`

A fence is a row of boards described by `fence`: `'B'` is a black board, `'W'` a white one. A painter can repaint a white board black in one operation.

Return the minimum number of repaints needed to get at least one run of `k` consecutive black boards.

#### Examples

**Example 1**

```
Input:  fence = "WBBWWBBWBW", k = 7
Output: 3
```

**Example 2**

```
Input:  fence = "WBWBBBW", k = 2
Output: 0
```

#### Constraints

- `1 <= k <= fence.length <= 100`
- `fence[i]` is `'W'` or `'B'`.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если выбрать, где будет чёрный отрезок, сколько перекрашиваний понадобится?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно фиксированной ширины k, состояние — число белых досок в окне.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Посчитай белые в первом окне, затем при сдвиге прибавляй вошедшую белую и вычитай вышедшую; ответ — минимум по окнам.

</details>

### sliding-window-l1-2 · Digit Windows

Ориентир: 20 мин · оригинал: [Find the K-Beauty of a Number](https://leetcode.com/problems/find-the-k-beauty-of-a-number/) (LeetCode, easy)

`digitWindows(num: number, k: number): number`

Write `num` in decimal and slide a window of `k` digits over it. Each window reads as a number (leading zeros are allowed, so `"04"` is `4`).

Return how many windows give a non-zero number that divides `num` evenly. Windows at different positions are counted separately even if they read the same.

#### Examples

**Example 1**

```
Input:  num = 240, k = 2
Output: 2
```

**Example 2**

```
Input:  num = 430043, k = 2
Output: 2
```

#### Constraints

- `1 <= num <= 10^9`
- `1 <= k <= number of digits of num`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сколько окон из k цифр у числа из d цифр, и как получить число из окна?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно фиксированной ширины по строковой записи числа.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого i возьми `Number(str.slice(i, i + k))`; если оно не 0 и `num % value === 0` — увеличь счётчик.

</details>

### sliding-window-l1-3 · Circular Code

Ориентир: 20 мин · оригинал: [Defuse the Bomb](https://leetcode.com/problems/defuse-the-bomb/) (LeetCode, easy)

`circularCode(code: number[], k: number): number[]`

A lock shows a circular array `code`: after the last element comes the first one again. To open it, replace every element at the same time:

- if `k > 0`, with the sum of the next `k` elements;
- if `k < 0`, with the sum of the previous `-k` elements;
- if `k == 0`, with `0`.

Return the new array. Do not change `code`.

#### Examples

**Example 1**

```
Input:  code = [5, 7, 1, 4], k = 3
Output: [12, 10, 16, 13]
```

**Example 2**

```
Input:  code = [1, 2, 3, 4], k = 0
Output: [0, 0, 0, 0]
```

**Example 3**

```
Input:  code = [2, 4, 9, 3], k = -2
Output: [12, 5, 6, 13]
```

#### Constraints

- `1 <= code.length <= 100`
- `1 <= code[i] <= 100`
- `-(n - 1) <= k <= n - 1`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Для соседних позиций суммы почти совпадают. Где начинается и кончается окно для позиции i?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно фиксированной ширины |k| на кольце: индексы по модулю n.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для k > 0 окно позиции 0 — индексы `[1, k]`, для k < 0 — `[n + k, n − 1]`. Посчитай его сумму, затем для каждого следующего i сдвигай обе границы на один шаг по модулю n.

</details>

### sliding-window-l1-4 · Alternating Streak

Ориентир: 20 мин · оригинал: [Longest Even Odd Subarray With Threshold](https://leetcode.com/problems/longest-even-odd-subarray-with-threshold/) (LeetCode, easy)

`alternatingStreak(nums: number[], threshold: number): number`

A sensor logs readings in `nums`. A streak is a subarray `nums[l..r]` where:

- `nums[l]` is even;
- neighbouring readings alternate parity: `nums[i] % 2 !== nums[i + 1] % 2` for `l <= i < r`;
- every reading is at most `threshold`.

Return the length of the longest streak, or `0` if there is none.

#### Examples

**Example 1**

```
Input:  nums = [3, 2, 5, 4], threshold = 5
Output: 3
```

**Example 2**

```
Input:  nums = [1, 2], threshold = 2
Output: 1
```

**Example 3**

```
Input:  nums = [2, 3, 4, 5], threshold = 4
Output: 3
```

#### Constraints

- `1 <= nums.length <= 100`
- `1 <= nums[i], threshold <= 100`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если серия сломалась на позиции i, может ли хорошая серия начинаться раньше i?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно переменной ширины, где левая граница прыгает сразу в точку поломки.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Иди по массиву: если текущее число больше порога — серии нет; если оно продолжает серию (чётность другая, чем у предыдущего) — растим, иначе серия начинается заново, только если число чётное.

</details>

## Вход в medium

### sliding-window-l2-1 · Patch the Signal

Ориентир: 35 мин · оригинал: [Max Consecutive Ones III](https://leetcode.com/problems/max-consecutive-ones-iii/) (LeetCode, medium)

`patchSignal(bits: number[], k: number): number`

A radio link logs one bit per second in `bits`: `1` means the signal was received, `0` means it was lost. An error-correction code can patch at most `k` lost seconds, turning them into `1`.

Return the length of the longest run of consecutive `1`s you can get after patching at most `k` zeros.

#### Examples

**Example 1**

```
Input:  bits = [1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0], k = 2
Output: 6
```

**Example 2**

```
Input:  bits = [0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 1, 1, 1, 1], k = 3
Output: 10
```

#### Constraints

- `1 <= bits.length <= 10^5`
- `bits[i]` is `0` or `1`
- `0 <= k <= bits.length`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Переформулируй: какой самый длинный подмассив содержит не больше k нулей?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно переменной ширины, состояние — число нулей в окне.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Растим `right`; если нулей в окне стало больше k, сдвигаем `left`, пока их снова не станет k. После этого длина окна — кандидат.

</details>

### sliding-window-l2-2 · Shortest Fundraiser

Ориентир: 35 мин · оригинал: [Minimum Size Subarray Sum](https://leetcode.com/problems/minimum-size-subarray-sum/) (LeetCode, medium)

`shortestFundraiser(target: number, donations: number[]): number`

A charity stream logs `donations` in order; every donation is positive. The organisers want the shortest run of consecutive donations whose total reaches at least `target`.

Return the length of that run, or `0` if even all donations together fall short.

#### Examples

**Example 1**

```
Input:  target = 7, donations = [2, 3, 1, 2, 4, 3]
Output: 2
```

**Example 2**

```
Input:  target = 4, donations = [1, 4, 4]
Output: 1
```

**Example 3**

```
Input:  target = 11, donations = [1, 1, 1, 1, 1, 1, 1, 1]
Output: 0
```

#### Constraints

- `1 <= target <= 10^9`
- `1 <= donations.length <= 10^5`
- `1 <= donations[i] <= 10^4`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Все числа положительны. Что происходит с суммой, когда окно расширяется вправо и когда сужается слева?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно переменной ширины для самого короткого отрезка: растим, пока сумма не дойдёт до цели, затем сжимаем.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Добавляй `donations[right]` к сумме; пока сумма ≥ target — обнови минимум длиной `right - left + 1`, вычти `donations[left]` и сдвинь `left`.

</details>

### sliding-window-l2-3 · Two Baskets

Ориентир: 35 мин · оригинал: [Fruit Into Baskets](https://leetcode.com/problems/fruit-into-baskets/) (LeetCode, medium)

`twoBaskets(trees: number[]): number`

An orchard is a row of trees; `trees[i]` is the kind of fruit on tree `i`. You have two baskets, and each basket holds only one kind of fruit (as much as you like). Starting at any tree, you walk right and pick exactly one fruit from every tree, and you must stop at the first tree whose fruit fits neither basket.

Return the maximum number of fruits you can pick.

#### Examples

**Example 1**

```
Input:  trees = [1, 2, 1]
Output: 3
```

**Example 2**

```
Input:  trees = [0, 1, 2, 2]
Output: 3
```

**Example 3**

```
Input:  trees = [1, 2, 3, 2, 2]
Output: 4
```

#### Constraints

- `1 <= trees.length <= 10^5`
- `0 <= trees[i] < trees.length`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Переформулируй через подмассив: какое условие на подмассив разрешает собрать его целиком?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Окно переменной ширины, состояние — `Map` «вид фрукта → сколько раз в окне».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Добавляй `trees[right]` в `Map`; пока в ней больше двух ключей, уменьшай счётчик `trees[left]`, удаляй ключ при нуле и сдвигай `left`. Длина окна — кандидат.

</details>

---

## Разборы

Открывать после попытки.

### sliding-window-l0-1 · Window Sums

#### Solution

##### Идея

Соседние блоки делят k − 1 элементов. При сдвиге на одну позицию в блок входит один элемент справа и выходит один слева, поэтому новую сумму получаем из старой за O(1). Это шаблон 1 из конспекта «Скользящее окно».

```js
export function windowSums(nums, k) {
  let sum = 0;
  for (let i = 0; i < k; i++) sum += nums[i];
  const out = [sum];
  for (let right = k; right < nums.length; right++) {
    sum += nums[right] - nums[right - k];
    out.push(sum);
  }
  return out;
}
```

#### Why it works

Перед каждым `push` переменная `sum` равна сумме окна `[right - k + 1, right]`: прибавление `nums[right]` и вычитание `nums[right - k]` переводит сумму прошлого окна ровно в сумму нового.

#### Complexity

- Время: O(n) вместо O(n·k).
- Память: O(n − k + 1) на ответ.

#### Common mistakes

- Вычитать `nums[right - k + 1]`: выбрасывается не тот элемент, и окно становится шириной k − 1.
- Забыть первое окно в ответе: массив окажется на один элемент короче.
- Пересчитывать сумму каждого окна через `slice` и `reduce` — верно, но O(n·k).

### sliding-window-l0-2 · Distinct Triples

#### Solution

##### Идея

Подстрок длины 3 ровно n − 2, и у каждой всего три символа. Для такой маленькой ширины состояние окна — это сами три символа: три попарных сравнения. Для большой ширины k понадобилась бы `Map` частот (шаблон с частотами из конспекта «Скользящее окно»).

```js
export function distinctTriples(s) {
  let count = 0;
  for (let i = 2; i < s.length; i++) {
    const a = s[i - 2];
    const b = s[i - 1];
    const c = s[i];
    if (a !== b && b !== c && a !== c) count++;
  }
  return count;
}
```

На LeetCode функция называется `countGoodSubstrings` — переименуй перед отправкой.

#### Why it works

Каждая подстрока длины 3 однозначно задаётся последним индексом i ≥ 2, поэтому цикл перебирает каждую ровно один раз, а три сравнения точно проверяют, что символы различны.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Проверить только соседей (`a !== b && b !== c`): `"aba"` посчитается, хотя первый и третий символы равны.
- Начать цикл с 0 и прочитать `s[-1]`: это `undefined`, и сравнение будет «различны».
- Строка короче 3: ответ 0, цикл не должен выполняться.

### sliding-window-l0-3 · Fairest Team

#### Solution

##### Идея

В отсортированном массиве у лучшей команды очки идут подряд: если между минимумом и максимумом команды есть не взятый игрок, его можно поменять на крайнего, и разброс не вырастет. Значит, достаточно перебрать окна ширины k в отсортированном массиве, а разброс окна — это разность его концов.

```js
export function fairestTeam(scores, k) {
  const sorted = [...scores].sort((a, b) => a - b);
  let best = Infinity;
  for (let i = 0; i + k - 1 < sorted.length; i++) {
    best = Math.min(best, sorted[i + k - 1] - sorted[i]);
  }
  return best;
}
```

На LeetCode функция называется `minimumDifference` — переименуй перед отправкой.

#### Why it works

Для любой команды из k игроков отрезок отсортированного массива между её минимумом и максимумом содержит не меньше k игроков, поэтому окно ширины k внутри него имеет разброс не больше. Значит, минимум по окнам не хуже любой команды.

#### Complexity

- Время: O(n log n) на сортировку.
- Память: O(n) на копию.

#### Common mistakes

- `sort()` без компаратора сортирует числа как строки: `[100, 9]` останется в таком порядке.
- Окно `scores[i + k] - scores[i]`: это k + 1 игроков.
- Искать окно в неотсортированном массиве: игроки команды не обязаны стоять рядом во входе.

### sliding-window-l1-1 · Paint the Fence

#### Solution

##### Идея

Для выбранного отрезка из k досок перекрасить нужно ровно его белые доски. Значит, ответ — минимальное число белых досок среди всех окон ширины k. Счётчик белых обновляется при сдвиге за O(1), как сумма в шаблоне 1 конспекта «Скользящее окно».

```js
export function minRepaints(fence, k) {
  let white = 0;
  for (let i = 0; i < k; i++) if (fence[i] === 'W') white++;
  let best = white;
  for (let right = k; right < fence.length; right++) {
    if (fence[right] === 'W') white++;
    if (fence[right - k] === 'W') white--;
    best = Math.min(best, white);
  }
  return best;
}
```

На LeetCode функция называется `minimumRecolors` — переименуй перед отправкой.

#### Why it works

Счётчик `white` после каждого шага равен числу белых досок в окне `[right - k + 1, right]`, а перекрасить нужно ровно их. Минимум по всем окнам — минимум по всем возможным положениям чёрного отрезка.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Не учесть первое окно в минимуме: если лучшее окно — самое левое, ответ получится больше.
- Считать чёрные доски и возвращать максимум, забыв вычесть из k.
- Окно шириной k + 1 из-за индекса `right - k + 1` при вычитании.

### sliding-window-l1-2 · Digit Windows

#### Solution

##### Идея

Окон всего d − k + 1, где d ≤ 10, поэтому каждое окно можно честно прочитать через `slice`. Скользящее значение (умножить на 10, добавить новую цифру, отнять старшую) тоже работает, но при d ≤ 10 это лишняя сложность. Главное — не делить на ноль: окно `"00"` даёт 0.

```js
export function digitWindows(num, k) {
  const digits = String(num);
  let count = 0;
  for (let i = 0; i + k <= digits.length; i++) {
    const value = Number(digits.slice(i, i + k));
    if (value !== 0 && num % value === 0) count++;
  }
  return count;
}
```

На LeetCode функция называется `divisorSubstrings` — переименуй перед отправкой.

#### Why it works

Цикл перебирает каждое окно из k цифр ровно один раз, `Number` читает его с ведущими нулями правильно, а проверка `value !== 0` исключает деление на ноль, которое в JS дало бы `NaN`, а не ошибку.

#### Complexity

- Время: O(d·k), d ≤ 10 — фактически O(1).
- Память: O(d) на строку.

#### Common mistakes

- Не проверить 0 явно: в JS `num % 0` даёт `NaN`, и окно случайно не посчитается, но на собеседовании и в других языках это деление на ноль.
- Отбрасывать окна с ведущим нулём: `"04"` — это 4, и он может делить число.
- Условие цикла `i + k < digits.length`: последнее окно пропускается.

### sliding-window-l1-3 · Circular Code

#### Solution

##### Идея

Ответ для позиции i — сумма окна из |k| элементов, а окна соседних позиций сдвинуты на один шаг. Кольцо обрабатываем индексами по модулю n: `(j % n + n) % n`. Сначала считаем сумму окна позиции 0, затем при переходе к i + 1 прибавляем элемент, вошедший справа, и вычитаем вышедший слева.

```js
export function circularCode(code, k) {
  const n = code.length;
  const out = new Array(n).fill(0);
  if (k === 0) return out;
  let start = k > 0 ? 1 : n + k; // window of position 0: [start, end]
  let end = k > 0 ? k : n - 1;
  let sum = 0;
  for (let j = start; j <= end; j++) sum += code[j % n];
  for (let i = 0; i < n; i++) {
    out[i] = sum;
    sum -= code[start % n];
    start++;
    end++;
    sum += code[end % n];
  }
  return out;
}
```

На LeetCode функция называется `decrypt` — переименуй перед отправкой.

#### Why it works

Перед записью `out[i]` переменная `sum` равна сумме окна `[start, end]` позиции i: на позиции 0 это проверено напрямую, а сдвиг обеих границ на один шаг переводит окно позиции i в окно позиции i + 1. Взятие по модулю отражает кольцо.

#### Complexity

- Время: O(n).
- Память: O(n) на ответ.

#### Common mistakes

- `j % n` для отрицательного j в JS отрицательно (`-1 % 4 === -1`): для k < 0 окно лучше задавать неотрицательными индексами, как здесь `n + k`.
- Менять `code` на месте: следующие позиции прочитают уже заменённые значения, а замена должна быть одновременной.
- Включить в окно сам элемент i: по условию суммируются только следующие или предыдущие.

### sliding-window-l1-4 · Alternating Streak

#### Solution

##### Идея

Когда серия ломается — число больше порога или та же чётность, что у соседа, — никакая серия, проходящая через точку поломки, невозможна. Поэтому левая граница прыгает сразу туда, а не двигается по одному: это вырожденный случай окна переменной ширины, где состояние — одна длина текущей серии.

```js
export function alternatingStreak(nums, threshold) {
  let best = 0;
  let len = 0; // length of the streak ending at i
  for (let i = 0; i < nums.length; i++) {
    const x = nums[i];
    if (x > threshold) len = 0;
    else if (len > 0 && x % 2 !== nums[i - 1] % 2) len++;
    else len = x % 2 === 0 ? 1 : 0;
    best = Math.max(best, len);
  }
  return best;
}
```

На LeetCode функция называется `longestAlternatingSubarray` — переименуй перед отправкой.

#### Why it works

`len` — длина самой длинной серии, которая заканчивается в i. Если `nums[i]` продолжает серию, заканчивающуюся в i − 1, она растёт на 1; иначе серия, заканчивающаяся в i, может состоять только из `nums[i]`, и только если оно чётное и не больше порога.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- После поломки чётности начинать новую серию с нечётного числа: серия обязана начинаться с чётного.
- Забыть проверку порога для первого элемента серии.
- Вернуть 1, когда нет ни одного чётного числа не выше порога: ответ 0.

### sliding-window-l2-1 · Patch the Signal

#### Solution

##### Идея

Подлатать k нулей — значит найти самый длинный отрезок, где нулей не больше k. Условие монотонно: если отрезок подходит, подходит и любой его подотрезок. Поэтому работает окно переменной ширины из шаблона 2 конспекта «Скользящее окно»: правая граница растёт, левая догоняет, когда нулей стало слишком много.

```js
export function patchSignal(bits, k) {
  let left = 0;
  let zeros = 0;
  let best = 0;
  for (let right = 0; right < bits.length; right++) {
    if (bits[right] === 0) zeros++;
    while (zeros > k) {
      if (bits[left] === 0) zeros--;
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}
```

На LeetCode функция называется `longestOnes` — переименуй перед отправкой.

#### Why it works

После `while` окно `[left, right]` — самое длинное окно с концом в `right`, где нулей не больше k: сдвигать `left` дальше не нужно, а левее его не вернуть, потому что окно с тем же началом и меньшим концом уже нарушало условие. Максимум по всем `right` — ответ.

#### Complexity

- Время: O(n) — каждый индекс один раз входит и один раз выходит из окна.
- Память: O(1).

#### Common mistakes

- `if (zeros > k)` вместо `while`: окно сдвинется на один шаг, но нулей может остаться больше k (если `bits[left]` был единицей).
- Уменьшать `zeros`, не проверив, что выходящий бит — ноль.
- Переборное решение «попробовать каждый набор k нулей» — экспоненциально.

### sliding-window-l2-2 · Shortest Fundraiser

#### Solution

##### Идея

Числа положительные, поэтому сумма окна растёт при расширении и падает при сужении — условие монотонно. Для каждой правой границы нам нужна самая правая левая граница, при которой сумма ещё ≥ target. Это шаблон 3 конспекта «Скользящее окно»: минимум обновляется **внутри** цикла сжатия, пока окно допустимо.

С отрицательными числами окно не работает; тогда нужны префиксные суммы и монотонная очередь (Shortest Subarray with Sum at Least K, hard).

```js
export function shortestFundraiser(target, donations) {
  let left = 0;
  let sum = 0;
  let best = Infinity;
  for (let right = 0; right < donations.length; right++) {
    sum += donations[right];
    while (sum >= target) {
      best = Math.min(best, right - left + 1);
      sum -= donations[left++];
    }
  }
  return best === Infinity ? 0 : best;
}
```

На LeetCode функция называется `minSubArrayLen` — переименуй перед отправкой.

#### Why it works

Для каждого `right` цикл сжатия перебирает все допустимые окна с этим концом, пока они остаются допустимыми, и останавливается на первом недопустимом. Сдвинутая левая граница не нужна следующим `right`: окно с тем же началом и большим концом длиннее уже учтённого.

#### Complexity

- Время: O(n) — каждый индекс один раз входит и один раз выходит.
- Память: O(1).

#### Common mistakes

- Обновлять минимум после цикла `while`: в этот момент сумма окна уже меньше цели, и посчитается недопустимое окно.
- Вернуть `Infinity`, когда подходящего окна нет: по условию ответ 0.
- Применять окно, когда в данных бывают отрицательные числа: условие перестаёт быть монотонным.

### sliding-window-l2-3 · Two Baskets

#### Solution

##### Идея

Собрать можно ровно непрерывный отрезок деревьев, где не больше двух видов фруктов. Значит, задача — самый длинный подмассив с не более чем двумя разными значениями. Это шаблон 2 конспекта «Скользящее окно» с `Map` частот: число разных видов в окне — `map.size`, поэтому ключи с нулевым счётчиком нужно удалять.

```js
export function twoBaskets(trees) {
  const count = new Map(); // kind -> how many in the window
  let left = 0;
  let best = 0;
  for (let right = 0; right < trees.length; right++) {
    count.set(trees[right], (count.get(trees[right]) ?? 0) + 1);
    while (count.size > 2) {
      const kind = trees[left++];
      const c = count.get(kind) - 1;
      if (c === 0) count.delete(kind);
      else count.set(kind, c);
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}
```

На LeetCode функция называется `totalFruit` — переименуй перед отправкой.

#### Why it works

После `while` окно `[left, right]` — самое длинное окно с концом в `right`, где не больше двух видов: сжатие останавливается на первом допустимом начале. Каждое допустимое окно — это ровно путь, при котором обе корзины подходят ко всем деревьям.

#### Complexity

- Время: O(n).
- Память: O(1) — в `Map` не больше трёх ключей.

#### Common mistakes

- Не удалять ключ, когда счётчик стал 0: `count.size` продолжит считать ушедший вид, и окно будет сжиматься лишний раз.
- Хранить только «последние два вида» без счётчиков: при сжатии непонятно, ушёл вид из окна или нет.
- Сжимать по одному шагу через `if` вместо `while` — работает здесь случайно (видов становится не больше трёх), но ломается в общем случае «не больше k видов».
