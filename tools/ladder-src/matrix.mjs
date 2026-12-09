// Ladder: matrices and simulation (W0). Edit here, then run: node tools/build-ladder.mjs matrix
// No conspectus for this pattern: explanations point to TIH Matrix from the W0 theory.

const transposeOf = (m) => m[0].map((_, c) => m.map((row) => row[c]));

export default [
  // ---------- L0: разогрев ----------
  {
    level: 0, order: 1, slug: 'grid-basics', title: 'Grid Basics',
    fn: 'rowColSums', params: ['m', 'n', 'cells'],
    signature: 'rowColSums(m: number, n: number, cells: [number, number, number][]): [number[], number[]]',
    statement: `
A warehouse floor is a grid of \`m\` rows and \`n\` columns, all cells empty (\`0\`) at first. \`cells\` lists deliveries: \`[r, c, v]\` adds \`v\` boxes to cell \`(r, c)\`; a cell can receive several deliveries.

Build the grid, apply the deliveries and return \`[rowSums, colSums]\`: the number of boxes in each row and in each column.`,
    constraints: ['`1 <= m, n <= 200`', '`0 <= cells.length <= 10^4`', '`0 <= r < m`, `0 <= c < n`, `1 <= v <= 100`'],
    hints: [
      'Сначала нужна матрица m×n из нулей. Что должно быть правдой про её строки?',
      'Двумерный массив, где каждая строка — отдельный массив, и два вложенных цикла для сумм.',
      'Создай строки через `Array.from({ length: m }, () => new Array(n).fill(0))`, примени поставки, затем один обход: каждую клетку прибавь и к сумме строки, и к сумме столбца.',
    ],
    solution: `
### Идея

Матрица в JS — массив строк, и каждая строка обязана быть **своим** массивом. \`new Array(m).fill(new Array(n).fill(0))\` кладёт в каждую позицию одну и ту же строку: запись в одну клетку меняет весь столбец. Поэтому строки создаём фабрикой в \`Array.from\`. Дальше один обход: клетка \`(r, c)\` добавляется к \`rowSums[r]\` и к \`colSums[c]\` (см. TIH Matrix из теории W0).`,
    code: `export function rowColSums(m, n, cells) {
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
}`,
    why: 'Каждая клетка посещается один раз и попадает ровно в одну строку и один столбец, поэтому каждая сумма собирает именно свои клетки.',
    complexity: ['Время: O(m·n + k), k — число поставок.', 'Память: O(m·n) на матрицу.'],
    mistakes: [
      '`new Array(m).fill(new Array(n).fill(0))` — все строки один и тот же массив: поставка в одну клетку появляется во всех строках.',
      'Перепутать `grid[r][c]` и `grid[c][r]`: на квадратной матрице незаметно, при m ≠ n — выход за границы.',
      'Перезаписать клетку (`=`) вместо добавления (`+=`), когда поставок в клетку несколько.',
    ],
    cases: [
      { name: 'example-two-by-three', example: true, args: [2, 3, [[0, 0, 5], [1, 2, 4], [0, 2, 1]]], expected: [[6, 4], [5, 0, 5]] },
      { name: 'example-repeat-cell', example: true, args: [1, 1, [[0, 0, 2], [0, 0, 3]]], expected: [[5], [5]] },
      { name: 'no-deliveries', args: [2, 2, []], expected: [[0, 0], [0, 0]] },
      { name: 'tall', args: [3, 1, [[2, 0, 7]]], expected: [[0, 0, 7], [7]] },
      { name: 'shared-row-trap', args: [3, 2, [[0, 1, 1]]], expected: [[1, 0, 0], [0, 1]] },
    ],
    // Independent of the reference: sums straight from the deliveries, no grid at all.
    check: (m, n, cells) => {
      const rows = new Array(m).fill(0);
      const cols = new Array(n).fill(0);
      for (const [r, c, v] of cells) { rows[r] += v; cols[c] += v; }
      return [rows, cols];
    },
  },
  {
    level: 0, order: 2, slug: 'matrix-diagonal-sum', title: 'Cross Stitch Total',
    fn: 'diagonalSum', params: ['mat'],
    signature: 'diagonalSum(mat: number[][]): number',
    statement: `
An embroidery pattern is a square grid \`mat\` of size \`n × n\`; each cell holds the number of stitches. The cross design uses both diagonals: the main one (top-left to bottom-right) and the other one (top-right to bottom-left).

Return the total number of stitches on the two diagonals. When \`n\` is odd, the centre cell belongs to both diagonals but is stitched only once.`,
    constraints: ['`1 <= n <= 100`', '`mat.length == mat[i].length == n`', '`1 <= mat[i][j] <= 100`'],
    hints: [
      'Какие индексы у клеток главной диагонали, а какие — у побочной?',
      'Один цикл по строкам: в строке i обе диагонали дают по одной клетке.',
      'Прибавь `mat[i][i]` и `mat[i][n - 1 - i]`; если это одна и та же клетка (`i === n - 1 - i`), прибавь её один раз.',
    ],
    solution: `
### Идея

На главной диагонали номер строки равен номеру столбца: \`(i, i)\`. На побочной сумма индексов равна \`n − 1\`: \`(i, n − 1 − i)\`. Значит, в каждой строке ровно две диагональные клетки, и обходить всю матрицу не нужно. Они совпадают только в центре при нечётном n (см. TIH Matrix из теории W0).`,
    code: `export function diagonalSum(mat) {
  const n = mat.length;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += mat[i][i];
    if (i !== n - 1 - i) sum += mat[i][n - 1 - i];
  }
  return sum;
}`,
    why: 'Каждая строка содержит по одной клетке каждой диагонали, поэтому цикл по строкам перебирает все диагональные клетки. Проверка `i !== n - 1 - i` исключает повтор единственной общей клетки.',
    complexity: ['Время: O(n) — по две клетки на строку.', 'Память: O(1).'],
    mistakes: [
      'Посчитать центр дважды при нечётном n.',
      'Обойти все n² клеток с проверкой «на диагонали ли» — верно, но в n раз медленнее.',
      'Вычесть центр «на всякий случай» и при чётном n: там общей клетки нет.',
    ],
    cases: [
      { name: 'example-three', example: true, args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], expected: 25 },
      { name: 'example-four-ones', example: true, args: [[[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]]], expected: 8 },
      { name: 'single', args: [[[5]]], expected: 5 },
      { name: 'two', args: [[[2, 3], [4, 5]]], expected: 14 },
      { name: 'five', args: [[[1, 2, 3, 4, 5], [6, 7, 8, 9, 10], [11, 12, 13, 14, 15], [16, 17, 18, 19, 20], [21, 22, 23, 24, 25]]], expected: 117 },
    ],
    check: (mat) => {
      const n = mat.length;
      const cells = new Set();
      for (let i = 0; i < n; i++) { cells.add(`${i},${i}`); cells.add(`${i},${n - 1 - i}`); }
      return [...cells].reduce((s, key) => { const [r, c] = key.split(',').map(Number); return s + mat[r][c]; }, 0);
    },
  },
  {
    level: 0, order: 3, slug: 'flipping-an-image', title: 'Mirror Negative', leetcodeName: 'flipAndInvertImage',
    fn: 'flipAndInvert', params: ['image'],
    signature: 'flipAndInvert(image: number[][]): number[][]',
    statement: `
A black-and-white photo is an \`n × n\` grid \`image\` of \`0\` (white) and \`1\` (black). To print a mirrored negative, first flip every row horizontally (the row is reversed), then invert every pixel (\`0\` becomes \`1\`, \`1\` becomes \`0\`).

Return the resulting image. You may change \`image\` in place and return it.`,
    constraints: ['`1 <= n <= 20`', '`image.length == image[i].length == n`', '`image[i][j]` is `0` or `1`.'],
    hints: [
      'Строки обрабатываются независимо. Что происходит с одной строкой?',
      'Два указателя с концов строки, как при развороте массива.',
      'Меняй местами `row[l]` и `row[r]` и сразу инвертируй оба (`x ^ 1` или `1 - x`); когда `l === r`, клетку нужно только инвертировать.',
    ],
    solution: `
### Идея

Каждая строка — отдельная задача «развернуть массив». Разворот делаем двумя указателями, а инверсию — в тот же момент: значение, которое переезжает на новое место, сразу заменяем на противоположное. Средняя клетка строки нечётной длины никуда не переезжает, но инвертируется.`,
    code: `export function flipAndInvert(image) {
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
}`,
    why: 'После шага с указателями l и r обе клетки стоят на своих итоговых местах с инвертированными значениями. Условие `l <= r` захватывает и среднюю клетку, где обмен с самой собой оставляет только инверсию.',
    complexity: ['Время: O(n²) — каждая клетка один раз.', 'Память: O(1), меняем на месте.'],
    mistakes: [
      'Условие `l < r`: средняя клетка строки нечётной длины останется неинвертированной.',
      'Инвертировать до обмена и ещё раз после — двойная инверсия возвращает исходное значение.',
      '`~x` вместо `x ^ 1`: побитовое НЕ даёт -1 и -2, а не 1 и 0.',
    ],
    cases: [
      { name: 'example-three', example: true, args: [[[1, 1, 0], [1, 0, 1], [0, 0, 0]]], expected: [[1, 0, 0], [0, 1, 0], [1, 1, 1]] },
      { name: 'example-four', example: true, args: [[[1, 1, 0, 0], [1, 0, 0, 1], [0, 1, 1, 1], [1, 0, 1, 0]]], expected: [[1, 1, 0, 0], [0, 1, 1, 0], [0, 0, 0, 1], [1, 0, 1, 0]] },
      { name: 'single-white', args: [[[0]]], expected: [[1]] },
      { name: 'single-black', args: [[[1]]], expected: [[0]] },
      { name: 'two', args: [[[1, 0], [1, 1]]], expected: [[1, 0], [0, 0]] },
    ],
    check: (image) => image.map((row) => [...row].reverse().map((x) => 1 - x)),
  },

  // ---------- L1: лёгкие ----------
  {
    level: 1, order: 1, slug: 'transpose-matrix', title: 'Pivot the Table',
    fn: 'transpose', params: ['matrix'],
    signature: 'transpose(matrix: number[][]): number[][]',
    statement: `
A report is stored as a table \`matrix\` with \`m\` rows and \`n\` columns. Your manager wants it pivoted: rows become columns and columns become rows.

Return the transposed table of size \`n × m\`: the value at row \`r\`, column \`c\` moves to row \`c\`, column \`r\`.`,
    constraints: ['`1 <= m, n <= 1000`', '`1 <= m * n <= 10^5`', '`-10^9 <= matrix[i][j] <= 10^9`'],
    hints: [
      'Какого размера ответ, если таблица не квадратная?',
      'Новая матрица n × m и два вложенных цикла.',
      'Создай `n` строк длины `m` через `Array.from` и запиши `out[c][r] = matrix[r][c]` для каждой клетки.',
    ],
    solution: `
### Идея

Транспонирование меняет местами индексы: клетка \`(r, c)\` переезжает в \`(c, r)\`. У неквадратной матрицы меняется и форма: m × n превращается в n × m, поэтому на месте не получится — нужна новая матрица. Строки создаём фабрикой в \`Array.from\`, чтобы они не делили один массив (см. TIH Matrix из теории W0).`,
    code: `export function transpose(matrix) {
  const m = matrix.length;
  const n = matrix[0].length;
  const out = Array.from({ length: n }, () => new Array(m));
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) out[c][r] = matrix[r][c];
  }
  return out;
}`,
    why: 'Каждая клетка исходной матрицы записывается ровно в одну клетку ответа, и это отображение взаимно однозначно: размеры n × m совпадают с числом исходных клеток.',
    complexity: ['Время: O(m·n).', 'Память: O(m·n) на ответ.'],
    mistakes: [
      'Создать ответ размера m × n вместо n × m — для неквадратной матрицы выход за границы.',
      'Транспонировать на месте обменом `matrix[r][c]` и `matrix[c][r]`: работает только для квадратной матрицы.',
      'Обменивать по всем парам (r, c), а не только над диагональю: каждая пара поменяется дважды.',
    ],
    cases: [
      { name: 'example-wide', example: true, args: [[[1, 2, 3], [4, 5, 6]]], expected: [[1, 4], [2, 5], [3, 6]] },
      { name: 'example-square', example: true, args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], expected: [[1, 4, 7], [2, 5, 8], [3, 6, 9]] },
      { name: 'single', args: [[[7]]], expected: [[7]] },
      { name: 'one-row', args: [[[1, 2, 3, 4]]], expected: [[1], [2], [3], [4]] },
      { name: 'one-column', args: [[[1], [2], [3]]], expected: [[1, 2, 3]] },
      { name: 'negatives', args: [[[-1, 0], [5, -9]]], expected: [[-1, 5], [0, -9]] },
    ],
    check: transposeOf,
  },
  {
    level: 1, order: 2, slug: 'toeplitz-matrix', title: 'Diagonal Stripes', leetcodeName: 'isToeplitzMatrix',
    fn: 'isToeplitz', params: ['matrix'],
    signature: 'isToeplitz(matrix: number[][]): boolean',
    statement: `
A fabric pattern is a grid \`matrix\` of colour codes. The pattern has proper diagonal stripes if every diagonal running from top-left to bottom-right holds one colour only.

Return \`true\` if the pattern has proper diagonal stripes, otherwise \`false\`.`,
    constraints: ['`1 <= m, n <= 20`', '`0 <= matrix[i][j] <= 99`'],
    hints: [
      'Как связаны индексы двух соседних клеток одной диагонали?',
      'Достаточно сравнивать каждую клетку с её соседом сверху-слева.',
      'Для всех `r >= 1` и `c >= 1`: если `matrix[r][c] !== matrix[r - 1][c - 1]`, ответ `false`.',
    ],
    solution: `
### Идея

Сосед клетки \`(r, c)\` по диагонали вверх-влево — \`(r − 1, c − 1)\`. Если каждая клетка равна такому соседу, то по цепочке все клетки диагонали равны первой. Поэтому не нужно собирать диагонали отдельно: один обход матрицы со сравнением с соседом. Клетки первой строки и первого столбца — начала диагоналей, их сравнивать не с чем.`,
    code: `export function isToeplitz(matrix) {
  for (let r = 1; r < matrix.length; r++) {
    for (let c = 1; c < matrix[0].length; c++) {
      if (matrix[r][c] !== matrix[r - 1][c - 1]) return false;
    }
  }
  return true;
}`,
    why: 'Равенство «клетка = сосед сверху-слева» для всех клеток вне первой строки и столбца по транзитивности означает, что каждая диагональ равна своей первой клетке. И наоборот: любое нарушение даёт две соседние клетки диагонали с разными цветами.',
    complexity: ['Время: O(m·n).', 'Память: O(1).'],
    mistakes: [
      'Начать циклы с 0 и обратиться к `matrix[-1]` — это `undefined`, и чтение `[c - 1]` упадёт.',
      'Сравнивать с соседом сверху-справа: это диагонали другого направления.',
      'Собирать каждую диагональ в отдельный массив — верно, но лишняя память.',
    ],
    cases: [
      { name: 'example-stripes', example: true, args: [[[1, 2, 3, 4], [5, 1, 2, 3], [9, 5, 1, 2]]], expected: true },
      { name: 'example-broken', example: true, args: [[[1, 2], [2, 2]]], expected: false },
      { name: 'single', args: [[[7]]], expected: true },
      { name: 'one-row', args: [[[1, 2, 3]]], expected: true },
      { name: 'one-column', args: [[[1], [2], [3]]], expected: true },
      { name: 'breaks-in-last-cell', args: [[[1, 2], [3, 1], [4, 4]]], expected: false },
      { name: 'tall-ok', args: [[[3, 8], [5, 3], [9, 5]]], expected: true },
    ],
    check: (matrix) => {
      const byDiagonal = new Map();
      for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[0].length; c++) {
          const key = r - c;
          if (!byDiagonal.has(key)) byDiagonal.set(key, new Set());
          byDiagonal.get(key).add(matrix[r][c]);
        }
      }
      return [...byDiagonal.values()].every((colours) => colours.size === 1);
    },
  },
  {
    level: 1, order: 3, slug: 'reshape-the-matrix', title: 'Repack the Shelves', leetcodeName: 'matrixReshape',
    fn: 'reshape', params: ['mat', 'r', 'c'],
    signature: 'reshape(mat: number[][], r: number, c: number): number[][]',
    statement: `
A store keeps products on shelves: \`mat\` has \`m\` shelves with \`n\` products each. The new rack has \`r\` shelves with \`c\` places each. Repack the products in reading order (left to right, top to bottom) into the new shape and return it.

If the products do not fill the new rack exactly (\`m * n !== r * c\`), the repack is impossible: return \`mat\` unchanged.`,
    constraints: ['`1 <= m, n <= 100`', '`-1000 <= mat[i][j] <= 1000`', '`1 <= r, c <= 300`'],
    hints: [
      'Если выписать все товары в одну строку, где окажется товар с номером k в новой форме?',
      'Один сквозной счётчик k по клеткам в порядке чтения.',
      'Товар номер k попадает в строку `Math.floor(k / c)` и столбец `k % c` новой матрицы.',
    ],
    solution: `
### Идея

В порядке чтения у каждой клетки есть сквозной номер. В матрице шириной n у клетки \`(i, j)\` номер \`k = i·n + j\`, а обратно: \`i = ⌊k / n⌋\`, \`j = k mod n\`. Значит, достаточно идти по исходной матрице, считать k и класть значение в клетку \`(⌊k / c⌋, k mod c)\` новой матрицы. Промежуточный плоский массив не нужен.`,
    code: `export function reshape(mat, r, c) {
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
}`,
    why: 'Обе матрицы нумеруют клетки в одном порядке чтения, а формулы `⌊k / c⌋` и `k mod c` взаимно однозначно переводят номер k в клетку r × c. Поэтому каждый товар попадает на своё место и порядок сохраняется.',
    complexity: ['Время: O(m·n).', 'Память: O(r·c) на ответ.'],
    mistakes: [
      'Делить на n (ширину старой матрицы), а не на c (ширину новой).',
      'Забыть проверку `m * n !== r * c` и вернуть матрицу с `undefined` или потерянными товарами.',
      'Копировать матрицу, когда перепаковка невозможна: условие просит вернуть исходную `mat`. Копия пройдёт и здесь, и на LeetCode, но это лишняя работа и память.',
    ],
    cases: [
      { name: 'example-one-row', example: true, args: [[[1, 2], [3, 4]], 1, 4], expected: [[1, 2, 3, 4]] },
      { name: 'example-impossible', example: true, args: [[[1, 2], [3, 4]], 2, 4], expected: [[1, 2], [3, 4]] },
      { name: 'one-column', args: [[[1, 2], [3, 4]], 4, 1], expected: [[1], [2], [3], [4]] },
      { name: 'three-by-two', args: [[[1, 2, 3], [4, 5, 6]], 3, 2], expected: [[1, 2], [3, 4], [5, 6]] },
      { name: 'single', args: [[[5]], 1, 1], expected: [[5]] },
      { name: 'row-to-square', args: [[[1, 2, 3, 4]], 2, 2], expected: [[1, 2], [3, 4]] },
      { name: 'negatives', args: [[[-1, -2, -3], [-4, -5, -6]], 6, 1], expected: [[-1], [-2], [-3], [-4], [-5], [-6]] },
    ],
    check: (mat, r, c) => {
      const flat = mat.flat();
      if (flat.length !== r * c) return mat;
      return Array.from({ length: r }, (_, i) => flat.slice(i * c, (i + 1) * c));
    },
  },

  // ---------- L2: вход в medium ----------
  {
    level: 2, order: 1, slug: 'rotate-image', title: 'Turn the Photo', leetcodeName: 'rotate',
    fn: 'rotateInPlace', params: ['matrix'], mutates: 0,
    signature: 'rotateInPlace(matrix: number[][]): void',
    statement: `
A photo editor stores a square photo as an \`n × n\` grid \`matrix\`. Rotate the photo by 90 degrees clockwise **in place**: change \`matrix\` itself, return nothing, and do not allocate another \`n × n\` grid.`,
    constraints: ['`1 <= n <= 20`', '`matrix.length == matrix[i].length == n`', '`-1000 <= matrix[i][j] <= 1000`'],
    hints: [
      'Куда переезжает первая строка при повороте по часовой стрелке? А первый столбец?',
      'Поворот раскладывается на две простые операции над матрицей, каждая из которых делается на месте.',
      'Сначала транспонируй (обменивай `matrix[r][c]` и `matrix[c][r]` только для `c > r`), затем разверни каждую строку.',
    ],
    solution: `
### Идея

При повороте по часовой стрелке клетка \`(r, c)\` переезжает в \`(c, n − 1 − r)\`. Это две операции подряд:

1. Транспонирование: \`(r, c) → (c, r)\`. На месте это обмен пар над и под диагональю.
2. Разворот каждой строки: \`(c, r) → (c, n − 1 − r)\`. На месте это два указателя.

Обе операции работают на месте, поэтому дополнительная матрица не нужна. Транспонирование и обход по слоям разобраны в TIH Matrix из теории W0. Второй способ — поворачивать по слоям, переставляя по четыре клетки за раз; он короче по числу записей, но в нём легко ошибиться в индексах.`,
    code: `export function rotateInPlace(matrix) {
  const n = matrix.length;
  for (let r = 0; r < n; r++) {
    for (let c = r + 1; c < n; c++) {
      [matrix[r][c], matrix[c][r]] = [matrix[c][r], matrix[r][c]];
    }
  }
  for (const row of matrix) row.reverse();
}`,
    why: 'Транспонирование отправляет `(r, c)` в `(c, r)`, разворот строки — `(c, r)` в `(c, n − 1 − r)`. Композиция даёт ровно формулу поворота по часовой стрелке. Обмен только при `c > r` гарантирует, что каждая пара меняется один раз.',
    complexity: ['Время: O(n²).', 'Память: O(1) — всё на месте.'],
    mistakes: [
      'Обменивать при всех `c`, а не только при `c > r`: каждая пара поменяется дважды, и матрица останется прежней.',
      'Развернуть столбцы вместо строк — получится поворот против часовой стрелки.',
      'Собрать новую матрицу и присвоить `matrix = rotated`: вызывающий код увидит старую матрицу.',
    ],
    cases: [
      { name: 'example-three', example: true, args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], expected: [[7, 4, 1], [8, 5, 2], [9, 6, 3]] },
      { name: 'example-four', example: true, args: [[[5, 1, 9, 11], [2, 4, 8, 10], [13, 3, 6, 7], [15, 14, 12, 16]]], expected: [[15, 13, 2, 5], [14, 3, 4, 1], [12, 6, 8, 9], [16, 7, 10, 11]] },
      { name: 'single', args: [[[1]]], expected: [[1]] },
      { name: 'two', args: [[[1, 2], [3, 4]]], expected: [[3, 1], [4, 2]] },
      { name: 'negatives', args: [[[-1, -2], [-3, -4]]], expected: [[-3, -1], [-4, -2]] },
    ],
    check: (matrix) => {
      const n = matrix.length;
      const out = Array.from({ length: n }, () => new Array(n));
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) out[c][n - 1 - r] = matrix[r][c];
      return out;
    },
  },
  {
    level: 2, order: 2, slug: 'set-matrix-zeroes', title: 'Blackout Crosses', leetcodeName: 'setZeroes',
    fn: 'zeroCrosses', params: ['matrix'], mutates: 0,
    signature: 'zeroCrosses(matrix: number[][]): void',
    statement: `
A city grid \`matrix\` stores the power level of each block. A \`0\` means a broken substation: the whole row and the whole column of that block lose power.

Set to \`0\` every cell whose row or column contained a \`0\` in the original grid. Change \`matrix\` in place and return nothing.`,
    constraints: ['`1 <= m, n <= 200`', '`-2^31 <= matrix[i][j] <= 2^31 - 1`'],
    hints: [
      'Что пойдёт не так, если обнулять строку и столбец сразу, как только встретил ноль?',
      'Два прохода: сначала запомнить, какие строки и столбцы нужно обнулить, потом обнулить.',
      'Отметь строки и столбцы с нулями в двух массивах флагов, затем вторым обходом обнули клетку, если флаг стоит у её строки или столбца.',
    ],
    solution: `
### Идея

Если обнулять сразу, новые нули выглядят как исходные, и на следующих клетках крест «расползается» по всей матрице. Поэтому разделяем «найти» и «изменить»:

1. Первый проход отмечает строки и столбцы, где есть ноль (\`zeroRow[r]\`, \`zeroCol[c]\`).
2. Второй проход обнуляет клетку, если отмечена её строка или столбец.

Память O(m + n). На собеседовании часто спрашивают продолжение с памятью O(1): флаги хранят в самой матрице — в первой строке и первом столбце, а отдельной переменной запоминают, был ли ноль в первом столбце. Тогда важно обнулять первую строку и столбец последними.`,
    code: `export function zeroCrosses(matrix) {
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
}`,
    why: 'Флаги собираются по исходной матрице до любых изменений, поэтому отмечены ровно строки и столбцы с исходными нулями. Второй проход обнуляет ровно клетки этих строк и столбцов.',
    complexity: ['Время: O(m·n) — два прохода.', 'Память: O(m + n) на флаги; O(1) в продолжении с флагами в первой строке и столбце.'],
    mistakes: [
      'Обнулять в том же проходе, где ищешь нули: новые нули запустят новые кресты.',
      'В версии O(1) обнулить первую строку раньше остальных клеток — флаги столбцов потеряются.',
      'В версии O(1) хранить флаг первой строки и первого столбца в одной клетке `[0][0]`: они перепутаются.',
    ],
    cases: [
      { name: 'example-center', example: true, args: [[[1, 1, 1], [1, 0, 1], [1, 1, 1]]], expected: [[1, 0, 1], [0, 0, 0], [1, 0, 1]] },
      { name: 'example-corners', example: true, args: [[[0, 1, 2, 0], [3, 4, 5, 2], [1, 3, 1, 5]]], expected: [[0, 0, 0, 0], [0, 4, 5, 0], [0, 3, 1, 0]] },
      { name: 'no-zeros', args: [[[1, 2], [3, 4]]], expected: [[1, 2], [3, 4]] },
      { name: 'single-zero', args: [[[0]]], expected: [[0]] },
      { name: 'all-zeros', args: [[[0, 0], [0, 0]]], expected: [[0, 0], [0, 0]] },
      { name: 'one-row', args: [[[1, 0]]], expected: [[0, 0]] },
      { name: 'one-column', args: [[[1], [0], [2]]], expected: [[0], [0], [0]] },
      { name: 'last-cell', args: [[[1, 2, 3], [4, 5, 6], [7, 8, 0]]], expected: [[1, 2, 0], [4, 5, 0], [0, 0, 0]] },
    ],
    check: (matrix) => {
      const rows = new Set();
      const cols = new Set();
      matrix.forEach((row, r) => row.forEach((v, c) => { if (v === 0) { rows.add(r); cols.add(c); } }));
      return matrix.map((row, r) => row.map((v, c) => (rows.has(r) || cols.has(c) ? 0 : v)));
    },
  },
  {
    level: 2, order: 3, slug: 'spiral-matrix-ii', title: 'Spiral Seating', leetcodeName: 'generateMatrix',
    fn: 'spiralFill', params: ['n'],
    signature: 'spiralFill(n: number): number[][]',
    statement: `
A square hall has \`n × n\` seats. Guests get numbers \`1\` to \`n²\` and are seated in a clockwise spiral: along the top row from the left, down the right column, back along the bottom row, up the left column, then the same again one ring inside, until every seat is taken.

Return the seating plan as an \`n × n\` grid of guest numbers.`,
    constraints: ['`1 <= n <= 20`'],
    hints: [
      'Спираль — это кольца. Чем одно кольцо отличается от следующего внутреннего?',
      'Четыре границы: верхняя и нижняя строки, левый и правый столбцы ещё не заполненной части.',
      'Заполни верхнюю строку и сдвинь `top` вниз, правый столбец — сдвинь `right` влево, нижнюю строку — сдвинь `bottom` вверх, левый столбец — сдвинь `left` вправо; повторяй, пока `top <= bottom` и `left <= right`.',
    ],
    solution: `
### Идея

Держим границы незаполненного прямоугольника: \`top\`, \`bottom\`, \`left\`, \`right\`. Каждая сторона кольца заполняется одним циклом, после чего её граница сдвигается внутрь. Так не нужно проверять, занята ли клетка: всё, что за границами, уже заполнено.

Перед нижней строкой и левым столбцом снова проверяем \`top <= bottom\` и \`left <= right\`. В квадрате эти проверки не срабатывают: когда кольца кончаются, циклы последних сторон просто не выполняются. Но в прямоугольнике m × n после верхней строки и правого столбца может остаться пустой диапазон, и без проверок нижняя строка или левый столбец пройдутся второй раз в обратную сторону.

Spiral Matrix в W13 — тот же обход по границам, только клетки читаются, а не записываются, и матрица там прямоугольная. Поэтому проверки держим и здесь: тогда код переносится на неё без изменений.`,
    code: `export function spiralFill(n) {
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
}`,
    why: 'Инвариант: всё вне прямоугольника `[top..bottom] × [left..right]` уже заполнено по спирали, а внутри пусто. Каждый цикл заполняет одну сторону прямоугольника и сдвигает её границу, сохраняя инвариант; когда прямоугольник пуст, заполнены все n² клеток.',
    complexity: ['Время: O(n²) — каждая клетка один раз.', 'Память: O(1) кроме ответа.'],
    mistakes: [
      'Убрать проверки `top <= bottom` и `left <= right`, потому что на квадрате всё работает: в Spiral Matrix (m × n, W13) последняя строка или столбец прочитается дважды.',
      'Сдвигать границу до цикла по стороне, а не после: углы пропускаются или заполняются дважды.',
      'Создать строки через `fill` одним массивом: все строки окажутся одной и той же.',
    ],
    cases: [
      { name: 'example-three', example: true, args: [3], expected: [[1, 2, 3], [8, 9, 4], [7, 6, 5]] },
      { name: 'example-one', example: true, args: [1], expected: [[1]] },
      { name: 'two', args: [2], expected: [[1, 2], [4, 3]] },
      { name: 'four', args: [4], expected: [[1, 2, 3, 4], [12, 13, 14, 5], [11, 16, 15, 6], [10, 9, 8, 7]] },
      { name: 'five', args: [5], expected: [[1, 2, 3, 4, 5], [16, 17, 18, 19, 6], [15, 24, 25, 20, 7], [14, 23, 22, 21, 8], [13, 12, 11, 10, 9]] },
    ],
    // Independent of the reference: walk and turn right when the next seat is outside or taken.
    check: (n) => {
      const out = Array.from({ length: n }, () => new Array(n).fill(0));
      const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
      let r = 0;
      let c = 0;
      let d = 0;
      for (let k = 1; k <= n * n; k++) {
        out[r][c] = k;
        const [nr, nc] = [r + dirs[d][0], c + dirs[d][1]];
        if (nr < 0 || nr >= n || nc < 0 || nc >= n || out[nr][nc] !== 0) d = (d + 1) % 4;
        r += dirs[d][0];
        c += dirs[d][1];
      }
      return out;
    },
  },
];
