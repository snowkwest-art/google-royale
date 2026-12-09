// Ladder: Big-O, arrays and strings (W0). Edit here, then run: node tools/build-ladder.mjs big-o

const binom = (n, k) => {
  let r = 1n;
  for (let i = 1n; i <= BigInt(k); i++) r = (r * (BigInt(n) - BigInt(k) + i)) / i;
  return Number(r);
};
const pyramid = (rows) => Array.from({ length: rows }, (_, r) => Array.from({ length: r + 1 }, (_, k) => binom(r, k)));

export default [
  // ---------- L0: разогрев ----------
  {
    level: 0, order: 1, slug: 'min-max-sum', title: 'Min, Max and Sum',
    fn: 'minMaxSum', params: ['nums'], types: [['nums', 'number[]']], returns: '[number, number, number]',
    signature: 'minMaxSum(nums: number[]): [number, number, number]',
    statement: `
A fitness tracker stores one day of heart-rate readings in \`nums\`. Return the array \`[min, max, sum]\`: the lowest reading, the highest reading and the total of all readings.

Walk through the array yourself and do not use \`Math.min\`, \`Math.max\` or \`reduce\`: the point of this drill is a single pass with running variables.`,
    constraints: ['`1 <= nums.length <= 2 * 10^5`', '`-10^5 <= nums[i] <= 10^5`'],
    hints: [
      'Сколько раз нужно пройти по массиву, чтобы узнать все три числа?',
      'Три «бегущие» переменные, которые обновляются на каждом элементе.',
      'Начни с `min = max = nums[0]` и `sum = 0`, затем на каждом элементе обнови все три.',
    ],
    solution: `
### Идея

Один проход слева направо. Держим три переменные: минимум, максимум и сумму уже просмотренной части массива. Каждый новый элемент может обновить минимум или максимум и всегда добавляется к сумме.`,
    code: `export function minMaxSum(nums) {
  let min = nums[0];
  let max = nums[0];
  let sum = 0;
  for (const x of nums) {
    if (x < min) min = x;
    if (x > max) max = x;
    sum += x;
  }
  return [min, max, sum];
}`,
    why: 'После обработки первых k элементов переменные хранят минимум, максимум и сумму именно этих k элементов. Новый элемент меняет их ровно так, как требует определение, поэтому после последнего элемента ответ верен для всего массива.',
    complexity: ['Время: O(n) — один проход.', 'Память: O(1).'],
    mistakes: [
      'Начать с `min = 0` или `max = 0`: для массива из положительных чисел минимум окажется 0, для отрицательных — максимум 0.',
      '`Math.max(...nums)` передаёт весь массив аргументами функции и на очень больших массивах может упасть с `RangeError`.',
      'Три отдельных прохода — не ошибка, но привычка «один проход» пригодится в каждой следующей теме.',
    ],
    tests: {
      compare: 'exact',
      cases: [
        { name: 'example-mixed', example: true, args: [[72, 65, 90, 81]], expected: [65, 90, 308] },
        { name: 'example-single', example: true, args: [[60]], expected: [60, 60, 60] },
        { name: 'all-negative', args: [[-5, -1, -9]], expected: [-9, -1, -15] },
        { name: 'all-positive', args: [[3, 7, 2]], expected: [2, 7, 12] },
        { name: 'zeros', args: [[0, 0, 0]], expected: [0, 0, 0] },
        { name: 'extremes', args: [[-100000, 100000, 1]], expected: [-100000, 100000, 1] },
        { name: 'perf-2e5', perf: true, timeLimitMs: 250, args: [{ $gen: 'range', start: -100000, end: 100000 }], expected: [-100000, 99999, -100000] },
      ],
    },
    check: (nums) => [Math.min(...nums), Math.max(...nums), nums.reduce((a, b) => a + b, 0)],
  },
  {
    level: 0, order: 2, slug: 'concatenation-of-array', title: 'Play It Twice', leetcodeName: 'getConcatenation',
    fn: 'playTwice', params: ['tracks'], types: [['tracks', 'number[]']], returns: 'number[]',
    signature: 'playTwice(tracks: number[]): number[]',
    statement: `
A DJ's set is the playlist \`tracks\`. For a long party, the whole set is played twice in a row.

Return a new array of length \`2 * n\`: the tracks in their order, followed by the same tracks once more. Do not change the input array.`,
    constraints: ['`0 <= tracks.length <= 10^5`', '`1 <= tracks[i] <= 10^9`'],
    hints: [
      'Какой длины будет ответ и что лежит на позиции `i + n`?',
      'Новый массив длины 2n, который заполняется в одном цикле.',
      'Для каждого i запиши `tracks[i]` и в позицию `i`, и в позицию `i + n`.',
    ],
    solution: `
### Идея

Ответ — массив длины 2n. Первая половина повторяет вход, вторая — тоже. Элемент с индексом i попадает в две позиции: i и i + n. В рабочем коде то же самое делает \`tracks.concat(tracks)\` или \`[...tracks, ...tracks]\`, а цикл показывает, что ты понимаешь индексы.`,
    code: `export function playTwice(tracks) {
  const n = tracks.length;
  const out = new Array(2 * n);
  for (let i = 0; i < n; i++) {
    out[i] = tracks[i];
    out[i + n] = tracks[i];
  }
  return out;
}`,
    why: 'Позиции `[0, n)` получают первую копию, позиции `[n, 2n)` — вторую: индекс i во второй копии сдвинут ровно на n. Каждая позиция ответа заполняется один раз.',
    complexity: ['Время: O(n).', 'Память: O(n) на ответ.'],
    mistakes: [
      '`tracks.push(...tracks)` меняет входной массив, а условие это запрещает.',
      'Вернуть тот же массив, а не новый: вызывающий код увидит изменения.',
      'Ошибиться на единицу в длине: ответ ровно 2n, не 2n − 1.',
    ],
    tests: {
      compare: 'exact',
      cases: [
        { name: 'example-three', example: true, args: [[4, 8, 15]], expected: [4, 8, 15, 4, 8, 15] },
        { name: 'example-one', example: true, args: [[7]], expected: [7, 7] },
        { name: 'empty', args: [[]], expected: [] },
        { name: 'duplicates', args: [[2, 2]], expected: [2, 2, 2, 2] },
        { name: 'max-value', args: [[1000000000]], expected: [1000000000, 1000000000] },
        { name: 'four', args: [[5, 1, 9, 3]], expected: [5, 1, 9, 3, 5, 1, 9, 3] },
        {
          name: 'perf-1e5', perf: true, timeLimitMs: 250,
          args: [{ $gen: 'range', start: 1, end: 100001 }],
          expected: { $gen: 'concat', parts: [{ $gen: 'range', start: 1, end: 100001 }, { $gen: 'range', start: 1, end: 100001 }] },
        },
      ],
    },
    check: (tracks) => tracks.concat(tracks),
  },
  {
    level: 0, order: 3, slug: 'richest-customer-wealth', title: 'Wealthiest Customer', leetcodeName: 'maximumWealth',
    fn: 'maxWealth', params: ['accounts'], types: [['accounts', 'number[][]']], returns: 'number',
    signature: 'maxWealth(accounts: number[][]): number',
    statement: `
A bank aggregator stores \`accounts[i][j]\`: how much money customer \`i\` keeps in bank \`j\`. A customer's wealth is the total across all their banks.

Return the wealth of the richest customer.`,
    constraints: ['`1 <= accounts.length, accounts[i].length <= 1000`', '`1 <= accounts[i][j] <= 1000`'],
    hints: [
      'Сначала посчитай богатство одного клиента. Что это за операция над строкой матрицы?',
      'Два вложенных цикла: внешний по клиентам, внутренний по банкам.',
      'Для каждой строки посчитай сумму и сравни её с лучшим результатом.',
    ],
    solution: `
### Идея

Матрица — это массив строк. Богатство клиента — сумма его строки. Проходим по строкам, для каждой считаем сумму внутренним циклом и держим максимум.`,
    code: `export function maxWealth(accounts) {
  let best = 0;
  for (const row of accounts) {
    let wealth = 0;
    for (const money of row) wealth += money;
    if (wealth > best) best = wealth;
  }
  return best;
}`,
    why: 'Каждая строка суммируется полностью, и максимум сравнивается со всеми суммами, поэтому найденное значение — наибольшее богатство.',
    complexity: ['Время: O(m · n) — каждый элемент матрицы читается один раз.', 'Память: O(1).'],
    mistakes: [
      'Перепутать строки и столбцы: суммировать `accounts[j][i]` и получить сумму по банку, а не по клиенту.',
      'Обнулять `wealth` вне внешнего цикла: суммы клиентов сложатся друг с другом.',
      'Сравнивать с лучшим результатом внутри внутреннего цикла: работает, но лишние сравнения и легко ошибиться.',
    ],
    tests: {
      compare: 'exact',
      cases: [
        { name: 'example-three-customers', example: true, args: [[[3, 5], [9, 1], [2, 2]]], expected: 10 },
        { name: 'example-single', example: true, args: [[[7]]], expected: 7 },
        { name: 'single-row', args: [[[2, 3, 4]]], expected: 9 },
        { name: 'single-column', args: [[[4], [9], [1]]], expected: 9 },
        { name: 'tie', args: [[[5, 5], [1, 9]]], expected: 10 },
        { name: 'last-is-richest', args: [[[1, 1], [1, 2], [3, 3]]], expected: 6 },
        {
          name: 'perf-1000x1000', perf: true, timeLimitMs: 250,
          args: [{ $gen: 'repeat', value: { $gen: 'repeat', value: 1000, count: 1000 }, count: 1000 }],
          expected: 1000000,
        },
      ],
    },
    check: (accounts) => Math.max(...accounts.map((r) => r.reduce((a, b) => a + b, 0))),
  },

  // ---------- L1: лёгкие ----------
  {
    level: 1, order: 1, slug: 'plus-one', title: 'Odometer Tick', leetcodeName: 'plusOne',
    fn: 'tickOdometer', params: ['digits'], types: [['digits', 'number[]']], returns: 'number[]',
    signature: 'tickOdometer(digits: number[]): number[]',
    statement: `
A mechanical odometer shows a non-negative integer as an array of digits, most significant digit first. The number has no leading zeros, except for the number 0 itself.

The car drives one more unit. Return the digits of the number plus one. The number can be far longer than \`Number.MAX_SAFE_INTEGER\`.`,
    constraints: ['`1 <= digits.length <= 10^5`', '`0 <= digits[i] <= 9`', 'No leading zeros, except for `[0]`.'],
    hints: [
      'Как прибавляют единицу столбиком? С какой цифры начинают и когда останавливаются?',
      'Проход с конца массива с переносом.',
      'Иди справа налево: цифра меньше 9 — увеличь её и сразу верни ответ; цифра 9 — она становится 0, перенос идёт дальше. Прошёл все цифры — допиши 1 в начало.',
    ],
    solution: `
### Идея

Сложение столбиком: единица прибавляется к последней цифре. Девятка превращается в ноль и передаёт перенос влево. Первая цифра меньше 9 поглощает перенос — дальше ничего не меняется. Если все цифры были девятками, получается 1 и n нулей.

Перевести массив в число через \`Number(digits.join(''))\` нельзя: после 2⁵³ числа теряют точность.`,
    code: `export function tickOdometer(digits) {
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
}`,
    why: 'Перенос распространяется только через девятки справа. Первая цифра меньше 9 при движении справа налево увеличивается на 1, и перенос гаснет — цифры левее не меняются. Если такой цифры нет, все девятки стали нулями, и слева появляется новая единица.',
    complexity: ['Время: O(n) в худшем случае (все девятки), часто O(1).', 'Память: O(n) на копию; если вход можно менять, O(1) кроме случая «все девятки».'],
    mistakes: [
      '`Number(digits.join(\'\')) + 1`: на числе длиннее 15–16 цифр ответ неверный (тест `precision-trap`).',
      'Забыть случай «все девятки»: `[9, 9]` должен стать `[1, 0, 0]`.',
      'Продолжать цикл после того, как перенос погашен, и испортить старшие цифры.',
    ],
    tests: {
      compare: 'exact',
      cases: [
        { name: 'example-carry-once', example: true, args: [[4, 0, 9]], expected: [4, 1, 0] },
        { name: 'example-all-nines', example: true, args: [[9, 9]], expected: [1, 0, 0] },
        { name: 'example-zero', example: true, args: [[0]], expected: [1] },
        { name: 'double-carry', args: [[1, 2, 9, 9]], expected: [1, 3, 0, 0] },
        { name: 'no-carry', args: [[5]], expected: [6] },
        { name: 'four-nines', args: [[9, 9, 9, 9]], expected: [1, 0, 0, 0, 0] },
        { name: 'precision-trap', args: [[9, 0, 0, 7, 1, 9, 9, 2, 5, 4, 7, 4, 0, 9, 9, 3]], expected: [9, 0, 0, 7, 1, 9, 9, 2, 5, 4, 7, 4, 0, 9, 9, 4] },
        { name: 'nine-in-middle', args: [[8, 9, 1]], expected: [8, 9, 2] },
        {
          name: 'perf-all-nines-1e5', perf: true, timeLimitMs: 250,
          args: [{ $gen: 'repeat', value: 9, count: 100000 }],
          expected: { $gen: 'concat', parts: [[1], { $gen: 'repeat', value: 0, count: 100000 }] },
        },
        {
          name: 'perf-no-carry-1e5', perf: true, timeLimitMs: 250,
          args: [{ $gen: 'concat', parts: [[1], { $gen: 'repeat', value: 0, count: 99999 }] }],
          expected: { $gen: 'concat', parts: [[1], { $gen: 'repeat', value: 0, count: 99998 }, [1]] },
        },
      ],
    },
    check: (digits) => [...String(BigInt(digits.join('')) + 1n)].map(Number),
  },
  {
    level: 1, order: 2, slug: 'pascals-triangle', title: 'Number Pyramid', leetcodeName: 'generate',
    fn: 'numberPyramid', params: ['rows'], types: [['rows', 'number']], returns: 'number[][]',
    signature: 'numberPyramid(rows: number): number[][]',
    statement: `
A number pyramid starts with a single \`1\` on top. Every next row is one element longer: it starts and ends with \`1\`, and each inner element is the sum of the two elements directly above it.

Return the first \`rows\` rows of the pyramid, top row first.`,
    constraints: ['`1 <= rows <= 34`', 'All values fit in a 32-bit signed integer.'],
    hints: [
      'Как строка с номером k получается из строки k − 1?',
      'Двумерный массив: строки строятся по очереди, каждая — по предыдущей.',
      'Новая строка длины k + 1: края равны 1, а `row[j] = prev[j − 1] + prev[j]` для внутренних j.',
    ],
    solution: `
### Идея

Строим строки сверху вниз. Каждая новая строка создаётся заново: края — единицы, внутренние элементы — суммы двух соседних элементов предыдущей строки.`,
    code: `export function numberPyramid(rows) {
  const out = [[1]];
  for (let r = 1; r < rows; r++) {
    const prev = out[r - 1];
    const row = new Array(r + 1).fill(1);
    for (let j = 1; j < r; j++) row[j] = prev[j - 1] + prev[j];
    out.push(row);
  }
  return out;
}`,
    why: 'Строка r строится только из строки r − 1, которая к этому моменту уже готова. Края и внутренние элементы заполняются ровно по правилу из условия.',
    complexity: ['Время: O(rows²) — столько чисел в ответе.', 'Память: O(rows²) на ответ.'],
    mistakes: [
      'Менять одну и ту же строку и класть её в ответ несколько раз: все строки окажутся ссылками на один массив.',
      'Ошибиться в границах внутреннего цикла и перезаписать крайнюю единицу.',
      '`new Array(rows).fill([])` — все строки ссылаются на один пустой массив (ловушка из теории W0).',
    ],
    tests: {
      compare: 'exact',
      cases: [
        { name: 'example-four', example: true, args: [4], expected: pyramid(4) },
        { name: 'example-two', example: true, args: [2], expected: pyramid(2) },
        { name: 'one', args: [1], expected: pyramid(1) },
        { name: 'three', args: [3], expected: pyramid(3) },
        { name: 'five', args: [5], expected: pyramid(5) },
        { name: 'six', args: [6], expected: pyramid(6) },
        { name: 'ten', args: [10], expected: pyramid(10) },
        { name: 'twenty', args: [20], expected: pyramid(20) },
        { name: 'perf-max-rows', perf: true, timeLimitMs: 250, args: [34], expected: pyramid(34) },
      ],
    },
    check: (rows) => pyramid(rows),
  },
  {
    level: 1, order: 3, slug: 'third-maximum-number', title: 'Bronze Score', leetcodeName: 'thirdMax',
    fn: 'bronzeScore', params: ['scores'], types: [['scores', 'number[]']], returns: 'number',
    signature: 'bronzeScore(scores: number[]): number',
    statement: `
A competition awards gold, silver and bronze to the three highest distinct scores; equal scores share a place.

Return the bronze score: the third largest distinct value in \`scores\`. When there are fewer than three distinct values, return the largest one.`,
    constraints: ['`1 <= scores.length <= 2 * 10^5`', '`-2^31 <= scores[i] <= 2^31 - 1`'],
    hints: [
      'Повторы не считаются. Как учитывать только различные значения?',
      'Три переменные — первое, второе и третье место — или `Set` плюс сортировка как запасной путь.',
      'Для каждого числа: равно одному из трёх — пропусти; больше первого — сдвинь всех вниз; иначе сравни со вторым, затем с третьим.',
    ],
    solution: `
### Идея

Простой путь — \`new Set(scores)\`, сортировка по убыванию и третий элемент: O(n log n). Без сортировки держим три лучших различных значения и обновляем их одним проходом. Начальные значения — \`-Infinity\`: ни одно число из входа с ним не совпадёт.`,
    code: `export function bronzeScore(scores) {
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
}`,
    why: 'Инвариант: `first > second > third` — три наибольших различных значения среди просмотренных (недостающие места равны `-Infinity`). Новое значение либо уже занимает место, либо встаёт на своё и сдвигает остальных вниз.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Начальное значение `-2147483648` вместо `-Infinity`: если это число есть во входе, его не отличить от «места нет» (тест `min-int-is-third`).',
      '`Number.MIN_VALUE` — это не самое маленькое число, а наименьшее положительное, около 5·10⁻³²⁴.',
      'Не пропускать повторы: `[5, 5, 4]` даст бронзу 4 вместо золота 5.',
      '`sort()` без компаратора сравнивает строки: `[10, 9, 1].sort()` даёт `[1, 10, 9]`.',
    ],
    tests: {
      compare: 'exact',
      cases: [
        { name: 'example-with-ties', example: true, args: [[40, 75, 75, 60, 90]], expected: 60 },
        { name: 'example-two-distinct', example: true, args: [[8, 8, 3]], expected: 8 },
        { name: 'example-negatives', example: true, args: [[-1, -2, -3, -4]], expected: -3 },
        { name: 'min-int-is-third', args: [[-2147483648, 1, 2]], expected: -2147483648 },
        { name: 'one-distinct-many', args: [[5, 5, 5, 4]], expected: 5 },
        { name: 'single', args: [[7]], expected: 7 },
        { name: 'pairs', args: [[2, 2, 3, 3, 1, 1]], expected: 1 },
        { name: 'descending', args: [[9, 8, 7, 6]], expected: 7 },
        { name: 'perf-shuffled-2e5', perf: true, timeLimitMs: 250, args: [{ $gen: 'shuffle', of: { $gen: 'range', start: 0, end: 200000 }, seed: 9 }], expected: 199997 },
        { name: 'perf-all-equal-2e5', perf: true, timeLimitMs: 250, args: [{ $gen: 'repeat', value: 5, count: 200000 }], expected: 5 },
      ],
    },
    check: (scores) => {
      const d = [...new Set(scores)].sort((a, b) => b - a);
      return d.length >= 3 ? d[2] : d[0];
    },
  },

  // ---------- L2: вход в medium ----------
  {
    level: 2, order: 1, slug: 'rotate-array', title: 'Rotate the Carousel', leetcodeName: 'rotate',
    fn: 'rotateCarousel', params: ['items', 'k'], types: [['items', 'number[]'], ['k', 'number']], returns: 'void',
    signature: 'rotateCarousel(items: number[], k: number): void',
    statement: `
A photo carousel shows \`items\` in order. Turning it one step to the right moves the last photo to the front.

Turn the carousel \`k\` steps to the right **in place**: change \`items\` itself and return nothing. Try to use O(1) extra memory.`,
    constraints: ['`1 <= items.length <= 10^5`', '`-2^31 <= items[i] <= 2^31 - 1`', '`0 <= k <= 10^9`'],
    hints: [
      'Что будет после n шагов? Куда переезжает элемент с индексом i?',
      'Сначала `k %= n`. Дальше — вспомогательный массив за O(n) памяти или три разворота за O(1).',
      'Разверни весь массив, затем отдельно первые k элементов и отдельно остальные.',
    ],
    solution: `
### Идея

Полный перебор — k раз сдвигать массив на один шаг: O(n · k). После \`k %= n\` это всё ещё O(n²).

Со вспомогательным массивом: элемент с индексом i переезжает в позицию \`(i + k) % n\` — O(n) времени и O(n) памяти.

Без памяти — три разворота. Разворот всего массива переносит последние k элементов в начало, но в обратном порядке. Разворот каждой из двух частей возвращает порядок внутри частей.`,
    code: `export function rotateCarousel(items, k) {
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
}`,
    why: 'Пусть массив — это A + B, где B — последние k элементов. Разворот целиком даёт rev(B) + rev(A). Разворот первых k элементов превращает rev(B) в B, а разворот остатка — rev(A) в A. Получаем B + A — ровно поворот на k вправо.',
    complexity: ['Время: O(n) — каждый элемент меняется местами не больше двух раз.', 'Память: O(1).'],
    mistakes: [
      'Забыть `k %= n`: при k больше n индексы выходят за границы.',
      'Вернуть новый массив вместо изменения входного: на LeetCode и в тестах проверяется сам `items`.',
      '`items = [...]` внутри функции не меняет массив вызывающего кода — переназначается только локальная переменная.',
      '`items.unshift(items.pop())` k раз: каждый `unshift` сдвигает массив, итого O(n · k).',
    ],
    tests: {
      compare: 'exact',
      io: { result: { mutatedArg: 0 } },
      cases: [
        { name: 'example-two-steps', example: true, args: [[10, 20, 30, 40, 50], 2], expected: [40, 50, 10, 20, 30] },
        { name: 'example-k-larger-than-n', example: true, args: [[1, 2, 3], 4], expected: [3, 1, 2], note: 'Four steps on three photos is the same as one step.' },
        { name: 'example-zero-steps', example: true, args: [[6, 9], 0], expected: [6, 9] },
        { name: 'k-equals-n', args: [[1, 2, 3, 4], 4], expected: [1, 2, 3, 4] },
        { name: 'single', args: [[5], 7], expected: [5] },
        { name: 'negatives', args: [[-1, -5, 8], 1], expected: [8, -1, -5] },
        { name: 'huge-k', args: [[1, 2, 3, 4, 5, 6], 1000000000], expected: [3, 4, 5, 6, 1, 2] },
        { name: 'n-minus-one', args: [[1, 2, 3, 4, 5], 4], expected: [2, 3, 4, 5, 1] },
        {
          name: 'perf-1e5-n-minus-1', perf: true, timeLimitMs: 250,
          args: [{ $gen: 'range', start: 0, end: 100000 }, 99999],
          expected: { $gen: 'concat', parts: [{ $gen: 'range', start: 1, end: 100000 }, [0]] },
        },
      ],
    },
    check: (items, k) => {
      const n = items.length;
      const out = [];
      for (let i = 0; i < n; i++) out[(i + k) % n] = items[i];
      return out;
    },
  },
  {
    level: 2, order: 2, slug: 'best-time-to-buy-and-sell-stock-ii', title: 'Unlimited Flips', leetcodeName: 'maxProfit',
    fn: 'unlimitedFlips', params: ['prices'], types: [['prices', 'number[]']], returns: 'number',
    signature: 'unlimitedFlips(prices: number[]): number',
    statement: `
The sneaker collector from the diagnostic problem (w00-01) changes her rules. She may now buy and sell as many times as she likes, but she can hold at most one pair at a time. Selling and buying again on the same day is allowed.

\`prices[i]\` is the price on day \`i\`. Return the largest total profit.`,
    constraints: ['`0 <= prices.length <= 2 * 10^5`', '`0 <= prices[i] <= 10^9`'],
    hints: [
      'Цена растёт три дня подряд. Есть ли разница между одной длинной сделкой и тремя короткими?',
      'Жадный алгоритм: забираем каждый подъём цены.',
      'Ответ — сумма всех положительных разностей соседних дней.',
    ],
    solution: `
### Идея

Полный перебор — рекурсия «купить / продать / пропустить» в каждый день — экспоненциален. Динамика с двумя состояниями («держу пару» и «не держу») даёт O(n).

Ещё проще жадно: прибыль сделки от дня a до дня b равна сумме дневных изменений цены между ними. Отрицательные изменения можно не брать, а все положительные взять можно: купить перед каждым днём роста и продать после него. Сравни с w00-01: на тех же ценах \`[12, 9, 14, 10, 17, 11]\` одна сделка давала 8, а здесь выходит 12.`,
    code: `export function unlimitedFlips(prices) {
  let profit = 0;
  for (let i = 1; i < prices.length; i++) {
    if (prices[i] > prices[i - 1]) profit += prices[i] - prices[i - 1];
  }
  return profit;
}`,
    why: 'Любой набор непересекающихся сделок даёт прибыль не больше суммы положительных дневных изменений, потому что каждая сделка — это сумма дневных изменений внутри неё. Эту сумму можно получить, торгуя каждый день роста, — значит, она и есть максимум.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Искать «впадины» и «пики» с ручным движением индексов: работает, но в таком коде легко ошибиться.',
      'Взять решение w00-01 с одной сделкой: здесь сделок может быть много.',
      'Начать цикл с i = 0 и читать `prices[-1]`: в JS это `undefined`, ошибки не будет, но логика неверна.',
    ],
    tests: {
      compare: 'exact',
      cases: [
        { name: 'example-two-rises', example: true, args: [[12, 9, 14, 10, 17, 11]], expected: 12 },
        { name: 'example-never-rises', example: true, args: [[30, 25, 25, 18]], expected: 0 },
        { name: 'example-one-long-rise', example: true, args: [[1, 3, 6]], expected: 5 },
        { name: 'empty', args: [[]], expected: 0 },
        { name: 'single', args: [[5]], expected: 0 },
        { name: 'zigzag', args: [[1, 5, 1, 5, 1, 5]], expected: 12 },
        { name: 'flat', args: [[3, 3, 3]], expected: 0 },
        { name: 'valley', args: [[5, 4, 3, 4, 5]], expected: 2 },
        { name: 'perf-zigzag-2e5', perf: true, timeLimitMs: 250, args: [{ $gen: 'cycle', values: [1, 1000000000], n: 200000 }], expected: 99999999900000 },
        { name: 'perf-rising-2e5', perf: true, timeLimitMs: 250, args: [{ $gen: 'range', start: 0, end: 200000 }], expected: 199999 },
      ],
    },
    check: (prices) => {
      let hold = -Infinity;
      let cash = 0;
      for (const p of prices) {
        const nextHold = Math.max(hold, cash - p);
        const nextCash = Math.max(cash, hold + p);
        hold = nextHold;
        cash = nextCash;
      }
      return cash;
    },
  },
  // ---------- additions of 2026-12-09 (problem.md only) ----------
  {
    level: 1, order: 4, slug: 'find-all-numbers-disappeared-in-an-array', title: 'Missing Seat Numbers', leetcodeName: 'findDisappearedNumbers',
    fn: 'missingSeats', params: ['tickets'],
    signature: 'missingSeats(tickets: number[]): number[]',
    statement: `
A theatre has \`n\` seats numbered \`1\` to \`n\`. The door scanner logged \`n\` tickets, \`tickets[i]\` being the seat printed on ticket \`i\`. Because of a printing error some seats appear on several tickets, so other seats appear on none.

Return every seat number from \`1\` to \`n\` that is printed on no ticket, in increasing order.`,
    constraints: ['`n == tickets.length`', '`1 <= n <= 10^5`', '`1 <= tickets[i] <= n`'],
    hints: [
      'Какие номера должны быть? Как быстро узнать, встречался ли номер?',
      'Отметки в массиве длины n + 1 (или `Set`). Для O(1) памяти — пометка знаком в самом массиве.',
      'Отметь каждый номер с билета, затем пройди номера от 1 до n и собери неотмеченные.',
    ],
    solution: `
### Идея

Заводим массив отметок длины n + 1: \`seen[seat] = true\` для каждого билета. Потом проходим места 1..n и собираем те, что не отмечены. Индекс совпадает с номером места — поэтому длина n + 1, а нулевой элемент не используется.

Follow-up на интервью — без дополнительной памяти: номера лежат в 1..n, значит, их можно использовать как индексы в самом массиве. Для каждого номера v делаем отрицательным элемент с индексом v − 1; в конце положительные элементы показывают пропущенные места.`,
    code: `export function missingSeats(tickets) {
  const n = tickets.length;
  const seen = new Array(n + 1).fill(false);
  for (const seat of tickets) seen[seat] = true;
  const missing = [];
  for (let seat = 1; seat <= n; seat++) {
    if (!seen[seat]) missing.push(seat);
  }
  return missing;
}`,
    why: 'После первого прохода `seen[seat]` истинно ровно для тех мест, что есть хотя бы на одном билете. Второй проход перебирает все места по возрастанию, поэтому ответ полный и упорядоченный.',
    complexity: ['Время: O(n).', 'Память: O(n) на отметки; вариант с пометкой знаком — O(1).'],
    mistakes: [
      'Массив отметок длины n: место n не помещается.',
      '`tickets.includes(seat)` для каждого места — O(n²).',
      'Сортировка тоже решает задачу, но за O(n log n) и с аккуратной обработкой повторов.',
    ],
    cases: [
      { name: 'example-two-missing', example: true, args: [[2, 2, 5, 1, 5]], expected: [3, 4] },
      { name: 'example-one-seat-everywhere', example: true, args: [[3, 3, 3]], expected: [1, 2] },
      { name: 'single', args: [[1]], expected: [] },
      { name: 'none-missing', args: [[1, 2, 3]], expected: [] },
      { name: 'one-missing', args: [[2, 1, 4, 4]], expected: [3] },
    ],
    check: (t) => Array.from({ length: t.length }, (_, i) => i + 1).filter((s) => !t.includes(s)),
  },
  {
    level: 2, order: 3, slug: 'find-all-duplicates-in-an-array', title: 'Double-Booked Rooms', leetcodeName: 'findDuplicates',
    fn: 'doubleBooked', params: ['bookings'],
    signature: 'doubleBooked(bookings: number[]): number[]',
    statement: `
A hotel has \`n\` rooms numbered \`1\` to \`n\`. The array \`bookings\` of length \`n\` lists the room of every booking; each room appears at most twice.

Return all rooms that were booked twice, in any order. Use O(n) time and O(1) extra memory besides the answer; you may modify \`bookings\`.`,
    constraints: ['`n == bookings.length`', '`1 <= n <= 10^5`', '`1 <= bookings[i] <= n`', 'Each value appears once or twice.'],
    hints: [
      'Значения лежат в диапазоне 1..n — их можно использовать как индексы.',
      'Пометка знаком: элемент с индексом v − 1 делаем отрицательным, когда встречаем v.',
      'Для каждого v = |x|: если элемент с индексом v − 1 уже отрицательный — v встречается второй раз, добавь в ответ; иначе сделай его отрицательным.',
    ],
    solution: `
### Идея

С \`Set\` задача простая: встретили номер второй раз — в ответ. Но это O(n) памяти. Без памяти выручает диапазон значений: номер v однозначно указывает на ячейку v − 1, а знак этой ячейки может хранить один бит — «номер v уже встречался». Само значение ячейки при этом не теряется: читаем его через \`Math.abs\`.`,
    code: `export function doubleBooked(bookings) {
  const twice = [];
  for (let i = 0; i < bookings.length; i++) {
    const room = Math.abs(bookings[i]);
    if (bookings[room - 1] < 0) twice.push(room);
    else bookings[room - 1] = -bookings[room - 1];
  }
  return twice;
}`,
    why: 'Каждый номер v при первой встрече переворачивает знак ячейки v − 1, при второй — находит её отрицательной. Номер встречается не больше двух раз, поэтому в ответ он попадает ровно один раз. `Math.abs` нужен, потому что текущая ячейка могла уже стать отрицательной из-за другого номера.',
    complexity: ['Время: O(n).', 'Память: O(1) дополнительно.'],
    mistakes: [
      'Забыть `Math.abs`: отрицательное значение даёт отрицательный индекс.',
      'Не сказать интервьюеру, что вход портится. Если нужно, в конце верните знаки обратно вторым проходом.',
      'Использовать `Set` и называть решение O(1) по памяти.',
    ],
    compare: 'unordered',
    cases: [
      { name: 'example-two-rooms', example: true, args: [[3, 1, 3, 4, 1]], expected: [3, 1] },
      { name: 'example-no-repeats', example: true, args: [[5, 4, 2, 1, 3]], expected: [] },
      { name: 'pair', args: [[2, 2]], expected: [2] },
      { name: 'single', args: [[1]], expected: [] },
      { name: 'all-paired', args: [[1, 1, 2, 2]], expected: [1, 2] },
    ],
    check: (b) => [...new Set(b)].filter((v) => b.filter((x) => x === v).length === 2),
  },
];
