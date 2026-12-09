// Ladder: recursion (W4). Edit here, then run: node tools/build-ladder.mjs recursion

import { arrayToTree } from '../../content/lib/serialize.js';

const treeIn = (fn, args) => fn(arrayToTree(args[0]), ...args.slice(1));

export default [
  // ---------- L0: разогрев ----------
  {
    level: 0, order: 1, slug: 'recursive-sum', title: 'Sum Without Loops',
    fn: 'recursiveSum', params: ['nums'],
    signature: 'recursiveSum(nums: number[]): number',
    statement: `
Return the sum of \`nums\` using recursion only: no \`for\`, \`while\`, \`reduce\` or other array iteration methods. The sum of an empty array is \`0\`.`,
    constraints: ['`0 <= nums.length <= 1000`', '`-1000 <= nums[i] <= 1000`'],
    hints: [
      'Как выразить сумму массива через сумму массива покороче?',
      'Базовый случай и рекурсивный шаг; позиция в массиве — параметр функции.',
      '`sumFrom(i)`: если `i === nums.length`, верни 0; иначе `nums[i] + sumFrom(i + 1)`.',
    ],
    solution: `
### Идея

Каждая рекурсивная функция — два вопроса: **когда остановиться** (базовый случай) и **как свести задачу к меньшей** (рекурсивный шаг). Сумма с позиции \`i\` — это \`nums[i]\` плюс сумма с позиции \`i + 1\`; сумма с позиции «за концом» — 0.

Передаём индекс, а не \`nums.slice(1)\`: срез копирует массив, и решение становится O(n²) по времени и памяти.`,
    code: `export function recursiveSum(nums, i = 0) {
  if (i === nums.length) return 0;
  return nums[i] + recursiveSum(nums, i + 1);
}`,
    why: 'Индукция по длине суффикса: для пустого суффикса ответ 0 верен; если `recursiveSum(nums, i + 1)` верно считает сумму суффикса с `i + 1`, то добавление `nums[i]` даёт сумму суффикса с `i`.',
    complexity: ['Время: O(n).', 'Память: O(n) — глубина стека вызовов.'],
    mistakes: [
      'Нет базового случая или он недостижим: `RangeError: Maximum call stack size exceeded`.',
      '`nums.slice(1)` на каждом шаге: O(n²).',
      'Глубина ~10⁴ и больше переполняет стек V8: хвостовые вызовы в JS не оптимизируются, поэтому длинные массивы рекурсией не обходят.',
    ],
    cases: [
      { name: 'example-three', example: true, args: [[1, 2, 3]], expected: 6 },
      { name: 'example-empty', example: true, args: [[]], expected: 0 },
      { name: 'negatives', args: [[-4, 4, 10]], expected: 10 },
      { name: 'single', args: [[7]], expected: 7 },
      { name: 'one-to-hundred', args: [Array.from({ length: 100 }, (_, i) => i + 1)], expected: 5050 },
      { name: 'max-length', args: [Array(1000).fill(-1000)], expected: -1000000 },
    ],
    check: (a) => a.reduce((s, x) => s + x, 0),
  },
  {
    level: 0, order: 2, slug: 'fibonacci-number', title: 'Rabbit Pairs', leetcodeName: 'fib',
    fn: 'nthFibonacci', params: ['n'],
    signature: 'nthFibonacci(n: number): number',
    statement: `
Fibonacci numbers start with \`F(0) = 0\`, \`F(1) = 1\`, and every next one is the sum of the two before it: \`F(n) = F(n - 1) + F(n - 2)\`. Return \`F(n)\`.

\`n\` goes up to 50, so a solution that recomputes the same values again and again will not finish in time.`,
    constraints: ['`0 <= n <= 50`'],
    hints: [
      'Нарисуй дерево вызовов для F(5). Какие значения считаются несколько раз?',
      'Мемоизация: `Map` (или массив) «n → F(n)» поверх прямой рекурсии.',
      'Перед вычислением проверь кэш; посчитав, сохрани. Базовые случаи: n < 2 → n.',
    ],
    solution: `
### 1. Прямая рекурсия

Формула переводится в код один в один, но дерево вызовов растёт как φⁿ ≈ 1.6ⁿ: F(40) — сотни миллионов вызовов, F(50) — десятки миллиардов.

### 2. Мемоизация

Различных подзадач всего n + 1. Сохраняем ответ для каждого n и при повторном вызове берём из кэша: O(n) вызовов. Это первый шаг к динамическому программированию (W10): та же формула, посчитанная снизу вверх двумя переменными, даёт O(1) памяти.`,
    code: `export function nthFibonacci(n, memo = new Map()) {
  if (n < 2) return n;
  if (memo.has(n)) return memo.get(n);
  const value = nthFibonacci(n - 1, memo) + nthFibonacci(n - 2, memo);
  memo.set(n, value);
  return value;
}`,
    why: 'Корректность — та же формула, что и в условии. Скорость: каждое n вычисляется один раз, дальше значение берётся из `memo`, поэтому всего O(n) нетривиальных вызовов.',
    complexity: ['Время: O(n) (без мемоизации — O(φⁿ)).', 'Память: O(n) на кэш и стек.'],
    mistakes: [
      'Прямая рекурсия без кэша: F(40) считается секунды, F(50) — не дождаться.',
      'Создавать новый `Map` внутри каждого вызова: кэш не переживает рекурсию.',
      'Забыть F(0) = 0.',
    ],
    cases: [
      { name: 'example-seven', example: true, args: [7], expected: 13 },
      { name: 'example-zero', example: true, args: [0], expected: 0 },
      { name: 'ten', args: [10], expected: 55 },
      { name: 'forty', args: [40], expected: 102334155 },
      { name: 'fifty', args: [50], expected: 12586269025 },
    ],
    check: (n) => {
      let a = 0;
      let b = 1;
      for (let i = 0; i < n; i++) [a, b] = [b, a + b];
      return a;
    },
  },
  {
    level: 0, order: 3, slug: 'power-of-two', title: 'Halving to One', leetcodeName: 'isPowerOfTwo',
    fn: 'isTwoPower', params: ['n'],
    signature: 'isTwoPower(n: number): boolean',
    statement: `
Return \`true\` if the integer \`n\` equals \`2^k\` for some integer \`k >= 0\`.`,
    constraints: ['`-2^31 <= n <= 2^31 - 1`'],
    hints: [
      'Если n — степень двойки и n > 1, что можно сказать про n / 2?',
      'Рекурсия с делением на 2 и тремя базовыми случаями.',
      'n === 1 → true; n < 1 или нечётное → false; иначе проверь n / 2.',
    ],
    solution: `
### 1. Рекурсия

Степень двойки больше 1 чётна, и её половина — тоже степень двойки. Делим, пока не дойдём до 1 (да) или до нечётного/неположительного числа (нет). Глубина — не больше 31.

### 2. Битовый трюк

У степени двойки в двоичной записи ровно одна единица, поэтому \`n & (n - 1)\` обнуляет её: \`n > 0 && (n & (n - 1)) === 0\`. Проверка \`n > 0\` обязательна: для \`n = -2^31\` выражение \`n & (n - 1)\` в JS тоже даёт 0.`,
    code: `export function isTwoPower(n) {
  if (n === 1) return true;
  if (n < 1 || n % 2 !== 0) return false;
  return isTwoPower(n / 2);
}`,
    why: 'Если n чётное и больше 1, то n — степень двойки тогда и только тогда, когда n / 2 — степень двойки. Каждый вызов уменьшает n вдвое, поэтому рекурсия доходит до базового случая.',
    complexity: ['Время: O(log n).', 'Память: O(log n) на стек (битовый вариант — O(1)).'],
    mistakes: [
      'Забыть, что 1 = 2⁰ — степень двойки.',
      'Не отсечь 0 и отрицательные: 0 % 2 === 0, и рекурсия на нуле не закончится.',
      'Битовый трюк без `n > 0`: −2³¹ считается степенью двойки.',
    ],
    cases: [
      { name: 'example-yes', example: true, args: [64], expected: true },
      { name: 'example-zero', example: true, args: [0], expected: false },
      { name: 'one', args: [1], expected: true },
      { name: 'negative', args: [-8], expected: false },
      { name: 'even-not-power', args: [6], expected: false },
      { name: 'large', args: [1073741824], expected: true },
      { name: 'min-int', args: [-2147483648], expected: false },
    ],
    check: (n) => n > 0 && Number.isInteger(Math.log2(n)),
  },

  // ---------- L1: лёгкие ----------
  {
    level: 1, order: 1, slug: 'n-th-tribonacci-number', title: 'Three-Step Sequence', leetcodeName: 'tribonacci',
    fn: 'nthTribonacci', params: ['n'],
    signature: 'nthTribonacci(n: number): number',
    statement: `
A sequence starts with \`T(0) = 0\`, \`T(1) = 1\`, \`T(2) = 1\`, and every next term is the sum of the three before it. Return \`T(n)\`.`,
    constraints: ['`0 <= n <= 37`', 'The answer fits in a 32-bit integer.'],
    hints: [
      'Чем это отличается от Фибоначчи и сколько здесь различных подзадач?',
      'Рекурсия с мемоизацией по n.',
      'Три базовых случая (0, 1, 2), шаг `T(n−1) + T(n−2) + T(n−3)` с кэшем.',
    ],
    solution: `
### Идея

Та же схема, что у Фибоначчи, только ветвление на три вызова — без кэша дерево растёт ещё быстрее (≈ 1.84ⁿ). С мемоизацией каждое n считается один раз.

Снизу вверх хватает трёх переменных — полезно показать как follow-up.`,
    code: `export function nthTribonacci(n, memo = new Map()) {
  if (n === 0) return 0;
  if (n <= 2) return 1;
  if (memo.has(n)) return memo.get(n);
  const value = nthTribonacci(n - 1, memo) + nthTribonacci(n - 2, memo) + nthTribonacci(n - 3, memo);
  memo.set(n, value);
  return value;
}`,
    why: 'Рекурсия повторяет определение последовательности, а кэш гарантирует, что каждое из n + 1 значений вычисляется один раз.',
    complexity: ['Время: O(n).', 'Память: O(n).'],
    mistakes: [
      'Перепутать базовые случаи: T(2) = 1, а не 2.',
      'Без кэша T(37) — больше миллиарда вызовов.',
    ],
    cases: [
      { name: 'example-five', example: true, args: [5], expected: 7 },
      { name: 'example-ten', example: true, args: [10], expected: 149 },
      { name: 'zero', args: [0], expected: 0 },
      { name: 'two', args: [2], expected: 1 },
      { name: 'max', args: [37], expected: 2082876103 },
    ],
    check: (n) => {
      const t = [0, 1, 1];
      for (let i = 3; i <= n; i++) t.push(t[i - 1] + t[i - 2] + t[i - 3]);
      return t[n];
    },
  },
  {
    level: 1, order: 2, slug: 'power-of-three', title: 'Divide by Three', leetcodeName: 'isPowerOfThree',
    fn: 'isThreePower', params: ['n'],
    signature: 'isThreePower(n: number): boolean',
    statement: `
Return \`true\` if the integer \`n\` equals \`3^k\` for some integer \`k >= 0\`.`,
    constraints: ['`-2^31 <= n <= 2^31 - 1`'],
    hints: [
      'Сравни с предыдущей ступенью: что меняется, кроме делителя?',
      'Рекурсия с делением на 3.',
      'n === 1 → true; n < 1 или `n % 3 !== 0` → false; иначе проверь n / 3.',
    ],
    solution: `
### Идея

Схема из «Halving to One»: степень тройки больше 1 делится на 3, и частное — тоже степень тройки.

Follow-up без циклов и рекурсии: наибольшая степень тройки в 32-битном диапазоне — \`3^19 = 1162261467\`; n > 0 — степень тройки, если \`1162261467 % n === 0\` (работает, потому что 3 — простое).

Через \`Math.log(n) / Math.log(3)\` проверять опасно: погрешность вещественных чисел даёт значения вроде 4.999999999.`,
    code: `export function isThreePower(n) {
  if (n === 1) return true;
  if (n < 1 || n % 3 !== 0) return false;
  return isThreePower(n / 3);
}`,
    why: 'Если n делится на 3 и больше 1, n — степень тройки тогда и только тогда, когда n / 3 — степень тройки. n уменьшается втрое, и рекурсия доходит до базового случая.',
    complexity: ['Время: O(log n).', 'Память: O(log n) на стек.'],
    mistakes: [
      'Проверка через логарифмы: ошибки округления.',
      'Не отсечь n ≤ 0.',
    ],
    cases: [
      { name: 'example-yes', example: true, args: [81], expected: true },
      { name: 'example-no', example: true, args: [45], expected: false },
      { name: 'one', args: [1], expected: true },
      { name: 'largest', args: [1162261467], expected: true },
      { name: 'zero', args: [0], expected: false },
      { name: 'negative', args: [-27], expected: false },
    ],
    check: (n) => {
      for (let p = 1; p <= 2 ** 31; p *= 3) if (p === n) return true;
      return false;
    },
  },
  {
    level: 1, order: 3, slug: 'evaluate-boolean-binary-tree', title: 'Logic Circuit Tree', leetcodeName: 'evaluateTree',
    fn: 'evaluateCircuit', params: ['root'],
    signature: 'evaluateCircuit(root: TreeNode): boolean',
    statement: `
A logic circuit is a full binary tree of \`TreeNode\` objects (\`val\`, \`left\`, \`right\`; see \`lib/structures.js\`):

- a leaf has value \`0\` (false) or \`1\` (true);
- an inner node has value \`2\` (OR) or \`3\` (AND) and exactly two children.

Return the boolean value of the root. In examples the tree is written in level order, with \`null\` for missing children.`,
    constraints: ['`1 <= number of nodes <= 1000`', 'Every node has 0 or 2 children; leaves hold 0 or 1, inner nodes hold 2 or 3.'],
    hints: [
      'Что нужно знать о детях, чтобы вычислить значение узла?',
      'Рекурсия в порядке «сначала дети, потом узел» (post-order).',
      'Лист — `val === 1`. Иначе посчитай левое и правое поддерево и объедини через `||` (2) или `&&` (3).',
    ],
    solution: `
### Идея

Значение узла зависит только от значений его поддеревьев — классическая рекурсия по дереву. Базовый случай — лист: его значение известно сразу. Это разогрев перед деревьями W6, где почти каждая задача устроена так же.`,
    code: `export function evaluateCircuit(root) {
  if (root.left === null) return root.val === 1;
  const left = evaluateCircuit(root.left);
  const right = evaluateCircuit(root.right);
  return root.val === 2 ? left || right : left && right;
}`,
    why: 'Индукция по высоте дерева: значение листа верно по определению; если значения обоих поддеревьев посчитаны верно, операция узла даёт верное значение для него.',
    complexity: ['Время: O(n).', 'Память: O(h) на стек, h — высота дерева.'],
    mistakes: [
      'Проверять лист по `val < 2`, но забыть, что у листа нет детей, и обращаться к `root.left.val`.',
      'Вернуть 0/1 вместо `true`/`false`.',
      'Короткое замыкание `evaluate(left) || evaluate(right)` — верно и даже быстрее, но в разборе важно понимать, что правое поддерево может не вычисляться.',
    ],
    cases: [
      { name: 'example-true', example: true, args: [[3, 2, 1, 0, 1]], expected: true, note: 'AND(OR(false, true), true) = true.' },
      { name: 'example-false', example: true, args: [[3, 2, 0, 1, 1]], expected: false, note: 'AND(OR(true, true), false) = false.' },
      { name: 'or-false', args: [[2, 0, 3, null, null, 1, 0]], expected: false },
      { name: 'and-false', args: [[3, 1, 0]], expected: false },
      { name: 'leaf', args: [[1]], expected: true },
      { name: 'deeper', args: [[2, 3, 3, 1, 1, 0, 1]], expected: true },
    ],
    call: treeIn,
    check: (arr) => {
      // independent: evaluate bottom-up over the level-order array
      const nodes = arr.map((v) => (v === null ? null : { v, kids: [] }));
      let child = 1;
      for (const node of nodes) {
        if (node === null) continue;
        for (let k = 0; k < 2 && child < nodes.length; k++, child++) node.kids.push(nodes[child]);
      }
      const ev = (n) => (n.kids.length === 0 || n.kids.every((c) => c === null) ? n.v === 1
        : n.v === 2 ? ev(n.kids[0]) || ev(n.kids[1]) : ev(n.kids[0]) && ev(n.kids[1]));
      return ev(nodes[0]);
    },
  },
  {
    level: 1, order: 4, slug: 'range-sum-of-bst', title: 'Prices in a Range', leetcodeName: 'rangeSumBST',
    fn: 'rangeTotal', params: ['root', 'low', 'high'],
    signature: 'rangeTotal(root: TreeNode | null, low: number, high: number): number',
    statement: `
A binary search tree stores distinct prices: for every node, all values in its left subtree are smaller and all values in its right subtree are larger. Return the sum of all prices \`p\` with \`low <= p <= high\`. In examples the tree is written in level order.`,
    constraints: ['`1 <= number of nodes <= 2 · 10^4`', '`1 <= Node.val, low, high <= 10^5`', '`low <= high`', 'The tree is a valid BST; the tree height is at most 1000.'],
    hints: [
      'Какие поддеревья можно не посещать, зная свойство BST?',
      'Рекурсия по дереву с отсечением веток.',
      'Если `val < low` — ответ только в правом поддереве; если `val > high` — только в левом; иначе `val` + оба поддерева. Пустое дерево — 0.',
    ],
    solution: `
### Идея

Простая рекурсия обходит все узлы и суммирует подходящие — O(n), уже верно. Свойство BST позволяет отсекать ветки: если цена узла меньше \`low\`, всё его левое поддерево ещё меньше — туда не идём. Симметрично для \`high\`. В худшем случае это всё ещё O(n), но на узких диапазонах обход гораздо короче.`,
    code: `export function rangeTotal(root, low, high) {
  if (root === null) return 0;
  if (root.val < low) return rangeTotal(root.right, low, high);
  if (root.val > high) return rangeTotal(root.left, low, high);
  return root.val + rangeTotal(root.left, low, high) + rangeTotal(root.right, low, high);
}`,
    why: 'Отсекаются только поддеревья, где по свойству BST все значения вне диапазона. Все остальные узлы посещаются, и каждый подходящий учитывается ровно один раз.',
    complexity: ['Время: O(n) в худшем случае.', 'Память: O(h) на стек.'],
    mistakes: [
      'Отсекать не ту сторону: при `val < low` уходить влево.',
      'Не учитывать границы включительно.',
      'Рекурсия на вырожденном дереве глубиной 2·10⁴ переполнит стек — поэтому в условии высота ограничена; в общем случае нужен явный стек.',
    ],
    cases: [
      { name: 'example-middle', example: true, args: [[8, 4, 12, 2, 6, 10, 14], 5, 11], expected: 24, note: '6 + 8 + 10 = 24.' },
      { name: 'example-low-range', example: true, args: [[8, 4, 12, 2, 6, 10, 14], 1, 3], expected: 2 },
      { name: 'single', args: [[5], 5, 5], expected: 5 },
      { name: 'nothing-in-range', args: [[8, 4, 12], 20, 30], expected: 0 },
      { name: 'skewed', args: [[1, null, 2, null, 3, null, 4], 2, 3], expected: 5 },
    ],
    call: treeIn,
    check: (arr, lo, hi) => arr.filter((v) => v !== null && v >= lo && v <= hi).reduce((s, v) => s + v, 0),
  },

  // ---------- L2: вход в medium ----------
  {
    level: 2, order: 1, slug: 'powx-n', title: 'Fast Power', leetcodeName: 'myPow',
    fn: 'fastPower', params: ['x', 'n'], compare: 'float',
    signature: 'fastPower(x: number, n: number): number',
    statement: `
Compute \`x\` raised to the integer power \`n\`, where \`n\` may be negative or very large. \`Math.pow\` and \`**\` are not allowed. Answers are compared with a small relative tolerance.`,
    constraints: ['`-100 < x < 100`', '`-2^31 <= n <= 2^31 - 1`', '`n` is an integer; if `x === 0`, then `n > 0`.', '`-10^4 <= x^n <= 10^4`'],
    hints: [
      'Умножать x на себя n раз — до 2·10⁹ умножений. Как из `x^(n/2)` получить `x^n`?',
      'Возведение в степень делением пополам (fast exponentiation).',
      '`half = pow(x, ⌊n/2⌋)`; для чётного n ответ `half * half`, для нечётного — ещё `* x`. Отрицательное n: `1 / pow(x, -n)`.',
    ],
    solution: `
### Идея

\`x^n = (x^(n/2))²\` для чётного n и \`x · (x^((n−1)/2))²\` для нечётного. Каждый вызов вдвое уменьшает показатель — глубина рекурсии около 31.

Отрицательный показатель: \`x^(−n) = 1 / x^n\`. В Java/C++ \`-n\` для \`n = −2^31\` переполняется; в JS \`-n\` — обычное число 2147483648, но \`n >> 1\` для него уже не работает (побитовые операции 32-битные). Поэтому делим через \`Math.floor(n / 2)\`.`,
    code: `export function fastPower(x, n) {
  if (n < 0) return 1 / fastPower(x, -n);
  if (n === 0) return 1;
  const half = fastPower(x, Math.floor(n / 2));
  return n % 2 === 0 ? half * half : half * half * x;
}`,
    why: 'Индукция по n: для n = 0 ответ 1; если `half` равно `x^⌊n/2⌋`, то `half²` равно `x^n` для чётного n и `x^(n−1)` для нечётного, и умножение на x исправляет последний случай.',
    complexity: ['Время: O(log n).', 'Память: O(log n) на стек.'],
    mistakes: [
      'Цикл из n умножений: до 2·10⁹ шагов.',
      'Два рекурсивных вызова `pow(x, n/2) * pow(x, n/2)` вместо одного: снова O(n).',
      '`n >> 1` при `n = 2^31`: побитовый сдвиг даёт отрицательное число.',
    ],
    cases: [
      { name: 'example-integer', example: true, args: [3, 5], expected: 243 },
      { name: 'example-negative-exponent', example: true, args: [0.5, -3], expected: 8 },
      { name: 'fraction', args: [1.5, 2], expected: 2.25 },
      { name: 'min-exponent', args: [1, -2147483648], expected: 1 },
      { name: 'zero-exponent', args: [2, 0], expected: 1 },
      { name: 'negative-base', args: [-2, 3], expected: -8 },
      { name: 'tiny', args: [2, -10], expected: 0.0009765625 },
    ],
    check: (x, n) => Math.pow(x, n),
  },
  {
    level: 2, order: 2, slug: 'k-th-symbol-in-grammar', title: 'Signal Rows', leetcodeName: 'kthGrammar',
    fn: 'kthSignal', params: ['n', 'k'],
    signature: 'kthSignal(n: number, k: number): number',
    statement: `
A signal generator builds rows of bits. Row 1 is \`0\`. Each next row is made from the previous one by replacing every \`0\` with \`01\` and every \`1\` with \`10\`. So row 2 is \`01\` and row 3 is \`0110\`.

Return the \`k\`-th bit (1-indexed) of row \`n\`. Row 30 has more than 500 million bits, so do not build it.`,
    constraints: ['`1 <= n <= 30`', '`1 <= k <= 2^(n - 1)`'],
    hints: [
      'Как первая половина строки n связана со строкой n − 1? А вторая половина?',
      'Рекурсия по n: позиция в строке n сводится к позиции в строке n − 1.',
      'Длина строки n — `2^(n−1)`, половина — `2^(n−2)`. Если k в первой половине — ответ как в строке n − 1 на позиции k; иначе — инвертированный бит строки n − 1 на позиции `k − half`.',
    ],
    solution: `
### Идея

Строка n — это строка n − 1, за которой идёт её инверсия (проверь на \`0110\` → \`01101001\`). Значит, k-й бит строки n:

- в первой половине — тот же, что k-й бит строки n − 1;
- во второй — инверсия бита на позиции \`k − half\` строки n − 1.

Каждый шаг уменьшает n на 1 — глубина не больше 30, и строку строить не нужно. Follow-up для любопытных: ответ равен чётности числа единиц в двоичной записи \`k − 1\`.`,
    code: `export function kthSignal(n, k) {
  if (n === 1) return 0;
  const half = 2 ** (n - 2);
  if (k <= half) return kthSignal(n - 1, k);
  return 1 - kthSignal(n - 1, k - half);
}`,
    why: 'Индукция по n с наблюдением «строка n = строка n − 1 + её инверсия»: первая половина копирует предыдущую строку, вторая её инвертирует, поэтому сведение позиции сохраняет ответ.',
    complexity: ['Время: O(n).', 'Память: O(n) на стек.'],
    mistakes: [
      'Строить строку целиком: 2²⁹ символов не поместятся в память и время.',
      'Индексация с нуля вместо единицы.',
      'Сводить к позиции `Math.ceil(k / 2)` без учёта, левый это бит пары или правый, — частая ошибка в альтернативном решении через родителя.',
    ],
    cases: [
      { name: 'example-row-four', example: true, args: [4, 5], expected: 1, note: 'Row 4 is `01101001`; its 5th bit is `1`.' },
      { name: 'example-row-three', example: true, args: [3, 3], expected: 1 },
      { name: 'first-bit', args: [30, 1], expected: 0 },
      { name: 'row-one', args: [1, 1], expected: 0 },
      { name: 'deep-middle', args: [30, 536870912], expected: 1 },
      { name: 'last-bit', args: [30, 536870913 - 1], expected: 1 },
    ],
    check: (n, k) => {
      let x = k - 1;
      let ones = 0;
      while (x > 0) { ones += x % 2; x = Math.floor(x / 2); }
      return ones % 2;
    },
  },
  {
    level: 2, order: 3, slug: 'find-the-winner-of-the-circular-game', title: 'Last One in the Circle', leetcodeName: 'findTheWinner',
    fn: 'lastPlayer', params: ['n', 'k'],
    signature: 'lastPlayer(n: number, k: number): number',
    statement: `
\`n\` players numbered \`1\` to \`n\` stand in a circle. Counting starts at player 1: count \`k\` players clockwise, including the one you start from; the \`k\`-th player leaves the circle. Counting continues from the player right after the one who left. The last remaining player wins. Return the winner's number.`,
    constraints: ['`1 <= k <= n <= 500`'],
    hints: [
      'Симуляция массивом работает за O(n · k) или O(n²). Как связан победитель для n игроков с победителем для n − 1?',
      'Рекурсия с перенумерацией: после первого выбывания остаётся та же игра на n − 1 игроков, только с другим началом счёта.',
      'Нумерация с нуля: `f(1) = 0`, `f(n) = (f(n − 1) + k) % n`. Ответ — `f(n) + 1`.',
    ],
    solution: `
### 1. Симуляция

Массив игроков и индекс; выбывший удаляется \`splice\`, следующий счёт начинается с того же индекса. O(n²) из-за \`splice\` — для n ≤ 500 нормально и хороший первый ответ.

### 2. Рекурсия

Нумеруем с нуля. После выбывания игрока \`(k − 1) % n\` остаётся круг из n − 1 игроков, и счёт начинается с позиции \`k % n\`. Это та же задача размера n − 1, сдвинутая на k позиций. Если в меньшей игре побеждает позиция \`f(n − 1)\`, в исходной это \`(f(n − 1) + k) % n\`. Это задача Иосифа Флавия.`,
    code: `export function lastPlayer(n, k) {
  return josephus(n, k) + 1;
}

function josephus(n, k) {
  if (n === 1) return 0;
  return (josephus(n - 1, k) + k) % n;
}`,
    why: 'Индукция по n: для одного игрока победитель — позиция 0. Для n игроков после первого выбывания нумерация меньшей игры сдвинута на k относительно исходной, поэтому перевод `(f(n − 1) + k) % n` даёт позицию победителя в исходном круге.',
    complexity: ['Время: O(n).', 'Память: O(n) на стек (итеративно — O(1)).'],
    mistakes: [
      'Смешать нумерацию с нуля и с единицы: прибавлять 1 нужно один раз, в самом конце.',
      'В симуляции начинать следующий счёт с индекса `i + 1`: после `splice` следующий игрок уже стоит на `i`.',
    ],
    cases: [
      { name: 'example-seven', example: true, args: [7, 3], expected: 4 },
      { name: 'example-every-player', example: true, args: [4, 1], expected: 4, note: 'With `k = 1` players leave in order 1, 2, 3, so player 4 wins.' },
      { name: 'alone', args: [1, 1], expected: 1 },
      { name: 'k-equals-n', args: [5, 5], expected: 2 },
      { name: 'large', args: [500, 7], expected: 451 },
    ],
    check: (n, k) => {
      const circle = Array.from({ length: n }, (_, i) => i + 1);
      let i = 0;
      while (circle.length > 1) {
        i = (i + k - 1) % circle.length;
        circle.splice(i, 1);
      }
      return circle[0];
    },
  },
  {
    level: 2, order: 4, slug: 'count-and-say', title: 'Describe the Previous', leetcodeName: 'countAndSay',
    fn: 'lookAndSay', params: ['n'],
    signature: 'lookAndSay(n: number): string',
    statement: `
A sequence of digit strings starts with \`"1"\`. Each next term describes the previous one aloud: split it into runs of equal digits and, for every run from left to right, write the run length followed by the digit. For example, \`"5553311"\` is described as three 5s, two 3s, two 1s → \`"352321"\`.

Return the \`n\`-th term (term 1 is \`"1"\`).`,
    constraints: ['`1 <= n <= 30`'],
    hints: [
      'Как n-й член связан с (n − 1)-м?',
      'Рекурсия по n плюс функция «описать строку» — проход по сериям одинаковых цифр.',
      'База: n = 1 → "1". Иначе возьми `prev = lookAndSay(n − 1)` и пройди по нему, считая длину каждой серии; дописывай `count + digit`.',
    ],
    solution: `
### Идея

Рекурсия здесь простая — n-й член определяется через предыдущий, глубина ≤ 30. Вся работа — в описании строки: идём слева направо, пока цифра совпадает с предыдущей — увеличиваем счётчик, иначе дописываем пару «длина, цифра» и начинаем новую серию. Последнюю серию нужно дописать после цикла.

Строки растут примерно в 1.3 раза за шаг; 30-й член — около 4.5 тысяч символов, так что сборка через массив и \`join\` вполне достаточна.`,
    code: `export function lookAndSay(n) {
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
}`,
    why: 'Рекурсия напрямую следует определению. `describe` закрывает серию в тот момент, когда следующая цифра другая или строка закончилась, поэтому каждая серия записывается ровно один раз и в исходном порядке.',
    complexity: ['Время: O(суммарная длина членов до n-го).', 'Память: O(длина n-го члена) плюс стек глубины n.'],
    mistakes: [
      'Забыть дописать последнюю серию после цикла.',
      'Писать сначала цифру, потом длину.',
      'Считать общее количество каждой цифры вместо серий подряд.',
    ],
    cases: [
      { name: 'example-five', example: true, args: [5], expected: '111221' },
      { name: 'example-six', example: true, args: [6], expected: '312211' },
      { name: 'two', args: [2], expected: '11' },
      { name: 'first', args: [1], expected: '1' },
      { name: 'ten', args: [10], expected: '13211311123113112211' },
    ],
    check: (n) => {
      let s = '1';
      for (let i = 1; i < n; i++) s = s.replace(/(\d)\1*/g, (m) => m.length + m[0]);
      return s;
    },
  },
];
