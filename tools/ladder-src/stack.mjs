// Ladder: stack, queue and parsing (W3). Edit here, then run: node tools/build-ladder.mjs stack

export default [
  // ---------- L0: разогрев ----------
  {
    level: 0, order: 1, slug: 'stack-and-queue', title: 'Stack Simulator',
    fn: 'runStack', params: ['commands'],
    signature: 'runStack(commands: string[]): (number | null)[]',
    statement: `
Simulate a stack of integers. Each command is one of:

- \`"push x"\` — put the integer \`x\` on top;
- \`"pop"\` — remove the top element and report it;
- \`"peek"\` — report the top element without removing it.

Return the reported values in order. When \`pop\` or \`peek\` meets an empty stack, report \`null\` and change nothing. Use a plain array as the stack.`,
    constraints: ['`0 <= commands.length <= 10^4`', '`-10^9 <= x <= 10^9`'],
    hints: [
      'Какой конец массива удобен для вершины стека, чтобы операции были O(1)?',
      'Массив: `push` и `pop` работают с концом за O(1); вершина — последний элемент.',
      'Раздели команду по пробелу; для `pop` и `peek` сначала проверь, что стек не пуст.',
    ],
    solution: `
### Идея

Конец массива — вершина стека: \`push\` и \`pop\` там стоят O(1). \`peek\` — это чтение \`stack[stack.length - 1]\`. Пустой стек проверяем явно: \`pop()\` на пустом массиве возвращает \`undefined\`, а по условию нужен \`null\`.

Очередь на массиве устроена иначе: \`shift()\` сдвигает весь массив за O(n), поэтому очередь держат как массив плюс индекс головы (см. конспект «Стек»).`,
    code: `export function runStack(commands) {
  const stack = [];
  const out = [];
  for (const command of commands) {
    const [op, value] = command.split(' ');
    if (op === 'push') {
      stack.push(Number(value));
    } else if (stack.length === 0) {
      out.push(null);
    } else if (op === 'pop') {
      out.push(stack.pop());
    } else {
      out.push(stack[stack.length - 1]);
    }
  }
  return out;
}`,
    why: 'Последний элемент массива всегда — последний положенный и ещё не снятый элемент, то есть вершина стека. Каждая команда меняет массив ровно так, как определена операция.',
    complexity: ['Время: O(1) на команду, O(n) всего.', 'Память: O(n).'],
    mistakes: [
      'Вершина в начале массива: `unshift` и `shift` — O(n) на операцию.',
      'Вернуть `undefined` вместо `null` для пустого стека.',
      'Забыть `Number(value)`: в стек попадёт строка.',
    ],
    cases: [
      { name: 'example-basic', example: true, args: [['push 3', 'push 5', 'pop', 'peek']], expected: [5, 3] },
      { name: 'example-empty-pop', example: true, args: [['pop']], expected: [null] },
      { name: 'no-commands', args: [[]], expected: [] },
      { name: 'peek-twice', args: [['push 1', 'peek', 'peek', 'pop', 'pop']], expected: [1, 1, 1, null] },
      { name: 'negatives', args: [['push -2', 'push 7', 'pop', 'pop', 'peek']], expected: [7, -2, null] },
    ],
    check: (cmds) => {
      let s = '';
      const st = [];
      const out = [];
      for (const c of cmds) {
        s = c.split(' ');
        if (s[0] === 'push') st.splice(st.length, 0, +s[1]);
        else out.push(st.length ? (s[0] === 'pop' ? st.splice(-1, 1)[0] : st.at(-1)) : null);
      }
      return out;
    },
  },
  {
    level: 0, order: 2, slug: 'remove-all-adjacent-duplicates-in-string', title: 'Pop the Bubbles', leetcodeName: 'removeDuplicates',
    fn: 'popBubbles', params: ['s'],
    signature: 'popBubbles(s: string): string',
    statement: `
In a bubble game, two adjacent bubbles of the same color pop and disappear, and the neighbours of the popped pair become adjacent. This repeats while any adjacent equal pair exists.

\`s\` lists the bubble colors as letters. Return the final string after all pops (the result is the same in whatever order pairs pop).`,
    constraints: ['`0 <= s.length <= 10^5`', '`s` consists of lowercase English letters.'],
    hints: [
      'После лопания пары рядом оказываются новые соседи. Какую букву нужно сравнивать с текущей?',
      'Стек уже обработанных букв.',
      'Если вершина стека равна текущей букве — сними вершину (пара лопнула), иначе положи букву в стек. Ответ — стек, склеенный в строку.',
    ],
    solution: `
### Идея

Стек хранит пузыри, которые остались после обработки префикса. Новый пузырь может лопнуть только с последним оставшимся — вершиной стека. Совпали — снимаем вершину, иначе кладём новый пузырь.`,
    code: `export function popBubbles(s) {
  const stack = [];
  for (const ch of s) {
    if (stack.length > 0 && stack[stack.length - 1] === ch) stack.pop();
    else stack.push(ch);
  }
  return stack.join('');
}`,
    why: 'Инвариант: стек — результат всех лопаний для обработанного префикса, и в нём нет соседних одинаковых букв. Новая буква может образовать пару только с вершиной.',
    complexity: ['Время: O(n).', 'Память: O(n).'],
    mistakes: [
      '`replace` пар в цикле, пока строка меняется: O(n²) на длинных цепочках.',
      'Строка в роли стека с `slice(0, -1)`: каждое удаление копирует строку.',
    ],
    cases: [
      { name: 'example-chain', example: true, args: ['xyyxz'], expected: 'z', note: '`yy` pops, then the new pair `xx` pops, leaving `z`.' },
      { name: 'example-all-pop', example: true, args: ['aabb'], expected: '' },
      { name: 'nothing-pops', args: ['abc'], expected: 'abc' },
      { name: 'empty', args: [''], expected: '' },
      { name: 'odd-run', args: ['aaa'], expected: 'a' },
    ],
    check: (s) => {
      let prev;
      do {
        prev = s;
        s = s.replace(/(.)\1/, '');
      } while (s !== prev);
      return s;
    },
  },
  {
    level: 0, order: 3, slug: 'maximum-nesting-depth-of-the-parentheses', title: 'Deepest Bracket', leetcodeName: 'maxDepth',
    fn: 'deepestNesting', params: ['s'],
    signature: 'deepestNesting(s: string): number',
    statement: `
\`s\` is a valid arithmetic expression with digits, the operators \`+ - * /\` and parentheses. Return the maximum nesting depth of its parentheses: the largest number of pairs that enclose any single character.`,
    constraints: ['`1 <= s.length <= 100`', 'Parentheses in `s` are balanced.'],
    hints: [
      'Нужен ли здесь сам стек или достаточно знать его размер?',
      'Счётчик открытых скобок вместо стека.',
      '`(` увеличивает счётчик и обновляет максимум, `)` уменьшает; остальные символы пропускаем.',
    ],
    solution: `
### Идея

Скобки сбалансированы, поэтому стек хранил бы одни \`(\`, и важен только его размер. Размер стека — это текущая глубина. Максимум текущей глубины по всей строке и есть ответ.`,
    code: `export function deepestNesting(s) {
  let depth = 0;
  let best = 0;
  for (const ch of s) {
    if (ch === '(') {
      depth++;
      if (depth > best) best = depth;
    } else if (ch === ')') {
      depth--;
    }
  }
  return best;
}`,
    why: 'После каждой `(` счётчик равен числу открытых и ещё не закрытых пар вокруг следующего символа, то есть глубине. Максимум счётчика — наибольшая глубина.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Обновлять максимум после `)`: глубина там уже уменьшилась.',
      'Считать общее число скобок вместо вложенности.',
    ],
    cases: [
      { name: 'example-nested', example: true, args: ['((7)+(2*(3)))'], expected: 3 },
      { name: 'example-no-brackets', example: true, args: ['8'], expected: 0 },
      { name: 'side-by-side', args: ['(1)+(2)'], expected: 1 },
      { name: 'deep', args: ['((((5))))'], expected: 4 },
    ],
    check: (s) => Math.max(0, ...[...s].map((_, i) => [...s.slice(0, i + 1)].reduce((d, c) => d + (c === '(') - (c === ')'), 0))),
  },

  // ---------- L1: лёгкие ----------
  {
    level: 1, order: 1, slug: 'next-greater-element-i', title: 'Next Taller Building', leetcodeName: 'nextGreaterElement',
    fn: 'nextTaller', params: ['queries', 'heights'],
    signature: 'nextTaller(queries: number[], heights: number[]): number[]',
    statement: `
\`heights\` lists distinct building heights along a street, from west to east. \`queries\` is a subset of these heights. For every queried building, find the first building to its east that is taller and return that height, or \`-1\` if there is none. Answers go in the order of \`queries\`.`,
    constraints: ['`1 <= queries.length <= heights.length <= 1000`', 'All values in `heights` are distinct; every query occurs in `heights`.'],
    hints: [
      'Как за один проход по улице найти «следующий выше» сразу для всех зданий?',
      'Монотонный стек плюс `Map` «высота → следующий выше».',
      'Иди по `heights`; пока текущее здание выше вершины стека, снимай вершину и записывай для неё ответ — текущую высоту. Затем положи текущее в стек. Для запросов читай ответы из `Map`, по умолчанию −1.',
    ],
    solution: `
### Идея

Перебор «для каждого запроса искать справа» — O(n · m). Монотонный стек находит ответ для всех зданий за один проход: в стеке лежат здания, для которых «следующий выше» ещё не найден, по убыванию высоты. Новое здание закрывает все более низкие вершины стека.`,
    code: `export function nextTaller(queries, heights) {
  const next = new Map();
  const stack = [];
  for (const h of heights) {
    while (stack.length > 0 && stack[stack.length - 1] < h) next.set(stack.pop(), h);
    stack.push(h);
  }
  return queries.map((q) => next.get(q) ?? -1);
}`,
    why: 'Инвариант: стек убывает снизу вверх. Здание снимается в момент, когда встречается первое более высокое справа — это и есть его ответ. Оставшиеся в стеке не имеют более высоких справа.',
    complexity: ['Время: O(n + m) — каждое здание кладётся и снимается один раз.', 'Память: O(n).'],
    mistakes: [
      'Перебор вправо для каждого запроса: O(n · m), а на похожих задачах с n = 10⁵ — слишком медленно.',
      'Хранить в стеке индексы и путать их с высотами (здесь удобнее высоты, потому что они различны).',
    ],
    cases: [
      { name: 'example-two', example: true, args: [[5, 2], [2, 7, 5, 9]], expected: [9, 7] },
      { name: 'example-tallest', example: true, args: [[9], [2, 7, 5, 9]], expected: [-1] },
      { name: 'neighbours', args: [[3, 1], [3, 1, 2, 4]], expected: [4, 2] },
      { name: 'descending', args: [[4, 1], [4, 3, 2, 1]], expected: [-1, -1] },
    ],
    check: (q, h) => q.map((x) => {
      const i = h.indexOf(x);
      const t = h.slice(i + 1).find((y) => y > x);
      return t ?? -1;
    }),
  },
  {
    level: 1, order: 2, slug: 'implement-stack-using-queues', title: 'Stack From a Queue', leetcodeName: 'MyStack',
    class: 'StackFromQueue', params: [],
    signature: 'new StackFromQueue(); push(x: number): void; pop(): number; top(): number; empty(): boolean',
    statement: `
Build a stack using only queue operations: add to the back, take from the front, look at the front, and get the size. Implement:

- \`push(x)\` — put \`x\` on top;
- \`pop()\` — remove and return the top element;
- \`top()\` — return the top element;
- \`empty()\` — return whether the stack is empty.

\`pop\` and \`top\` are called only on a non-empty stack.`,
    constraints: ['`1 <= x <= 9`', 'At most 100 calls in total.'],
    hints: [
      'Очередь отдаёт самый старый элемент, а стек — самый новый. Как сделать новый элемент самым старым?',
      'Одна очередь и «прокрутка» после каждого `push`.',
      'После добавления x в конец переложи из начала в конец все элементы, кроме x: теперь x стоит первым.',
    ],
    solution: `
### Идея

Держим очередь так, чтобы её начало было вершиной стека. После \`push(x)\` элемент x оказывается в конце — прокручиваем очередь: n − 1 раз берём элемент из начала и ставим в конец. Тогда \`pop\` и \`top\` — обычные операции с началом очереди.

Очередь здесь — массив и индекс головы: \`shift()\` в JS стоит O(n).`,
    code: `class Queue {
  #items = [];
  #head = 0;

  enqueue(x) { this.#items.push(x); }
  dequeue() { return this.#items[this.#head++]; }
  front() { return this.#items[this.#head]; }
  get size() { return this.#items.length - this.#head; }
}

export class StackFromQueue {
  #q = new Queue();

  push(x) {
    this.#q.enqueue(x);
    for (let i = 1; i < this.#q.size; i++) this.#q.enqueue(this.#q.dequeue());
  }

  pop() { return this.#q.dequeue(); }

  top() { return this.#q.front(); }

  empty() { return this.#q.size === 0; }
}`,
    why: 'Инвариант: элементы в очереди идут от вершины стека к дну. Прокрутка после `push` ставит новый элемент в начало, сохраняя порядок остальных.',
    complexity: ['`push`: O(n); `pop`, `top`, `empty`: O(1).', 'Память: O(n).'],
    mistakes: [
      'Использовать `pop()` массива — это операция стека, а не очереди.',
      'Прокручивать n раз вместо n − 1: новый элемент снова уходит в конец.',
      '`shift()` для снятия с начала: O(n) на операцию в JS.',
    ],
    cases: [
      { name: 'example-basic', example: true, ops: ['StackFromQueue', 'push', 'push', 'top', 'pop', 'empty'], args: [[], [4], [9], [], [], []], expected: [null, null, null, 9, 9, false] },
      { name: 'example-drain', example: true, ops: ['StackFromQueue', 'push', 'pop', 'empty'], args: [[], [7], [], []], expected: [null, null, 7, true] },
      { name: 'three-elements', ops: ['StackFromQueue', 'push', 'push', 'push', 'pop', 'pop', 'top'], args: [[], [1], [2], [3], [], [], []], expected: [null, null, null, null, 3, 2, 1] },
    ],
    check: (ops, args) => {
      const st = [];
      return ops.map((op, i) => {
        if (i === 0) return null;
        if (op === 'push') { st.push(args[i][0]); return null; }
        if (op === 'pop') return st.pop();
        if (op === 'top') return st.at(-1);
        return st.length === 0;
      });
    },
  },
  {
    level: 1, order: 3, slug: 'remove-outermost-parentheses', title: 'Strip Outer Brackets', leetcodeName: 'removeOuterParentheses',
    fn: 'stripOuter', params: ['s'],
    signature: 'stripOuter(s: string): string',
    statement: `
\`s\` is a balanced string of \`(\` and \`)\`. Split it into primitive groups — the shortest non-empty balanced pieces that follow one another — and remove the outermost pair of brackets from every group. Return the result.`,
    constraints: ['`1 <= s.length <= 10^5`', '`s` is a balanced parentheses string.'],
    hints: [
      'Как понять, что скобка — внешняя для своей группы?',
      'Счётчик глубины вместо стека.',
      'Записывай `(` в ответ, только если до неё глубина была больше 0; записывай `)`, только если после неё глубина больше 0.',
    ],
    solution: `
### Идея

Внешняя открывающая скобка группы — та, что открывается на глубине 0; внешняя закрывающая — та, после которой глубина снова 0. Все остальные скобки оставляем. Глубина — размер воображаемого стека, хватает счётчика.`,
    code: `export function stripOuter(s) {
  let depth = 0;
  let out = '';
  for (const ch of s) {
    if (ch === '(') {
      if (depth > 0) out += ch;
      depth++;
    } else {
      depth--;
      if (depth > 0) out += ch;
    }
  }
  return out;
}`,
    why: 'Группа начинается, когда глубина 0 переходит в 1, и заканчивается, когда глубина возвращается к 0. Ровно эти две скобки не попадают в ответ.',
    complexity: ['Время: O(n) (конкатенация строк в V8 оптимизирована; для надёжности можно копить массив и `join`).', 'Память: O(n).'],
    mistakes: [
      'Проверять глубину до изменения для обеих скобок одинаково: у `)` нужно сначала уменьшить.',
      'Искать группы через `indexOf` и `slice` — легко ошибиться в границах.',
    ],
    cases: [
      { name: 'example-two-groups', example: true, args: ['(())()'], expected: '()' },
      { name: 'example-one-group', example: true, args: ['((()))'], expected: '(())' },
      { name: 'flat-inside', args: ['(()()())'], expected: '()()()' },
      { name: 'only-primitives', args: ['()()'], expected: '' },
    ],
    check: (s) => {
      let res = '';
      let d = 0;
      let start = 0;
      for (let i = 0; i < s.length; i++) {
        d += s[i] === '(' ? 1 : -1;
        if (d === 0) { res += s.slice(start + 1, i); start = i + 1; }
      }
      return res;
    },
  },
  {
    level: 1, order: 4, slug: 'backspace-string-compare', title: 'Typed With Backspaces', leetcodeName: 'backspaceCompare',
    fn: 'sameAfterTyping', params: ['a', 'b'],
    signature: 'sameAfterTyping(a: string, b: string): boolean',
    statement: `
Two people typed on a keyboard where \`#\` means backspace: it deletes the previous character, if there is one. \`a\` and \`b\` are their keystrokes. Return \`true\` if both end up with the same text.`,
    constraints: ['`1 <= a.length, b.length <= 200`', 'Strings contain lowercase letters and `#`.'],
    hints: [
      'Какой символ удаляет backspace? Какая структура данных так работает?',
      'Стек: буква — `push`, `#` — `pop`.',
      'Построй итоговый текст для обеих строк стеком и сравни. Follow-up на O(1) памяти: идти с конца и считать пропуски.',
    ],
    solution: `
### Идея

Backspace удаляет последний напечатанный символ — это \`pop\` стека. Строим итоговый текст каждой строки и сравниваем. \`#\` на пустом стеке ничего не делает — \`pop()\` пустого массива безопасен.

Вариант с O(1) памяти: идти по обеим строкам с конца, считая, сколько символов нужно пропустить из-за \`#\`, и сравнивать оставшиеся символы попарно.`,
    code: `export function sameAfterTyping(a, b) {
  return typed(a) === typed(b);
}

function typed(keys) {
  const stack = [];
  for (const ch of keys) {
    if (ch === '#') stack.pop();
    else stack.push(ch);
  }
  return stack.join('');
}`,
    why: 'Стек после обработки префикса совпадает с текстом на экране: буква дописывается в конец, `#` стирает последний символ.',
    complexity: ['Время: O(n + m).', 'Память: O(n + m); с проходом с конца — O(1).'],
    mistakes: [
      'Забыть, что `#` в начале строки ничего не стирает.',
      'Удалять символы через `slice` и строки — лишние копии.',
    ],
    cases: [
      { name: 'example-same', example: true, args: ['xy#z', 'xz'], expected: true },
      { name: 'example-leading-backspace', example: true, args: ['#a', 'a'], expected: true },
      { name: 'different', args: ['ab#', 'b'], expected: false },
      { name: 'all-erased', args: ['a##', '#'], expected: true },
    ],
    check: (a, b) => {
      const f = (s) => { let r = ''; for (const c of s) r = c === '#' ? r.slice(0, -1) : r + c; return r; };
      return f(a) === f(b);
    },
  },

  // ---------- L2: вход в medium ----------
  {
    level: 2, order: 1, slug: 'daily-temperatures', title: 'Days Until Warmer', leetcodeName: 'dailyTemperatures',
    fn: 'daysUntilWarmer', params: ['temps'],
    signature: 'daysUntilWarmer(temps: number[]): number[]',
    statement: `
\`temps[i]\` is the temperature on day \`i\`. For each day, return how many days you have to wait for a strictly warmer day, or \`0\` if no warmer day comes.`,
    constraints: ['`1 <= temps.length <= 10^5`', '`-50 <= temps[i] <= 50`'],
    hints: [
      'Это «следующий больший элемент» (stack-l1-1), только ответ — расстояние, а не значение.',
      'Монотонный стек индексов.',
      'Пока текущая температура выше температуры дня на вершине стека, сними этот день и запиши ответ `i − j`. Потом положи i.',
    ],
    solution: `
### Идея

Стек хранит индексы дней, для которых тёплый день ещё не найден; температуры этих дней убывают снизу вверх. Новый день «закрывает» все более холодные дни на вершине. Индексы нужны, чтобы посчитать расстояние.`,
    code: `export function daysUntilWarmer(temps) {
  const answer = new Array(temps.length).fill(0);
  const stack = []; // indices with decreasing temperatures
  for (let i = 0; i < temps.length; i++) {
    while (stack.length > 0 && temps[stack[stack.length - 1]] < temps[i]) {
      const j = stack.pop();
      answer[j] = i - j;
    }
    stack.push(i);
  }
  return answer;
}`,
    why: 'День снимается со стека в первый же день, который теплее него, — это и есть ответ. Дни, оставшиеся в стеке до конца, тёплого дня не дождались, и у них остаётся 0.',
    complexity: ['Время: O(n) — каждый индекс кладётся и снимается один раз.', 'Память: O(n).'],
    mistakes: [
      'Перебор вперёд для каждого дня — O(n²), на 10⁵ дней не уложиться.',
      '`<=` вместо `<`: равная температура не считается теплее.',
      'Хранить в стеке температуры вместо индексов — расстояние не посчитать.',
    ],
    cases: [
      { name: 'example-mixed', example: true, args: [[10, 8, 12, 9, 15]], expected: [2, 1, 2, 1, 0] },
      { name: 'example-flat', example: true, args: [[5, 5, 5]], expected: [0, 0, 0] },
      { name: 'single', args: [[40]], expected: [0] },
      { name: 'cooling', args: [[9, 7, 3]], expected: [0, 0, 0] },
      { name: 'warming', args: [[-3, -2, -1]], expected: [1, 1, 0] },
    ],
    check: (t) => t.map((x, i) => {
      const j = t.findIndex((y, k) => k > i && y > x);
      return j === -1 ? 0 : j - i;
    }),
  },
  {
    level: 2, order: 2, slug: 'decode-string', title: 'Expand the Template', leetcodeName: 'decodeString',
    fn: 'expandTemplate', params: ['s'],
    signature: 'expandTemplate(s: string): string',
    statement: `
A compact template uses \`k[text]\` to mean "\`text\` repeated \`k\` times". Templates can be nested, \`k\` is a positive integer that may have several digits, and letters can also stand outside any brackets.

Return the expanded string.`,
    constraints: ['`1 <= s.length <= 30`', '`s` is a valid template of lowercase letters, digits and square brackets.', 'The expanded string has at most `10^5` characters.'],
    hints: [
      'Встретив `]`, что нужно знать, чтобы раскрыть текущий блок?',
      'Стек пар «строка до блока, число повторов».',
      'Цифры копи в число. На `[` положи в стек (текущая строка, число) и начни новую строку. На `]` сними пару: строка = сохранённая + текущая.repeat(число).',
    ],
    solution: `
### Идея

Вложенность — работа для стека. Пока идём внутри блока, собираем его текст в \`current\`. На \`[\` запоминаем то, что было собрано до блока, и число повторов, и начинаем с пустой строки. На \`]\` текущий блок готов: повторяем его и приклеиваем к сохранённому префиксу. Число может быть многозначным: \`num = num * 10 + digit\`.`,
    code: `export function expandTemplate(s) {
  const stack = [];
  let current = '';
  let num = 0;
  for (const ch of s) {
    if (ch >= '0' && ch <= '9') {
      num = num * 10 + Number(ch);
    } else if (ch === '[') {
      stack.push([current, num]);
      current = '';
      num = 0;
    } else if (ch === ']') {
      const [before, times] = stack.pop();
      current = before + current.repeat(times);
    } else {
      current += ch;
    }
  }
  return current;
}`,
    why: 'Стек хранит контексты всех открытых блоков снаружи внутрь. `]` всегда закрывает самый внутренний блок, его текст в `current` уже полностью раскрыт, поэтому повторение даёт верный результат.',
    complexity: ['Время: O(длина результата).', 'Память: O(длина результата).'],
    mistakes: [
      'Читать число как одну цифру: `10[q]` раскроется как `0[q]`.',
      'Не обнулять `num` после `[`.',
      'Рекурсивный разбор без возврата позиции — легко потерять, где закончился вложенный блок.',
    ],
    cases: [
      { name: 'example-tail-letter', example: true, args: ['2[xy]z'], expected: 'xyxyz' },
      { name: 'example-nested', example: true, args: ['2[k3[ab]]'], expected: 'kabababkababab' },
      { name: 'multi-digit', args: ['10[q]'], expected: 'qqqqqqqqqq' },
      { name: 'no-brackets', args: ['ab'], expected: 'ab' },
      { name: 'siblings', args: ['a2[b]c2[d]'], expected: 'abbcdd' },
    ],
    check: (s) => {
      let prev;
      do {
        prev = s;
        s = s.replace(/(\d+)\[([a-z]*)\]/, (_, k, t) => t.repeat(+k));
      } while (s !== prev);
      return s;
    },
  },
  {
    level: 2, order: 3, slug: 'asteroid-collision', title: 'Colliding Carts', leetcodeName: 'asteroidCollision',
    fn: 'afterCollisions', params: ['carts'],
    signature: 'afterCollisions(carts: number[]): number[]',
    statement: `
Carts stand on a track in the order of \`carts\`. The absolute value is a cart's mass, the sign is its direction: positive moves right, negative moves left. All carts move at the same speed.

When two carts meet, the lighter one is destroyed; equal masses destroy each other. Carts moving in the same direction never meet. Return the carts left after all collisions, in track order.`,
    constraints: ['`2 <= carts.length <= 10^4`', '`-1000 <= carts[i] <= 1000`', '`carts[i] != 0`'],
    hints: [
      'Какие пары тележек вообще могут встретиться?',
      'Стек выживших тележек слева.',
      'Тележка влево сталкивается с вершинами стека, идущими вправо: пока вершина положительная и легче — снимай её; равная — сними и уничтожь текущую; тяжелее — текущая погибает. Если выжила — положи в стек.',
    ],
    solution: `
### Идея

Встретиться могут только тележка, идущая вправо, и тележка правее неё, идущая влево. Стек хранит выживших слева направо. Новая тележка вправо просто кладётся. Тележка влево сталкивается с вершинами стека, пока там идут тележки вправо, и либо уничтожает их, либо погибает.`,
    code: `export function afterCollisions(carts) {
  const stack = [];
  for (const cart of carts) {
    let alive = true;
    while (alive && cart < 0 && stack.length > 0 && stack[stack.length - 1] > 0) {
      const top = stack[stack.length - 1];
      if (top < -cart) {
        stack.pop();
      } else {
        if (top === -cart) stack.pop();
        alive = false;
      }
    }
    if (alive) stack.push(cart);
  }
  return stack;
}`,
    why: 'Инвариант: в стеке нет пары, которая ещё столкнётся, — то есть нет «вправо», за которым идёт «влево». Новая тележка восстанавливает инвариант: сталкивается только с вершинами, идущими вправо, и только пока она жива.',
    complexity: ['Время: O(n) — каждая тележка кладётся и снимается один раз.', 'Память: O(n).'],
    mistakes: [
      'Считать, что сталкиваются «влево» и «вправо» в любом порядке: `[-3, 3]` разъезжаются.',
      'Забыть, что при равной массе гибнут обе.',
      'Обрабатывать только одно столкновение для новой тележки: она может уничтожить несколько.',
    ],
    cases: [
      { name: 'example-left-wins', example: true, args: [[4, -7, 7]], expected: [-7, 7], note: '`-7` destroys `4`; the last `7` moves right, away from `-7`.' },
      { name: 'right-survives', args: [[4, 7, -6]], expected: [4, 7] },
      { name: 'example-moving-apart', example: true, args: [[-3, 3]], expected: [-3, 3] },
      { name: 'equal-masses', args: [[6, -6, 2]], expected: [2] },
      { name: 'left-wins-all', args: [[1, 2, -5]], expected: [-5] },
      { name: 'chain', args: [[3, 5, -4, -6, 2]], expected: [-6, 2] },
    ],
    check: (c) => {
      const a = [...c];
      let changed = true;
      while (changed) {
        changed = false;
        for (let i = 0; i + 1 < a.length; i++) {
          if (a[i] > 0 && a[i + 1] < 0) {
            const l = a[i];
            const r = -a[i + 1];
            if (l > r) a.splice(i + 1, 1);
            else if (l < r) a.splice(i, 1);
            else a.splice(i, 2);
            changed = true;
            break;
          }
        }
      }
      return a;
    },
  },
  {
    level: 2, order: 4, slug: 'simplify-path', title: 'Normalize the Path', leetcodeName: 'simplifyPath',
    fn: 'normalizePath', params: ['path'],
    signature: 'normalizePath(path: string): string',
    statement: `
\`path\` is an absolute Unix-style path. Return its canonical form:

- it starts with a single \`/\`, and directory names are separated by single slashes;
- it has no trailing slash, except for the root \`/\` itself;
- \`.\` means the current directory and is dropped; \`..\` moves to the parent directory, and at the root it stays at the root;
- any other name, including \`...\`, is a regular directory name.`,
    constraints: ['`1 <= path.length <= 3000`', '`path` starts with `/` and contains letters, digits, `.`, `/` and `_`.'],
    hints: [
      'Как разбить путь на части и какие части что делают?',
      'Стек имён каталогов.',
      'Раздели по `/`; пустые части и `.` пропусти, `..` — `pop`, остальное — `push`. Ответ — `/` + стек через `/`.',
    ],
    solution: `
### Идея

После \`split('/')\` подряд идущие слэши дают пустые строки — их просто пропускаем. Стек хранит текущий путь от корня: обычное имя углубляется (\`push\`), \`..\` поднимается (\`pop\`, на пустом стеке ничего не делает). Знакомая фронтенду задача: так же нормализуют URL и пути импортов.`,
    code: `export function normalizePath(path) {
  const stack = [];
  for (const part of path.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') stack.pop();
    else stack.push(part);
  }
  return '/' + stack.join('/');
}`,
    why: 'Стек после обработки каждой части — канонический путь до текущего каталога. Пустые части и `.` его не меняют, `..` убирает последний каталог, имя добавляет новый.',
    complexity: ['Время: O(n).', 'Память: O(n).'],
    mistakes: [
      'Считать `...` специальным именем: это обычный каталог.',
      'Не обработать `..` в корне.',
      'Оставить завершающий слэш или двойные слэши в ответе.',
    ],
    cases: [
      { name: 'example-mixed', example: true, args: ['/app//src/./components/../hooks/'], expected: '/app/src/hooks' },
      { name: 'example-above-root', example: true, args: ['/../..'], expected: '/' },
      { name: 'three-dots', args: ['/a/.../b'], expected: '/a/.../b' },
      { name: 'root', args: ['/'], expected: '/' },
      { name: 'underscore-names', args: ['/x_1/./y_2/..'], expected: '/x_1' },
    ],
    check: (p) => {
      const parts = [];
      p.split('/').forEach((x) => { if (x === '..') parts.length = Math.max(0, parts.length - 1); else if (x && x !== '.') parts[parts.length] = x; });
      return `/${parts.join('/')}`;
    },
  },
];
