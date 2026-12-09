// Ladder: binary search (W4). Edit here, then run: node tools/build-ladder.mjs binary-search

export default [
  // ---------- L0: разогрев ----------
  {
    level: 0, order: 1, slug: 'lower-bound', title: 'First Not Smaller',
    fn: 'lowerBound', params: ['sorted', 'target'],
    signature: 'lowerBound(sorted: number[], target: number): number',
    statement: `
\`sorted\` is an array in non-decreasing order, possibly with repeats. Return the smallest index \`i\` such that \`sorted[i] >= target\`. If every element is smaller than \`target\`, return \`sorted.length\`.

Use binary search; a linear scan does not count. This function is the template for the whole topic.`,
    constraints: ['`0 <= sorted.length <= 10^5`', '`-10^9 <= sorted[i], target <= 10^9`'],
    hints: [
      'Условие `sorted[i] >= target` ложно на префиксе массива и истинно на суффиксе. Что именно ищем на этой границе?',
      'Полуинтервал `[lo, hi)` с `hi = sorted.length`: ответ всегда лежит внутри него.',
      'Пока `lo < hi`: `mid = lo + ((hi - lo) >> 1)`; если `sorted[mid] < target`, ответ правее — `lo = mid + 1`, иначе `hi = mid`. Верни `lo`.',
    ],
    solution: `
### Идея

Ищем не «элемент», а **границу**: первый индекс, где условие \`sorted[i] >= target\` становится истинным. Шаблон с полуинтервалом \`[lo, hi)\`:

- \`hi = sorted.length\` — ответ «за концом» тоже допустим;
- если \`sorted[mid] < target\`, \`mid\` и всё левее — не ответ: \`lo = mid + 1\`;
- иначе \`mid\` может быть ответом: \`hi = mid\` (не \`mid - 1\`!).

Цикл заканчивается при \`lo === hi\` — это и есть граница. Тот же шаблон решает insert position, first bad version, поиск по ответу и большую часть задач темы.`,
    code: `export function lowerBound(sorted, target) {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (sorted[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}`,
    why: 'Инвариант: все индексы левее `lo` дают `false`, все индексы от `hi` и правее дают `true` (или это конец массива). Интервал строго уменьшается, а при `lo === hi` левее только `false`, начиная с `lo` — только `true`.',
    complexity: ['Время: O(log n).', 'Память: O(1).'],
    mistakes: [
      '`hi = sorted.length - 1`: ответ «после всех элементов» становится недостижим.',
      '`hi = mid - 1` в шаблоне с `[lo, hi)`: можно перепрыгнуть ответ.',
      'Возвращать индекс первого найденного равного элемента: при повторах это не обязательно первый.',
    ],
    cases: [
      { name: 'example-repeats', example: true, args: [[1, 3, 3, 5], 3], expected: 1 },
      { name: 'example-between', example: true, args: [[1, 3, 3, 5], 4], expected: 3 },
      { name: 'past-the-end', args: [[1, 3, 3, 5], 9], expected: 4 },
      { name: 'empty', args: [[], 5], expected: 0 },
      { name: 'before-all', args: [[2, 2, 2], 1], expected: 0 },
      { name: 'all-equal', args: [[2, 2, 2], 2], expected: 0 },
    ],
    check: (a, t) => {
      const i = a.findIndex((x) => x >= t);
      return i === -1 ? a.length : i;
    },
  },
  {
    level: 0, order: 2, slug: 'search-insert-position', title: 'Where Would It Go', leetcodeName: 'searchInsert',
    fn: 'insertPosition', params: ['prices', 'price'],
    signature: 'insertPosition(prices: number[], price: number): number',
    statement: `
A shop keeps its distinct price tags sorted in ascending order. Return the index of \`price\` if it is already in \`prices\`; otherwise return the index where it would be inserted to keep the array sorted. Aim for O(log n).`,
    constraints: ['`1 <= prices.length <= 10^4`', '`-10^4 <= prices[i], price <= 10^4`', '`prices` has distinct values sorted in ascending order.'],
    hints: [
      'Индекс существующей цены и место вставки — одна и та же граница. Какая?',
      'Это `lowerBound` из предыдущей ступени.',
      'Найди первый индекс с `prices[i] >= price` шаблоном `[lo, hi)`, `hi = prices.length`.',
    ],
    solution: `
### Идея

Если цена есть, её индекс — первый, где \`prices[i] >= price\`. Если нет, вставлять её нужно ровно перед первым большим элементом — та же граница. Значит, ответ — lower bound, без отдельной ветки «нашли/не нашли».`,
    code: `export function insertPosition(prices, price) {
  let lo = 0;
  let hi = prices.length;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (prices[mid] < price) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}`,
    why: 'Слева от ответа все цены меньше `price`, начиная с ответа — не меньше. Именно туда встаёт новая цена, и именно там стоит существующая.',
    complexity: ['Время: O(log n).', 'Память: O(1).'],
    mistakes: [
      'Классический поиск с возвратом −1, а потом отдельный поиск места вставки.',
      'Не учесть вставку в самый конец (`price` больше всех).',
    ],
    cases: [
      { name: 'example-insert-middle', example: true, args: [[10, 20, 30], 25], expected: 2 },
      { name: 'example-found', example: true, args: [[10, 20, 30], 10], expected: 0 },
      { name: 'insert-end', args: [[10, 20, 30], 35], expected: 3 },
      { name: 'insert-start', args: [[10, 20, 30], 5], expected: 0 },
      { name: 'single-found', args: [[-7], -7], expected: 0 },
    ],
    check: (a, t) => a.filter((x) => x < t).length,
  },
  {
    level: 0, order: 3, slug: 'guess-number-higher-or-lower', title: 'Guess the Price', leetcodeName: 'guessNumber',
    fn: 'guessPrice', params: ['n', 'guess'], exampleParams: ['n', 'pick'],
    signature: 'guessPrice(n: number, guess: (x: number) => -1 | 0 | 1): number',
    statement: `
A game show host picked a secret price \`pick\` from \`1\` to \`n\`. You can call \`guess(x)\`, which answers:

- \`-1\` if the secret price is lower than \`x\`;
- \`1\` if it is higher than \`x\`;
- \`0\` if \`x\` is the secret price.

Return the secret price. Each call costs time on air, so use at most about \`log2(n) + 1\` calls. In examples, \`pick\` is shown only to describe the hidden answer; your function receives \`n\` and \`guess\`.`,
    constraints: ['`1 <= pick <= n <= 2^31 - 1`'],
    hints: [
      'Какой ответ хоста позволяет выбросить половину оставшихся цен?',
      'Бинарный поиск по отрезку `[1, n]` с ответом-сравнением вместо массива.',
      'Пока `lo <= hi`: `mid` — середина, `r = guess(mid)`; 0 — ответ, −1 — `hi = mid - 1`, 1 — `lo = mid + 1`. Середину считай без переполнения `>>`.',
    ],
    solution: `
### Идея

Массива нет, но есть упорядоченный отрезок \`[1, n]\` и сравнение через \`guess\`. Каждый ответ отрезает половину — это бинарный поиск.

Ловушка JS: \`(lo + hi) >> 1\` переводит сумму в 32-битное целое со знаком. При \`n = 2^31 − 1\` сумма больше \`2^31 − 1\`, и середина становится отрицательной. Безопасно: \`lo + Math.floor((hi - lo) / 2)\` (\`hi - lo\` не превышает \`2^31 − 1\`, поэтому и \`lo + ((hi - lo) >> 1)\` тоже работает).`,
    code: `export function guessPrice(n, guess) {
  let lo = 1;
  let hi = n;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const answer = guess(mid);
    if (answer === 0) return mid;
    if (answer < 0) hi = mid - 1;
    else lo = mid + 1;
  }
  return -1; // unreachable when pick is in [1, n]
}`,
    why: 'Инвариант: секретная цена всегда в `[lo, hi]`. Ответ −1 исключает `mid` и всё правее, ответ 1 — `mid` и всё левее. Отрезок сокращается вдвое, поэтому вызовов не больше ⌊log₂ n⌋ + 1.',
    complexity: ['Время: O(log n) вызовов `guess`.', 'Память: O(1).'],
    mistakes: [
      '`(lo + hi) >> 1` при больших n: отрицательная середина и бесконечный цикл.',
      'Перепутать смысл −1 и 1: −1 значит «загаданное меньше твоего x».',
      'Линейный перебор: 2·10⁹ вызовов.',
    ],
    cases: [
      { name: 'example-hundred', example: true, args: [100, 37], expected: 37 },
      { name: 'example-max-n', example: true, args: [2147483647, 2147483647], expected: 2147483647 },
      { name: 'one-option', args: [1, 1], expected: 1 },
      { name: 'smallest', args: [5, 1], expected: 1 },
      { name: 'top-of-five', args: [5, 5], expected: 5 },
    ],
    call: (fn, [n, pick]) => {
      let calls = 0;
      const limit = Math.floor(Math.log2(n)) + 1;
      const res = fn(n, (x) => {
        calls++;
        if (calls > limit) throw new Error(`more than ${limit} guess() calls`);
        return x > pick ? -1 : x < pick ? 1 : 0;
      });
      return res;
    },
    check: (n, pick) => pick,
  },

  // ---------- L1: лёгкие ----------
  {
    level: 1, order: 1, slug: 'sqrtx', title: 'Integer Square Root', leetcodeName: 'mySqrt',
    fn: 'intSqrt', params: ['x'],
    signature: 'intSqrt(x: number): number',
    statement: `
Return the square root of a non-negative integer \`x\`, rounded down. \`Math.sqrt\`, \`**\` and \`Math.pow\` are not allowed.`,
    constraints: ['`0 <= x <= 2^31 - 1`'],
    hints: [
      'Если `r * r <= x`, то это верно и для всех меньших r. Какую границу ищем?',
      'Бинарный поиск по ответу: последнее r с `r * r <= x`.',
      'Ищи на `[0, x]`; если `mid * mid <= x`, запомни `mid` и иди вправо, иначе влево. Для x < 2 ответ — сам x.',
    ],
    solution: `
### Идея

Условие \`r * r <= x\` истинно для маленьких r и ложно для больших — монотонно. Ответ — последнее r, где оно истинно. Это бинарный поиск **по ответу**: массива нет, перебираем значения.

Про переполнение: в Java/C++ \`mid * mid\` переполнится, в JS — нет, но выше 2⁵³ теряется точность. Здесь \`mid ≤ 2^31\`, произведение до ~4.6·10¹⁸ неточное, но всё равно намного больше x, так что сравнение верное. Привычка для интервью: \`mid <= x / mid\`.`,
    code: `export function intSqrt(x) {
  let lo = 0;
  let hi = x;
  let best = 0;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (mid * mid <= x) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}`,
    why: 'Инвариант: `best` — наибольшее проверенное r с `r² <= x`, а все непроверенные кандидаты лежат в `[lo, hi]`. Когда отрезок пуст, лучше `best` ничего нет.',
    complexity: ['Время: O(log x).', 'Память: O(1).'],
    mistakes: [
      'Перебор r от 0 вверх: до 46 341 шагов — работает, но это не то, что спрашивают.',
      'Вернуть `lo` вместо последнего подходящего: после цикла `lo` на единицу больше ответа.',
    ],
    cases: [
      { name: 'example-round-down', example: true, args: [15], expected: 3 },
      { name: 'example-exact', example: true, args: [16], expected: 4 },
      { name: 'zero', args: [0], expected: 0 },
      { name: 'one', args: [1], expected: 1 },
      { name: 'large-square', args: [2147395600], expected: 46340 },
      { name: 'max', args: [2147483647], expected: 46340 },
    ],
    check: (x) => {
      let r = 0;
      while ((r + 1) * (r + 1) <= x) r++;
      return r;
    },
  },
  {
    level: 1, order: 2, slug: 'find-smallest-letter-greater-than-target', title: 'Next Gate Letter', leetcodeName: 'nextGreatestLetter',
    fn: 'nextLetter', params: ['gates', 'current'],
    signature: 'nextLetter(gates: string[], current: string): string',
    statement: `
An airport marks its gates with letters; \`gates\` is sorted in non-decreasing order and contains at least two different letters. You are at gate \`current\`. Return the smallest gate letter strictly greater than \`current\`. If there is none, the letters wrap around: return \`gates[0]\`.`,
    constraints: ['`2 <= gates.length <= 10^4`', '`gates` and `current` are lowercase English letters.'],
    hints: [
      'Строго больше — это граница «≤ current | > current». Чем она отличается от lower bound?',
      'Upper bound: первый индекс с `gates[i] > current`.',
      'Шаблон `[lo, hi)` с условием `gates[mid] <= current → lo = mid + 1`. Если ответ равен длине массива, верни `gates[0]`.',
    ],
    solution: `
### Идея

Lower bound ищет первый элемент \`>= target\`, upper bound — первый \`> target\`. Отличие в одном знаке сравнения. Если такого элемента нет (граница за концом), ответ «по кругу» — первая буква. Строки в JS сравниваются посимвольно, для одиночных букв \`<=\` работает как сравнение алфавита.`,
    code: `export function nextLetter(gates, current) {
  let lo = 0;
  let hi = gates.length;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (gates[mid] <= current) lo = mid + 1;
    else hi = mid;
  }
  return lo === gates.length ? gates[0] : gates[lo];
}`,
    why: 'Инвариант: левее `lo` все буквы `<= current`, от `hi` — все `> current`. После цикла `lo` — первая буква больше текущей или конец массива.',
    complexity: ['Время: O(log n).', 'Память: O(1).'],
    mistakes: [
      'Условие `<` вместо `<=`: при повторах вернётся та же буква, а нужна строго большая.',
      'Забыть заворот по кругу.',
    ],
    cases: [
      { name: 'example-skip-repeats', example: true, args: [['b', 'd', 'd', 'k'], 'd'], expected: 'k' },
      { name: 'example-wrap', example: true, args: [['b', 'd', 'k'], 'm'], expected: 'b' },
      { name: 'before-all', args: [['e', 'g'], 'a'], expected: 'e' },
      { name: 'equal-to-last', args: [['c', 'f', 'f'], 'f'], expected: 'c' },
    ],
    check: (g, c) => g.find((x) => x > c) ?? g[0],
  },
  {
    level: 1, order: 3, slug: 'valid-perfect-square', title: 'Square Tiles', leetcodeName: 'isPerfectSquare',
    fn: 'isSquareNumber', params: ['tiles'],
    signature: 'isSquareNumber(tiles: number): boolean',
    statement: `
You have \`tiles\` identical square tiles. Return \`true\` if they can be laid out as one complete square (\`k × k\` for some integer \`k\`). \`Math.sqrt\`, \`**\` and \`Math.pow\` are not allowed.`,
    constraints: ['`1 <= tiles <= 2^31 - 1`'],
    hints: [
      'Как свести задачу к поиску k с `k * k === tiles`?',
      'Бинарный поиск по k на `[1, tiles]`.',
      'Классический поиск: `mid * mid` равно — true, меньше — вправо, больше — влево. Отрезок опустел — false.',
    ],
    solution: `
### Идея

\`k * k\` растёт вместе с k, поэтому ищем k бинарным поиском, как элемент в отсортированном массиве квадратов, только сам массив не строим. Достаточно искать до \`min(tiles, 46341)\`, но и \`[1, tiles]\` — всего ~31 шаг.`,
    code: `export function isSquareNumber(tiles) {
  let lo = 1;
  let hi = tiles;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const square = mid * mid;
    if (square === tiles) return true;
    if (square < tiles) lo = mid + 1;
    else hi = mid - 1;
  }
  return false;
}`,
    why: 'Если подходящее k существует, оно всегда внутри `[lo, hi]`: отбрасываются только значения, чей квадрат точно меньше или точно больше. Пустой отрезок значит, что k нет.',
    complexity: ['Время: O(log n).', 'Память: O(1).'],
    mistakes: [
      'Сравнивать вещественные числа: `Math.sqrt` запрещён, а `Number.isInteger(x ** 0.5)` — тоже обход условия.',
      'Перебор k до n — O(√n), на интервью ждут O(log n).',
    ],
    cases: [
      { name: 'example-square', example: true, args: [49], expected: true },
      { name: 'example-not-square', example: true, args: [50], expected: false },
      { name: 'one', args: [1], expected: true },
      { name: 'max', args: [2147483647], expected: false },
      { name: 'large-square', args: [2147395600], expected: true },
    ],
    check: (n) => {
      let k = 0;
      while (k * k < n) k++;
      return k * k === n;
    },
  },
  {
    level: 1, order: 4, slug: 'arranging-coins', title: 'Staircase of Blocks', leetcodeName: 'arrangeCoins',
    fn: 'completeRows', params: ['blocks'],
    signature: 'completeRows(blocks: number): number',
    statement: `
A child builds a staircase from \`blocks\` toy blocks: row 1 has 1 block, row 2 has 2 blocks, and so on, each row one block longer than the previous. The last row may stay incomplete. Return the number of complete rows.`,
    constraints: ['`1 <= blocks <= 2^31 - 1`'],
    hints: [
      'Сколько блоков нужно на k полных рядов?',
      'Бинарный поиск по ответу: последнее k с `k(k + 1) / 2 <= blocks`.',
      'Ищи на `[0, blocks]`, условие `mid * (mid + 1) / 2 <= blocks` — иди вправо и запоминай `mid`.',
    ],
    solution: `
### Идея

На k полных рядов уходит \`1 + 2 + … + k = k(k + 1) / 2\` блоков — значение растёт с k. Ответ — последнее k, где оно не больше \`blocks\`: бинарный поиск по ответу, как в «Integer Square Root».

Перебор рядов по одному даёт O(√n) — около 65 тысяч шагов на максимуме; это работает, но интервьюер спросит про O(log n). Есть и формула через квадратный корень, но бинарный поиск надёжнее объяснить.`,
    code: `export function completeRows(blocks) {
  let lo = 0;
  let hi = blocks;
  let best = 0;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if ((mid * (mid + 1)) / 2 <= blocks) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}`,
    why: 'Условие монотонно: если хватает на k рядов, хватает и на меньшее число. Поиск сохраняет инвариант «`best` — лучший проверенный ответ, остальные кандидаты в `[lo, hi]`».',
    complexity: ['Время: O(log n).', 'Память: O(1).'],
    mistakes: [
      'Вернуть `lo` после цикла: он на единицу больше ответа.',
      'Посчитать неполный ряд как полный.',
    ],
    cases: [
      { name: 'example-ten', example: true, args: [10], expected: 4 },
      { name: 'example-incomplete', example: true, args: [6], expected: 3 },
      { name: 'one', args: [1], expected: 1 },
      { name: 'two', args: [2], expected: 1 },
      { name: 'max', args: [2147483647], expected: 65535 },
    ],
    check: (n) => {
      let row = 0;
      while (n >= row + 1) { row++; n -= row; }
      return row;
    },
  },

  // ---------- L2: вход в medium ----------
  {
    level: 2, order: 1, slug: 'find-minimum-in-rotated-sorted-array', title: 'Rotated Minimum', leetcodeName: 'findMin',
    fn: 'rotatedMin', params: ['readings'],
    signature: 'rotatedMin(readings: number[]): number',
    statement: `
A sorted array of distinct values was rotated: some prefix was moved to the end (possibly none). Return the minimum value in O(log n).`,
    constraints: ['`1 <= readings.length <= 5000`', '`-5000 <= readings[i] <= 5000`', 'All values are distinct.'],
    hints: [
      'С каким элементом сравнить `readings[mid]`, чтобы понять, в какой части массива стоит минимум?',
      'Сравнение с последним элементом отрезка `readings[hi]`.',
      'Пока `lo < hi`: если `readings[mid] > readings[hi]`, минимум правее (`lo = mid + 1`), иначе `mid` может быть минимумом (`hi = mid`). Ответ — `readings[lo]`.',
    ],
    solution: `
### Идея

Повёрнутый массив — две возрастающие части, вторая целиком меньше первой. Минимум — начало второй части. Элемент \`x\` во второй части, если \`x <= readings[hi]\`: это условие ложно на первой части и истинно на второй — снова граница, как в lower bound.

Почему сравниваем с правым концом, а не с левым: без поворота \`readings[mid] > readings[lo]\`, и левое сравнение не отличает «повёрнут» от «не повёрнут». Правое работает в обоих случаях.`,
    code: `export function rotatedMin(readings) {
  let lo = 0;
  let hi = readings.length - 1;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (readings[mid] > readings[hi]) lo = mid + 1;
    else hi = mid;
  }
  return readings[lo];
}`,
    why: 'Инвариант: минимум всегда в `[lo, hi]`. Если `readings[mid] > readings[hi]`, между ними есть «обрыв», и минимум правее `mid`. Иначе от `mid` до `hi` всё возрастает, и минимум — `mid` или левее.',
    complexity: ['Время: O(log n).', 'Память: O(1).'],
    mistakes: [
      'Сравнивать с `readings[0]`: ломается на неповёрнутом массиве.',
      '`hi = mid - 1` при `readings[mid] <= readings[hi]`: можно выбросить сам минимум.',
      '`Math.min(...readings)` — O(n).',
    ],
    cases: [
      { name: 'example-rotated', example: true, args: [[12, 15, 2, 5, 9]], expected: 2 },
      { name: 'example-not-rotated', example: true, args: [[7, 11, 20]], expected: 7 },
      { name: 'two', args: [[2, 1]], expected: 1 },
      { name: 'single', args: [[-4]], expected: -4 },
      { name: 'min-last', args: [[3, 4, 5, 6, 1]], expected: 1 },
    ],
    check: (a) => Math.min(...a),
  },
  {
    level: 2, order: 2, slug: 'koko-eating-bananas', title: 'Reading Speed', leetcodeName: 'minEatingSpeed',
    fn: 'minReadingSpeed', params: ['chapters', 'hours'],
    signature: 'minReadingSpeed(chapters: number[], hours: number): number',
    statement: `
Before an exam you must read every chapter; \`chapters[i]\` is the number of pages in chapter \`i\`. You choose a speed of \`k\` pages per hour. In each hour you read from one chapter only: if fewer than \`k\` pages remain in it, you finish it and rest for the rest of the hour.

Return the minimum integer speed \`k\` that lets you finish all chapters within \`hours\` hours.`,
    constraints: ['`1 <= chapters.length <= 10^4`', '`chapters.length <= hours <= 10^9`', '`1 <= chapters[i] <= 10^9`'],
    hints: [
      'Если скорость k успевает, успевает ли k + 1? Какой отсюда следует поиск?',
      'Бинарный поиск по ответу на `[1, max(chapters)]` с проверкой «успеваю ли».',
      'Часы на скорости k — сумма `Math.ceil(pages / k)`. Ищи первое k, для которого сумма `<= hours` (шаблон lower bound).',
    ],
    solution: `
### Идея

Ответ — число, и проверка «успеваю на скорости k» монотонна: чем быстрее, тем меньше часов. Значит, ищем **первое** k, где проверка истинна — lower bound по значениям, а не по индексам.

- Нижняя граница: 1 страница в час.
- Верхняя: \`max(chapters)\` — на этой скорости каждая глава занимает час, а часов не меньше, чем глав.
- Проверка: \`sum(Math.ceil(p / k)) <= hours\`, O(n).

Этот шаблон («поиск по ответу + функция проверки») — самая частая форма бинарного поиска на интервью.`,
    code: `export function minReadingSpeed(chapters, hours) {
  let lo = 1;
  let hi = Math.max(...chapters);
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (hoursNeeded(chapters, mid) <= hours) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

function hoursNeeded(chapters, speed) {
  let total = 0;
  for (const pages of chapters) total += Math.ceil(pages / speed);
  return total;
}`,
    why: 'Инвариант: скорости ниже `lo` не успевают, скорость `hi` успевает. Монотонность гарантирует, что граница одна, и при `lo === hi` это минимальная успевающая скорость.',
    complexity: ['Время: O(n · log(max)), около 30 проверок по n глав.', 'Память: O(1).'],
    mistakes: [
      'Перебор скорости от 1: до 10⁹ проверок.',
      '`Math.floor` вместо `Math.ceil` при подсчёте часов.',
      '`Math.max(...chapters)` на очень больших массивах может упереться в лимит аргументов; при 10⁴ элементов — безопасно, но для 10⁵+ лучше цикл.',
    ],
    cases: [
      { name: 'example-three-chapters', example: true, args: [[10, 4, 7], 5], expected: 5 },
      { name: 'example-one-chapter', example: true, args: [[9], 3], expected: 3 },
      { name: 'tight', args: [[5, 5, 5], 3], expected: 5 },
      { name: 'plenty-of-time', args: [[6, 2], 100], expected: 1 },
      { name: 'huge-chapter', args: [[1000000000], 2], expected: 500000000 },
    ],
    check: (ch, h) => {
      const fits = (k) => ch.reduce((s, p) => s + Math.ceil(p / k), 0) <= h;
      let k = 1;
      let step = 1;
      while (!fits(k)) { k += step; step *= 2; } // gallop to an upper bound
      let lo = Math.max(1, k - step / 2);
      while (lo < k && !fits(lo)) lo++;
      return fits(lo) ? lo : k;
    },
  },
  {
    level: 2, order: 3, slug: 'search-a-2d-matrix', title: 'Seat Map Lookup', leetcodeName: 'searchMatrix',
    fn: 'inSeatMap', params: ['seats', 'ticket'],
    signature: 'inSeatMap(seats: number[][], ticket: number): boolean',
    statement: `
A concert hall stores the seat numbers still available as a grid \`seats\`: each row is sorted in ascending order, and the first number of every row is greater than the last number of the previous row. Return \`true\` if \`ticket\` is among them. Aim for O(log(m · n)).`,
    constraints: ['`1 <= m, n <= 100`', '`-10^4 <= seats[i][j], ticket <= 10^4`'],
    hints: [
      'Если выписать строки одну за другой, каким получится массив?',
      'Один бинарный поиск по «виртуальному» плоскому массиву длины `m · n`.',
      'Индекс `i` плоского массива — это ячейка `seats[Math.floor(i / n)][i % n]`. Обычный поиск по `[0, m·n − 1]`.',
    ],
    solution: `
### Идея

Условия гарантируют, что строки, выписанные подряд, дают один отсортированный массив. Не копируем его (O(m·n) памяти и времени), а переводим индекс на лету: строка \`Math.floor(i / n)\`, столбец \`i % n\`.

Альтернатива — два поиска: сначала строка (последняя, чьё начало \`<= ticket\`), потом внутри неё. Тоже O(log m + log n) = O(log(m·n)).`,
    code: `export function inSeatMap(seats, ticket) {
  const m = seats.length;
  const n = seats[0].length;
  let lo = 0;
  let hi = m * n - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const value = seats[Math.floor(mid / n)][mid % n];
    if (value === ticket) return true;
    if (value < ticket) lo = mid + 1;
    else hi = mid - 1;
  }
  return false;
}`,
    why: 'Отображение `i → (⌊i/n⌋, i mod n)` сохраняет порядок: оно перечисляет ячейки строка за строкой, а по условию это возрастающая последовательность. Поэтому обычный бинарный поиск по индексам корректен.',
    complexity: ['Время: O(log(m · n)).', 'Память: O(1).'],
    mistakes: [
      'Делить индекс на `m` вместо `n` (число столбцов).',
      '`seats.flat()` — O(m·n), теряется смысл поиска.',
      'Поиск только в первом столбце без второго шага.',
    ],
    cases: [
      { name: 'example-found', example: true, args: [[[2, 4, 8], [10, 12, 15], [21, 22, 30]], 12], expected: true },
      { name: 'example-missing', example: true, args: [[[2, 4, 8], [10, 12, 15], [21, 22, 30]], 9], expected: false },
      { name: 'single-cell', args: [[[5]], 5], expected: true },
      { name: 'last-cell', args: [[[1, 3], [5, 7]], 7], expected: true },
      { name: 'below-all', args: [[[1, 3], [5, 7]], 0], expected: false },
    ],
    check: (g, t) => g.flat().includes(t),
  },
];
