// Ladder: two pointers (W2). Edit here, then run: node tools/build-ladder.mjs two-pointers

const showK = (v) => `${v[0]}, first ${v[0]} elements = ${JSON.stringify(v[1]).replace(/,/g, ', ')}`;

export default [
  // ---------- L0: разогрев ----------
  {
    level: 0, order: 1, slug: 'sorted-pair-exists', title: 'Sorted Pair Exists',
    fn: 'hasPairWithSum', params: ['sorted', 'target'],
    signature: 'hasPairWithSum(sorted: number[], target: number): boolean',
    statement: `
\`sorted\` is an array of integers in non-decreasing order. Decide whether two elements at different positions add up to \`target\`.

Solve it with two pointers that start at both ends and move towards each other, using O(1) extra memory. This drill is the template behind many two-pointer problems.`,
    constraints: ['`0 <= sorted.length <= 10^5`', '`-10^9 <= sorted[i], target <= 10^9`', '`sorted` is non-decreasing.'],
    hints: [
      'Возьми самый маленький и самый большой элементы. Что делать, если их сумма меньше target? А если больше?',
      'Два указателя навстречу: `left = 0`, `right = n − 1`.',
      'Пока `left < right`: сумма равна target — `true`; меньше — сдвинь `left` вправо; больше — сдвинь `right` влево. Встретились — `false`.',
    ],
    solution: `
### Идея

Если сумма крайних элементов меньше target, левый элемент не подходит ни в какую пару: даже с самым большим элементом сумма мала. Его можно выбросить — сдвигаем \`left\`. Если сумма больше, по той же логике выбрасываем правый элемент. Каждый шаг исключает один элемент, поэтому проход линейный.`,
    code: `export function hasPairWithSum(sorted, target) {
  let left = 0;
  let right = sorted.length - 1;
  while (left < right) {
    const sum = sorted[left] + sorted[right];
    if (sum === target) return true;
    if (sum < target) left++;
    else right--;
  }
  return false;
}`,
    why: 'Инвариант: если подходящая пара есть, оба её элемента лежат в `[left, right]`. Когда сумма меньше target, `sorted[left]` не может быть в паре ни с одним элементом отрезка — все они не больше `sorted[right]`. Симметрично для `right`. Отрезок сужается, пока пара не найдена или не кончилась.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      '`left <= right`: элемент складывается сам с собой, и для `[5]` и target 10 получится `true`.',
      'Двигать не тот указатель: при маленькой сумме уменьшать `right` — сумма станет ещё меньше.',
      'Двойной цикл O(n²) там, где массив уже отсортирован.',
    ],
    cases: [
      { name: 'example-found', example: true, args: [[1, 3, 4, 6, 9], 10], expected: true },
      { name: 'example-not-found', example: true, args: [[2, 5, 8], 4], expected: false },
      { name: 'empty', args: [[], 0], expected: false },
      { name: 'single-cannot-pair', args: [[5], 10], expected: false },
      { name: 'duplicates', args: [[5, 5], 10], expected: true },
      { name: 'negatives', args: [[-3, 0, 2, 7], -1], expected: true },
    ],
    check: (a, t) => a.some((x, i) => a.some((y, j) => i < j && x + y === t)),
  },
  {
    level: 0, order: 2, slug: 'reverse-string', title: 'Reverse in Place', leetcodeName: 'reverseString',
    fn: 'reverseInPlace', params: ['chars'], mutates: 0,
    signature: 'reverseInPlace(chars: string[]): void',
    statement: `
\`chars\` is an array of single-character strings. Reverse it **in place**: change the array itself, return nothing, and use O(1) extra memory.`,
    constraints: ['`0 <= chars.length <= 10^5`', 'Each element is one printable ASCII character.'],
    hints: [
      'Какие элементы должны поменяться местами первыми?',
      'Два указателя с концов, обмен элементов.',
      'Меняй местами `chars[left]` и `chars[right]`, сдвигай указатели навстречу, пока `left < right`.',
    ],
    solution: `
### Идея

Первый элемент меняется с последним, второй — с предпоследним и так далее до середины. Обмен в JS удобно писать деструктуризацией: \`[a[i], a[j]] = [a[j], a[i]]\`. Встроенный \`chars.reverse()\` делает то же самое, но цель упражнения — шаблон двух указателей.`,
    code: `export function reverseInPlace(chars) {
  let left = 0;
  let right = chars.length - 1;
  while (left < right) {
    [chars[left], chars[right]] = [chars[right], chars[left]];
    left++;
    right--;
  }
}`,
    why: 'Каждая итерация ставит на финальные места пару симметричных элементов, а внутренняя часть ещё не тронута. Когда указатели встречаются, все пары обменяны.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Вернуть новый массив вместо изменения исходного.',
      'Идти до конца массива, а не до середины: каждая пара поменяется дважды, и массив вернётся к исходному виду.',
    ],
    cases: [
      { name: 'example-word', example: true, args: [['c', 'o', 'd', 'e']], expected: ['e', 'd', 'o', 'c'] },
      { name: 'example-single', example: true, args: [['x']], expected: ['x'] },
      { name: 'two', args: [['a', 'b']], expected: ['b', 'a'] },
      { name: 'empty', args: [[]], expected: [] },
      { name: 'odd-length', args: [['1', '2', '3']], expected: ['3', '2', '1'] },
    ],
    check: (c) => [...c].reverse(),
  },
  {
    level: 0, order: 3, slug: 'sort-array-by-parity', title: 'Evens First', leetcodeName: 'sortArrayByParity',
    fn: 'evensFirst', params: ['nums'],
    signature: 'evensFirst(nums: number[]): number[]',
    statement: `
Rearrange \`nums\` so that all even numbers come before all odd numbers, and return the array. The order inside the even group and inside the odd group does not matter, so several answers can be correct. Try to do it in place.`,
    constraints: ['`1 <= nums.length <= 10^5`', '`0 <= nums[i] <= 10^9`'],
    hints: [
      'Где должны оказаться чётные числа? Что делать с нечётным числом, стоящим слева?',
      'Два указателя с концов: левый ищет нечётное, правый — чётное.',
      'Пока `left < right`: если слева чётное — сдвинь `left`; если справа нечётное — сдвинь `right`; иначе поменяй их местами.',
    ],
    solution: `
### Идея

Левый указатель отвечает за зону чётных, правый — за зону нечётных. Если слева уже чётное, оно на месте. Если справа уже нечётное — тоже. Иначе слева нечётное, а справа чётное: меняем их, и оба встают на свои места. Это разбиение (partition) — тот же приём, что внутри Quick Sort из W2.`,
    code: `export function evensFirst(nums) {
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
}`,
    why: 'Инвариант: всё левее `left` — чётные, всё правее `right` — нечётные. Каждая ветка сохраняет его и сдвигает хотя бы один указатель, так что к встрече указателей массив разбит полностью.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Сортировка с компаратором по чётности: верно, но O(n log n).',
      'Сравнивать с ожидаемым ответом один-в-один: правильных ответов несколько.',
    ],
    cases: [
      { name: 'example-mixed', example: true, args: [[7, 2, 9, 4, 6]], note: 'Any order inside the groups is accepted, for example `[4, 2, 6, 9, 7]`.' },
      { name: 'example-all-odd', example: true, args: [[1, 3]] },
      { name: 'single-even', args: [[8]] },
      { name: 'already-split', args: [[2, 4, 1]] },
      { name: 'zeros', args: [[0, 1, 0]] },
    ],
    validate: (args, out) => {
      const [nums] = args;
      const firstOdd = out.findIndex((x) => x % 2 === 1);
      const okOrder = firstOdd === -1 || out.slice(firstOdd).every((x) => x % 2 === 1);
      return okOrder && JSON.stringify([...out].sort((a, b) => a - b)) === JSON.stringify([...nums].sort((a, b) => a - b));
    },
    check: () => null,
  },

  // ---------- L1: лёгкие ----------
  {
    level: 1, order: 1, slug: 'move-zeroes', title: 'Push Empty Slots Back', leetcodeName: 'moveZeroes',
    fn: 'pushZerosBack', params: ['slots'], mutates: 0,
    signature: 'pushZerosBack(slots: number[]): void',
    statement: `
A parking row is the array \`slots\`: \`0\` is an empty slot, any other number is a car's ID. Move all empty slots to the end **in place**, keeping the cars in their original relative order. Return nothing.`,
    constraints: ['`1 <= slots.length <= 10^5`', '`-2^31 <= slots[i] <= 2^31 - 1`'],
    hints: [
      'Куда должна встать первая машина? А вторая?',
      'Два указателя «читатель и писатель»: один идёт по всем элементам, другой показывает, куда писать следующую машину.',
      'Переписывай каждую ненулевую машину в позицию `write` и увеличивай `write`; в конце заполни остаток нулями.',
    ],
    solution: `
### Идея

\`read\` проходит массив целиком, \`write\` указывает на первую свободную позицию для машины. Ненулевой элемент копируем в \`write\` и сдвигаем \`write\`. Порядок машин сохраняется, потому что копируем слева направо. Хвост от \`write\` до конца заполняем нулями.`,
    code: `export function pushZerosBack(slots) {
  let write = 0;
  for (let read = 0; read < slots.length; read++) {
    if (slots[read] !== 0) slots[write++] = slots[read];
  }
  while (write < slots.length) slots[write++] = 0;
}`,
    why: 'Инвариант: `slots[0..write)` — все машины из `slots[0..read)` в исходном порядке. Писатель никогда не обгоняет читателя, поэтому ничего не затирается до прочтения.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      '`splice` нуля и `push(0)` в цикле: каждый `splice` сдвигает массив, итого O(n²), а индексы съезжают.',
      'Менять местами без сохранения порядка машин: условие требует исходный относительный порядок.',
    ],
    cases: [
      { name: 'example-two-gaps', example: true, args: [[4, 0, 0, 7, 2]], expected: [4, 7, 2, 0, 0] },
      { name: 'example-leading-zeros', example: true, args: [[0, 0, 1]], expected: [1, 0, 0] },
      { name: 'no-zeros', args: [[5, 6]], expected: [5, 6] },
      { name: 'all-zeros', args: [[0, 0]], expected: [0, 0] },
      { name: 'negatives', args: [[-1, 0, -2]], expected: [-1, -2, 0] },
    ],
    check: (s) => [...s.filter((x) => x !== 0), ...s.filter((x) => x === 0)],
  },
  {
    level: 1, order: 2, slug: 'merge-sorted-array', title: 'Merge Into the Buffer', leetcodeName: 'merge',
    fn: 'mergeIntoBuffer', params: ['a', 'm', 'b', 'n'], mutates: 0,
    signature: 'mergeIntoBuffer(a: number[], m: number, b: number[], n: number): void',
    statement: `
\`a\` has length \`m + n\`: its first \`m\` elements are sorted in non-decreasing order, and the last \`n\` positions are filler zeros. \`b\` holds \`n\` sorted elements.

Merge \`b\` into \`a\` **in place** so that \`a\` becomes one sorted array of length \`m + n\`. Return nothing.`,
    constraints: ['`a.length == m + n`', '`0 <= m, n <= 10^5`', '`-10^9 <= a[i], b[i] <= 10^9`'],
    hints: [
      'Если заполнять `a` с начала, что случится с ещё не просмотренными элементами `a`?',
      'Три указателя и заполнение с конца: свободное место как раз в хвосте `a`.',
      'Сравни последние непросмотренные элементы `a` и `b`, больший запиши в позицию `write` с конца; когда кончится `b`, остаток `a` уже на месте.',
    ],
    solution: `
### Идея

Слияние с начала затирало бы элементы \`a\`, которые ещё не прочитаны. А в конце \`a\` свободные ячейки. Поэтому сливаем с конца: на каждом шаге самый большой из оставшихся элементов идёт в последнюю свободную позицию. Тот же приём «заполняем с конца», что в Squared Offsets (w02-03).`,
    code: `export function mergeIntoBuffer(a, m, b, n) {
  let i = m - 1;
  let j = n - 1;
  for (let write = m + n - 1; j >= 0; write--) {
    if (i >= 0 && a[i] > b[j]) a[write] = a[i--];
    else a[write] = b[j--];
  }
}`,
    why: 'Позиция `write` всегда правее или равна `i`, поэтому запись никогда не затирает непрочитанный элемент `a`. Каждый шаг ставит на место наибольший из оставшихся. Когда `b` исчерпан, оставшиеся элементы `a` уже стоят на своих местах.',
    complexity: ['Время: O(m + n).', 'Память: O(1).'],
    mistakes: [
      'Сливать с начала и затирать элементы `a`.',
      'Продолжать цикл, пока не кончится `a`, а не `b`: лишняя работа, а при неаккуратных условиях — выход за границы.',
      '`a.splice(m, n, ...b); a.sort()`: без компаратора сортировка строковая, и это O((m + n) log(m + n)).',
    ],
    cases: [
      { name: 'example-interleave', example: true, args: [[4, 9, 0, 0], 2, [1, 6], 2], expected: [1, 4, 6, 9] },
      { name: 'example-equal-values', example: true, args: [[5, 0], 1, [5], 1], expected: [5, 5] },
      { name: 'empty-a-part', args: [[0, 0], 0, [2, 3], 2], expected: [2, 3] },
      { name: 'empty-b', args: [[1, 2], 2, [], 0], expected: [1, 2] },
      { name: 'b-all-smaller', args: [[7, 8, 0, 0], 2, [-1, 0], 2], expected: [-1, 0, 7, 8] },
    ],
    check: (a, m, b) => [...a.slice(0, m), ...b].sort((x, y) => x - y),
  },
  {
    level: 1, order: 3, slug: 'remove-duplicates-from-sorted-array', title: 'Unique Readings', leetcodeName: 'removeDuplicates',
    fn: 'uniqueReadings', params: ['readings'],
    signature: 'uniqueReadings(readings: number[]): number',
    statement: `
\`readings\` is sorted in non-decreasing order and may contain repeats. Remove the repeats **in place**: move the distinct values, in order, to the front of the array and return their count \`k\`. What stays after the first \`k\` positions does not matter.

The examples show \`k\` and the first \`k\` elements after the call.`,
    constraints: ['`1 <= readings.length <= 10^5`', '`-10^4 <= readings[i] <= 10^4`'],
    hints: [
      'В отсортированном массиве повторы стоят рядом. Как понять, что значение новое?',
      'Читатель и писатель: `write` — куда ставить следующее новое значение.',
      'Значение новое, если оно отличается от последнего записанного; тогда запиши его в `write` и сдвинь `write`. Ответ — `write`.',
    ],
    solution: `
### Идея

В отсортированном массиве достаточно сравнивать текущее значение с последним записанным: если они разные, значение встречается впервые. Писатель отстаёт от читателя, поэтому перезапись ничего не теряет.`,
    code: `export function uniqueReadings(readings) {
  let write = 1;
  for (let read = 1; read < readings.length; read++) {
    if (readings[read] !== readings[write - 1]) readings[write++] = readings[read];
  }
  return write;
}`,
    why: 'Инвариант: `readings[0..write)` — различные значения из `readings[0..read)` в исходном порядке. Новое значение отличается от последнего записанного, потому что массив отсортирован и все повторы идут подряд.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Сравнивать с соседом `readings[read - 1]` после того, как писатель его перезаписал. Здесь это безопасно, но в варианте «не больше двух раз» (two-pointers-l2-3) уже нет.',
      '`new Set(readings)`: решает другую задачу — не на месте и с O(n) памяти.',
      'Вернуть сам массив вместо `k`.',
    ],
    call: (fn, [arr]) => {
      const k = fn(arr);
      return [k, arr.slice(0, k)];
    },
    showOutput: showK,
    cases: [
      { name: 'example-repeats', example: true, args: [[1, 4, 4, 7, 7, 7]], expected: [3, [1, 4, 7]] },
      { name: 'example-all-same', example: true, args: [[2, 2]], expected: [1, [2]] },
      { name: 'no-repeats', args: [[-1, 0, 3]], expected: [3, [-1, 0, 3]] },
      { name: 'single', args: [[5]], expected: [1, [5]] },
      { name: 'negatives', args: [[-3, -3, -2, -2, 0]], expected: [3, [-3, -2, 0]] },
    ],
    check: (a) => {
      const u = [...new Set(a)];
      return [u.length, u];
    },
  },
  {
    level: 1, order: 4, slug: 'is-subsequence', title: 'Hidden in the Message', leetcodeName: 'isSubsequence',
    fn: 'isHidden', params: ['code', 'message'],
    signature: 'isHidden(code: string, message: string): boolean',
    statement: `
A secret \`code\` is hidden in a \`message\` if you can delete some characters of the message (possibly none) without reordering the rest and get exactly the code.

Return \`true\` if \`code\` is hidden in \`message\`, and \`false\` otherwise.`,
    constraints: ['`0 <= code.length <= 100`', '`0 <= message.length <= 10^4`', 'Both strings consist of lowercase English letters.'],
    hints: [
      'Какой символ сообщения стоит использовать для первой буквы кода?',
      'Два указателя: по коду и по сообщению. Жадно берём первое подходящее совпадение.',
      'Идём по сообщению; если символ совпал с текущим символом кода — сдвигаем указатель кода. Ответ — дошёл ли указатель кода до конца.',
    ],
    solution: `
### Идея

Жадность: для очередной буквы кода выгодно взять самое раннее её вхождение в сообщении — так для остальных букв остаётся больше места. Поэтому один проход по сообщению с указателем на текущую букву кода.`,
    code: `export function isHidden(code, message) {
  let i = 0;
  for (let j = 0; j < message.length && i < code.length; j++) {
    if (message[j] === code[i]) i++;
  }
  return i === code.length;
}`,
    why: 'Если код можно найти в сообщении, то и с самыми ранними совпадениями тоже: замена любого совпадения на более раннее не мешает следующим буквам. Значит, жадный проход находит код всякий раз, когда это возможно.',
    complexity: ['Время: O(n), где n — длина сообщения.', 'Память: O(1).'],
    mistakes: [
      'Искать каждую букву через `indexOf` с начала сообщения: порядок букв теряется.',
      'Забыть, что пустой код спрятан в любом сообщении.',
    ],
    cases: [
      { name: 'example-hidden', example: true, args: ['cat', 'xcxaxt'], expected: true },
      { name: 'example-wrong-order', example: true, args: ['tac', 'cat'], expected: false },
      { name: 'empty-code', args: ['', 'abc'], expected: true },
      { name: 'empty-message', args: ['a', ''], expected: false },
      { name: 'repeated-letters', args: ['aa', 'aba'], expected: true },
      { name: 'not-enough-repeats', args: ['aaa', 'aba'], expected: false },
    ],
    check: (c, m) => {
      const go = (i, j) => (i === c.length ? true : j === m.length ? false : (c[i] === m[j] && go(i + 1, j + 1)) || go(i, j + 1));
      return go(0, 0);
    },
  },

  // ---------- L2: вход в medium ----------
  {
    level: 2, order: 1, slug: 'two-sum-ii-input-array-is-sorted', title: 'Sorted Pair Positions', leetcodeName: 'twoSum',
    fn: 'sortedPairPositions', params: ['nums', 'target'],
    signature: 'sortedPairPositions(nums: number[], target: number): [number, number]',
    statement: `
\`nums\` is sorted in non-decreasing order, and exactly one pair of different positions adds up to \`target\`. Return the two positions as \`[i, j]\` with \`i < j\`, **1-based**.

Use only O(1) extra memory.`,
    constraints: ['`2 <= nums.length <= 3 * 10^4`', '`-1000 <= nums[i] <= 1000`', 'Exactly one valid pair exists.'],
    hints: [
      'Это шаблон Sorted Pair Exists из разогрева, только нужно вернуть позиции.',
      'Два указателя с концов.',
      'Сумма меньше target — сдвигай левый, больше — правый, равна — верни `[left + 1, right + 1]`.',
    ],
    solution: `
### Идея

Хэш-таблица из Two Sum (w01-01) тоже работает, но тратит O(n) памяти. Массив отсортирован, значит, подходит шаблон двух указателей с концов: сумма подсказывает, какой из крайних элементов точно не в паре. Не забудь перевести индексы в счёт с единицы.`,
    code: `export function sortedPairPositions(nums, target) {
  let left = 0;
  let right = nums.length - 1;
  while (left < right) {
    const sum = nums[left] + nums[right];
    if (sum === target) return [left + 1, right + 1];
    if (sum < target) left++;
    else right--;
  }
  return [-1, -1]; // unreachable: exactly one pair exists
}`,
    why: 'Как в разогреве: при маленькой сумме левый элемент не образует пару ни с кем на отрезке, при большой — правый. Ответ единственный, поэтому указатели остановятся ровно на нём.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Вернуть индексы с нуля: условие требует счёт с единицы.',
      'Хэш-таблица: верно, но нарушает требование O(1) памяти.',
      'Бинарный поиск второго элемента для каждого первого — O(n log n), работает, но хуже.',
    ],
    cases: [
      { name: 'example-middle', example: true, args: [[1, 4, 6, 10], 10], expected: [2, 3] },
      { name: 'example-ends', example: true, args: [[-5, -2, 3, 8], 3], expected: [1, 4] },
      { name: 'zeros', args: [[0, 0, 7], 0], expected: [1, 2] },
      { name: 'adjacent-end', args: [[1, 2, 3, 9, 11], 20], expected: [4, 5] },
    ],
    check: (a, t) => {
      for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] + a[j] === t) return [i + 1, j + 1];
      return null;
    },
  },
  {
    level: 2, order: 2, slug: 'boats-to-save-people', title: 'Kayak Rental', leetcodeName: 'numRescueBoats',
    fn: 'minKayaks', params: ['weights', 'limit'],
    signature: 'minKayaks(weights: number[], limit: number): number',
    statement: `
A group rents kayaks. Each kayak carries at most two people, and their total weight must not exceed \`limit\`. \`weights[i]\` is the weight of person \`i\`; nobody is heavier than \`limit\`.

Return the minimum number of kayaks needed for the whole group.`,
    constraints: ['`1 <= weights.length <= 5 * 10^4`', '`1 <= weights[i] <= limit <= 3 * 10^4`'],
    hints: [
      'С кем выгоднее всего посадить самого тяжёлого человека?',
      'Сортировка и два указателя: самый лёгкий и самый тяжёлый.',
      'Тяжёлый плывёт всегда. Если лёгкий помещается к нему — сажай обоих и сдвигай оба указателя, иначе тяжёлый плывёт один. Считай каяки.',
    ],
    solution: `
### Идея

Самый тяжёлый человек точно занимает каяк. Посадить к нему стоит самого лёгкого: если не влезает лёгкий, не влезет никто. Если влезает — выгоднее отдать его именно тяжёлому, чем кому-то, кто и так поместился бы с другими. Сортируем с компаратором и идём двумя указателями.`,
    code: `export function minKayaks(weights, limit) {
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
}`,
    why: 'Жадный выбор безопасен: в любом оптимальном решении можно поменять напарника самого тяжёлого на самого лёгкого, не увеличив число каяков. Значит, каждый шаг не хуже оптимального, и в сумме получается минимум.',
    complexity: ['Время: O(n log n) на сортировку, сам проход O(n).', 'Память: O(n) на копию; O(1), если сортировать вход на месте.'],
    mistakes: [
      '`sort()` без компаратора: веса сортируются как строки.',
      '`light < heavy` вместо `<=`: последний человек без пары не получает каяк.',
      'Сажать вместе двух самых лёгких: это не минимизирует общее число каяков.',
    ],
    cases: [
      { name: 'example-three', example: true, args: [[70, 50, 80, 50], 100], expected: 3 },
      { name: 'example-one-pair', example: true, args: [[40, 60], 100], expected: 1 },
      { name: 'all-alone', args: [[90, 90, 90], 100], expected: 3 },
      { name: 'single', args: [[5], 5], expected: 1 },
      { name: 'all-pairs', args: [[1, 2, 2, 1], 3], expected: 2 },
    ],
    check: (ws, limit) => {
      const n = ws.length;
      const memo = new Map();
      const go = (mask) => {
        if (mask === 0) return 0;
        if (memo.has(mask)) return memo.get(mask);
        const i = Math.clz32(0) - 1 - Math.clz32(mask & -mask) === -1 ? 0 : 31 - Math.clz32(mask & -mask);
        let best = 1 + go(mask & ~(1 << i));
        for (let j = 0; j < n; j++) if (j !== i && mask & (1 << j) && ws[i] + ws[j] <= limit) best = Math.min(best, 1 + go(mask & ~(1 << i) & ~(1 << j)));
        memo.set(mask, best);
        return best;
      };
      return go((1 << n) - 1);
    },
  },
  {
    level: 2, order: 3, slug: 'remove-duplicates-from-sorted-array-ii', title: 'At Most Twice', leetcodeName: 'removeDuplicates',
    fn: 'atMostTwice', params: ['nums'],
    signature: 'atMostTwice(nums: number[]): number',
    statement: `
\`nums\` is sorted in non-decreasing order. Rearrange it **in place** so that every value appears at most twice: keep the first two copies of each value, in order, at the front of the array, and return their count \`k\`.

The examples show \`k\` and the first \`k\` elements after the call.`,
    constraints: ['`1 <= nums.length <= 3 * 10^4`', '`-10^4 <= nums[i] <= 10^4`'],
    hints: [
      'Чем отличается от Unique Readings? Сколько последних записанных значений нужно помнить?',
      'Читатель и писатель; сравниваем с элементом на две позиции раньше писателя.',
      'Записывай `nums[read]`, если `write < 2` или `nums[read] !== nums[write − 2]`.',
    ],
    solution: `
### Идея

Обобщение Unique Readings (two-pointers-l1-3): теперь разрешены две копии. Значение можно дописать, если оно отличается от элемента, записанного две позиции назад. Если совпадает — две копии уже есть. Сравниваем именно с записанной частью: исходные элементы могли быть перезаписаны.`,
    code: `export function atMostTwice(nums) {
  let write = 0;
  for (const x of nums) {
    if (write < 2 || x !== nums[write - 2]) nums[write++] = x;
  }
  return write;
}`,
    why: 'Массив отсортирован, поэтому если `x === nums[write − 2]`, то и `nums[write − 1]` равно x — две копии уже записаны. Иначе копий меньше двух, и x можно дописать. Писатель не обгоняет читателя.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Сравнивать с исходным соседом `nums[read − 2]`: он мог быть перезаписан, и логика ломается.',
      'Счётчик повторов без сброса при смене значения.',
      'Решение через `splice` в цикле — O(n²) и сдвиги индексов.',
    ],
    call: (fn, [arr]) => {
      const k = fn(arr);
      return [k, arr.slice(0, k)];
    },
    showOutput: showK,
    cases: [
      { name: 'example-four-copies', example: true, args: [[4, 4, 4, 4, 9]], expected: [3, [4, 4, 9]] },
      { name: 'example-mixed', example: true, args: [[1, 2, 2, 2, 3, 3, 3]], expected: [5, [1, 2, 2, 3, 3]] },
      { name: 'single', args: [[5]], expected: [1, [5]] },
      { name: 'pairs-only', args: [[1, 1, 2, 2]], expected: [4, [1, 1, 2, 2]] },
      { name: 'many-triples', args: [[0, 0, 0, 1, 1, 1]], expected: [4, [0, 0, 1, 1]] },
    ],
    check: (a) => {
      const out = [];
      const cnt = new Map();
      for (const x of a) {
        const c = cnt.get(x) ?? 0;
        if (c < 2) out.push(x);
        cnt.set(x, c + 1);
      }
      return [out.length, out];
    },
  },
];
