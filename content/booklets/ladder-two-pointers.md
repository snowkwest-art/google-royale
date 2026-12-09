# Ступени: Два указателя

Дополнительные задачи к теме W2. Решать их необязательно: они не входят в 62 задачи плана, не влияют на КТ и не перерешиваются. Уровни открываются по очереди, любой можно пропустить.

- **Разогрев** (3) — когда открыт узел паттерна: пройдены предпосылки или началась его неделя, что раньше.
- **Лёгкие** (4) — после 2 решённых задач разогрева.
- **Вход в medium** (3) — после 2 решённых лёгких задач.

Конспект темы: [Два указателя](../theory/two-pointers.md)

## Разогрев

### two-pointers-l0-1 · Sorted Pair Exists

Ориентир: 10 мин · своя задача-разминка

`hasPairWithSum(sorted: number[], target: number): boolean`

`sorted` is an array of integers in non-decreasing order. Decide whether two elements at different positions add up to `target`.

Solve it with two pointers that start at both ends and move towards each other, using O(1) extra memory. This drill is the template behind many two-pointer problems.

#### Examples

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

#### Constraints

- `0 <= sorted.length <= 10^5`
- `-10^9 <= sorted[i], target <= 10^9`
- `sorted` is non-decreasing.

#### Hints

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

### two-pointers-l0-2 · Reverse in Place

Ориентир: 10 мин · оригинал: [Reverse String](https://leetcode.com/problems/reverse-string/) (LeetCode, easy)

`reverseInPlace(chars: string[]): void`

`chars` is an array of single-character strings. Reverse it **in place**: change the array itself, return nothing, and use O(1) extra memory.

#### Examples

**Example 1**

```
Input:  chars = ["c", "o", "d", "e"]
Output: chars = ["e", "d", "o", "c"]  (after the call)
```

**Example 2**

```
Input:  chars = ["x"]
Output: chars = ["x"]  (after the call)
```

#### Constraints

- `0 <= chars.length <= 10^5`
- Each element is one printable ASCII character.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какие элементы должны поменяться местами первыми?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя с концов, обмен элементов.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Меняй местами `chars[left]` и `chars[right]`, сдвигай указатели навстречу, пока `left < right`.

</details>

### two-pointers-l0-3 · Evens First

Ориентир: 10 мин · оригинал: [Sort Array By Parity](https://leetcode.com/problems/sort-array-by-parity/) (LeetCode, easy)

`evensFirst(nums: number[]): number[]`

Rearrange `nums` so that all even numbers come before all odd numbers, and return the array. The order inside the even group and inside the odd group does not matter, so several answers can be correct. Try to do it in place.

#### Examples

**Example 1**

```
Input:  nums = [7, 2, 9, 4, 6]
Output: [6, 2, 4, 9, 7]
```

Any order inside the groups is accepted, for example `[4, 2, 6, 9, 7]`.

**Example 2**

```
Input:  nums = [1, 3]
Output: [1, 3]
```

#### Constraints

- `1 <= nums.length <= 10^5`
- `0 <= nums[i] <= 10^9`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Где должны оказаться чётные числа? Что делать с нечётным числом, стоящим слева?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя с концов: левый ищет нечётное, правый — чётное.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока `left < right`: если слева чётное — сдвинь `left`; если справа нечётное — сдвинь `right`; иначе поменяй их местами.

</details>

## Лёгкие

### two-pointers-l1-1 · Push Empty Slots Back

Ориентир: 20 мин · оригинал: [Move Zeroes](https://leetcode.com/problems/move-zeroes/) (LeetCode, easy)

`pushZerosBack(slots: number[]): void`

A parking row is the array `slots`: `0` is an empty slot, any other number is a car's ID. Move all empty slots to the end **in place**, keeping the cars in their original relative order. Return nothing.

#### Examples

**Example 1**

```
Input:  slots = [4, 0, 0, 7, 2]
Output: slots = [4, 7, 2, 0, 0]  (after the call)
```

**Example 2**

```
Input:  slots = [0, 0, 1]
Output: slots = [1, 0, 0]  (after the call)
```

#### Constraints

- `1 <= slots.length <= 10^5`
- `-2^31 <= slots[i] <= 2^31 - 1`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Куда должна встать первая машина? А вторая?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя «читатель и писатель»: один идёт по всем элементам, другой показывает, куда писать следующую машину.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Переписывай каждую ненулевую машину в позицию `write` и увеличивай `write`; в конце заполни остаток нулями.

</details>

### two-pointers-l1-2 · Merge Into the Buffer

Ориентир: 20 мин · оригинал: [Merge Sorted Array](https://leetcode.com/problems/merge-sorted-array/) (LeetCode, easy)

`mergeIntoBuffer(a: number[], m: number, b: number[], n: number): void`

`a` has length `m + n`: its first `m` elements are sorted in non-decreasing order, and the last `n` positions are filler zeros. `b` holds `n` sorted elements.

Merge `b` into `a` **in place** so that `a` becomes one sorted array of length `m + n`. Return nothing.

#### Examples

**Example 1**

```
Input:  a = [4, 9, 0, 0], m = 2, b = [1, 6], n = 2
Output: a = [1, 4, 6, 9]  (after the call)
```

**Example 2**

```
Input:  a = [5, 0], m = 1, b = [5], n = 1
Output: a = [5, 5]  (after the call)
```

#### Constraints

- `a.length == m + n`
- `0 <= m, n <= 10^5`
- `-10^9 <= a[i], b[i] <= 10^9`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если заполнять `a` с начала, что случится с ещё не просмотренными элементами `a`?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Три указателя и заполнение с конца: свободное место как раз в хвосте `a`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Сравни последние непросмотренные элементы `a` и `b`, больший запиши в позицию `write` с конца; когда кончится `b`, остаток `a` уже на месте.

</details>

### two-pointers-l1-3 · Unique Readings

Ориентир: 20 мин · оригинал: [Remove Duplicates from Sorted Array](https://leetcode.com/problems/remove-duplicates-from-sorted-array/) (LeetCode, easy)

`uniqueReadings(readings: number[]): number`

`readings` is sorted in non-decreasing order and may contain repeats. Remove the repeats **in place**: move the distinct values, in order, to the front of the array and return their count `k`. What stays after the first `k` positions does not matter.

The examples show `k` and the first `k` elements after the call.

#### Examples

**Example 1**

```
Input:  readings = [1, 4, 4, 7, 7, 7]
Output: 3, first 3 elements = [1, 4, 7]
```

**Example 2**

```
Input:  readings = [2, 2]
Output: 1, first 1 elements = [2]
```

#### Constraints

- `1 <= readings.length <= 10^5`
- `-10^4 <= readings[i] <= 10^4`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

В отсортированном массиве повторы стоят рядом. Как понять, что значение новое?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Читатель и писатель: `write` — куда ставить следующее новое значение.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Значение новое, если оно отличается от последнего записанного; тогда запиши его в `write` и сдвинь `write`. Ответ — `write`.

</details>

### two-pointers-l1-4 · Hidden in the Message

Ориентир: 20 мин · оригинал: [Is Subsequence](https://leetcode.com/problems/is-subsequence/) (LeetCode, easy)

`isHidden(code: string, message: string): boolean`

A secret `code` is hidden in a `message` if you can delete some characters of the message (possibly none) without reordering the rest and get exactly the code.

Return `true` if `code` is hidden in `message`, and `false` otherwise.

#### Examples

**Example 1**

```
Input:  code = "cat", message = "xcxaxt"
Output: true
```

**Example 2**

```
Input:  code = "tac", message = "cat"
Output: false
```

#### Constraints

- `0 <= code.length <= 100`
- `0 <= message.length <= 10^4`
- Both strings consist of lowercase English letters.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какой символ сообщения стоит использовать для первой буквы кода?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя: по коду и по сообщению. Жадно берём первое подходящее совпадение.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Идём по сообщению; если символ совпал с текущим символом кода — сдвигаем указатель кода. Ответ — дошёл ли указатель кода до конца.

</details>

## Вход в medium

### two-pointers-l2-1 · Sorted Pair Positions

Ориентир: 35 мин · оригинал: [Two Sum II - Input Array Is Sorted](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/) (LeetCode, medium)

`sortedPairPositions(nums: number[], target: number): [number, number]`

`nums` is sorted in non-decreasing order, and exactly one pair of different positions adds up to `target`. Return the two positions as `[i, j]` with `i < j`, **1-based**.

Use only O(1) extra memory.

#### Examples

**Example 1**

```
Input:  nums = [1, 4, 6, 10], target = 10
Output: [2, 3]
```

**Example 2**

```
Input:  nums = [-5, -2, 3, 8], target = 3
Output: [1, 4]
```

#### Constraints

- `2 <= nums.length <= 3 * 10^4`
- `-1000 <= nums[i] <= 1000`
- Exactly one valid pair exists.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Это шаблон Sorted Pair Exists из разогрева, только нужно вернуть позиции.

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя с концов.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Сумма меньше target — сдвигай левый, больше — правый, равна — верни `[left + 1, right + 1]`.

</details>

### two-pointers-l2-2 · Kayak Rental

Ориентир: 35 мин · оригинал: [Boats to Save People](https://leetcode.com/problems/boats-to-save-people/) (LeetCode, medium)

`minKayaks(weights: number[], limit: number): number`

A group rents kayaks. Each kayak carries at most two people, and their total weight must not exceed `limit`. `weights[i]` is the weight of person `i`; nobody is heavier than `limit`.

Return the minimum number of kayaks needed for the whole group.

#### Examples

**Example 1**

```
Input:  weights = [70, 50, 80, 50], limit = 100
Output: 3
```

**Example 2**

```
Input:  weights = [40, 60], limit = 100
Output: 1
```

#### Constraints

- `1 <= weights.length <= 5 * 10^4`
- `1 <= weights[i] <= limit <= 3 * 10^4`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

С кем выгоднее всего посадить самого тяжёлого человека?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Сортировка и два указателя: самый лёгкий и самый тяжёлый.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Тяжёлый плывёт всегда. Если лёгкий помещается к нему — сажай обоих и сдвигай оба указателя, иначе тяжёлый плывёт один. Считай каяки.

</details>

### two-pointers-l2-3 · At Most Twice

Ориентир: 35 мин · оригинал: [Remove Duplicates from Sorted Array II](https://leetcode.com/problems/remove-duplicates-from-sorted-array-ii/) (LeetCode, medium)

`atMostTwice(nums: number[]): number`

`nums` is sorted in non-decreasing order. Rearrange it **in place** so that every value appears at most twice: keep the first two copies of each value, in order, at the front of the array, and return their count `k`.

The examples show `k` and the first `k` elements after the call.

#### Examples

**Example 1**

```
Input:  nums = [4, 4, 4, 4, 9]
Output: 3, first 3 elements = [4, 4, 9]
```

**Example 2**

```
Input:  nums = [1, 2, 2, 2, 3, 3, 3]
Output: 5, first 5 elements = [1, 2, 2, 3, 3]
```

#### Constraints

- `1 <= nums.length <= 3 * 10^4`
- `-10^4 <= nums[i] <= 10^4`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Чем отличается от Unique Readings? Сколько последних записанных значений нужно помнить?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Читатель и писатель; сравниваем с элементом на две позиции раньше писателя.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Записывай `nums[read]`, если `write < 2` или `nums[read] !== nums[write − 2]`.

</details>

---

## Разборы

Открывать после попытки.

### two-pointers-l0-1 · Sorted Pair Exists

#### Solution

##### Идея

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

#### Why it works

Инвариант: если подходящая пара есть, оба её элемента лежат в `[left, right]`. Когда сумма меньше target, `sorted[left]` не может быть в паре ни с одним элементом отрезка — все они не больше `sorted[right]`. Симметрично для `right`. Отрезок сужается, пока пара не найдена или не кончилась.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- `left <= right`: элемент складывается сам с собой, и для `[5]` и target 10 получится `true`.
- Двигать не тот указатель: при маленькой сумме уменьшать `right` — сумма станет ещё меньше.
- Двойной цикл O(n²) там, где массив уже отсортирован.

### two-pointers-l0-2 · Reverse in Place

#### Solution

##### Идея

Первый элемент меняется с последним, второй — с предпоследним и так далее до середины. Обмен в JS удобно писать деструктуризацией: `[a[i], a[j]] = [a[j], a[i]]`. Встроенный `chars.reverse()` делает то же самое, но цель упражнения — шаблон двух указателей.

```js
export function reverseInPlace(chars) {
  let left = 0;
  let right = chars.length - 1;
  while (left < right) {
    [chars[left], chars[right]] = [chars[right], chars[left]];
    left++;
    right--;
  }
}
```

На LeetCode функция называется `reverseString` — переименуй перед отправкой.

#### Why it works

Каждая итерация ставит на финальные места пару симметричных элементов, а внутренняя часть ещё не тронута. Когда указатели встречаются, все пары обменяны.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Вернуть новый массив вместо изменения исходного.
- Идти до конца массива, а не до середины: каждая пара поменяется дважды, и массив вернётся к исходному виду.

### two-pointers-l0-3 · Evens First

#### Solution

##### Идея

Левый указатель отвечает за зону чётных, правый — за зону нечётных. Если слева уже чётное, оно на месте. Если справа уже нечётное — тоже. Иначе слева нечётное, а справа чётное: меняем их, и оба встают на свои места. Это разбиение (partition) — тот же приём, что внутри Quick Sort из W2.

```js
export function evensFirst(nums) {
  let left = 0;
  let right = nums.length - 1;
  while (left < right) {
    if (nums[left] % 2 === 0) left++;
    else if (nums[right] % 2 === 1) right--;
    else {
      [nums[left], nums[right]] = [nums[right], nums[left]];
      left++;
      right--;
    }
  }
  return nums;
}
```

На LeetCode функция называется `sortArrayByParity` — переименуй перед отправкой.

#### Why it works

Инвариант: всё левее `left` — чётные, всё правее `right` — нечётные. Каждая ветка сохраняет его и сдвигает хотя бы один указатель, так что к встрече указателей массив разбит полностью.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Сортировка с компаратором по чётности: верно, но O(n log n).
- Сравнивать с ожидаемым ответом один-в-один: правильных ответов несколько.

### two-pointers-l1-1 · Push Empty Slots Back

#### Solution

##### Идея

`read` проходит массив целиком, `write` указывает на первую свободную позицию для машины. Ненулевой элемент копируем в `write` и сдвигаем `write`. Порядок машин сохраняется, потому что копируем слева направо. Хвост от `write` до конца заполняем нулями.

```js
export function pushZerosBack(slots) {
  let write = 0;
  for (let read = 0; read < slots.length; read++) {
    if (slots[read] !== 0) slots[write++] = slots[read];
  }
  while (write < slots.length) slots[write++] = 0;
}
```

На LeetCode функция называется `moveZeroes` — переименуй перед отправкой.

#### Why it works

Инвариант: `slots[0..write)` — все машины из `slots[0..read)` в исходном порядке. Писатель никогда не обгоняет читателя, поэтому ничего не затирается до прочтения.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- `splice` нуля и `push(0)` в цикле: каждый `splice` сдвигает массив, итого O(n²), а индексы съезжают.
- Менять местами без сохранения порядка машин: условие требует исходный относительный порядок.

### two-pointers-l1-2 · Merge Into the Buffer

#### Solution

##### Идея

Слияние с начала затирало бы элементы `a`, которые ещё не прочитаны. А в конце `a` свободные ячейки. Поэтому сливаем с конца: на каждом шаге самый большой из оставшихся элементов идёт в последнюю свободную позицию. Тот же приём «заполняем с конца», что в Squared Offsets (w02-03).

```js
export function mergeIntoBuffer(a, m, b, n) {
  let i = m - 1;
  let j = n - 1;
  for (let write = m + n - 1; j >= 0; write--) {
    if (i >= 0 && a[i] > b[j]) a[write] = a[i--];
    else a[write] = b[j--];
  }
}
```

На LeetCode функция называется `merge` — переименуй перед отправкой.

#### Why it works

Позиция `write` всегда правее или равна `i`, поэтому запись никогда не затирает непрочитанный элемент `a`. Каждый шаг ставит на место наибольший из оставшихся. Когда `b` исчерпан, оставшиеся элементы `a` уже стоят на своих местах.

#### Complexity

- Время: O(m + n).
- Память: O(1).

#### Common mistakes

- Сливать с начала и затирать элементы `a`.
- Продолжать цикл, пока не кончится `a`, а не `b`: лишняя работа, а при неаккуратных условиях — выход за границы.
- `a.splice(m, n, ...b); a.sort()`: без компаратора сортировка строковая, и это O((m + n) log(m + n)).

### two-pointers-l1-3 · Unique Readings

#### Solution

##### Идея

В отсортированном массиве достаточно сравнивать текущее значение с последним записанным: если они разные, значение встречается впервые. Писатель отстаёт от читателя, поэтому перезапись ничего не теряет.

```js
export function uniqueReadings(readings) {
  let write = 1;
  for (let read = 1; read < readings.length; read++) {
    if (readings[read] !== readings[write - 1]) readings[write++] = readings[read];
  }
  return write;
}
```

На LeetCode функция называется `removeDuplicates` — переименуй перед отправкой.

#### Why it works

Инвариант: `readings[0..write)` — различные значения из `readings[0..read)` в исходном порядке. Новое значение отличается от последнего записанного, потому что массив отсортирован и все повторы идут подряд.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Сравнивать с соседом `readings[read - 1]` после того, как писатель его перезаписал. Здесь это безопасно, но в варианте «не больше двух раз» (two-pointers-l2-3) уже нет.
- `new Set(readings)`: решает другую задачу — не на месте и с O(n) памяти.
- Вернуть сам массив вместо `k`.

### two-pointers-l1-4 · Hidden in the Message

#### Solution

##### Идея

Жадность: для очередной буквы кода выгодно взять самое раннее её вхождение в сообщении — так для остальных букв остаётся больше места. Поэтому один проход по сообщению с указателем на текущую букву кода.

```js
export function isHidden(code, message) {
  let i = 0;
  for (let j = 0; j < message.length && i < code.length; j++) {
    if (message[j] === code[i]) i++;
  }
  return i === code.length;
}
```

На LeetCode функция называется `isSubsequence` — переименуй перед отправкой.

#### Why it works

Если код можно найти в сообщении, то и с самыми ранними совпадениями тоже: замена любого совпадения на более раннее не мешает следующим буквам. Значит, жадный проход находит код всякий раз, когда это возможно.

#### Complexity

- Время: O(n), где n — длина сообщения.
- Память: O(1).

#### Common mistakes

- Искать каждую букву через `indexOf` с начала сообщения: порядок букв теряется.
- Забыть, что пустой код спрятан в любом сообщении.

### two-pointers-l2-1 · Sorted Pair Positions

#### Solution

##### Идея

Хэш-таблица из Two Sum (w01-01) тоже работает, но тратит O(n) памяти. Массив отсортирован, значит, подходит шаблон двух указателей с концов: сумма подсказывает, какой из крайних элементов точно не в паре. Не забудь перевести индексы в счёт с единицы.

```js
export function sortedPairPositions(nums, target) {
  let left = 0;
  let right = nums.length - 1;
  while (left < right) {
    const sum = nums[left] + nums[right];
    if (sum === target) return [left + 1, right + 1];
    if (sum < target) left++;
    else right--;
  }
  return [-1, -1]; // unreachable: exactly one pair exists
}
```

На LeetCode функция называется `twoSum` — переименуй перед отправкой.

#### Why it works

Как в разогреве: при маленькой сумме левый элемент не образует пару ни с кем на отрезке, при большой — правый. Ответ единственный, поэтому указатели остановятся ровно на нём.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Вернуть индексы с нуля: условие требует счёт с единицы.
- Хэш-таблица: верно, но нарушает требование O(1) памяти.
- Бинарный поиск второго элемента для каждого первого — O(n log n), работает, но хуже.

### two-pointers-l2-2 · Kayak Rental

#### Solution

##### Идея

Самый тяжёлый человек точно занимает каяк. Посадить к нему стоит самого лёгкого: если не влезает лёгкий, не влезет никто. Если влезает — выгоднее отдать его именно тяжёлому, чем кому-то, кто и так поместился бы с другими. Сортируем с компаратором и идём двумя указателями.

```js
export function minKayaks(weights, limit) {
  const w = [...weights].sort((a, b) => a - b);
  let light = 0;
  let heavy = w.length - 1;
  let kayaks = 0;
  while (light <= heavy) {
    if (w[light] + w[heavy] <= limit) light++;
    heavy--;
    kayaks++;
  }
  return kayaks;
}
```

На LeetCode функция называется `numRescueBoats` — переименуй перед отправкой.

#### Why it works

Жадный выбор безопасен: в любом оптимальном решении можно поменять напарника самого тяжёлого на самого лёгкого, не увеличив число каяков. Значит, каждый шаг не хуже оптимального, и в сумме получается минимум.

#### Complexity

- Время: O(n log n) на сортировку, сам проход O(n).
- Память: O(n) на копию; O(1), если сортировать вход на месте.

#### Common mistakes

- `sort()` без компаратора: веса сортируются как строки.
- `light < heavy` вместо `<=`: последний человек без пары не получает каяк.
- Сажать вместе двух самых лёгких: это не минимизирует общее число каяков.

### two-pointers-l2-3 · At Most Twice

#### Solution

##### Идея

Обобщение Unique Readings (two-pointers-l1-3): теперь разрешены две копии. Значение можно дописать, если оно отличается от элемента, записанного две позиции назад. Если совпадает — две копии уже есть. Сравниваем именно с записанной частью: исходные элементы могли быть перезаписаны.

```js
export function atMostTwice(nums) {
  let write = 0;
  for (const x of nums) {
    if (write < 2 || x !== nums[write - 2]) nums[write++] = x;
  }
  return write;
}
```

На LeetCode функция называется `removeDuplicates` — переименуй перед отправкой.

#### Why it works

Массив отсортирован, поэтому если `x === nums[write − 2]`, то и `nums[write − 1]` равно x — две копии уже записаны. Иначе копий меньше двух, и x можно дописать. Писатель не обгоняет читателя.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Сравнивать с исходным соседом `nums[read − 2]`: он мог быть перезаписан, и логика ломается.
- Счётчик повторов без сброса при смене значения.
- Решение через `splice` в цикле — O(n²) и сдвиги индексов.
