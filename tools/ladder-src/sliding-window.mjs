// Ladder: sliding window (W5). Edit here, then run: node tools/build-ladder.mjs sliding-window

const range = (n) => Array.from({ length: n }, (_, i) => i);
const subarrays = (arr) => range(arr.length).flatMap((i) => range(arr.length - i).map((len) => arr.slice(i, i + len + 1)));

export default [
  // ---------- L0: разогрев ----------
  {
    level: 0, order: 1, slug: 'window-sums', title: 'Window Sums',
    fn: 'windowSums', params: ['nums', 'k'],
    signature: 'windowSums(nums: number[], k: number): number[]',
    statement: `
A step counter stores the steps of each minute in \`nums\`. The app shows a rolling total: for every block of \`k\` consecutive minutes, the sum of their steps.

Return an array of length \`n - k + 1\` where element \`i\` is \`nums[i] + nums[i + 1] + … + nums[i + k - 1]\`. Do not recompute each block from scratch.`,
    constraints: ['`1 <= k <= nums.length <= 10^5`', '`-10^4 <= nums[i] <= 10^4`'],
    hints: [
      'Чем отличаются суммы двух соседних блоков?',
      'Окно фиксированной ширины: одна бегущая сумма вместо k сложений на каждый блок.',
      'Посчитай сумму первых k элементов, затем для каждого `right` от k до конца прибавь `nums[right]` и вычти `nums[right - k]`.',
    ],
    solution: `
### Идея

Соседние блоки делят k − 1 элементов. При сдвиге на одну позицию в блок входит один элемент справа и выходит один слева, поэтому новую сумму получаем из старой за O(1). Это шаблон 1 из конспекта «Скользящее окно».`,
    code: `export function windowSums(nums, k) {
  let sum = 0;
  for (let i = 0; i < k; i++) sum += nums[i];
  const out = [sum];
  for (let right = k; right < nums.length; right++) {
    sum += nums[right] - nums[right - k];
    out.push(sum);
  }
  return out;
}`,
    why: 'Перед каждым `push` переменная `sum` равна сумме окна `[right - k + 1, right]`: прибавление `nums[right]` и вычитание `nums[right - k]` переводит сумму прошлого окна ровно в сумму нового.',
    complexity: ['Время: O(n) вместо O(n·k).', 'Память: O(n − k + 1) на ответ.'],
    mistakes: [
      'Вычитать `nums[right - k + 1]`: выбрасывается не тот элемент, и окно становится шириной k − 1.',
      'Забыть первое окно в ответе: массив окажется на один элемент короче.',
      'Пересчитывать сумму каждого окна через `slice` и `reduce` — верно, но O(n·k).',
    ],
    cases: [
      { name: 'example-three', example: true, args: [[1, 3, 2, 6, -1, 4], 3], expected: [6, 11, 7, 9] },
      { name: 'example-whole', example: true, args: [[5, 5], 2], expected: [10] },
      { name: 'k-one', args: [[4, -2, 7], 1], expected: [4, -2, 7] },
      { name: 'single', args: [[9], 1], expected: [9] },
      { name: 'negatives', args: [[-1, -2, -3, -4], 2], expected: [-3, -5, -7] },
      { name: 'zeros', args: [[0, 0, 0, 0], 3], expected: [0, 0] },
    ],
    check: (nums, k) => range(nums.length - k + 1).map((i) => nums.slice(i, i + k).reduce((a, b) => a + b, 0)),
  },
  {
    level: 0, order: 2, slug: 'substrings-of-size-three-with-distinct-characters', title: 'Distinct Triples', leetcodeName: 'countGoodSubstrings',
    fn: 'distinctTriples', params: ['s'],
    signature: 'distinctTriples(s: string): number',
    statement: `
A password checker scans a string \`s\` and counts its "good" triples: substrings of length 3 whose three characters are all different. Equal substrings at different positions are counted separately.

Return the number of good triples in \`s\`.`,
    constraints: ['`1 <= s.length <= 100`', '`s` consists of lowercase English letters.'],
    hints: [
      'Сколько всего подстрок длины 3 в строке длины n?',
      'Окно фиксированной ширины 3: для каждой позиции проверяешь только три символа.',
      'Для каждого `i` от 2 до конца сравни `s[i - 2]`, `s[i - 1]` и `s[i]` попарно; если все различны — увеличь счётчик.',
    ],
    solution: `
### Идея

Подстрок длины 3 ровно n − 2, и у каждой всего три символа. Для такой маленькой ширины состояние окна — это сами три символа: три попарных сравнения. Для большой ширины k понадобилась бы \`Map\` частот (шаблон с частотами из конспекта «Скользящее окно»).`,
    code: `export function distinctTriples(s) {
  let count = 0;
  for (let i = 2; i < s.length; i++) {
    const a = s[i - 2];
    const b = s[i - 1];
    const c = s[i];
    if (a !== b && b !== c && a !== c) count++;
  }
  return count;
}`,
    why: 'Каждая подстрока длины 3 однозначно задаётся последним индексом i ≥ 2, поэтому цикл перебирает каждую ровно один раз, а три сравнения точно проверяют, что символы различны.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Проверить только соседей (`a !== b && b !== c`): `"aba"` посчитается, хотя первый и третий символы равны.',
      'Начать цикл с 0 и прочитать `s[-1]`: это `undefined`, и сравнение будет «различны».',
      'Строка короче 3: ответ 0, цикл не должен выполняться.',
    ],
    cases: [
      { name: 'example-one', example: true, args: ['xyzzaz'], expected: 1 },
      { name: 'example-four', example: true, args: ['aababcabc'], expected: 4 },
      { name: 'too-short', args: ['ab'], expected: 0 },
      { name: 'same-ends', args: ['aba'], expected: 0 },
      { name: 'all-distinct', args: ['abcdef'], expected: 4 },
      { name: 'all-same', args: ['zzzz'], expected: 0 },
    ],
    check: (s) => range(Math.max(0, s.length - 2)).filter((i) => new Set(s.slice(i, i + 3)).size === 3).length,
  },
  {
    level: 0, order: 3, slug: 'minimum-difference-between-highest-and-lowest-of-k-scores', title: 'Fairest Team', leetcodeName: 'minimumDifference',
    fn: 'fairestTeam', params: ['scores', 'k'],
    signature: 'fairestTeam(scores: number[], k: number): number',
    statement: `
A coach picks \`k\` players out of \`scores\` (one score per player) for a team that should be as even as possible. A team's spread is its highest score minus its lowest score.

Return the smallest possible spread of a team of \`k\` players.`,
    constraints: ['`1 <= k <= scores.length <= 1000`', '`0 <= scores[i] <= 10^5`'],
    hints: [
      'Если бы игроки стояли по возрастанию очков, какие k игроков имело бы смысл брать вместе?',
      'Сортировка, а затем окно фиксированной ширины k по отсортированному массиву.',
      'Отсортируй по возрастанию и возьми минимум `scores[i + k - 1] - scores[i]` по всем i.',
    ],
    solution: `
### Идея

В отсортированном массиве у лучшей команды очки идут подряд: если между минимумом и максимумом команды есть не взятый игрок, его можно поменять на крайнего, и разброс не вырастет. Значит, достаточно перебрать окна ширины k в отсортированном массиве, а разброс окна — это разность его концов.`,
    code: `export function fairestTeam(scores, k) {
  const sorted = [...scores].sort((a, b) => a - b);
  let best = Infinity;
  for (let i = 0; i + k - 1 < sorted.length; i++) {
    best = Math.min(best, sorted[i + k - 1] - sorted[i]);
  }
  return best;
}`,
    why: 'Для любой команды из k игроков отрезок отсортированного массива между её минимумом и максимумом содержит не меньше k игроков, поэтому окно ширины k внутри него имеет разброс не больше. Значит, минимум по окнам не хуже любой команды.',
    complexity: ['Время: O(n log n) на сортировку.', 'Память: O(n) на копию.'],
    mistakes: [
      '`sort()` без компаратора сортирует числа как строки: `[100, 9]` останется в таком порядке.',
      'Окно `scores[i + k] - scores[i]`: это k + 1 игроков.',
      'Искать окно в неотсортированном массиве: игроки команды не обязаны стоять рядом во входе.',
    ],
    cases: [
      { name: 'example-single', example: true, args: [[90], 1], expected: 0 },
      { name: 'example-pick-two', example: true, args: [[9, 4, 1, 7], 2], expected: 2 },
      { name: 'string-sort-trap', args: [[100, 9, 10], 2], expected: 1 },
      { name: 'all', args: [[3, 8, 1], 3], expected: 7 },
      { name: 'equal', args: [[5, 5, 5, 2], 3], expected: 0 },
      { name: 'zeros', args: [[0, 100000], 1], expected: 0 },
    ],
    check: (scores, k) => {
      let best = Infinity;
      const pick = (start, chosen) => {
        if (chosen.length === k) { best = Math.min(best, Math.max(...chosen) - Math.min(...chosen)); return; }
        for (let i = start; i < scores.length; i++) pick(i + 1, [...chosen, scores[i]]);
      };
      pick(0, []);
      return best;
    },
  },

  // ---------- L1: лёгкие ----------
  {
    level: 1, order: 1, slug: 'minimum-recolors-to-get-k-consecutive-black-blocks', title: 'Paint the Fence', leetcodeName: 'minimumRecolors',
    fn: 'minRepaints', params: ['fence', 'k'],
    signature: 'minRepaints(fence: string, k: number): number',
    statement: `
A fence is a row of boards described by \`fence\`: \`'B'\` is a black board, \`'W'\` a white one. A painter can repaint a white board black in one operation.

Return the minimum number of repaints needed to get at least one run of \`k\` consecutive black boards.`,
    constraints: ['`1 <= k <= fence.length <= 100`', '`fence[i]` is `\'W\'` or `\'B\'`.'],
    hints: [
      'Если выбрать, где будет чёрный отрезок, сколько перекрашиваний понадобится?',
      'Окно фиксированной ширины k, состояние — число белых досок в окне.',
      'Посчитай белые в первом окне, затем при сдвиге прибавляй вошедшую белую и вычитай вышедшую; ответ — минимум по окнам.',
    ],
    solution: `
### Идея

Для выбранного отрезка из k досок перекрасить нужно ровно его белые доски. Значит, ответ — минимальное число белых досок среди всех окон ширины k. Счётчик белых обновляется при сдвиге за O(1), как сумма в шаблоне 1 конспекта «Скользящее окно».`,
    code: `export function minRepaints(fence, k) {
  let white = 0;
  for (let i = 0; i < k; i++) if (fence[i] === 'W') white++;
  let best = white;
  for (let right = k; right < fence.length; right++) {
    if (fence[right] === 'W') white++;
    if (fence[right - k] === 'W') white--;
    best = Math.min(best, white);
  }
  return best;
}`,
    why: 'Счётчик `white` после каждого шага равен числу белых досок в окне `[right - k + 1, right]`, а перекрасить нужно ровно их. Минимум по всем окнам — минимум по всем возможным положениям чёрного отрезка.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Не учесть первое окно в минимуме: если лучшее окно — самое левое, ответ получится больше.',
      'Считать чёрные доски и возвращать максимум, забыв вычесть из k.',
      'Окно шириной k + 1 из-за индекса `right - k + 1` при вычитании.',
    ],
    cases: [
      { name: 'example-three', example: true, args: ['WBBWWBBWBW', 7], expected: 3 },
      { name: 'example-already', example: true, args: ['WBWBBBW', 2], expected: 0 },
      { name: 'all-white', args: ['WWW', 2], expected: 2 },
      { name: 'whole-fence', args: ['BWB', 3], expected: 1 },
      { name: 'single-black', args: ['B', 1], expected: 0 },
      { name: 'best-at-start', args: ['BBWWW', 2], expected: 0 },
      { name: 'best-at-end', args: ['WWWBB', 2], expected: 0 },
    ],
    check: (fence, k) => Math.min(...range(fence.length - k + 1).map((i) => [...fence.slice(i, i + k)].filter((c) => c === 'W').length)),
  },
  {
    level: 1, order: 2, slug: 'find-the-k-beauty-of-a-number', title: 'Digit Windows', leetcodeName: 'divisorSubstrings',
    fn: 'digitWindows', params: ['num', 'k'],
    signature: 'digitWindows(num: number, k: number): number',
    statement: `
Write \`num\` in decimal and slide a window of \`k\` digits over it. Each window reads as a number (leading zeros are allowed, so \`"04"\` is \`4\`).

Return how many windows give a non-zero number that divides \`num\` evenly. Windows at different positions are counted separately even if they read the same.`,
    constraints: ['`1 <= num <= 10^9`', '`1 <= k <= number of digits of num`'],
    hints: [
      'Сколько окон из k цифр у числа из d цифр, и как получить число из окна?',
      'Окно фиксированной ширины по строковой записи числа.',
      'Для каждого i возьми `Number(str.slice(i, i + k))`; если оно не 0 и `num % value === 0` — увеличь счётчик.',
    ],
    solution: `
### Идея

Окон всего d − k + 1, где d ≤ 10, поэтому каждое окно можно честно прочитать через \`slice\`. Скользящее значение (умножить на 10, добавить новую цифру, отнять старшую) тоже работает, но при d ≤ 10 это лишняя сложность. Главное — не делить на ноль: окно \`"00"\` даёт 0.`,
    code: `export function digitWindows(num, k) {
  const digits = String(num);
  let count = 0;
  for (let i = 0; i + k <= digits.length; i++) {
    const value = Number(digits.slice(i, i + k));
    if (value !== 0 && num % value === 0) count++;
  }
  return count;
}`,
    why: 'Цикл перебирает каждое окно из k цифр ровно один раз, `Number` читает его с ведущими нулями правильно, а проверка `value !== 0` исключает деление на ноль, которое в JS дало бы `NaN`, а не ошибку.',
    complexity: ['Время: O(d·k), d ≤ 10 — фактически O(1).', 'Память: O(d) на строку.'],
    mistakes: [
      'Не проверить 0 явно: в JS `num % 0` даёт `NaN`, и окно случайно не посчитается, но на собеседовании и в других языках это деление на ноль.',
      'Отбрасывать окна с ведущим нулём: `"04"` — это 4, и он может делить число.',
      'Условие цикла `i + k < digits.length`: последнее окно пропускается.',
    ],
    cases: [
      { name: 'example-240', example: true, args: [240, 2], expected: 2 },
      { name: 'example-430043', example: true, args: [430043, 2], expected: 2 },
      { name: 'whole-number', args: [7, 1], expected: 1 },
      { name: 'zero-window', args: [100, 2], expected: 1 },
      { name: 'k-equals-length', args: [123456, 6], expected: 1 },
      { name: 'repeated-window', args: [1111, 2], expected: 3 },
      { name: 'no-divisors', args: [37, 1], expected: 0 },
    ],
    check: (num, k) => {
      const s = String(num);
      return range(s.length - k + 1).map((i) => parseInt(s.substr(i, k), 10)).filter((v) => v > 0 && num % v === 0).length;
    },
  },
  {
    level: 1, order: 3, slug: 'defuse-the-bomb', title: 'Circular Code', leetcodeName: 'decrypt',
    fn: 'circularCode', params: ['code', 'k'],
    signature: 'circularCode(code: number[], k: number): number[]',
    statement: `
A lock shows a circular array \`code\`: after the last element comes the first one again. To open it, replace every element at the same time:

- if \`k > 0\`, with the sum of the next \`k\` elements;
- if \`k < 0\`, with the sum of the previous \`-k\` elements;
- if \`k == 0\`, with \`0\`.

Return the new array. Do not change \`code\`.`,
    constraints: ['`1 <= code.length <= 100`', '`1 <= code[i] <= 100`', '`-(n - 1) <= k <= n - 1`'],
    hints: [
      'Для соседних позиций суммы почти совпадают. Где начинается и кончается окно для позиции i?',
      'Окно фиксированной ширины |k| на кольце: индексы по модулю n.',
      'Для k > 0 окно позиции 0 — индексы `[1, k]`, для k < 0 — `[n + k, n − 1]`. Посчитай его сумму, затем для каждого следующего i сдвигай обе границы на один шаг по модулю n.',
    ],
    solution: `
### Идея

Ответ для позиции i — сумма окна из |k| элементов, а окна соседних позиций сдвинуты на один шаг. Кольцо обрабатываем индексами по модулю n: \`(j % n + n) % n\`. Сначала считаем сумму окна позиции 0, затем при переходе к i + 1 прибавляем элемент, вошедший справа, и вычитаем вышедший слева.`,
    code: `export function circularCode(code, k) {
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
}`,
    why: 'Перед записью `out[i]` переменная `sum` равна сумме окна `[start, end]` позиции i: на позиции 0 это проверено напрямую, а сдвиг обеих границ на один шаг переводит окно позиции i в окно позиции i + 1. Взятие по модулю отражает кольцо.',
    complexity: ['Время: O(n).', 'Память: O(n) на ответ.'],
    mistakes: [
      '`j % n` для отрицательного j в JS отрицательно (`-1 % 4 === -1`): для k < 0 окно лучше задавать неотрицательными индексами, как здесь `n + k`.',
      'Менять `code` на месте: следующие позиции прочитают уже заменённые значения, а замена должна быть одновременной.',
      'Включить в окно сам элемент i: по условию суммируются только следующие или предыдущие.',
    ],
    cases: [
      { name: 'example-forward', example: true, args: [[5, 7, 1, 4], 3], expected: [12, 10, 16, 13] },
      { name: 'example-zero', example: true, args: [[1, 2, 3, 4], 0], expected: [0, 0, 0, 0] },
      { name: 'example-backward', example: true, args: [[2, 4, 9, 3], -2], expected: [12, 5, 6, 13] },
      { name: 'single', args: [[8], 0], expected: [0] },
      { name: 'forward-one', args: [[1, 2, 3], 1], expected: [2, 3, 1] },
      { name: 'backward-one', args: [[1, 2, 3], -1], expected: [3, 1, 2] },
      { name: 'backward-max', args: [[10, 20, 30], -2], expected: [50, 40, 30] },
    ],
    check: (code, k) => {
      const n = code.length;
      return code.map((_, i) => {
        let s = 0;
        for (let d = 1; d <= Math.abs(k); d++) s += code[(((i + Math.sign(k) * d) % n) + n) % n];
        return s;
      });
    },
  },
  {
    level: 1, order: 4, slug: 'longest-even-odd-subarray-with-threshold', title: 'Alternating Streak', leetcodeName: 'longestAlternatingSubarray',
    fn: 'alternatingStreak', params: ['nums', 'threshold'],
    signature: 'alternatingStreak(nums: number[], threshold: number): number',
    statement: `
A sensor logs readings in \`nums\`. A streak is a subarray \`nums[l..r]\` where:

- \`nums[l]\` is even;
- neighbouring readings alternate parity: \`nums[i] % 2 !== nums[i + 1] % 2\` for \`l <= i < r\`;
- every reading is at most \`threshold\`.

Return the length of the longest streak, or \`0\` if there is none.`,
    constraints: ['`1 <= nums.length <= 100`', '`1 <= nums[i], threshold <= 100`'],
    hints: [
      'Если серия сломалась на позиции i, может ли хорошая серия начинаться раньше i?',
      'Окно переменной ширины, где левая граница прыгает сразу в точку поломки.',
      'Иди по массиву: если текущее число больше порога — серии нет; если оно продолжает серию (чётность другая, чем у предыдущего) — растим, иначе серия начинается заново, только если число чётное.',
    ],
    solution: `
### Идея

Когда серия ломается — число больше порога или та же чётность, что у соседа, — никакая серия, проходящая через точку поломки, невозможна. Поэтому левая граница прыгает сразу туда, а не двигается по одному: это вырожденный случай окна переменной ширины, где состояние — одна длина текущей серии.`,
    code: `export function alternatingStreak(nums, threshold) {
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
}`,
    why: '`len` — длина самой длинной серии, которая заканчивается в i. Если `nums[i]` продолжает серию, заканчивающуюся в i − 1, она растёт на 1; иначе серия, заканчивающаяся в i, может состоять только из `nums[i]`, и только если оно чётное и не больше порога.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'После поломки чётности начинать новую серию с нечётного числа: серия обязана начинаться с чётного.',
      'Забыть проверку порога для первого элемента серии.',
      'Вернуть 1, когда нет ни одного чётного числа не выше порога: ответ 0.',
    ],
    cases: [
      { name: 'example-three', example: true, args: [[3, 2, 5, 4], 5], expected: 3 },
      { name: 'example-one', example: true, args: [[1, 2], 2], expected: 1 },
      { name: 'example-threshold-cut', example: true, args: [[2, 3, 4, 5], 4], expected: 3 },
      { name: 'no-even', args: [[1, 3, 5], 10], expected: 0 },
      { name: 'all-above', args: [[4, 6], 3], expected: 0 },
      { name: 'restart-on-even', args: [[2, 3, 3, 2, 5, 4, 7], 10], expected: 4 },
      { name: 'same-parity-evens', args: [[2, 4, 6], 10], expected: 1 },
    ],
    check: (nums, threshold) => Math.max(0, ...subarrays(nums)
      .filter((a) => a[0] % 2 === 0 && a.every((x) => x <= threshold) && a.every((x, i) => i === 0 || x % 2 !== a[i - 1] % 2))
      .map((a) => a.length)),
  },

  // ---------- L2: вход в medium ----------
  {
    level: 2, order: 1, slug: 'max-consecutive-ones-iii', title: 'Patch the Signal', leetcodeName: 'longestOnes',
    fn: 'patchSignal', params: ['bits', 'k'],
    signature: 'patchSignal(bits: number[], k: number): number',
    statement: `
A radio link logs one bit per second in \`bits\`: \`1\` means the signal was received, \`0\` means it was lost. An error-correction code can patch at most \`k\` lost seconds, turning them into \`1\`.

Return the length of the longest run of consecutive \`1\`s you can get after patching at most \`k\` zeros.`,
    constraints: ['`1 <= bits.length <= 10^5`', '`bits[i]` is `0` or `1`', '`0 <= k <= bits.length`'],
    hints: [
      'Переформулируй: какой самый длинный подмассив содержит не больше k нулей?',
      'Окно переменной ширины, состояние — число нулей в окне.',
      'Растим `right`; если нулей в окне стало больше k, сдвигаем `left`, пока их снова не станет k. После этого длина окна — кандидат.',
    ],
    solution: `
### Идея

Подлатать k нулей — значит найти самый длинный отрезок, где нулей не больше k. Условие монотонно: если отрезок подходит, подходит и любой его подотрезок. Поэтому работает окно переменной ширины из шаблона 2 конспекта «Скользящее окно»: правая граница растёт, левая догоняет, когда нулей стало слишком много.`,
    code: `export function patchSignal(bits, k) {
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
}`,
    why: 'После `while` окно `[left, right]` — самое длинное окно с концом в `right`, где нулей не больше k: сдвигать `left` дальше не нужно, а левее его не вернуть, потому что окно с тем же началом и меньшим концом уже нарушало условие. Максимум по всем `right` — ответ.',
    complexity: ['Время: O(n) — каждый индекс один раз входит и один раз выходит из окна.', 'Память: O(1).'],
    mistakes: [
      '`if (zeros > k)` вместо `while`: окно сдвинется на один шаг, но нулей может остаться больше k (если `bits[left]` был единицей).',
      'Уменьшать `zeros`, не проверив, что выходящий бит — ноль.',
      'Переборное решение «попробовать каждый набор k нулей» — экспоненциально.',
    ],
    cases: [
      { name: 'example-k2', example: true, args: [[1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0], 2], expected: 6 },
      { name: 'example-k3', example: true, args: [[0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 1, 1, 1, 1], 3], expected: 10 },
      { name: 'k-zero', args: [[1, 0, 1, 1, 0, 1], 0], expected: 2 },
      { name: 'all-zeros', args: [[0, 0, 0], 2], expected: 2 },
      { name: 'k-covers-all', args: [[0, 1, 0], 3], expected: 3 },
      { name: 'all-ones', args: [[1, 1, 1, 1], 0], expected: 4 },
      { name: 'single-zero', args: [[0], 0], expected: 0 },
    ],
    check: (bits, k) => Math.max(0, ...subarrays(bits).filter((a) => a.filter((b) => b === 0).length <= k).map((a) => a.length)),
  },
  {
    level: 2, order: 2, slug: 'minimum-size-subarray-sum', title: 'Shortest Fundraiser', leetcodeName: 'minSubArrayLen',
    fn: 'shortestFundraiser', params: ['target', 'donations'],
    signature: 'shortestFundraiser(target: number, donations: number[]): number',
    statement: `
A charity stream logs \`donations\` in order; every donation is positive. The organisers want the shortest run of consecutive donations whose total reaches at least \`target\`.

Return the length of that run, or \`0\` if even all donations together fall short.`,
    constraints: ['`1 <= target <= 10^9`', '`1 <= donations.length <= 10^5`', '`1 <= donations[i] <= 10^4`'],
    hints: [
      'Все числа положительны. Что происходит с суммой, когда окно расширяется вправо и когда сужается слева?',
      'Окно переменной ширины для самого короткого отрезка: растим, пока сумма не дойдёт до цели, затем сжимаем.',
      'Добавляй `donations[right]` к сумме; пока сумма ≥ target — обнови минимум длиной `right - left + 1`, вычти `donations[left]` и сдвинь `left`.',
    ],
    solution: `
### Идея

Числа положительные, поэтому сумма окна растёт при расширении и падает при сужении — условие монотонно. Для каждой правой границы нам нужна самая правая левая граница, при которой сумма ещё ≥ target. Это шаблон 3 конспекта «Скользящее окно»: минимум обновляется **внутри** цикла сжатия, пока окно допустимо.

С отрицательными числами окно не работает; тогда нужны префиксные суммы и монотонная очередь (Shortest Subarray with Sum at Least K, hard).`,
    code: `export function shortestFundraiser(target, donations) {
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
}`,
    why: 'Для каждого `right` цикл сжатия перебирает все допустимые окна с этим концом, пока они остаются допустимыми, и останавливается на первом недопустимом. Сдвинутая левая граница не нужна следующим `right`: окно с тем же началом и большим концом длиннее уже учтённого.',
    complexity: ['Время: O(n) — каждый индекс один раз входит и один раз выходит.', 'Память: O(1).'],
    mistakes: [
      'Обновлять минимум после цикла `while`: в этот момент сумма окна уже меньше цели, и посчитается недопустимое окно.',
      'Вернуть `Infinity`, когда подходящего окна нет: по условию ответ 0.',
      'Применять окно, когда в данных бывают отрицательные числа: условие перестаёт быть монотонным.',
    ],
    cases: [
      { name: 'example-two', example: true, args: [7, [2, 3, 1, 2, 4, 3]], expected: 2 },
      { name: 'example-one', example: true, args: [4, [1, 4, 4]], expected: 1 },
      { name: 'example-none', example: true, args: [11, [1, 1, 1, 1, 1, 1, 1, 1]], expected: 0 },
      { name: 'whole-array', args: [15, [1, 2, 3, 4, 5]], expected: 5 },
      { name: 'single-hit', args: [3, [3]], expected: 1 },
      { name: 'single-miss', args: [4, [3]], expected: 0 },
      { name: 'best-at-end', args: [10, [1, 1, 1, 1, 10]], expected: 1 },
    ],
    check: (target, donations) => {
      const fits = subarrays(donations).filter((a) => a.reduce((x, y) => x + y, 0) >= target).map((a) => a.length);
      return fits.length ? Math.min(...fits) : 0;
    },
  },
  {
    level: 2, order: 3, slug: 'fruit-into-baskets', title: 'Two Baskets', leetcodeName: 'totalFruit',
    fn: 'twoBaskets', params: ['trees'],
    signature: 'twoBaskets(trees: number[]): number',
    statement: `
An orchard is a row of trees; \`trees[i]\` is the kind of fruit on tree \`i\`. You have two baskets, and each basket holds only one kind of fruit (as much as you like). Starting at any tree, you walk right and pick exactly one fruit from every tree, and you must stop at the first tree whose fruit fits neither basket.

Return the maximum number of fruits you can pick.`,
    constraints: ['`1 <= trees.length <= 10^5`', '`0 <= trees[i] < trees.length`'],
    hints: [
      'Переформулируй через подмассив: какое условие на подмассив разрешает собрать его целиком?',
      'Окно переменной ширины, состояние — `Map` «вид фрукта → сколько раз в окне».',
      'Добавляй `trees[right]` в `Map`; пока в ней больше двух ключей, уменьшай счётчик `trees[left]`, удаляй ключ при нуле и сдвигай `left`. Длина окна — кандидат.',
    ],
    solution: `
### Идея

Собрать можно ровно непрерывный отрезок деревьев, где не больше двух видов фруктов. Значит, задача — самый длинный подмассив с не более чем двумя разными значениями. Это шаблон 2 конспекта «Скользящее окно» с \`Map\` частот: число разных видов в окне — \`map.size\`, поэтому ключи с нулевым счётчиком нужно удалять.`,
    code: `export function twoBaskets(trees) {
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
}`,
    why: 'После `while` окно `[left, right]` — самое длинное окно с концом в `right`, где не больше двух видов: сжатие останавливается на первом допустимом начале. Каждое допустимое окно — это ровно путь, при котором обе корзины подходят ко всем деревьям.',
    complexity: ['Время: O(n).', 'Память: O(1) — в `Map` не больше трёх ключей.'],
    mistakes: [
      'Не удалять ключ, когда счётчик стал 0: `count.size` продолжит считать ушедший вид, и окно будет сжиматься лишний раз.',
      'Хранить только «последние два вида» без счётчиков: при сжатии непонятно, ушёл вид из окна или нет.',
      'Сжимать по одному шагу через `if` вместо `while` — работает здесь случайно (видов становится не больше трёх), но ломается в общем случае «не больше k видов».',
    ],
    cases: [
      { name: 'example-all', example: true, args: [[1, 2, 1]], expected: 3 },
      { name: 'example-skip-first', example: true, args: [[0, 1, 2, 2]], expected: 3 },
      { name: 'example-middle', example: true, args: [[1, 2, 3, 2, 2]], expected: 4 },
      { name: 'single', args: [[0]], expected: 1 },
      { name: 'one-kind', args: [[3, 3, 3]], expected: 3 },
      { name: 'long-tail', args: [[3, 3, 3, 1, 2, 1, 1, 2, 3, 3, 4]], expected: 5 },
      { name: 'alternating-three', args: [[0, 1, 2, 0, 1, 2]], expected: 2 },
    ],
    check: (trees) => Math.max(...subarrays(trees).filter((a) => new Set(a).size <= 2).map((a) => a.length)),
  },
];
