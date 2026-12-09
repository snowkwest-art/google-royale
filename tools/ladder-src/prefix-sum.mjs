// Ladder: prefix sums (W2). Edit here, then run: node tools/build-ladder.mjs prefix-sum

export default [
  // ---------- L0: разогрев ----------
  {
    level: 0, order: 1, slug: 'prefix-array', title: 'Prefix Array',
    fn: 'buildPrefix', params: ['nums'],
    signature: 'buildPrefix(nums: number[]): number[]',
    statement: `
Build the prefix-sum array of \`nums\`: an array \`prefix\` of length \`n + 1\` where \`prefix[0] = 0\` and \`prefix[i]\` is the sum of the first \`i\` elements of \`nums\`.

This drill is the template behind every prefix-sum problem: with it, the sum of any range \`nums[l..r]\` is \`prefix[r + 1] − prefix[l]\`.`,
    constraints: ['`0 <= nums.length <= 10^5`', '`-10^4 <= nums[i] <= 10^4`'],
    hints: [
      'Как получить сумму первых i + 1 элементов, если уже известна сумма первых i?',
      'Массив длины n + 1 с нулём в начале.',
      '`prefix[i + 1] = prefix[i] + nums[i]` для i от 0 до n − 1.',
    ],
    solution: `
### Идея

Каждая следующая префиксная сумма — предыдущая плюс один элемент. Ведущий ноль — это сумма пустого префикса; благодаря ему формула суммы отрезка работает и для отрезков, начинающихся с индекса 0.`,
    code: `export function buildPrefix(nums) {
  const prefix = new Array(nums.length + 1);
  prefix[0] = 0;
  for (let i = 0; i < nums.length; i++) prefix[i + 1] = prefix[i] + nums[i];
  return prefix;
}`,
    why: 'По индукции: `prefix[0]` — сумма пустого префикса, и каждый шаг добавляет ровно следующий элемент.',
    complexity: ['Время: O(n).', 'Память: O(n).'],
    mistakes: [
      'Массив длины n без ведущего нуля: дальше в формуле отрезка придётся разбирать особый случай `l = 0`.',
      'Записать `prefix[i] = prefix[i − 1] + nums[i]` и запутаться в сдвиге индексов.',
    ],
    cases: [
      { name: 'example-three', example: true, args: [[3, 1, 4]], expected: [0, 3, 4, 8] },
      { name: 'example-empty', example: true, args: [[]], expected: [0] },
      { name: 'cancel-out', args: [[-2, 2]], expected: [0, -2, 0] },
      { name: 'single', args: [[5]], expected: [0, 5] },
      { name: 'ones', args: [[1, 1, 1, 1]], expected: [0, 1, 2, 3, 4] },
    ],
    check: (a) => [0, ...a.map((_, i) => a.slice(0, i + 1).reduce((x, y) => x + y, 0))],
  },
  {
    level: 0, order: 2, slug: 'running-sum-of-1d-array', title: 'Running Balance', leetcodeName: 'runningSum',
    fn: 'runningBalance', params: ['changes'],
    signature: 'runningBalance(changes: number[]): number[]',
    statement: `
A bank account starts at \`0\`. \`changes[i]\` is the i-th transaction: a deposit if positive, a withdrawal if negative. Return the balance after each transaction.`,
    constraints: ['`1 <= changes.length <= 10^5`', '`-10^6 <= changes[i] <= 10^6`'],
    hints: [
      'Баланс после транзакции i — это баланс после транзакции i − 1 плюс что?',
      'Одна бегущая переменная-сумма.',
      'Иди по массиву, прибавляй транзакцию к балансу и записывай баланс в ответ.',
    ],
    solution: `
### Идея

Это префиксные суммы без ведущего нуля: держим текущий баланс и записываем его после каждой транзакции.`,
    code: `export function runningBalance(changes) {
  const out = [];
  let balance = 0;
  for (const change of changes) {
    balance += change;
    out.push(balance);
  }
  return out;
}`,
    why: 'После обработки i-й транзакции `balance` равен сумме транзакций 0..i, и именно его мы записываем.',
    complexity: ['Время: O(n).', 'Память: O(n) на ответ.'],
    mistakes: [
      'Пересчитывать сумму с начала для каждой позиции — O(n²).',
      'Записывать баланс до прибавления транзакции: ответ сдвинется на одну позицию.',
    ],
    cases: [
      { name: 'example-mixed', example: true, args: [[50, -20, 5]], expected: [50, 30, 35] },
      { name: 'example-single', example: true, args: [[7]], expected: [7] },
      { name: 'back-to-zero', args: [[-1, -1, 2]], expected: [-1, -2, 0] },
      { name: 'zeros', args: [[0, 0]], expected: [0, 0] },
    ],
    check: (a) => a.map((_, i) => a.slice(0, i + 1).reduce((x, y) => x + y, 0)),
  },
  {
    level: 0, order: 3, slug: 'find-the-highest-altitude', title: 'Highest Point of the Hike', leetcodeName: 'largestAltitude',
    fn: 'highestPoint', params: ['gains'],
    signature: 'highestPoint(gains: number[]): number',
    statement: `
A hiker starts at altitude \`0\`. \`gains[i]\` is the change of altitude on the i-th segment of the trail. Return the highest altitude reached during the hike, including the starting point.`,
    constraints: ['`1 <= gains.length <= 10^5`', '`-100 <= gains[i] <= 100`'],
    hints: [
      'Какая высота после каждого отрезка?',
      'Бегущая сумма и бегущий максимум.',
      'Начни с `altitude = 0` и `best = 0`; на каждом отрезке прибавь изменение и обнови максимум.',
    ],
    solution: `
### Идея

Высота после каждого отрезка — префиксная сумма изменений. Ответ — максимум среди этих сумм и стартовой высоты 0. Стартовую точку легко забыть: если тропа только спускается, ответ 0.`,
    code: `export function highestPoint(gains) {
  let altitude = 0;
  let best = 0;
  for (const g of gains) {
    altitude += g;
    if (altitude > best) best = altitude;
  }
  return best;
}`,
    why: '`altitude` после каждого шага — точная высота, а `best` хранит максимум по всем пройденным точкам, начиная со старта.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Начать `best` с `-Infinity` или с первой высоты после отрезка: забыта стартовая точка 0.',
      'Искать максимум среди изменений, а не среди высот.',
    ],
    cases: [
      { name: 'example-up-and-down', example: true, args: [[3, -1, 4, -10]], expected: 6 },
      { name: 'example-only-down', example: true, args: [[-2, -3]], expected: 0 },
      { name: 'single-up', args: [[5]], expected: 5 },
      { name: 'flat', args: [[0, 0, 0]], expected: 0 },
      { name: 'late-peak', args: [[-5, 2, 2, 2]], expected: 1 },
    ],
    check: (g) => Math.max(0, ...g.map((_, i) => g.slice(0, i + 1).reduce((x, y) => x + y, 0))),
  },

  // ---------- L1: лёгкие ----------
  {
    level: 1, order: 1, slug: 'find-pivot-index', title: 'Balance Point', leetcodeName: 'pivotIndex',
    fn: 'balancePoint', params: ['weights'],
    signature: 'balancePoint(weights: number[]): number',
    statement: `
Weights hang on a bar at positions \`0..n−1\`. A position is a balance point if the total weight strictly to its left equals the total weight strictly to its right (an empty side weighs \`0\`).

Return the leftmost balance point, or \`-1\` if there is none. Weights can be negative.`,
    constraints: ['`1 <= weights.length <= 10^4`', '`-1000 <= weights[i] <= 1000`'],
    hints: [
      'Если известна общая сумма и сумма слева от позиции, как найти сумму справа?',
      'Общая сумма плюс бегущая сумма слева.',
      'Для каждой позиции i: справа = total − left − weights[i]; если left равно правой сумме — ответ i; иначе прибавь weights[i] к left.',
    ],
    solution: `
### Идея

Не нужно считать сумму справа отдельно: она равна общей сумме минус сумма слева минус сам элемент. Один проход для общей суммы и второй — с бегущей суммой слева.`,
    code: `export function balancePoint(weights) {
  let total = 0;
  for (const w of weights) total += w;
  let left = 0;
  for (let i = 0; i < weights.length; i++) {
    if (left === total - left - weights[i]) return i;
    left += weights[i];
  }
  return -1;
}`,
    why: 'Во втором проходе `left` — сумма элементов строго левее i, а `total − left − weights[i]` — строго правее. Проверка идёт слева направо, поэтому первая найденная позиция — самая левая.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Включать сам элемент в сумму слева или справа.',
      'Прибавлять `weights[i]` к `left` до проверки.',
      'Считать суммы слева и справа циклом для каждой позиции — O(n²).',
    ],
    cases: [
      { name: 'example-found', example: true, args: [[3, 5, 1, 2]], expected: 1 },
      { name: 'example-none', example: true, args: [[1, 2, 4]], expected: -1 },
      { name: 'zeros-leftmost', args: [[0, 0]], expected: 0 },
      { name: 'negative-weights', args: [[-1, 2, -1]], expected: 1 },
      { name: 'single', args: [[9]], expected: 0 },
      { name: 'last-position', args: [[2, -2, 5]], expected: 2 },
    ],
    check: (w) => w.findIndex((_, i) => w.slice(0, i).reduce((a, b) => a + b, 0) === w.slice(i + 1).reduce((a, b) => a + b, 0)),
  },
  {
    level: 1, order: 2, slug: 'minimum-value-to-get-positive-step-by-step-sum', title: 'Minimum Starting Fuel', leetcodeName: 'minStartValue',
    fn: 'minStartFuel', params: ['changes'],
    signature: 'minStartFuel(changes: number[]): number',
    statement: `
A drone starts with a positive integer amount of fuel \`start\`. Along its route the fuel changes by \`changes[i]\` at each checkpoint. The fuel must stay at least \`1\` after every checkpoint.

Return the minimum positive \`start\` that keeps the drone flying through the whole route.`,
    constraints: ['`1 <= changes.length <= 10^5`', '`-100 <= changes[i] <= 100`'],
    hints: [
      'Запас после checkpoint i равен start плюс префиксная сумма. Какая из префиксных сумм опаснее всего?',
      'Минимальная префиксная сумма.',
      'Найди минимум префиксных сумм `low`; ответ `max(1, 1 − low)`.',
    ],
    solution: `
### Идея

Запас после каждого пункта — \`start + prefix[i]\`. Условие «не меньше 1» должно выполняться для самой маленькой префиксной суммы — значит, \`start ≥ 1 − min(prefix)\`. Ещё \`start\` должен быть положительным, поэтому ответ не меньше 1.`,
    code: `export function minStartFuel(changes) {
  let sum = 0;
  let low = 0;
  for (const c of changes) {
    sum += c;
    if (sum < low) low = sum;
  }
  return 1 - low;
}`,
    why: '`low` начинается с 0, поэтому `1 − low` не меньше 1 — положительность учтена. Если `start = 1 − low`, самая низкая точка маршрута даёт ровно 1, а меньший старт опускает её до 0.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Начать `low` с `-Infinity` или с первой суммы: для маршрута только с положительными изменениями ответ станет меньше 1.',
      'Перебирать стартовые значения по одному — работает, но медленно и без понимания.',
    ],
    cases: [
      { name: 'example-dip', example: true, args: [[-2, 5, -6]], expected: 4 },
      { name: 'example-never-dips', example: true, args: [[4, -1]], expected: 1 },
      { name: 'single-loss', args: [[-1]], expected: 2 },
      { name: 'deep-start', args: [[-5, -5, 20]], expected: 11 },
      { name: 'zeros', args: [[0, 0]], expected: 1 },
    ],
    check: (c) => {
      for (let s = 1; ; s++) {
        let f = s;
        if (c.every((x) => (f += x) >= 1)) return s;
      }
    },
  },
  {
    level: 1, order: 3, slug: 'sum-of-all-odd-length-subarrays', title: 'Odd-Length Window Sums', leetcodeName: 'sumOddLengthSubarrays',
    fn: 'oddWindowsTotal', params: ['arr'],
    signature: 'oddWindowsTotal(arr: number[]): number',
    statement: `
Add up the sums of all contiguous subarrays of \`arr\` that have an odd length (1, 3, 5, …) and return the total.`,
    constraints: ['`1 <= arr.length <= 1000`', '`1 <= arr[i] <= 1000`'],
    hints: [
      'Сумму одного подмассива можно получить за O(1). Какой приём для этого нужен?',
      'Префиксные суммы: сумма `arr[l..r]` — разность двух префиксов.',
      'Перебери все пары (l, r) с нечётной длиной `r − l + 1` и складывай `prefix[r + 1] − prefix[l]`.',
    ],
    solution: `
### Идея

Подмассивов O(n²); если каждую сумму считать циклом, выходит O(n³). Префиксные суммы дают сумму отрезка за O(1), и решение становится O(n²) — для n ≤ 1000 это нормально.

Есть и O(n): посчитать, в скольких нечётных подмассивах участвует каждый элемент. Левых концов i + 1, правых n − i; из всех пар концов нечётных подмассивов — \`ceil((i + 1)(n − i) / 2)\`. Это хорошая тема для follow-up.`,
    code: `export function oddWindowsTotal(arr) {
  const n = arr.length;
  const prefix = [0];
  for (const x of arr) prefix.push(prefix[prefix.length - 1] + x);
  let total = 0;
  for (let l = 0; l < n; l++) {
    for (let r = l; r < n; r += 2) total += prefix[r + 1] - prefix[l];
  }
  return total;
}`,
    why: 'Внутренний цикл шагает на 2, поэтому длина `r − l + 1` всегда нечётная, и перебираются все такие отрезки. Сумма каждого берётся из префиксов точно.',
    complexity: ['Время: O(n²); вариант с подсчётом вклада — O(n).', 'Память: O(n).'],
    mistakes: [
      'Считать сумму каждого подмассива циклом — O(n³).',
      'Начинать внутренний цикл с `r = l + 1`: подмассивы длины 1 пропадут.',
    ],
    cases: [
      { name: 'example-three', example: true, args: [[2, 1, 3]], expected: 12 },
      { name: 'example-single', example: true, args: [[5]], expected: 5 },
      { name: 'four', args: [[1, 2, 3, 4]], expected: 25 },
      { name: 'two', args: [[7, 7]], expected: 14 },
    ],
    check: (a) => {
      let t = 0;
      for (let l = 0; l < a.length; l++) for (let r = l; r < a.length; r++) if ((r - l + 1) % 2) for (let k = l; k <= r; k++) t += a[k];
      return t;
    },
  },
  {
    level: 1, order: 4, slug: 'left-and-right-sum-differences', title: 'Left-Right Gap', leetcodeName: 'leftRightDifference',
    fn: 'leftRightGaps', params: ['nums'],
    signature: 'leftRightGaps(nums: number[]): number[]',
    statement: `
For every position \`i\`, let \`left\` be the sum of elements strictly before \`i\` and \`right\` the sum of elements strictly after \`i\` (an empty side sums to \`0\`). Return the array of \`|left − right|\` for every position.`,
    constraints: ['`1 <= nums.length <= 10^5`', '`1 <= nums[i] <= 10^5`'],
    hints: [
      'Как получить сумму справа, зная общую сумму и сумму слева?',
      'Общая сумма плюс бегущая сумма слева — как в Balance Point.',
      'На позиции i: right = total − left − nums[i]; запиши `Math.abs(left − right)`, затем прибавь nums[i] к left.',
    ],
    solution: `
### Идея

Тот же приём, что в Balance Point (prefix-sum-l1-1): сумма справа выражается через общую сумму и сумму слева, поэтому хватает двух проходов и O(1) дополнительной памяти.`,
    code: `export function leftRightGaps(nums) {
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
}`,
    why: 'На каждой позиции `left` — сумма строго левее, `right` — строго правее, и разность берётся по модулю, как требует условие.',
    complexity: ['Время: O(n).', 'Память: O(n) на ответ.'],
    mistakes: [
      'Включить текущий элемент в одну из сумм.',
      'Забыть модуль.',
    ],
    cases: [
      { name: 'example-three', example: true, args: [[2, 5, 1]], expected: [6, 1, 7] },
      { name: 'example-single', example: true, args: [[7]], expected: [0] },
      { name: 'equal-pair', args: [[3, 3]], expected: [3, 3] },
      { name: 'balanced-middle', args: [[1, 9, 1]], expected: [10, 0, 10] },
    ],
    check: (a) => a.map((_, i) => Math.abs(a.slice(0, i).reduce((x, y) => x + y, 0) - a.slice(i + 1).reduce((x, y) => x + y, 0))),
  },

  // ---------- L2: вход в medium ----------
  {
    level: 2, order: 1, slug: 'contiguous-array', title: 'Balanced Coin Flips', leetcodeName: 'findMaxLength',
    fn: 'longestBalanced', params: ['flips'],
    signature: 'longestBalanced(flips: number[]): number',
    statement: `
\`flips\` records coin flips: \`1\` for heads, \`0\` for tails. Return the length of the longest contiguous stretch with as many heads as tails.`,
    constraints: ['`1 <= flips.length <= 10^5`', '`flips[i]` is `0` or `1`.'],
    hints: [
      'Замени 0 на −1. Что тогда означает «поровну орлов и решек» для суммы отрезка?',
      'Префиксные суммы плюс `Map` «значение суммы → первый индекс, где оно встретилось».',
      'Если та же сумма встречалась на индексе j, отрезок `(j, i]` сбалансирован. Храни только первое появление суммы, чтобы отрезок был самым длинным. Начальная запись: сумма 0 на индексе −1.',
    ],
    solution: `
### Идея

Если считать решку за −1, сбалансированный отрезок — это отрезок с суммой 0. Сумма отрезка \`(j, i]\` равна \`prefix[i] − prefix[j]\` и равна нулю, когда префиксы совпадают. Значит, для каждого i нужен самый ранний j с той же префиксной суммой — его хранит \`Map\`. Запись «0 → −1» учитывает отрезки, которые начинаются с начала массива.`,
    code: `export function longestBalanced(flips) {
  const firstSeen = new Map([[0, -1]]);
  let sum = 0;
  let best = 0;
  for (let i = 0; i < flips.length; i++) {
    sum += flips[i] === 1 ? 1 : -1;
    if (firstSeen.has(sum)) best = Math.max(best, i - firstSeen.get(sum));
    else firstSeen.set(sum, i);
  }
  return best;
}`,
    why: 'Для каждого конца i самый длинный сбалансированный отрезок начинается сразу после самого раннего индекса с той же префиксной суммой. `Map` хранит именно ранний индекс, потому что значение не перезаписывается.',
    complexity: ['Время: O(n).', 'Память: O(n).'],
    mistakes: [
      'Перезаписывать индекс суммы при повторной встрече: отрезки станут короче.',
      'Забыть начальную запись `0 → −1`: отрезки от начала массива не найдутся.',
      'Скользящее окно: при «поровну» нет монотонности, окно здесь не работает.',
    ],
    cases: [
      { name: 'example-six', example: true, args: [[1, 1, 0, 1, 0, 0, 1]], expected: 6 },
      { name: 'example-none', example: true, args: [[1, 1, 1]], expected: 0 },
      { name: 'whole-array', args: [[0, 1, 1, 0]], expected: 4 },
      { name: 'pair', args: [[1, 0]], expected: 2 },
      { name: 'late-balance', args: [[0, 0, 1, 0, 1, 1]], expected: 6 },
    ],
    check: (f) => {
      let best = 0;
      for (let l = 0; l < f.length; l++) {
        let s = 0;
        for (let r = l; r < f.length; r++) {
          s += f[r] ? 1 : -1;
          if (s === 0) best = Math.max(best, r - l + 1);
        }
      }
      return best;
    },
  },
  {
    level: 2, order: 2, slug: 'subarray-sums-divisible-by-k', title: 'Divisible Streaks', leetcodeName: 'subarraysDivByK',
    fn: 'countDivisible', params: ['nums', 'k'],
    signature: 'countDivisible(nums: number[], k: number): number',
    statement: `
Count the non-empty contiguous subarrays of \`nums\` whose sum is divisible by \`k\`. Values can be negative.`,
    constraints: ['`1 <= nums.length <= 3 * 10^4`', '`-10^4 <= nums[i] <= 10^4`', '`2 <= k <= 10^4`'],
    hints: [
      'Когда разность двух префиксных сумм делится на k?',
      'Префиксные суммы по модулю k плюс `Map` (или массив) «остаток → сколько раз встречался».',
      'Для каждого префикса с остатком r прибавь к ответу число ранее увиденных префиксов с тем же r. В JS остаток отрицательного числа отрицательный — нормализуй: `((x % k) + k) % k`.',
    ],
    solution: `
### Идея

Сумма отрезка \`(j, i]\` делится на k тогда и только тогда, когда \`prefix[i]\` и \`prefix[j]\` дают одинаковый остаток. Значит, считаем остатки префиксов и для каждого нового префикса прибавляем, сколько раз этот остаток уже встречался. Пустой префикс (остаток 0) учитываем с самого начала.

Ловушка JS: \`-7 % 5\` равно \`-2\`, а не \`3\`. Без нормализации остатки −2 и 3 считаются разными.`,
    code: `export function countDivisible(nums, k) {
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
}`,
    why: 'Каждая пара префиксов с одинаковым остатком задаёт ровно один подходящий отрезок, и каждый подходящий отрезок даёт такую пару. Счётчик складывает пары в момент появления второго префикса.',
    complexity: ['Время: O(n).', 'Память: O(k).'],
    mistakes: [
      'Отрицательный остаток без нормализации.',
      'Забыть пустой префикс `seen[0] = 1`: теряются отрезки от начала массива.',
      'Перебор всех отрезков — O(n²); для 3·10⁴ это на грани.',
    ],
    cases: [
      { name: 'example-three', example: true, args: [[3, 1, 2], 3], expected: 3 },
      { name: 'example-negatives', example: true, args: [[-1, 2, 9], 2], expected: 2 },
      { name: 'single-divisible', args: [[7], 7], expected: 1 },
      { name: 'none', args: [[1, 1], 5], expected: 0 },
      { name: 'negative-remainder-trap', args: [[-3, 8], 5], expected: 1 },
    ],
    check: (a, k) => {
      let c = 0;
      for (let l = 0; l < a.length; l++) {
        let s = 0;
        for (let r = l; r < a.length; r++) {
          s += a[r];
          if (s % k === 0) c++;
        }
      }
      return c;
    },
  },
  {
    level: 2, order: 3, slug: 'continuous-subarray-sum', title: 'Bundle of k', leetcodeName: 'checkSubarraySum',
    fn: 'hasBundle', params: ['nums', 'k'],
    signature: 'hasBundle(nums: number[], k: number): boolean',
    statement: `
Products come in boxes; \`nums[i]\` is the number of items in box \`i\`. Decide whether some run of **at least two** consecutive boxes holds a total number of items that is a multiple of \`k\` (\`0\` counts as a multiple).`,
    constraints: ['`1 <= nums.length <= 10^5`', '`0 <= nums[i] <= 10^9`', '`1 <= k <= 2^31 - 1`'],
    hints: [
      'Тот же приём, что в Divisible Streaks: одинаковые остатки префиксов. Что добавляет условие «не меньше двух коробок»?',
      '`Map` «остаток → первый индекс, где он встретился».',
      'Если остаток уже встречался на индексе j и `i − j ≥ 2`, ответ `true`. Храни первый индекс; пустой префикс — остаток 0 на индексе −1.',
    ],
    solution: `
### Идея

Отрезок \`(j, i]\` — кратная k сумма, если префиксы на j и i дают одинаковый остаток. Его длина \`i − j\` должна быть не меньше 2, поэтому храним самый ранний индекс каждого остатка: он даёт самый длинный отрезок. Значения неотрицательные, поэтому нормализация остатка не нужна.`,
    code: `export function hasBundle(nums, k) {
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
}`,
    why: 'Для каждого конца i проверяется самый ранний префикс с тем же остатком — если даже он даёт отрезок короче двух, более поздние тем более. Остаток берётся на каждом шаге, поэтому сумма не растёт до неточных значений.',
    complexity: ['Время: O(n).', 'Память: O(min(n, k)).'],
    mistakes: [
      'Обновлять индекс остатка при повторе: отрезок длины 1 «загородит» более длинный.',
      'Забыть условие длины ≥ 2: `[6]` при k = 6 даёт `false`.',
      'Копить сумму без взятия остатка: при больших значениях сумма теряет точность.',
    ],
    cases: [
      { name: 'example-pair', example: true, args: [[5, 1, 3], 4], expected: true },
      { name: 'example-none', example: true, args: [[1, 2], 5], expected: false },
      { name: 'zeros-are-multiples', args: [[0, 0], 7], expected: true },
      { name: 'single-box-not-enough', args: [[6], 6], expected: false },
      { name: 'k-one', args: [[3, 4], 1], expected: true },
      { name: 'whole-array', args: [[2, 3, 1], 6], expected: true },
    ],
    check: (a, k) => {
      for (let l = 0; l < a.length; l++) {
        let s = 0;
        for (let r = l; r < a.length; r++) {
          s += a[r];
          if (r > l && s % k === 0) return true;
        }
      }
      return false;
    },
  },
];
