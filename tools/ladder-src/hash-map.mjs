// Ladder: hash tables (W1). Edit here, then run: node tools/build-ladder.mjs hash-map

export default [
  // ---------- L0: разогрев ----------
  {
    level: 0, order: 1, slug: 'most-frequent-word', title: 'Most Frequent Word',
    fn: 'mostFrequentWord', params: ['words'], types: [['words', 'string[]']], returns: 'string',
    signature: 'mostFrequentWord(words: string[]): string',
    statement: `
A chat app wants to know which word its members type most often. Given a non-empty list \`words\`, return the word that occurs the most times. If several words share the top count, return the one that comes first alphabetically.

This drill is about counting with a \`Map\`.`,
    constraints: ['`1 <= words.length <= 10^5`', '`1 <= words[i].length <= 12`', 'Words consist of lowercase English letters.'],
    hints: [
      'Сначала посчитай, сколько раз встречается каждое слово, потом выбирай.',
      '`Map` «слово → сколько раз».',
      'Второй проход по `Map`: берём слово с большим счётчиком, при равенстве — меньшее по алфавиту (`<` для строк).',
    ],
    solution: `
### Идея

Два этапа. Сначала один проход по словам с подсчётом в \`Map\`. Затем проход по записям \`Map\`: лучшее слово — с наибольшим счётчиком, а при равных счётчиках — меньшее по алфавиту. Обычный объект здесь опасен: у \`{}\` есть унаследованные ключи вроде \`constructor\`.`,
    code: `export function mostFrequentWord(words) {
  const counts = new Map();
  for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
  let best = '';
  let bestCount = 0;
  for (const [w, c] of counts) {
    if (c > bestCount || (c === bestCount && w < best)) {
      best = w;
      bestCount = c;
    }
  }
  return best;
}`,
    why: 'После первого прохода `counts` хранит точное число вхождений каждого слова. Второй проход сравнивает все слова по паре (счётчик, алфавит), поэтому выбирается ровно то слово, которое требует условие.',
    complexity: ['Время: O(n · L), где L — длина слова (хэширование строки).', 'Память: O(k · L) для k различных слов.'],
    mistakes: [
      '`counts[w]++` без инициализации даёт `NaN`.',
      'Объект вместо `Map`: для слова `constructor` значение `counts[\'constructor\']` уже существует — это функция (тест `inherited-key-trap`).',
      'Забыть правило при равенстве: вернуть первое встреченное слово, а не первое по алфавиту.',
    ],
    tests: {
      compare: 'exact',
      cases: [
        { name: 'example-clear-winner', example: true, args: [['ok', 'lol', 'ok', 'brb']], expected: 'ok' },
        { name: 'example-tie', example: true, args: [['yes', 'no', 'no', 'yes']], expected: 'no', note: 'Both words appear twice; "no" comes first alphabetically.' },
        { name: 'single', args: [['zip']], expected: 'zip' },
        { name: 'all-distinct', args: [['b', 'a', 'c']], expected: 'a' },
        { name: 'inherited-key-trap', args: [['constructor', 'constructor', 'a']], expected: 'constructor' },
        { name: 'three-way-tie', args: [['c', 'b', 'a', 'c', 'b', 'a']], expected: 'a' },
        { name: 'winner-later', args: [['x', 'y', 'y', 'y', 'x']], expected: 'y' },
        {
          name: 'perf-1e5-tie', perf: true, timeLimitMs: 250,
          args: [{ $gen: 'concat', parts: [{ $gen: 'repeat', value: 'ab', count: 50000, as: 'array' }, { $gen: 'repeat', value: 'aa', count: 50000, as: 'array' }] }],
          expected: 'aa',
        },
      ],
    },
    check: (words) => {
      const distinct = [...new Set(words)].sort();
      let best = distinct[0];
      for (const w of distinct) if (words.filter((x) => x === w).length > words.filter((x) => x === best).length) best = w;
      return best;
    },
  },
  {
    level: 0, order: 2, slug: 'jewels-and-stones', title: 'Precious Pebbles', leetcodeName: 'numJewelsInStones',
    fn: 'countPrecious', params: ['precious', 'pebbles'], types: [['precious', 'string'], ['pebbles', 'string']], returns: 'number',
    signature: 'countPrecious(precious: string, pebbles: string): number',
    statement: `
A beachcomber sorts pebbles by type; every type is a single letter, and \`'a'\` and \`'A'\` are different types. The string \`precious\` lists the valuable types, each at most once. The string \`pebbles\` describes the collected pebbles, one letter per pebble.

Return how many of the collected pebbles are valuable.`,
    constraints: ['`0 <= precious.length <= 52`', '`0 <= pebbles.length <= 10^5`', 'Both strings contain only English letters; letters in `precious` are distinct.'],
    hints: [
      'Для каждого камня нужно быстро ответить: ценный ли он?',
      '`Set` из ценных типов.',
      'Построй `Set` из `precious`, пройди по `pebbles` и считай камни, которые есть в `Set`.',
    ],
    solution: `
### Идея

Вопрос «есть ли элемент в наборе» — работа для \`Set\`: проверка за O(1). Строим множество ценных типов и один раз проходим по камням.`,
    code: `export function countPrecious(precious, pebbles) {
  const valuable = new Set(precious);
  let count = 0;
  for (const ch of pebbles) {
    if (valuable.has(ch)) count++;
  }
  return count;
}`,
    why: 'Каждый камень проверяется ровно один раз, и проверка отвечает точно, входит ли его тип в список ценных.',
    complexity: ['Время: O(p + n), где p — длина `precious`, n — длина `pebbles`.', 'Память: O(p).'],
    mistakes: [
      'Приводить строки к одному регистру: `\'a\'` и `\'A\'` — разные типы.',
      '`precious.includes(ch)` внутри цикла: здесь `precious` короткий, но привычка даёт O(n · p) на больших данных.',
    ],
    tests: {
      compare: 'exact',
      cases: [
        { name: 'example-mixed', example: true, args: ['xY', 'xxYyz'], expected: 3 },
        { name: 'example-case-sensitive', example: true, args: ['q', 'QQQ'], expected: 0 },
        { name: 'no-precious-types', args: ['', 'abc'], expected: 0 },
        { name: 'no-pebbles', args: ['abc', ''], expected: 0 },
        { name: 'all-precious', args: ['ab', 'abba'], expected: 4 },
        { name: 'mixed-case', args: ['aB', 'AbBa'], expected: 2 },
        { name: 'perf-1e5', perf: true, timeLimitMs: 250, args: ['a', { $gen: 'repeat', value: 'ab', count: 50000 }], expected: 50000 },
      ],
    },
    check: (precious, pebbles) => [...pebbles].filter((c) => [...precious].includes(c)).length,
  },
  {
    level: 0, order: 3, slug: 'number-of-good-pairs', title: 'Matching Socks', leetcodeName: 'numIdenticalPairs',
    fn: 'countMatchingPairs', params: ['colors'], types: [['colors', 'number[]']], returns: 'number',
    signature: 'countMatchingPairs(colors: number[]): number',
    statement: `
A drawer holds socks; \`colors[i]\` is the color code of sock \`i\`. Count how many pairs of positions \`(i, j)\` with \`i < j\` hold socks of the same color. Each pair of positions is counted once.`,
    constraints: ['`0 <= colors.length <= 10^5`', '`1 <= colors[i] <= 10^9`'],
    hints: [
      'Цвет уже встретился k раз. Со сколькими прошлыми носками образует пару новый носок этого цвета?',
      '`Map` «цвет → сколько носков этого цвета уже видели».',
      'Для каждого носка прибавь к ответу текущий счётчик его цвета, потом увеличь счётчик.',
    ],
    solution: `
### Идея

Перебор всех пар — O(n²). Быстрее заметить, что новый носок цвета c образует пары со всеми уже виденными носками того же цвета. Если держать их число в \`Map\`, каждый носок обрабатывается за O(1). Другой вариант — посчитать частоты и сложить k · (k − 1) / 2 по каждому цвету.`,
    code: `export function countMatchingPairs(colors) {
  const seen = new Map();
  let pairs = 0;
  for (const c of colors) {
    const k = seen.get(c) ?? 0;
    pairs += k;
    seen.set(c, k + 1);
  }
  return pairs;
}`,
    why: 'Каждая пара (i, j) с i < j учитывается ровно один раз — в момент обработки j, когда носок i уже посчитан в `seen`.',
    complexity: ['Время: O(n).', 'Память: O(k) для k различных цветов.'],
    mistakes: [
      'Двойной цикл: на 10⁵ носках это 5·10⁹ сравнений.',
      'Сначала увеличить счётчик, потом прибавить: носок образует пару сам с собой.',
      'Считать упорядоченные пары: ответ получится вдвое больше.',
    ],
    tests: {
      compare: 'exact',
      cases: [
        { name: 'example-three-same', example: true, args: [[4, 7, 4, 4]], expected: 3, note: 'Pairs of positions (0, 2), (0, 3) and (2, 3).' },
        { name: 'example-all-different', example: true, args: [[5, 6, 7]], expected: 0 },
        { name: 'empty', args: [[]], expected: 0 },
        { name: 'single', args: [[3]], expected: 0 },
        { name: 'five-same', args: [[2, 2, 2, 2, 2]], expected: 10 },
        { name: 'two-groups', args: [[1, 1, 2, 2, 2]], expected: 4 },
        { name: 'big-values', args: [[1000000000, 1000000000]], expected: 1 },
        { name: 'perf-1e5-same', perf: true, timeLimitMs: 250, args: [{ $gen: 'repeat', value: 7, count: 100000 }], expected: 4999950000 },
      ],
    },
    check: (colors) => {
      let p = 0;
      for (let i = 0; i < colors.length; i++) for (let j = i + 1; j < colors.length; j++) if (colors[i] === colors[j]) p++;
      return p;
    },
  },

  // ---------- L1: лёгкие ----------
  {
    level: 1, order: 1, slug: 'first-unique-character-in-a-string', title: 'First Lonely Letter', leetcodeName: 'firstUniqChar',
    fn: 'firstLonelyIndex', params: ['s'], types: [['s', 'string']], returns: 'number',
    signature: 'firstLonelyIndex(s: string): number',
    statement: `
A letter is lonely if it occurs in \`s\` exactly once. Return the index of the first lonely letter, or \`-1\` if \`s\` has none.`,
    constraints: ['`0 <= s.length <= 10^5`', '`s` consists of lowercase English letters.'],
    hints: [
      'Чтобы понять, что буква одинока, нужно знать всю строку. Сколько проходов понадобится?',
      'Подсчёт частот: массив на 26 счётчиков или `Map`.',
      'Первый проход считает буквы, второй ищет первый индекс с частотой 1.',
    ],
    solution: `
### Идея

За один проход по строке нельзя знать, повторится ли буква дальше. Поэтому проходов два: сначала считаем частоты всех букв, затем идём по строке слева направо и возвращаем первый индекс, чья буква встречается один раз.`,
    code: `export function firstLonelyIndex(s) {
  const counts = new Array(26).fill(0);
  for (let i = 0; i < s.length; i++) counts[s.charCodeAt(i) - 97]++;
  for (let i = 0; i < s.length; i++) {
    if (counts[s.charCodeAt(i) - 97] === 1) return i;
  }
  return -1;
}`,
    why: 'После первого прохода частоты точные. Второй проход идёт слева направо, поэтому первая найденная одинокая буква — самая левая.',
    complexity: ['Время: O(n).', 'Память: O(1) — 26 счётчиков.'],
    mistakes: [
      'Искать одиночные буквы во втором проходе по счётчикам, а не по строке: найдётся первая по алфавиту, а не первая по позиции.',
      '`s.indexOf(ch) === s.lastIndexOf(ch)` для каждой буквы — O(n) на букву, в худшем случае O(n²).',
      'Забыть вернуть −1, когда одиноких букв нет.',
    ],
    tests: {
      compare: 'exact',
      cases: [
        { name: 'example-middle', example: true, args: ['racecar'], expected: 3 },
        { name: 'example-near-end', example: true, args: ['aabbcdc'], expected: 5 },
        { name: 'example-none', example: true, args: ['xyxy'], expected: -1 },
        { name: 'empty', args: [''], expected: -1 },
        { name: 'single', args: ['q'], expected: 0 },
        { name: 'last-is-lonely', args: ['aabbz'], expected: 4 },
        { name: 'all-same', args: ['kkkk'], expected: -1 },
        { name: 'first-is-lonely', args: ['abbb'], expected: 0 },
        { name: 'perf-lonely-at-end-1e5', perf: true, timeLimitMs: 250, args: [{ $gen: 'concat', parts: [{ $gen: 'repeat', value: 'ab', count: 50000 }, 'z'] }], expected: 100000 },
        { name: 'perf-none-1e5', perf: true, timeLimitMs: 250, args: [{ $gen: 'repeat', value: 'abc', count: 33333 }], expected: -1 },
      ],
    },
    check: (s) => [...s].findIndex((c) => s.split(c).length === 2),
  },
  {
    level: 1, order: 2, slug: 'intersection-of-two-arrays', title: 'Common Tags', leetcodeName: 'intersection',
    fn: 'commonTags', params: ['a', 'b'], types: [['a', 'number[]'], ['b', 'number[]']], returns: 'number[]',
    signature: 'commonTags(a: number[], b: number[]): number[]',
    statement: `
Two articles are tagged with numeric tag IDs; a list may contain the same ID more than once. Return every tag ID that appears in both lists, each ID exactly once. The order of the result does not matter.`,
    constraints: ['`0 <= a.length, b.length <= 10^5`', '`0 <= a[i], b[i] <= 10^9`'],
    hints: [
      'Повторы в ответе не нужны. Какая структура хранит только уникальные значения?',
      '`Set` из первого массива.',
      'Пройди по второму массиву: если элемент есть в `Set`, добавь его в ответ и удали из `Set`, чтобы не добавить второй раз.',
    ],
    solution: `
### Идея

\`Set\` из первого списка отвечает на вопрос «есть ли ID в первой статье» за O(1). Проходим по второму списку; найденный ID кладём в ответ и сразу удаляем из множества — так повтор во втором списке не попадёт в ответ дважды.`,
    code: `export function commonTags(a, b) {
  const inA = new Set(a);
  const out = [];
  for (const x of b) {
    if (inA.has(x)) {
      out.push(x);
      inA.delete(x);
    }
  }
  return out;
}`,
    why: 'ID попадает в ответ, только если он есть в `a` (проверка `Set`) и встретился в `b`. После добавления он удаляется из множества, поэтому каждый общий ID выводится ровно один раз.',
    complexity: ['Время: O(n + m).', 'Память: O(n) на множество.'],
    mistakes: [
      'Повторы в ответе: на `[2, 2, 2]` и `[2]` нужно вернуть `[2]`.',
      '`a.includes(x)` внутри цикла по `b` — O(n · m), перф-тест такое не пропустит.',
      'Сортировать и сравнивать порядок ответа: порядок по условию не важен.',
    ],
    tests: {
      compare: 'unordered',
      cases: [
        { name: 'example-two-common', example: true, args: [[3, 8, 8, 1], [8, 2, 3, 3]], expected: [3, 8] },
        { name: 'example-none', example: true, args: [[5, 6], [7]], expected: [] },
        { name: 'both-empty', args: [[], []], expected: [] },
        { name: 'one-empty', args: [[1, 2], []], expected: [] },
        { name: 'repeats', args: [[2, 2, 2], [2]], expected: [2] },
        { name: 'no-common', args: [[1, 3], [2, 4]], expected: [] },
        { name: 'zero-value', args: [[0, 0, 5], [0]], expected: [0] },
        { name: 'identical', args: [[4, 1, 9], [9, 4, 1]], expected: [1, 4, 9] },
        {
          name: 'perf-half-overlap-1e5', perf: true, timeLimitMs: 250,
          args: [{ $gen: 'range', start: 0, end: 100000 }, { $gen: 'range', start: 50000, end: 150000 }],
          expected: { $gen: 'range', start: 50000, end: 100000 },
        },
      ],
    },
    check: (a, b) => [...new Set(a)].filter((x) => b.includes(x)),
  },
  {
    level: 1, order: 3, slug: 'isomorphic-strings', title: 'Cipher Pattern', leetcodeName: 'isIsomorphic',
    fn: 'samePattern', params: ['s', 't'], types: [['s', 'string'], ['t', 'string']], returns: 'boolean',
    signature: 'samePattern(s: string, t: string): boolean',
    statement: `
A substitution cipher replaces every character with another character: all occurrences of one character get the same replacement, and two different characters never get the same replacement. A character may stay itself.

Return \`true\` if some substitution cipher turns \`s\` into \`t\`, and \`false\` otherwise.`,
    constraints: ['`0 <= s.length, t.length <= 10^5`', 'Both strings consist of English letters and digits.'],
    hints: [
      'Соответствие должно работать в обе стороны. Почему одной таблицы мало?',
      'Два `Map`: из `s` в `t` и из `t` в `s`.',
      'Для каждой позиции проверь обе таблицы: запись есть и не совпадает — `false`; записи нет — создай.',
    ],
    solution: `
### Идея

Шифр — это взаимно однозначное соответствие символов. Одна таблица \`s → t\` ловит случай «один символ превращается в разные», но пропускает «разные символы превращаются в один» — например, \`"ab"\` и \`"cc"\`. Поэтому держим две таблицы и проверяем обе на каждой позиции. Разная длина строк сразу даёт \`false\`.`,
    code: `export function samePattern(s, t) {
  if (s.length !== t.length) return false;
  const forward = new Map();
  const backward = new Map();
  for (let i = 0; i < s.length; i++) {
    const a = s[i];
    const b = t[i];
    if (forward.has(a) && forward.get(a) !== b) return false;
    if (backward.has(b) && backward.get(b) !== a) return false;
    forward.set(a, b);
    backward.set(b, a);
  }
  return true;
}`,
    why: 'Таблица `forward` гарантирует, что каждый символ `s` всегда заменяется одинаково, а `backward` — что никакие два разных символа не дают один и тот же символ `t`. Вместе это и есть определение шифра из условия.',
    complexity: ['Время: O(n).', 'Память: O(k) — по одной записи на различный символ.'],
    mistakes: [
      'Одна таблица вместо двух: `"ab"` и `"cc"` пройдут, хотя `a` и `b` превращаются в один символ (тест `one-direction-trap`).',
      'Забыть сравнить длины.',
      'Сравнивать позиции через `indexOf` для каждого символа — O(n²).',
    ],
    tests: {
      compare: 'exact',
      cases: [
        { name: 'example-match', example: true, args: ['abca', 'zxyz'], expected: true },
        { name: 'example-conflict', example: true, args: ['abca', 'zxyx'], expected: false },
        { name: 'example-two-to-one', example: true, args: ['abc', 'zzz'], expected: false },
        { name: 'both-empty', args: ['', ''], expected: true },
        { name: 'length-differs', args: ['ab', 'a'], expected: false },
        { name: 'identity', args: ['abc', 'abc'], expected: true },
        { name: 'one-direction-trap', args: ['ab', 'cc'], expected: false },
        { name: 'reverse-trap', args: ['cc', 'ab'], expected: false },
        { name: 'digits', args: ['1221', '9339'], expected: true },
        {
          name: 'perf-match-1e5', perf: true, timeLimitMs: 250,
          args: [{ $gen: 'repeat', value: 'abcdef', count: 16666 }, { $gen: 'repeat', value: 'uvwxyz', count: 16666 }],
          expected: true,
        },
        {
          name: 'perf-late-conflict-1e5', perf: true, timeLimitMs: 250,
          args: [{ $gen: 'repeat', value: 'ab', count: 50000 }, { $gen: 'concat', parts: [{ $gen: 'repeat', value: 'cd', count: 49999 }, 'cc'] }],
          expected: false,
        },
      ],
    },
    check: (s, t) => {
      if (s.length !== t.length) return false;
      for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) if ((s[i] === s[j]) !== (t[i] === t[j])) return false;
      return true;
    },
  },

  // ---------- L2: вход в medium ----------
  {
    level: 2, order: 1, slug: 'group-anagrams', title: 'Rearrangement Groups', leetcodeName: 'groupAnagrams',
    fn: 'groupRearrangements', params: ['words'], types: [['words', 'string[]']], returns: 'string[][]',
    signature: 'groupRearrangements(words: string[]): string[][]',
    statement: `
A puzzle editor wants to cluster words that are made of exactly the same letters, such as \`"listen"\` and \`"silent"\`.

Group \`words\` so that two words are in the same group if and only if one is a rearrangement of the other. Repeated words stay in the result. The groups, and the words inside each group, may come in any order.`,
    constraints: ['`0 <= words.length <= 2 * 10^4`', '`0 <= words[i].length <= 20`', 'Words consist of lowercase English letters.'],
    hints: [
      'Какой «ключ» одинаков у всех перестановок одного слова и различен у разных наборов букв?',
      '`Map` «канонический ключ → список слов».',
      'Ключ — отсортированные буквы слова или строка из 26 счётчиков с разделителями. Добавляй слово в список своего ключа; ответ — значения `Map`.',
    ],
    solution: `
### Идея

Полный перебор — сравнивать каждое слово с представителем каждой группы проверкой из w01-02: O(n² · L).

Быстрее дать каждому слову канонический ключ, одинаковый у всех его перестановок. Отсортированные буквы — самый простой ключ, O(L log L). Строка из 26 счётчиков — O(L), но счётчики нужно разделять, например \`#\`: иначе «11, 1» и «1, 11» склеятся в одну строку.`,
    code: `export function groupRearrangements(words) {
  const groups = new Map();
  for (const w of words) {
    const key = [...w].sort().join('');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(w);
  }
  return [...groups.values()];
}`,
    why: 'Два слова — перестановки друг друга тогда и только тогда, когда их отсортированные буквы совпадают. Значит, слова с одинаковым ключом образуют ровно одну группу, а с разными ключами — разные группы.',
    complexity: ['Время: O(n · L log L) с сортировкой букв, O(n · L) со счётчиками.', 'Память: O(n · L).'],
    mistakes: [
      'Ключ — отсортированный массив без `join`: массивы сравниваются по ссылке, каждое слово попадёт в свою группу.',
      'Ключ из счётчиков без разделителя: разные наборы букв дают одинаковую строку.',
      'Выбрасывать повторяющиеся слова: `["ab", "ab"]` — одна группа из двух слов.',
    ],
    tests: {
      compare: 'unordered-deep',
      cases: [
        { name: 'example-two-groups', example: true, args: [['listen', 'enlist', 'google', 'silent', 'gogole']], expected: [['listen', 'enlist', 'silent'], ['google', 'gogole']] },
        { name: 'example-singleton', example: true, args: [['ab', 'ba', 'c']], expected: [['ab', 'ba'], ['c']] },
        { name: 'empty-list', args: [[]], expected: [] },
        { name: 'empty-strings', args: [['', '']], expected: [['', '']] },
        { name: 'repeated-words', args: [['ab', 'ab', 'ba']], expected: [['ab', 'ab', 'ba']] },
        { name: 'all-singletons', args: [['abc', 'abd', 'abe']], expected: [['abc'], ['abd'], ['abe']] },
        { name: 'single-letters', args: [['a', 'b', 'a']], expected: [['a', 'a'], ['b']] },
        { name: 'same-letters-different-counts', args: [['aab', 'abb', 'bab']], expected: [['aab'], ['abb', 'bab']] },
        {
          name: 'perf-2e4', perf: true, timeLimitMs: 250,
          args: [{ $gen: 'cycle', values: ['abc', 'bca', 'cab', 'xyz', 'zyx'], n: 20000 }],
          expected: [
            { $gen: 'concat', parts: [{ $gen: 'repeat', value: 'abc', count: 4000, as: 'array' }, { $gen: 'repeat', value: 'bca', count: 4000, as: 'array' }, { $gen: 'repeat', value: 'cab', count: 4000, as: 'array' }] },
            { $gen: 'concat', parts: [{ $gen: 'repeat', value: 'xyz', count: 4000, as: 'array' }, { $gen: 'repeat', value: 'zyx', count: 4000, as: 'array' }] },
          ],
        },
      ],
    },
    check: (words) => {
      const same = (x, y) => x.length === y.length && [...x].every((c) => x.split(c).length === y.split(c).length);
      const groups = [];
      for (const w of words) {
        const g = groups.find((grp) => same(grp[0], w));
        if (g) g.push(w); else groups.push([w]);
      }
      return groups;
    },
  },
  {
    level: 2, order: 2, slug: 'longest-consecutive-sequence', title: 'Longest Login Streak', leetcodeName: 'longestConsecutive',
    fn: 'longestStreak', params: ['days'], types: [['days', 'number[]']], returns: 'number',
    signature: 'longestStreak(days: number[]): number',
    statement: `
A learning app logs the day numbers on which a user opened it; the log is unsorted and may contain the same day several times.

Return the length of the longest streak: the longest run of consecutive integers that all appear in \`days\`. Aim for O(n) time.`,
    constraints: ['`0 <= days.length <= 10^5`', '`-10^9 <= days[i] <= 10^9`'],
    hints: [
      'С сортировкой задача решается за O(n log n). Как без сортировки узнать, где серия начинается?',
      '`Set` всех дней. Начало серии — такое x, для которого x − 1 в `Set` нет.',
      'Для каждого начала шагай x + 1, x + 2, … пока числа есть в `Set`, и обновляй максимум.',
    ],
    solution: `
### Идея

С сортировкой: отсортировать с компаратором и пройти, считая длину текущей серии, — O(n log n).

За O(n): кладём все дни в \`Set\`. Серию имеет смысл проходить только от её начала — числа x, у которого нет x − 1. Тогда каждая серия проходится ровно один раз. Если начинать с каждого числа, одна длинная серия даст O(n²).`,
    code: `export function longestStreak(days) {
  const set = new Set(days);
  let best = 0;
  for (const x of set) {
    if (set.has(x - 1)) continue; // x is not the start of a streak
    let length = 1;
    while (set.has(x + length)) length++;
    if (length > best) best = length;
  }
  return best;
}`,
    why: 'Каждая серия начинается ровно с одного числа, у которого нет предшественника, и от него `while` проходит всю серию. Все остальные числа пропускаются, поэтому каждое число участвует в шагах `while` не больше одного раза — всего O(n).',
    complexity: ['Время: O(n).', 'Память: O(n) на множество.'],
    mistakes: [
      'Начинать проход с каждого числа, без проверки x − 1: на одной длинной серии это O(n²) (тест `perf-shuffled-1e5`).',
      'Перебирать `days`, а не `set`: повторы начала серии проходят её заново.',
      '`sort()` без компаратора: отрицательные и многозначные числа отсортируются как строки.',
    ],
    tests: {
      compare: 'exact',
      cases: [
        { name: 'example-four', example: true, args: [[10, 4, 12, 11, 5, 13]], expected: 4, note: 'The streak is 10, 11, 12, 13.' },
        { name: 'example-duplicates', example: true, args: [[7, 7, 8]], expected: 2 },
        { name: 'example-empty', example: true, args: [[]], expected: 0 },
        { name: 'single', args: [[5]], expected: 1 },
        { name: 'all-same', args: [[1, 1, 1]], expected: 1 },
        { name: 'negatives', args: [[-2, -1, 0, 2]], expected: 3 },
        { name: 'two-streaks', args: [[1, 2, 3, 10, 11, 12, 13]], expected: 4 },
        { name: 'no-neighbours', args: [[5, 100, 1000]], expected: 1 },
        { name: 'perf-shuffled-1e5', perf: true, timeLimitMs: 250, args: [{ $gen: 'shuffle', of: { $gen: 'range', start: 0, end: 100000 }, seed: 4 }], expected: 100000 },
        { name: 'perf-duplicates-1e5', perf: true, timeLimitMs: 250, args: [{ $gen: 'concat', parts: [{ $gen: 'repeat', value: 7, count: 99999 }, [8]] }], expected: 2 },
      ],
    },
    check: (days) => {
      const s = [...new Set(days)].sort((a, b) => a - b);
      let best = 0;
      let run = 0;
      for (let i = 0; i < s.length; i++) {
        run = i > 0 && s[i] === s[i - 1] + 1 ? run + 1 : 1;
        best = Math.max(best, run);
      }
      return best;
    },
  },
  // ---------- additions of 2026-12-09 (problem.md only) ----------
  {
    level: 1, order: 4, slug: 'word-pattern', title: 'Pattern of Words', leetcodeName: 'wordPattern',
    fn: 'followsPattern', params: ['pattern', 'sentence'],
    signature: 'followsPattern(pattern: string, sentence: string): boolean',
    statement: `
A \`pattern\` is a string of letters, and \`sentence\` is a string of lowercase words separated by single spaces. The sentence follows the pattern when letters and words match one to one: the same letter always stands for the same word, and different letters always stand for different words.

Return \`true\` if \`sentence\` follows \`pattern\`, and \`false\` otherwise.`,
    constraints: ['`1 <= pattern.length <= 300`', '`1 <= sentence.length <= 3000`', 'Words are separated by single spaces; no leading or trailing spaces.'],
    hints: [
      'Это та же задача, что Cipher Pattern (hash-map-l1-3), только символам строки соответствуют слова.',
      'Два `Map`: «буква → слово» и «слово → буква».',
      'Раздели предложение по пробелам. Разное число букв и слов — сразу `false`. Дальше на каждой позиции проверь обе таблицы.',
    ],
    solution: `
### Идея

Соответствие должно быть взаимно однозначным, поэтому таблиц две. Одна ловит «одна буква — разные слова», другая — «разные буквы — одно слово». Слова удобно получить через \`sentence.split(' ')\`. В \`Map\` ключом может быть любое слово, в том числе \`constructor\`, — с обычным объектом так не выйдет.`,
    code: `export function followsPattern(pattern, sentence) {
  const words = sentence.split(' ');
  if (words.length !== pattern.length) return false;
  const letterToWord = new Map();
  const wordToLetter = new Map();
  for (let i = 0; i < words.length; i++) {
    const letter = pattern[i];
    const word = words[i];
    if (letterToWord.has(letter) && letterToWord.get(letter) !== word) return false;
    if (wordToLetter.has(word) && wordToLetter.get(word) !== letter) return false;
    letterToWord.set(letter, word);
    wordToLetter.set(word, letter);
  }
  return true;
}`,
    why: 'Первая таблица гарантирует, что каждая буква всегда соответствует одному слову, вторая — что каждое слово соответствует одной букве. Вместе это и есть взаимно однозначное соответствие из условия.',
    complexity: ['Время: O(n + L), где L — длина предложения.', 'Память: O(n + L).'],
    mistakes: [
      'Забыть сравнить число букв и слов.',
      'Одна таблица вместо двух: `"ab"` и `"go go"` пройдут.',
      'Объект вместо `Map`: слово `constructor` уже есть у `{}` как унаследованный ключ.',
    ],
    cases: [
      { name: 'example-match', example: true, args: ['xyx', 'red blue red'], expected: true },
      { name: 'example-one-word-for-two-letters', example: true, args: ['xyx', 'red red red'], expected: false },
      { name: 'example-count-differs', example: true, args: ['xx', 'go go go'], expected: false },
      { name: 'two-letters-one-word', args: ['ab', 'dog dog'], expected: false },
      { name: 'distinct', args: ['ab', 'dog cat'], expected: true },
      { name: 'inherited-key', args: ['a', 'constructor'], expected: true },
    ],
    check: (p, s) => {
      const w = s.split(' ');
      if (w.length !== p.length) return false;
      for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if ((p[i] === p[j]) !== (w[i] === w[j])) return false;
      return true;
    },
  },
  {
    level: 2, order: 3, slug: 'insert-delete-getrandom-o1', title: 'Lucky Draw', leetcodeName: 'RandomizedSet',
    class: 'LuckyDraw', params: [],
    signature: 'new LuckyDraw(); add(id: number): boolean; remove(id: number): boolean; draw(): number',
    statement: `
A giveaway keeps a set of participant IDs. Implement the class:

- \`add(id)\` adds the participant if absent and returns \`true\`; returns \`false\` if the ID is already in.
- \`remove(id)\` removes the participant if present and returns \`true\`; returns \`false\` otherwise.
- \`draw()\` returns a random current participant; every participant must be equally likely. It is called only when the set is non-empty.

Every operation must run in O(1) on average.`,
    constraints: ['`-2^31 <= id <= 2^31 - 1`', 'At most `2 * 10^5` calls in total.', '`draw` is called only on a non-empty set.'],
    hints: [
      'Массив даёт случайный элемент по индексу за O(1), но удаление из середины стоит O(n). Как удалять быстрее?',
      'Массив значений плюс `Map` «значение → индекс в массиве».',
      'При удалении поставь последний элемент массива на место удаляемого, обнови его индекс в `Map` и сделай `pop()`.',
    ],
    solution: `
### Идея

\`Set\` умеет добавлять и удалять за O(1), но случайный элемент из него не достать без перебора. Массив, наоборот, даёт случайный элемент по индексу, но удаление из середины сдвигает хвост. Объединяем: массив хранит значения, а \`Map\` — индекс каждого значения в массиве.

Ключевой приём удаления: порядок в массиве не важен, поэтому удаляемый элемент заменяем последним и делаем \`pop()\` — никаких сдвигов. Важно обновить индекс в \`Map\` до удаления ключа: если удаляется сам последний элемент, порядок «сначала set, потом delete» оставляет таблицу верной.`,
    code: `export class LuckyDraw {
  #values = [];
  #indexOf = new Map();

  add(id) {
    if (this.#indexOf.has(id)) return false;
    this.#indexOf.set(id, this.#values.length);
    this.#values.push(id);
    return true;
  }

  remove(id) {
    if (!this.#indexOf.has(id)) return false;
    const i = this.#indexOf.get(id);
    const last = this.#values[this.#values.length - 1];
    this.#values[i] = last;
    this.#indexOf.set(last, i);
    this.#values.pop();
    this.#indexOf.delete(id);
    return true;
  }

  draw() {
    return this.#values[Math.floor(Math.random() * this.#values.length)];
  }
}`,
    why: 'Инвариант: массив содержит ровно текущих участников, а `Map` хранит для каждого его индекс в массиве. `add` дописывает в конец, `remove` переносит последний элемент в освободившуюся ячейку и исправляет его индекс — инвариант сохраняется. Случайный индекс равновероятно выбирает любого участника.',
    complexity: ['`add`, `remove`, `draw`: O(1) в среднем.', 'Память: O(n).'],
    mistakes: [
      '`splice(i, 1)` при удалении — сдвиг хвоста, O(n).',
      'Удалить ключ из `Map` до обновления индекса последнего элемента: когда удаляется последний элемент, его запись «воскресает».',
      '`Array.from(set)` внутри `draw` — O(n) на каждый вызов.',
    ],
    cases: [
      { name: 'example-draw-single', example: true, ops: ['LuckyDraw', 'add', 'add', 'add', 'remove', 'draw'], args: [[], [5], [5], [8], [5], []], expected: [null, true, false, true, true, 8], note: 'Only participant 8 is left, so the draw is certain.' },
      { name: 'example-remove-missing', example: true, ops: ['LuckyDraw', 'remove', 'add', 'remove', 'remove'], args: [[], [3], [3], [3], [3]], expected: [null, false, true, true, false] },
      { name: 'remove-last-element', ops: ['LuckyDraw', 'add', 'add', 'remove', 'draw', 'add', 'remove', 'draw'], args: [[], [1], [2], [2], [], [2], [1], []], expected: [null, true, true, true, 1, true, true, 2] },
      { name: 'draw-is-random', compare: 'pattern', ops: ['LuckyDraw', 'add', 'add', 'add', ...Array(40).fill('draw')], args: [[], [1], [2], [3], ...Array(40).fill([])], expected: [null, true, true, true, { oneOf: [1, 2, 3], distinct: 2 }, ...Array(39).fill({ oneOf: [1, 2, 3] })], note: 'Forty draws from three participants: every answer is a participant and at least two different ones appear.' },
      { name: 'swap-on-remove', ops: ['LuckyDraw', 'add', 'add', 'add', 'remove', 'remove', 'draw'], args: [[], [10], [20], [30], [10], [30], []], expected: [null, true, true, true, true, true, 20] },
    ],
    check: (ops, args) => {
      const set = new Set();
      let marked = false; // the first multi-element draw also asks for two different answers overall
      return ops.map((op, i) => {
        if (i === 0) return null;
        const [v] = args[i];
        if (op === 'add') { if (set.has(v)) return false; set.add(v); return true; }
        if (op === 'remove') return set.delete(v);
        if (set.size === 1) return [...set][0];
        const oneOf = [...set].sort((a, b) => a - b);
        if (marked) return { oneOf };
        marked = true;
        return { oneOf, distinct: 2 };
      });
    },
  },
];
