// Ladder: linked lists (W3). Edit here, then run: node tools/build-ladder.mjs linked-list
// Cases store lists as arrays; `call` turns them into ListNode chains and back.

import { arrayToList, listToArray } from '../../content/lib/serialize.js';

const listIn = (fn, args) => fn(arrayToList(args[0]), ...args.slice(1));
const listInOut = (fn, args) => listToArray(listIn(fn, args));

export default [
  // ---------- L0: разогрев ----------
  {
    level: 0, order: 1, slug: 'list-basics', title: 'Walk the Chain',
    fn: 'lengthAndSum', params: ['head'],
    signature: 'lengthAndSum(head: ListNode | null): [number, number]',
    statement: `
A singly linked list is made of \`ListNode\` objects with fields \`val\` and \`next\` (see \`lib/structures.js\`); \`head\` is its first node or \`null\` for an empty list.

Walk the list once and return a pair \`[length, sum]\`: the number of nodes and the sum of their values. Do not convert the list to an array.

In examples the list is written as an array of values from head to tail.`,
    constraints: ['`0 <= number of nodes <= 10^4`', '`-1000 <= Node.val <= 1000`'],
    hints: [
      'Как перейти от одного узла к следующему и как понять, что список кончился?',
      'Указатель `node`, который идёт от `head` по `next`, пока не станет `null`.',
      'Цикл `while (node !== null)`: увеличь счётчик, добавь `node.val` к сумме, сдвинь `node = node.next`.',
    ],
    solution: `
### Идея

Базовый обход списка: указатель начинается с \`head\` и сдвигается по \`next\`. Конец списка — \`null\`, поэтому пустой список (\`head === null\`) обрабатывается тем же циклом без отдельной ветки.

Этот цикл — каркас почти всех задач на списки: меняется только то, что делаем с текущим узлом.`,
    code: `export function lengthAndSum(head) {
  let length = 0;
  let sum = 0;
  for (let node = head; node !== null; node = node.next) {
    length++;
    sum += node.val;
  }
  return [length, sum];
}`,
    why: 'Перед каждой итерацией `node` — первый ещё не посчитанный узел, а `length` и `sum` описывают все узлы до него. Когда `node` становится `null`, посчитаны все.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Условие `node.next !== null`: последний узел не попадёт в подсчёт, а на пустом списке будет TypeError.',
      'Рекурсивный обход: на 10⁴ узлах близко к пределу стека вызовов V8.',
    ],
    cases: [
      { name: 'example-three', example: true, args: [[3, 1, 4]], expected: [3, 8] },
      { name: 'example-empty', example: true, args: [[]], expected: [0, 0] },
      { name: 'single-negative', args: [[-5]], expected: [1, -5] },
      { name: 'zero-sum', args: [[2, -2, 7, -7]], expected: [4, 0] },
    ],
    call: listIn,
    check: (a) => [a.length, a.reduce((s, x) => s + x, 0)],
  },
  {
    level: 0, order: 2, slug: 'convert-binary-number-in-a-linked-list-to-integer', title: 'Bits on a Chain', leetcodeName: 'getDecimalValue',
    fn: 'bitsToNumber', params: ['head'],
    signature: 'bitsToNumber(head: ListNode): number',
    statement: `
A sensor sends a binary number one bit at a time, most significant bit first, and the bits are stored in a singly linked list in arrival order. Return the decimal value of the number.`,
    constraints: ['`1 <= number of nodes <= 30`', '`Node.val` is `0` or `1`.'],
    hints: [
      'Ты не знаешь длину заранее. Как меняется число, когда справа дописывают ещё одну цифру?',
      'Накопитель: одно число, которое обновляется на каждом узле.',
      '`value = value * 2 + node.val` для каждого узла слева направо.',
    ],
    solution: `
### Идея

Дописать бит справа — значит умножить текущее значение на 2 и прибавить бит (как дописать десятичную цифру: умножить на 10). Поэтому длина списка не нужна: идём от головы и обновляем накопитель.`,
    code: `export function bitsToNumber(head) {
  let value = 0;
  for (let node = head; node !== null; node = node.next) {
    value = value * 2 + node.val;
  }
  return value;
}`,
    why: 'После обработки k узлов `value` равно числу, записанному первыми k битами. Новый бит сдвигает их на разряд влево и занимает младший разряд.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Сначала считать длину и степени двойки — лишний проход.',
      '`(value << 1) | bit` работает только до 31 бита: побитовые операции в JS 32-битные со знаком.',
    ],
    cases: [
      { name: 'example-six', example: true, args: [[1, 1, 0]], expected: 6 },
      { name: 'example-leading-zeros', example: true, args: [[0, 0, 1, 1]], expected: 3 },
      { name: 'one-bit', args: [[1]], expected: 1 },
      { name: 'zero', args: [[0]], expected: 0 },
      { name: 'thirty-ones', args: [Array(30).fill(1)], expected: 1073741823 },
    ],
    call: listIn,
    check: (bits) => parseInt(bits.join(''), 2),
  },
  {
    level: 0, order: 3, slug: 'remove-duplicates-from-sorted-list', title: 'Dedupe a Sorted Chain', leetcodeName: 'deleteDuplicates',
    fn: 'dedupeSorted', params: ['head'],
    signature: 'dedupeSorted(head: ListNode | null): ListNode | null',
    statement: `
\`head\` is a singly linked list sorted in non-decreasing order. Remove nodes so that every value appears once, keeping the list sorted, and return the head. Change \`next\` links; do not create new nodes.`,
    constraints: ['`0 <= number of nodes <= 300`', '`-100 <= Node.val <= 100`', 'The list is sorted in non-decreasing order.'],
    hints: [
      'Где в отсортированном списке стоят одинаковые значения?',
      'Один указатель `node` и перешивка `node.next`.',
      'Пока `node.next` существует: если его значение равно `node.val` — выкинь его (`node.next = node.next.next`), иначе сдвинь `node`.',
    ],
    solution: `
### Идея

В отсортированном списке дубликаты стоят подряд. Стоим на узле и смотрим на следующий: совпал — пропускаем его перешивкой \`next\` и **не сдвигаемся**, потому что за ним может быть ещё один такой же. Не совпал — идём дальше.`,
    code: `export function dedupeSorted(head) {
  let node = head;
  while (node !== null && node.next !== null) {
    if (node.next.val === node.val) node.next = node.next.next;
    else node = node.next;
  }
  return head;
}`,
    why: 'Инвариант: от `head` до `node` все значения уникальны. Узел-дубликат выбрасывается сразу, поэтому, когда `node` сдвигается, его следующий узел точно больше.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Сдвигать `node` после удаления: из трёх одинаковых подряд останутся два.',
      'Не проверить `head === null` перед обращением к `head.next`.',
    ],
    cases: [
      { name: 'example-run', example: true, args: [[2, 2, 2, 5]], expected: [2, 5] },
      { name: 'example-two-runs', example: true, args: [[1, 4, 4, 6, 6]], expected: [1, 4, 6] },
      { name: 'empty', args: [[]], expected: [] },
      { name: 'all-same', args: [[3, 3, 3]], expected: [3] },
      { name: 'negatives', args: [[-2, -2, 0, 0, 0, 9]], expected: [-2, 0, 9] },
    ],
    call: listInOut,
    check: (a) => a.filter((x, i) => i === 0 || a[i - 1] !== x),
  },

  // ---------- L1: лёгкие ----------
  {
    level: 1, order: 1, slug: 'remove-linked-list-elements', title: 'Skip the Closed Stops', leetcodeName: 'removeElements',
    fn: 'removeStops', params: ['head', 'closed'],
    signature: 'removeStops(head: ListNode | null, closed: number): ListNode | null',
    statement: `
A bus route is a singly linked list of stop numbers. Stop \`closed\` is shut for repairs and may appear several times on the route. Remove every node with value \`closed\` and return the new head (it may change, and the list may become empty).`,
    constraints: ['`0 <= number of nodes <= 10^4`', '`1 <= Node.val, closed <= 50`'],
    hints: [
      'Чем удаление первого узла отличается от удаления узла в середине?',
      'Фиктивный узел (dummy) перед головой.',
      'Создай `dummy` с `next = head`, иди указателем `prev` от `dummy`: если `prev.next.val === closed` — перешей `prev.next`, иначе сдвинь `prev`. Верни `dummy.next`.',
    ],
    solution: `
### Идея

Чтобы удалить узел, нужно изменить \`next\` у его предыдущего. У головы предыдущего нет — отсюда отдельные ветки и ошибки. Фиктивный узел \`dummy\` перед головой даёт предыдущий узел всем, и голова удаляется тем же кодом. Ответ — \`dummy.next\`.`,
    code: `import { ListNode } from '../../lib/structures.js';

export function removeStops(head, closed) {
  const dummy = new ListNode(0, head);
  let prev = dummy;
  while (prev.next !== null) {
    if (prev.next.val === closed) prev.next = prev.next.next;
    else prev = prev.next;
  }
  return dummy.next;
}`,
    why: 'Инвариант: от `dummy` до `prev` закрытых остановок нет. Каждый шаг либо выбрасывает `prev.next`, либо сдвигает `prev` на проверенный узел.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Вернуть исходный `head`, хотя его удалили.',
      'Сдвигать `prev` после удаления: подряд идущие закрытые остановки останутся.',
    ],
    cases: [
      { name: 'example-middle-and-head', example: true, args: [[5, 3, 5, 8], 5], expected: [3, 8] },
      { name: 'example-all-removed', example: true, args: [[9, 9], 9], expected: [] },
      { name: 'nothing-removed', args: [[1, 2, 3], 4], expected: [1, 2, 3] },
      { name: 'empty', args: [[], 1], expected: [] },
      { name: 'tail-run', args: [[4, 7, 7, 7], 7], expected: [4] },
    ],
    call: listInOut,
    check: (a, x) => a.filter((v) => v !== x),
  },
  {
    level: 1, order: 2, slug: 'palindrome-linked-list', title: 'Mirror Chain', leetcodeName: 'isPalindrome',
    fn: 'isMirrorChain', params: ['head'],
    signature: 'isMirrorChain(head: ListNode): boolean',
    statement: `
Return \`true\` if the values of a singly linked list read the same from head to tail and from tail to head.

Follow-up: can you do it in O(n) time and O(1) extra memory?`,
    constraints: ['`1 <= number of nodes <= 10^5`', '`0 <= Node.val <= 9`'],
    hints: [
      'Простой путь — скопировать значения в массив. Для O(1) памяти: какую половину списка нужно прочитать задом наперёд?',
      'Быстрый и медленный указатели, затем разворот второй половины.',
      'Найди середину (slow/fast), разверни список от середины, сравни узлы с начала и с конца развёрнутой половины, пока она не кончится.',
    ],
    solution: `
### 1. Массив

Скопировать значения в массив и проверить палиндром двумя указателями. O(n) памяти — для интервью нормальный первый ответ.

### 2. O(1) памяти

1. \`slow\` идёт на шаг, \`fast\` на два; когда \`fast\` дошёл до конца, \`slow\` — в середине (для нечётной длины средний узел уходит во вторую половину, сравнение его не задевает).
2. Разворачиваем список от \`slow\` (задача w03-03).
3. Сравниваем первую половину и развёрнутую вторую, пока вторая не кончится.

Хорошая привычка — вернуть список в исходный вид вторым разворотом, если вызывающий код его ещё использует.`,
    code: `export function isMirrorChain(head) {
  let slow = head;
  let fast = head;
  while (fast !== null && fast.next !== null) {
    slow = slow.next;
    fast = fast.next.next;
  }
  let left = head;
  let right = reverse(slow);
  while (right !== null) {
    if (left.val !== right.val) return false;
    left = left.next;
    right = right.next;
  }
  return true;
}

function reverse(head) {
  let prev = null;
  while (head !== null) {
    const next = head.next;
    head.next = prev;
    prev = head;
    head = next;
  }
  return prev;
}`,
    why: 'После разворота вторая половина читается с конца исходного списка. Узел первой половины, на который указывает `left`, всё ещё ведёт в середину, поэтому сравнение идёт пара за парой: k-й с начала против k-го с конца.',
    complexity: ['Время: O(n).', 'Память: O(1) (вариант с массивом — O(n)).'],
    mistakes: [
      'Сравнивать, пока не кончится `left`: в первой половине на узел больше, и `right` станет `null` раньше.',
      'Сравнивать строки `JSON.stringify` прямого и обратного массива — работает, но на интервью ждут разбор указателей.',
      'Рекурсивная проверка с конца: на 10⁵ узлах переполнит стек.',
    ],
    cases: [
      { name: 'example-odd', example: true, args: [[3, 7, 3]], expected: true },
      { name: 'example-no', example: true, args: [[4, 4, 5]], expected: false },
      { name: 'single', args: [[8]], expected: true },
      { name: 'even-yes', args: [[2, 6, 6, 2]], expected: true },
      { name: 'even-no', args: [[2, 6]], expected: false },
      { name: 'long', args: [[...Array(5e4).keys()].map((i) => i % 10).concat([...Array(5e4).keys()].map((i) => i % 10).reverse())], expected: true },
    ],
    call: listIn,
    check: (a) => a.join() === [...a].reverse().join(),
  },
  {
    level: 1, order: 3, slug: 'intersection-of-two-linked-lists', title: 'Where the Routes Merge', leetcodeName: 'getIntersectionNode',
    fn: 'mergePoint', params: ['headA', 'headB'], exampleParams: ['a', 'b', 'shared'],
    signature: 'mergePoint(headA: ListNode | null, headB: ListNode | null): ListNode | null',
    statement: `
Two singly linked lists may merge: from some node on, they share the same node objects up to the end. Return the first shared node, or \`null\` if the lists never merge. Do not change the lists.

Examples describe the lists by three arrays: list A is \`a\` followed by \`shared\`, list B is \`b\` followed by \`shared\`, and the \`shared\` part is the same nodes in both lists. Your function receives only the two heads. Equal values do not mean a shared node — compare nodes, not values.`,
    constraints: ['`0 <= a.length, b.length, shared.length <= 3 · 10^4`', '`1 <= Node.val <= 10^5`'],
    hints: [
      'Если бы списки были одинаковой длины, как найти общий узел за один проход?',
      'Выравнивание длин: либо посчитать длины, либо два указателя, которые меняют список в конце.',
      '`p` идёт по A, затем перескакивает на голову B; `q` — по B, затем на голову A. Оба пройдут `a + b + shared` шагов и встретятся на первом общем узле (или оба станут `null`).',
    ],
    solution: `
### 1. Set

Положить все узлы A в \`Set\` (узлы, не значения), идти по B до первого узла из множества. O(n + m) времени и O(n) памяти.

### 2. Два указателя, O(1) памяти

Длины частей до слияния — \`a\` и \`b\`. Указатель \`p\` проходит A (\`a + shared\`), затем начинает B и через \`b\` шагов оказывается на первом общем узле — всего \`a + shared + b\` шагов. Указатель \`q\` симметрично проходит то же число шагов. Поэтому они приходят на первый общий узел одновременно. Если общего нет, оба одновременно станут \`null\`.`,
    code: `export function mergePoint(headA, headB) {
  let p = headA;
  let q = headB;
  while (p !== q) {
    p = p === null ? headB : p.next;
    q = q === null ? headA : q.next;
  }
  return p;
}`,
    why: 'Оба указателя делают одинаковое число шагов `a + b + shared` до первого общего узла. До этого они не могут совпасть: совпадение означало бы общий узел раньше. Без общей части оба через `a + b` шагов (плюс переходы) равны `null`, и цикл заканчивается.',
    complexity: ['Время: O(n + m).', 'Память: O(1) (вариант с `Set` — O(n)).'],
    mistakes: [
      'Сравнивать значения `p.val === q.val`: одинаковые значения бывают и до слияния.',
      'Перескакивать на чужую голову с `p.next === null` вместо `p === null`: без общей части цикл не закончится.',
    ],
    cases: [
      { name: 'example-merge', example: true, args: [[3, 7], [9], [2, 6]], expected: 2 },
      { name: 'example-equal-values-not-shared', example: true, args: [[6, 2], [2], [9]], expected: 9, note: 'The `2` in list A and the `2` in list B are different nodes; the first shared node holds `9`.' },
      { name: 'no-merge', args: [[1], [5, 6], []], expected: null },
      { name: 'same-list', args: [[], [], [4]], expected: 4 },
      { name: 'both-empty', args: [[], [], []], expected: null },
      { name: 'long-tail', args: [[1, 2, 3, 4, 5], [6], [7, 8, 9]], expected: 7 },
    ],
    call: (fn, [a, b, shared]) => {
      const tail = arrayToList(shared);
      const attach = (vals) => {
        if (vals.length === 0) return tail;
        const head = arrayToList(vals);
        let last = head;
        while (last.next !== null) last = last.next;
        last.next = tail;
        return head;
      };
      const node = fn(attach(a), attach(b));
      if (node === null) return null;
      return node === tail ? node.val : 'not the first shared node';
    },
    showOutput: (v) => (v === null ? 'null' : `the node with value ${v}`),
    check: (a, b, shared) => (shared.length > 0 ? shared[0] : null),
  },

  // ---------- L2: вход в medium ----------
  {
    level: 2, order: 1, slug: 'remove-nth-node-from-end-of-list', title: 'Drop From the End', leetcodeName: 'removeNthFromEnd',
    fn: 'dropFromEnd', params: ['head', 'k'],
    signature: 'dropFromEnd(head: ListNode, k: number): ListNode | null',
    statement: `
Remove the \`k\`-th node from the end of a singly linked list (\`k = 1\` is the last node) and return the head.

Follow-up: do it in one pass.`,
    constraints: ['`1 <= number of nodes <= 30`', '`1 <= k <= number of nodes`', '`0 <= Node.val <= 100`'],
    hints: [
      'Как за один проход узнать, где стоит k-й с конца, не зная длины?',
      'Два указателя на фиксированном расстоянии плюс `dummy`.',
      'Передний указатель уходит на k шагов вперёд от `dummy`. Потом оба идут вместе, пока передний не дойдёт до последнего узла. Задний стоит перед удаляемым — перешей его `next`.',
    ],
    solution: `
### 1. Два прохода

Посчитать длину \`n\`, затем дойти до узла номер \`n − k\` (перед удаляемым) и перешить ссылку.

### 2. Один проход

Держим два указателя с разрывом k узлов. Когда передний стоит на последнем узле, задний — ровно перед k-м с конца. \`dummy\` перед головой нужен на случай \`k = n\`: удаляется голова, и у неё нет предыдущего узла.`,
    code: `import { ListNode } from '../../lib/structures.js';

export function dropFromEnd(head, k) {
  const dummy = new ListNode(0, head);
  let front = dummy;
  let back = dummy;
  for (let i = 0; i < k; i++) front = front.next;
  while (front.next !== null) {
    front = front.next;
    back = back.next;
  }
  back.next = back.next.next;
  return dummy.next;
}`,
    why: 'Между `back` и `front` всегда k узлов. Когда `front` — последний узел, после `back` идут ровно k узлов, и первый из них — k-й с конца.',
    complexity: ['Время: O(n), один проход.', 'Память: O(1).'],
    mistakes: [
      'Без `dummy`: при `k = n` (удалить голову) код падает или удаляет не тот узел.',
      'Ошибка на единицу в разрыве: проверь на списке из одного узла с `k = 1`.',
    ],
    cases: [
      { name: 'example-head', example: true, args: [[6, 7, 8, 9], 4], expected: [7, 8, 9] },
      { name: 'example-tail', example: true, args: [[6, 7, 8, 9], 1], expected: [6, 7, 8] },
      { name: 'only-node', args: [[3], 1], expected: [] },
      { name: 'middle', args: [[1, 2, 3, 4, 5], 3], expected: [1, 2, 4, 5] },
    ],
    call: listInOut,
    check: (a, k) => a.filter((_, i) => i !== a.length - k),
  },
  {
    level: 2, order: 2, slug: 'add-two-numbers', title: 'Add Reversed Digits', leetcodeName: 'addTwoNumbers',
    fn: 'addReversed', params: ['l1', 'l2'],
    signature: 'addReversed(l1: ListNode, l2: ListNode): ListNode',
    statement: `
Two non-negative integers are stored as singly linked lists of digits in reverse order: the head holds the ones digit. Return their sum as a list in the same format. The numbers can have up to 100 digits, so do not convert them to \`Number\`.`,
    constraints: ['`1 <= number of nodes in each list <= 100`', '`0 <= Node.val <= 9`', 'No leading zeros, except the number 0 itself.'],
    hints: [
      'Как складывают числа столбиком и почему обратный порядок цифр здесь удобен?',
      'Два указателя, перенос (carry) и `dummy` для результата.',
      'Пока есть цифры хотя бы в одном списке или перенос: сумма = цифра1 + цифра2 + carry, новый узел `sum % 10`, `carry = Math.floor(sum / 10)`.',
    ],
    solution: `
### Идея

Сложение столбиком идёт от младших разрядов — а они как раз в голове списков. Идём по обоим спискам одновременно; если один кончился, его цифра — 0. Перенос после последних цифр даёт ещё один узел.

Перевод в \`Number\` ломается после 2⁵³ (≈ 16 цифр), а через \`BigInt\` — работает, но обходит суть задачи.`,
    code: `import { ListNode } from '../../lib/structures.js';

export function addReversed(l1, l2) {
  const dummy = new ListNode(0);
  let tail = dummy;
  let carry = 0;
  while (l1 !== null || l2 !== null || carry > 0) {
    const sum = (l1?.val ?? 0) + (l2?.val ?? 0) + carry;
    tail.next = new ListNode(sum % 10);
    tail = tail.next;
    carry = Math.floor(sum / 10);
    l1 = l1?.next ?? null;
    l2 = l2?.next ?? null;
  }
  return dummy.next;
}`,
    why: 'После k шагов построенные k узлов — младшие k цифр суммы, а `carry` — перенос в следующий разряд. Цикл не заканчивается, пока остаётся хоть одна цифра или перенос.',
    complexity: ['Время: O(max(n, m)).', 'Память: O(max(n, m)) на результат.'],
    mistakes: [
      'Забыть последний перенос: `[9,9] + [1]` даст `[0,0]` вместо `[0,0,1]`.',
      'Перевести списки в `Number`: на длинных числах теряется точность.',
    ],
    cases: [
      { name: 'example-carry-once', example: true, args: [[5, 1], [7, 2]], expected: [2, 4], note: '15 + 27 = 42.' },
      { name: 'example-final-carry', example: true, args: [[9, 9], [1]], expected: [0, 0, 1], note: '99 + 1 = 100.' },
      { name: 'different-lengths', args: [[0], [3, 4]], expected: [3, 4] },
      { name: 'long-numbers', args: [Array(60).fill(9), [1]], expected: [...Array(60).fill(0), 1] },
    ],
    call: (fn, [a, b]) => listToArray(fn(arrayToList(a), arrayToList(b))),
    check: (a, b) => {
      const n = BigInt([...a].reverse().join('')) + BigInt([...b].reverse().join(''));
      return [...n.toString()].reverse().map(Number);
    },
  },
  {
    level: 2, order: 3, slug: 'swap-nodes-in-pairs', title: 'Swap Neighbours', leetcodeName: 'swapPairs',
    fn: 'swapNeighbours', params: ['head'],
    signature: 'swapNeighbours(head: ListNode | null): ListNode | null',
    statement: `
Swap every two adjacent nodes of a singly linked list — the 1st with the 2nd, the 3rd with the 4th, and so on — and return the new head. A last node without a pair stays in place. Rearrange the nodes themselves; changing \`val\` fields is not allowed.`,
    constraints: ['`0 <= number of nodes <= 100`', '`0 <= Node.val <= 100`'],
    hints: [
      'Сколько ссылок `next` меняется при обмене одной пары и чья ссылка указывает на эту пару?',
      '`dummy` и указатель `prev` на узел перед текущей парой.',
      'Пара `first = prev.next`, `second = first.next`: `first.next = second.next`, `second.next = first`, `prev.next = second`; затем `prev = first`.',
    ],
    solution: `
### Идея

Обмен пары меняет три ссылки: у узла перед парой, у первого и у второго узла пары. Узел перед первой парой — \`dummy\`. После обмена \`first\` стоит вторым, он и становится «узлом перед следующей парой».

Рисуй стрелки на бумаге: в задачах на перешивку порядок присваиваний — главный источник ошибок.`,
    code: `import { ListNode } from '../../lib/structures.js';

export function swapNeighbours(head) {
  const dummy = new ListNode(0, head);
  let prev = dummy;
  while (prev.next !== null && prev.next.next !== null) {
    const first = prev.next;
    const second = first.next;
    first.next = second.next;
    second.next = first;
    prev.next = second;
    prev = first;
  }
  return dummy.next;
}`,
    why: 'Инвариант: до `prev` включительно все пары уже обменяны, а `prev.next` — начало необработанной части. Три присваивания обменивают одну пару и сохраняют связь с остатком списка.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Порядок присваиваний: если сначала `second.next = first`, ссылка на остаток списка теряется.',
      'Менять местами `val` вместо узлов — запрещено условием.',
    ],
    cases: [
      { name: 'example-odd', example: true, args: [[5, 6, 7, 8, 9]], expected: [6, 5, 8, 7, 9] },
      { name: 'example-pair', example: true, args: [[4, 2]], expected: [2, 4] },
      { name: 'empty', args: [[]], expected: [] },
      { name: 'single', args: [[1]], expected: [1] },
    ],
    call: (fn, [a]) => {
      const head = arrayToList(a);
      const nodes = [];
      for (let n = head; n; n = n.next) nodes.push([n, n.val]);
      const out = listToArray(fn(head));
      if (nodes.some(([n, v]) => n.val !== v)) return 'values were changed';
      return out;
    },
    check: (a) => a.map((_, i) => (i % 2 === 0 ? (a[i + 1] ?? a[i]) : a[i - 1])),
  },
  {
    level: 2, order: 4, slug: 'odd-even-linked-list', title: 'Odd Positions First', leetcodeName: 'oddEvenList',
    fn: 'oddPositionsFirst', params: ['head'],
    signature: 'oddPositionsFirst(head: ListNode | null): ListNode | null',
    statement: `
Reorder a singly linked list so that all nodes at odd positions (1st, 3rd, 5th, …) come first, followed by all nodes at even positions. Keep the relative order inside each group. Positions count from 1 and do not depend on values. Use O(1) extra memory.`,
    constraints: ['`0 <= number of nodes <= 10^4`', '`-10^6 <= Node.val <= 10^6`'],
    hints: [
      'Можно ли собрать две отдельные цепочки и потом их склеить?',
      'Два хвоста: `odd` и `even`, плюс запомненная голова чётной цепочки.',
      'Пока у `even` есть следующий: `odd.next = even.next`, `odd = odd.next`, `even.next = odd.next`, `even = even.next`. В конце `odd.next = evenHead`.',
    ],
    solution: `
### Идея

Расплетаем список на две цепочки: нечётные позиции и чётные. Узлы идут через один, поэтому каждый хвост цепляет узел, следующий за другим хвостом. Голову чётной цепочки запоминаем заранее и приклеиваем её к хвосту нечётной.`,
    code: `export function oddPositionsFirst(head) {
  if (head === null) return null;
  let odd = head;
  let even = head.next;
  const evenHead = even;
  while (even !== null && even.next !== null) {
    odd.next = even.next;
    odd = odd.next;
    even.next = odd.next;
    even = even.next;
  }
  odd.next = evenHead;
  return head;
}`,
    why: 'Инвариант: `odd` — хвост цепочки нечётных позиций, `even` — хвост чётных, и `even.next` — первый необработанный узел (он на нечётной позиции). Каждая итерация переносит один нечётный и один чётный узел в свои цепочки.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Делить по чётности значений, а не позиций.',
      'Не запомнить `evenHead`: после перешивки до чётной цепочки не добраться.',
      'Условие цикла только `even !== null`: на нечётной длине упадёт на `even.next.next`.',
    ],
    cases: [
      { name: 'example-even-length', example: true, args: [[10, 20, 30, 40]], expected: [10, 30, 20, 40] },
      { name: 'example-odd-length', example: true, args: [[9, 1, 9]], expected: [9, 9, 1] },
      { name: 'pair', args: [[7, 8]], expected: [7, 8] },
      { name: 'empty', args: [[]], expected: [] },
      { name: 'five', args: [[5, 4, 3, 2, 1]], expected: [5, 3, 1, 4, 2] },
    ],
    call: listInOut,
    check: (a) => [...a.filter((_, i) => i % 2 === 0), ...a.filter((_, i) => i % 2 === 1)],
  },
];
