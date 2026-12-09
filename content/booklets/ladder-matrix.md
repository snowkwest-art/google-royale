# Ступени: Матрицы и симуляция

Дополнительные задачи к теме W0. Решать их необязательно: они не входят в 62 задачи плана, не влияют на КТ и не перерешиваются. Все уровни открыты сразу, любую задачу можно пропустить.

- **Разогрев** — 3
- **Лёгкие** — 3
- **Вход в medium** — 3

## Разогрев

### matrix-l0-1 · Grid Basics

Ориентир: 10 мин · своя задача-разминка

`rowColSums(m: number, n: number, cells: [number, number, number][]): [number[], number[]]`

A warehouse floor is a grid of `m` rows and `n` columns, all cells empty (`0`) at first. `cells` lists deliveries: `[r, c, v]` adds `v` boxes to cell `(r, c)`; a cell can receive several deliveries.

Build the grid, apply the deliveries and return `[rowSums, colSums]`: the number of boxes in each row and in each column.

#### Examples

**Example 1**

```
Input:  m = 2, n = 3, cells = [[0, 0, 5], [1, 2, 4], [0, 2, 1]]
Output: [[6, 4], [5, 0, 5]]
```

**Example 2**

```
Input:  m = 1, n = 1, cells = [[0, 0, 2], [0, 0, 3]]
Output: [[5], [5]]
```

#### Constraints

- `1 <= m, n <= 200`
- `0 <= cells.length <= 10^4`
- `0 <= r < m`, `0 <= c < n`, `1 <= v <= 100`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сначала нужна матрица m×n из нулей. Что должно быть правдой про её строки?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Двумерный массив, где каждая строка — отдельный массив, и два вложенных цикла для сумм.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Создай строки через `Array.from({ length: m }, () => new Array(n).fill(0))`, примени поставки, затем один обход: каждую клетку прибавь и к сумме строки, и к сумме столбца.

</details>

### matrix-l0-2 · Cross Stitch Total

Ориентир: 10 мин · оригинал: [Matrix Diagonal Sum](https://leetcode.com/problems/matrix-diagonal-sum/) (LeetCode, easy)

`diagonalSum(mat: number[][]): number`

An embroidery pattern is a square grid `mat` of size `n × n`; each cell holds the number of stitches. The cross design uses both diagonals: the main one (top-left to bottom-right) and the other one (top-right to bottom-left).

Return the total number of stitches on the two diagonals. When `n` is odd, the centre cell belongs to both diagonals but is stitched only once.

#### Examples

**Example 1**

```
Input:  mat = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
Output: 25
```

**Example 2**

```
Input:  mat = [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]]
Output: 8
```

#### Constraints

- `1 <= n <= 100`
- `mat.length == mat[i].length == n`
- `1 <= mat[i][j] <= 100`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какие индексы у клеток главной диагонали, а какие — у побочной?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Один цикл по строкам: в строке i обе диагонали дают по одной клетке.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Прибавь `mat[i][i]` и `mat[i][n - 1 - i]`; если это одна и та же клетка (`i === n - 1 - i`), прибавь её один раз.

</details>

### matrix-l0-3 · Mirror Negative

Ориентир: 10 мин · оригинал: [Flipping an Image](https://leetcode.com/problems/flipping-an-image/) (LeetCode, easy)

`flipAndInvert(image: number[][]): number[][]`

A black-and-white photo is an `n × n` grid `image` of `0` (white) and `1` (black). To print a mirrored negative, first flip every row horizontally (the row is reversed), then invert every pixel (`0` becomes `1`, `1` becomes `0`).

Return the resulting image. You may change `image` in place and return it.

#### Examples

**Example 1**

```
Input:  image = [[1, 1, 0], [1, 0, 1], [0, 0, 0]]
Output: [[1, 0, 0], [0, 1, 0], [1, 1, 1]]
```

**Example 2**

```
Input:  image = [[1, 1, 0, 0], [1, 0, 0, 1], [0, 1, 1, 1], [1, 0, 1, 0]]
Output: [[1, 1, 0, 0], [0, 1, 1, 0], [0, 0, 0, 1], [1, 0, 1, 0]]
```

#### Constraints

- `1 <= n <= 20`
- `image.length == image[i].length == n`
- `image[i][j]` is `0` or `1`.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Строки обрабатываются независимо. Что происходит с одной строкой?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя с концов строки, как при развороте массива.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Меняй местами `row[l]` и `row[r]` и сразу инвертируй оба (`x ^ 1` или `1 - x`); когда `l === r`, клетку нужно только инвертировать.

</details>

## Лёгкие

### matrix-l1-1 · Pivot the Table

Ориентир: 20 мин · оригинал: [Transpose Matrix](https://leetcode.com/problems/transpose-matrix/) (LeetCode, easy)

`transpose(matrix: number[][]): number[][]`

A report is stored as a table `matrix` with `m` rows and `n` columns. Your manager wants it pivoted: rows become columns and columns become rows.

Return the transposed table of size `n × m`: the value at row `r`, column `c` moves to row `c`, column `r`.

#### Examples

**Example 1**

```
Input:  matrix = [[1, 2, 3], [4, 5, 6]]
Output: [[1, 4], [2, 5], [3, 6]]
```

**Example 2**

```
Input:  matrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
Output: [[1, 4, 7], [2, 5, 8], [3, 6, 9]]
```

#### Constraints

- `1 <= m, n <= 1000`
- `1 <= m * n <= 10^5`
- `-10^9 <= matrix[i][j] <= 10^9`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какого размера ответ, если таблица не квадратная?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Новая матрица n × m и два вложенных цикла.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Создай `n` строк длины `m` через `Array.from` и запиши `out[c][r] = matrix[r][c]` для каждой клетки.

</details>

### matrix-l1-2 · Diagonal Stripes

Ориентир: 20 мин · оригинал: [Toeplitz Matrix](https://leetcode.com/problems/toeplitz-matrix/) (LeetCode, easy)

`isToeplitz(matrix: number[][]): boolean`

A fabric pattern is a grid `matrix` of colour codes. The pattern has proper diagonal stripes if every diagonal running from top-left to bottom-right holds one colour only.

Return `true` if the pattern has proper diagonal stripes, otherwise `false`.

#### Examples

**Example 1**

```
Input:  matrix = [[1, 2, 3, 4], [5, 1, 2, 3], [9, 5, 1, 2]]
Output: true
```

**Example 2**

```
Input:  matrix = [[1, 2], [2, 2]]
Output: false
```

#### Constraints

- `1 <= m, n <= 20`
- `0 <= matrix[i][j] <= 99`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как связаны индексы двух соседних клеток одной диагонали?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Достаточно сравнивать каждую клетку с её соседом сверху-слева.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для всех `r >= 1` и `c >= 1`: если `matrix[r][c] !== matrix[r - 1][c - 1]`, ответ `false`.

</details>

### matrix-l1-3 · Repack the Shelves

Ориентир: 20 мин · оригинал: [Reshape the Matrix](https://leetcode.com/problems/reshape-the-matrix/) (LeetCode, easy)

`reshape(mat: number[][], r: number, c: number): number[][]`

A store keeps products on shelves: `mat` has `m` shelves with `n` products each. The new rack has `r` shelves with `c` places each. Repack the products in reading order (left to right, top to bottom) into the new shape and return it.

If the products do not fill the new rack exactly (`m * n !== r * c`), the repack is impossible: return `mat` unchanged.

#### Examples

**Example 1**

```
Input:  mat = [[1, 2], [3, 4]], r = 1, c = 4
Output: [[1, 2, 3, 4]]
```

**Example 2**

```
Input:  mat = [[1, 2], [3, 4]], r = 2, c = 4
Output: [[1, 2], [3, 4]]
```

#### Constraints

- `1 <= m, n <= 100`
- `-1000 <= mat[i][j] <= 1000`
- `1 <= r, c <= 300`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если выписать все товары в одну строку, где окажется товар с номером k в новой форме?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Один сквозной счётчик k по клеткам в порядке чтения.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Товар номер k попадает в строку `Math.floor(k / c)` и столбец `k % c` новой матрицы.

</details>

## Вход в medium

### matrix-l2-1 · Turn the Photo

Ориентир: 35 мин · оригинал: [Rotate Image](https://leetcode.com/problems/rotate-image/) (LeetCode, medium)

`rotateInPlace(matrix: number[][]): void`

A photo editor stores a square photo as an `n × n` grid `matrix`. Rotate the photo by 90 degrees clockwise **in place**: change `matrix` itself, return nothing, and do not allocate another `n × n` grid.

#### Examples

**Example 1**

```
Input:  matrix = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
Output: matrix = [[7, 4, 1], [8, 5, 2], [9, 6, 3]]  (after the call)
```

**Example 2**

```
Input:  matrix = [[5, 1, 9, 11], [2, 4, 8, 10], [13, 3, 6, 7], [15, 14, 12, 16]]
Output: matrix = [[15, 13, 2, 5], [14, 3, 4, 1], [12, 6, 8, 9], [16, 7, 10, 11]]  (after the call)
```

#### Constraints

- `1 <= n <= 20`
- `matrix.length == matrix[i].length == n`
- `-1000 <= matrix[i][j] <= 1000`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Куда переезжает первая строка при повороте по часовой стрелке? А первый столбец?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Поворот раскладывается на две простые операции над матрицей, каждая из которых делается на месте.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Сначала транспонируй (обменивай `matrix[r][c]` и `matrix[c][r]` только для `c > r`), затем разверни каждую строку.

</details>

### matrix-l2-2 · Blackout Crosses

Ориентир: 35 мин · оригинал: [Set Matrix Zeroes](https://leetcode.com/problems/set-matrix-zeroes/) (LeetCode, medium)

`zeroCrosses(matrix: number[][]): void`

A city grid `matrix` stores the power level of each block. A `0` means a broken substation: the whole row and the whole column of that block lose power.

Set to `0` every cell whose row or column contained a `0` in the original grid. Change `matrix` in place and return nothing.

#### Examples

**Example 1**

```
Input:  matrix = [[1, 1, 1], [1, 0, 1], [1, 1, 1]]
Output: matrix = [[1, 0, 1], [0, 0, 0], [1, 0, 1]]  (after the call)
```

**Example 2**

```
Input:  matrix = [[0, 1, 2, 0], [3, 4, 5, 2], [1, 3, 1, 5]]
Output: matrix = [[0, 0, 0, 0], [0, 4, 5, 0], [0, 3, 1, 0]]  (after the call)
```

#### Constraints

- `1 <= m, n <= 200`
- `-2^31 <= matrix[i][j] <= 2^31 - 1`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Что пойдёт не так, если обнулять строку и столбец сразу, как только встретил ноль?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два прохода: сначала запомнить, какие строки и столбцы нужно обнулить, потом обнулить.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Отметь строки и столбцы с нулями в двух массивах флагов, затем вторым обходом обнули клетку, если флаг стоит у её строки или столбца.

</details>

### matrix-l2-3 · Spiral Seating

Ориентир: 35 мин · оригинал: [Spiral Matrix II](https://leetcode.com/problems/spiral-matrix-ii/) (LeetCode, medium)

`spiralFill(n: number): number[][]`

A square hall has `n × n` seats. Guests get numbers `1` to `n²` and are seated in a clockwise spiral: along the top row from the left, down the right column, back along the bottom row, up the left column, then the same again one ring inside, until every seat is taken.

Return the seating plan as an `n × n` grid of guest numbers.

#### Examples

**Example 1**

```
Input:  n = 3
Output: [[1, 2, 3], [8, 9, 4], [7, 6, 5]]
```

**Example 2**

```
Input:  n = 1
Output: [[1]]
```

#### Constraints

- `1 <= n <= 20`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Спираль — это кольца. Чем одно кольцо отличается от следующего внутреннего?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Четыре границы: верхняя и нижняя строки, левый и правый столбцы ещё не заполненной части.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Заполни верхнюю строку и сдвинь `top` вниз, правый столбец — сдвинь `right` влево, нижнюю строку — сдвинь `bottom` вверх, левый столбец — сдвинь `left` вправо; повторяй, пока `top <= bottom` и `left <= right`.

</details>

---

## Разборы

Открывать после попытки.

### matrix-l0-1 · Grid Basics

#### Solution

##### Идея

Матрица в JS — массив строк, и каждая строка обязана быть **своим** массивом. `new Array(m).fill(new Array(n).fill(0))` кладёт в каждую позицию одну и ту же строку: запись в одну клетку меняет весь столбец. Поэтому строки создаём фабрикой в `Array.from`. Дальше один обход: клетка `(r, c)` добавляется к `rowSums[r]` и к `colSums[c]` (см. TIH Matrix из теории W0).

```js
export function rowColSums(m, n, cells) {
  const grid = Array.from({ length: m }, () => new Array(n).fill(0));
  for (const [r, c, v] of cells) grid[r][c] += v;
  const rowSums = new Array(m).fill(0);
  const colSums = new Array(n).fill(0);
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      rowSums[r] += grid[r][c];
      colSums[c] += grid[r][c];
    }
  }
  return [rowSums, colSums];
}
```

#### Why it works

Каждая клетка посещается один раз и попадает ровно в одну строку и один столбец, поэтому каждая сумма собирает именно свои клетки.

#### Complexity

- Время: O(m·n + k), k — число поставок.
- Память: O(m·n) на матрицу.

#### Common mistakes

- `new Array(m).fill(new Array(n).fill(0))` — все строки один и тот же массив: поставка в одну клетку появляется во всех строках.
- Перепутать `grid[r][c]` и `grid[c][r]`: на квадратной матрице незаметно, при m ≠ n — выход за границы.
- Перезаписать клетку (`=`) вместо добавления (`+=`), когда поставок в клетку несколько.

### matrix-l0-2 · Cross Stitch Total

#### Solution

##### Идея

На главной диагонали номер строки равен номеру столбца: `(i, i)`. На побочной сумма индексов равна `n − 1`: `(i, n − 1 − i)`. Значит, в каждой строке ровно две диагональные клетки, и обходить всю матрицу не нужно. Они совпадают только в центре при нечётном n (см. TIH Matrix из теории W0).

```js
export function diagonalSum(mat) {
  const n = mat.length;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += mat[i][i];
    if (i !== n - 1 - i) sum += mat[i][n - 1 - i];
  }
  return sum;
}
```

#### Why it works

Каждая строка содержит по одной клетке каждой диагонали, поэтому цикл по строкам перебирает все диагональные клетки. Проверка `i !== n - 1 - i` исключает повтор единственной общей клетки.

#### Complexity

- Время: O(n) — по две клетки на строку.
- Память: O(1).

#### Common mistakes

- Посчитать центр дважды при нечётном n.
- Обойти все n² клеток с проверкой «на диагонали ли» — верно, но в n раз медленнее.
- Вычесть центр «на всякий случай» и при чётном n: там общей клетки нет.

### matrix-l0-3 · Mirror Negative

#### Solution

##### Идея

Каждая строка — отдельная задача «развернуть массив». Разворот делаем двумя указателями, а инверсию — в тот же момент: значение, которое переезжает на новое место, сразу заменяем на противоположное. Средняя клетка строки нечётной длины никуда не переезжает, но инвертируется.

```js
export function flipAndInvert(image) {
  for (const row of image) {
    let l = 0;
    let r = row.length - 1;
    while (l <= r) {
      const left = row[l] ^ 1;
      const right = row[r] ^ 1;
      row[l] = right;
      row[r] = left;
      l++;
      r--;
    }
  }
  return image;
}
```

На LeetCode функция называется `flipAndInvertImage` — переименуй перед отправкой.

#### Why it works

После шага с указателями l и r обе клетки стоят на своих итоговых местах с инвертированными значениями. Условие `l <= r` захватывает и среднюю клетку, где обмен с самой собой оставляет только инверсию.

#### Complexity

- Время: O(n²) — каждая клетка один раз.
- Память: O(1), меняем на месте.

#### Common mistakes

- Условие `l < r`: средняя клетка строки нечётной длины останется неинвертированной.
- Инвертировать до обмена и ещё раз после — двойная инверсия возвращает исходное значение.
- `~x` вместо `x ^ 1`: побитовое НЕ даёт -1 и -2, а не 1 и 0.

### matrix-l1-1 · Pivot the Table

#### Solution

##### Идея

Транспонирование меняет местами индексы: клетка `(r, c)` переезжает в `(c, r)`. У неквадратной матрицы меняется и форма: m × n превращается в n × m, поэтому на месте не получится — нужна новая матрица. Строки создаём фабрикой в `Array.from`, чтобы они не делили один массив (см. TIH Matrix из теории W0).

```js
export function transpose(matrix) {
  const m = matrix.length;
  const n = matrix[0].length;
  const out = Array.from({ length: n }, () => new Array(m));
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) out[c][r] = matrix[r][c];
  }
  return out;
}
```

#### Why it works

Каждая клетка исходной матрицы записывается ровно в одну клетку ответа, и это отображение взаимно однозначно: размеры n × m совпадают с числом исходных клеток.

#### Complexity

- Время: O(m·n).
- Память: O(m·n) на ответ.

#### Common mistakes

- Создать ответ размера m × n вместо n × m — для неквадратной матрицы выход за границы.
- Транспонировать на месте обменом `matrix[r][c]` и `matrix[c][r]`: работает только для квадратной матрицы.
- Обменивать по всем парам (r, c), а не только над диагональю: каждая пара поменяется дважды.

### matrix-l1-2 · Diagonal Stripes

#### Solution

##### Идея

Сосед клетки `(r, c)` по диагонали вверх-влево — `(r − 1, c − 1)`. Если каждая клетка равна такому соседу, то по цепочке все клетки диагонали равны первой. Поэтому не нужно собирать диагонали отдельно: один обход матрицы со сравнением с соседом. Клетки первой строки и первого столбца — начала диагоналей, их сравнивать не с чем.

```js
export function isToeplitz(matrix) {
  for (let r = 1; r < matrix.length; r++) {
    for (let c = 1; c < matrix[0].length; c++) {
      if (matrix[r][c] !== matrix[r - 1][c - 1]) return false;
    }
  }
  return true;
}
```

На LeetCode функция называется `isToeplitzMatrix` — переименуй перед отправкой.

#### Why it works

Равенство «клетка = сосед сверху-слева» для всех клеток вне первой строки и столбца по транзитивности означает, что каждая диагональ равна своей первой клетке. И наоборот: любое нарушение даёт две соседние клетки диагонали с разными цветами.

#### Complexity

- Время: O(m·n).
- Память: O(1).

#### Common mistakes

- Начать циклы с 0 и обратиться к `matrix[-1]` — это `undefined`, и чтение `[c - 1]` упадёт.
- Сравнивать с соседом сверху-справа: это диагонали другого направления.
- Собирать каждую диагональ в отдельный массив — верно, но лишняя память.

### matrix-l1-3 · Repack the Shelves

#### Solution

##### Идея

В порядке чтения у каждой клетки есть сквозной номер. В матрице шириной n у клетки `(i, j)` номер `k = i·n + j`, а обратно: `i = ⌊k / n⌋`, `j = k mod n`. Значит, достаточно идти по исходной матрице, считать k и класть значение в клетку `(⌊k / c⌋, k mod c)` новой матрицы. Промежуточный плоский массив не нужен.

```js
export function reshape(mat, r, c) {
  const m = mat.length;
  const n = mat[0].length;
  if (m * n !== r * c) return mat;
  const out = Array.from({ length: r }, () => new Array(c));
  let k = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      out[Math.floor(k / c)][k % c] = mat[i][j];
      k++;
    }
  }
  return out;
}
```

На LeetCode функция называется `matrixReshape` — переименуй перед отправкой.

#### Why it works

Обе матрицы нумеруют клетки в одном порядке чтения, а формулы `⌊k / c⌋` и `k mod c` взаимно однозначно переводят номер k в клетку r × c. Поэтому каждый товар попадает на своё место и порядок сохраняется.

#### Complexity

- Время: O(m·n).
- Память: O(r·c) на ответ.

#### Common mistakes

- Делить на n (ширину старой матрицы), а не на c (ширину новой).
- Забыть проверку `m * n !== r * c` и вернуть матрицу с `undefined` или потерянными товарами.
- Копировать матрицу, когда перепаковка невозможна: условие просит вернуть исходную `mat`. Копия пройдёт и здесь, и на LeetCode, но это лишняя работа и память.

### matrix-l2-1 · Turn the Photo

#### Solution

##### Идея

При повороте по часовой стрелке клетка `(r, c)` переезжает в `(c, n − 1 − r)`. Это две операции подряд:

1. Транспонирование: `(r, c) → (c, r)`. На месте это обмен пар над и под диагональю.
2. Разворот каждой строки: `(c, r) → (c, n − 1 − r)`. На месте это два указателя.

Обе операции работают на месте, поэтому дополнительная матрица не нужна. Транспонирование и обход по слоям разобраны в TIH Matrix из теории W0. Второй способ — поворачивать по слоям, переставляя по четыре клетки за раз; он короче по числу записей, но в нём легко ошибиться в индексах.

```js
export function rotateInPlace(matrix) {
  const n = matrix.length;
  for (let r = 0; r < n; r++) {
    for (let c = r + 1; c < n; c++) {
      [matrix[r][c], matrix[c][r]] = [matrix[c][r], matrix[r][c]];
    }
  }
  for (const row of matrix) row.reverse();
}
```

На LeetCode функция называется `rotate` — переименуй перед отправкой.

#### Why it works

Транспонирование отправляет `(r, c)` в `(c, r)`, разворот строки — `(c, r)` в `(c, n − 1 − r)`. Композиция даёт ровно формулу поворота по часовой стрелке. Обмен только при `c > r` гарантирует, что каждая пара меняется один раз.

#### Complexity

- Время: O(n²).
- Память: O(1) — всё на месте.

#### Common mistakes

- Обменивать при всех `c`, а не только при `c > r`: каждая пара поменяется дважды, и матрица останется прежней.
- Развернуть столбцы вместо строк — получится поворот против часовой стрелки.
- Собрать новую матрицу и присвоить `matrix = rotated`: вызывающий код увидит старую матрицу.

### matrix-l2-2 · Blackout Crosses

#### Solution

##### Идея

Если обнулять сразу, новые нули выглядят как исходные, и на следующих клетках крест «расползается» по всей матрице. Поэтому разделяем «найти» и «изменить»:

1. Первый проход отмечает строки и столбцы, где есть ноль (`zeroRow[r]`, `zeroCol[c]`).
2. Второй проход обнуляет клетку, если отмечена её строка или столбец.

Память O(m + n). На собеседовании часто спрашивают продолжение с памятью O(1): флаги хранят в самой матрице — в первой строке и первом столбце, а отдельной переменной запоминают, был ли ноль в первом столбце. Тогда важно обнулять первую строку и столбец последними.

```js
export function zeroCrosses(matrix) {
  const m = matrix.length;
  const n = matrix[0].length;
  const zeroRow = new Array(m).fill(false);
  const zeroCol = new Array(n).fill(false);
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c] === 0) {
        zeroRow[r] = true;
        zeroCol[c] = true;
      }
    }
  }
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (zeroRow[r] || zeroCol[c]) matrix[r][c] = 0;
    }
  }
}
```

На LeetCode функция называется `setZeroes` — переименуй перед отправкой.

#### Why it works

Флаги собираются по исходной матрице до любых изменений, поэтому отмечены ровно строки и столбцы с исходными нулями. Второй проход обнуляет ровно клетки этих строк и столбцов.

#### Complexity

- Время: O(m·n) — два прохода.
- Память: O(m + n) на флаги; O(1) в продолжении с флагами в первой строке и столбце.

#### Common mistakes

- Обнулять в том же проходе, где ищешь нули: новые нули запустят новые кресты.
- В версии O(1) обнулить первую строку раньше остальных клеток — флаги столбцов потеряются.
- В версии O(1) хранить флаг первой строки и первого столбца в одной клетке `[0][0]`: они перепутаются.

### matrix-l2-3 · Spiral Seating

#### Solution

##### Идея

Держим границы незаполненного прямоугольника: `top`, `bottom`, `left`, `right`. Каждая сторона кольца заполняется одним циклом, после чего её граница сдвигается внутрь. Так не нужно проверять, занята ли клетка: всё, что за границами, уже заполнено.

Перед нижней строкой и левым столбцом снова проверяем `top <= bottom` и `left <= right`. В квадрате эти проверки не срабатывают: когда кольца кончаются, циклы последних сторон просто не выполняются. Но в прямоугольнике m × n после верхней строки и правого столбца может остаться пустой диапазон, и без проверок нижняя строка или левый столбец пройдутся второй раз в обратную сторону.

Spiral Matrix в W13 — тот же обход по границам, только клетки читаются, а не записываются, и матрица там прямоугольная. Поэтому проверки держим и здесь: тогда код переносится на неё без изменений.

```js
export function spiralFill(n) {
  const out = Array.from({ length: n }, () => new Array(n).fill(0));
  let top = 0;
  let bottom = n - 1;
  let left = 0;
  let right = n - 1;
  let next = 1;
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) out[top][c] = next++;
    top++;
    for (let r = top; r <= bottom; r++) out[r][right] = next++;
    right--;
    if (top <= bottom) {
      for (let c = right; c >= left; c--) out[bottom][c] = next++;
      bottom--;
    }
    if (left <= right) {
      for (let r = bottom; r >= top; r--) out[r][left] = next++;
      left++;
    }
  }
  return out;
}
```

На LeetCode функция называется `generateMatrix` — переименуй перед отправкой.

#### Why it works

Инвариант: всё вне прямоугольника `[top..bottom] × [left..right]` уже заполнено по спирали, а внутри пусто. Каждый цикл заполняет одну сторону прямоугольника и сдвигает её границу, сохраняя инвариант; когда прямоугольник пуст, заполнены все n² клеток.

#### Complexity

- Время: O(n²) — каждая клетка один раз.
- Память: O(1) кроме ответа.

#### Common mistakes

- Убрать проверки `top <= bottom` и `left <= right`, потому что на квадрате всё работает: в Spiral Matrix (m × n, W13) последняя строка или столбец прочитается дважды.
- Сдвигать границу до цикла по стороне, а не после: углы пропускаются или заполняются дважды.
- Создать строки через `fill` одним массивом: все строки окажутся одной и той же.
