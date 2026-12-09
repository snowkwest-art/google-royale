// Ladder: intervals (W5). Edit here, then run: node tools/build-ladder.mjs intervals

const covered = (intervals) => {
  const points = new Set();
  for (const [s, e] of intervals) for (let x = s; x <= e; x++) points.add(x);
  return points;
};
const subsets = (arr) => arr.reduce((acc, x) => acc.concat(acc.map((s) => [...s, x])), [[]]);

export default [
  // ---------- L0: разогрев ----------
  {
    level: 0, order: 1, slug: 'intervals-overlap', title: 'Common Time',
    fn: 'commonTime', params: ['a', 'b'],
    signature: 'commonTime(a: [number, number], b: [number, number]): [number, number] | null',
    statement: `
Two colleagues each have one free slot: \`a = [start, end]\` and \`b = [start, end]\`, both ends inclusive (minutes of the day).

Return the slot when both are free, as \`[start, end]\`, or \`null\` if the slots do not share a single minute. Slots that only touch, like \`[1, 4]\` and \`[4, 9]\`, share minute 4.`,
    constraints: ['`0 <= start <= end <= 1440` for both slots'],
    hints: [
      'Как выглядит общий отрезок двух отрезков, если он есть? Чем определяются его начало и конец?',
      'Пересечение — от большего из начал до меньшего из концов.',
      'Посчитай `start = max(a[0], b[0])` и `end = min(a[1], b[1])`; если `start <= end` — это ответ, иначе `null`.',
    ],
    solution: `
### Идея

Общая минута должна быть не раньше обоих начал и не позже обоих концов. Поэтому пересечение — \`[max(начал), min(концов)]\`, и оно пусто ровно тогда, когда это начало больше конца. Та же формула даёт проверку «пересекаются ли»: \`a[0] <= b[1] && b[0] <= a[1]\` (шаблон 1 конспекта «Интервалы»).`,
    code: `export function commonTime(a, b) {
  const start = Math.max(a[0], b[0]);
  const end = Math.min(a[1], b[1]);
  return start <= end ? [start, end] : null;
}`,
    why: 'Минута x свободна у обоих, когда `a[0] <= x <= a[1]` и `b[0] <= x <= b[1]`, то есть `max(a[0], b[0]) <= x <= min(a[1], b[1])`. Такие x есть, только если левая граница не больше правой.',
    complexity: ['Время: O(1).', 'Память: O(1).'],
    mistakes: [
      'Перебирать четыре случая взаимного расположения вручную: легко пропустить вложенный отрезок.',
      '`start < end` вместо `<=`: касающиеся слоты `[1, 4]` и `[4, 9]` потеряют общую минуту 4.',
      'Проверять только `a[0] <= b[1]`: если b целиком левее a, условие истинно, а пересечения нет.',
    ],
    cases: [
      { name: 'example-overlap', example: true, args: [[60, 120], [90, 180]], expected: [90, 120] },
      { name: 'example-touch', example: true, args: [[1, 4], [4, 9]], expected: [4, 4] },
      { name: 'example-apart', example: true, args: [[10, 20], [30, 40]], expected: null },
      { name: 'nested', args: [[0, 100], [20, 30]], expected: [20, 30] },
      { name: 'b-left-of-a', args: [[50, 60], [10, 20]], expected: null },
      { name: 'same', args: [[5, 5], [5, 5]], expected: [5, 5] },
    ],
    check: (a, b) => {
      const both = [...covered([a])].filter((x) => covered([b]).has(x));
      return both.length ? [Math.min(...both), Math.max(...both)] : null;
    },
  },
  {
    level: 0, order: 2, slug: 'summary-ranges', title: 'Seat Ranges', leetcodeName: 'summaryRanges',
    fn: 'seatRanges', params: ['seats'],
    signature: 'seatRanges(seats: number[]): string[]',
    statement: `
A theatre sold the seats listed in \`seats\`: distinct numbers in increasing order. The box office prints them compactly: every maximal run of consecutive seats \`a, a + 1, …, b\` becomes \`"a->b"\`, and a run of one seat becomes \`"a"\`.

Return the list of runs in order.`,
    constraints: ['`0 <= seats.length <= 20`', '`-2^31 <= seats[i] <= 2^31 - 1`', '`seats` is strictly increasing.'],
    hints: [
      'Где кончается одна серия и начинается другая?',
      'Один проход с запоминанием начала текущей серии.',
      'Запомни `start = seats[i]`; пока следующий элемент на 1 больше текущего — иди дальше. Затем запиши `"start"` или `"start->end"` и начни новую серию.',
    ],
    solution: `
### Идея

Серия рвётся ровно там, где соседние числа отличаются больше чем на 1. Идём по массиву, держим начало текущей серии и закрываем её, когда следующее число не продолжает её (или массив кончился). Это интервалы «наоборот»: из точек собираем отрезки.`,
    code: `export function seatRanges(seats) {
  const out = [];
  let i = 0;
  while (i < seats.length) {
    const start = seats[i];
    while (i + 1 < seats.length && seats[i + 1] === seats[i] + 1) i++;
    out.push(start === seats[i] ? String(start) : \`\${start}->\${seats[i]}\`);
    i++;
  }
  return out;
}`,
    why: 'Внутренний цикл доходит до последнего элемента серии, начавшейся в `start`: он останавливается на первом разрыве. Следующая итерация начинается сразу после разрыва, поэтому каждая серия выводится ровно один раз и максимальной длины.',
    complexity: ['Время: O(n).', 'Память: O(1) кроме ответа.'],
    mistakes: [
      'Забыть закрыть последнюю серию после цикла (если серия закрывается только при разрыве).',
      'Проверять `seats[i + 1] - seats[i] === 1` на больших по модулю числах в языках с переполнением; в JS числа до 2⁵³ точны.',
      'Выводить `"a->a"` для серии из одного места.',
    ],
    cases: [
      { name: 'example-mixed', example: true, args: [[0, 1, 2, 4, 5, 7]], expected: ['0->2', '4->5', '7'] },
      { name: 'example-singles-first', example: true, args: [[0, 2, 3, 4, 6, 8, 9]], expected: ['0', '2->4', '6', '8->9'] },
      { name: 'empty', args: [[]], expected: [] },
      { name: 'single', args: [[-1]], expected: ['-1'] },
      { name: 'one-run', args: [[3, 4, 5, 6]], expected: ['3->6'] },
      { name: 'negatives', args: [[-3, -2, 0, 1]], expected: ['-3->-2', '0->1'] },
    ],
    check: (seats) => {
      const runs = [];
      for (const x of seats) {
        const last = runs[runs.length - 1];
        if (last && x === last[1] + 1) last[1] = x;
        else runs.push([x, x]);
      }
      return runs.map(([a, b]) => (a === b ? `${a}` : `${a}->${b}`));
    },
  },
  {
    level: 0, order: 3, slug: 'teemo-attacking', title: 'Poison Clock', leetcodeName: 'findPoisonedDuration',
    fn: 'poisonClock', params: ['hits', 'duration'],
    signature: 'poisonClock(hits: number[], duration: number): number',
    statement: `
In a game, every hit poisons the target for \`duration\` seconds: a hit at second \`t\` keeps it poisoned during \`[t, t + duration - 1]\`. A new hit while the target is still poisoned restarts the timer instead of adding to it.

\`hits\` lists the hit times in non-decreasing order. Return the total number of seconds the target is poisoned.`,
    constraints: ['`1 <= hits.length <= 10^4`', '`0 <= hits[i] <= 10^7`', '`0 <= duration <= 10^7`', '`hits` is sorted in non-decreasing order.'],
    hints: [
      'Каждый удар даёт отрезок отравления. Как посчитать длину их объединения, если отрезки уже отсортированы?',
      'Отсортированные интервалы одинаковой длины: вклад каждого удара зависит только от времени до следующего удара.',
      'Для каждого удара, кроме последнего, прибавь `min(duration, hits[i + 1] - hits[i])`; для последнего — `duration`.',
    ],
    solution: `
### Идея

Удар в момент t даёт отрезок \`[t, t + duration − 1]\`. Отрезки уже отсортированы по началу и одной длины, так что каждый пересекается только со следующим, и его новый вклад в объединение — до начала следующего удара, но не больше \`duration\`. Это слияние из шаблона 2 конспекта «Интервалы», где считаем длину, а не сами отрезки.`,
    code: `export function poisonClock(hits, duration) {
  let total = 0;
  for (let i = 0; i < hits.length; i++) {
    const next = i + 1 < hits.length ? hits[i + 1] - hits[i] : Infinity;
    total += Math.min(duration, next);
  }
  return total;
}`,
    why: 'Секунды объединения разбиваются по ударам: секунда принадлежит последнему удару не позже неё. Удару i принадлежат секунды от `hits[i]` до начала следующего удара или до конца его действия — что раньше, то есть ровно `min(duration, hits[i + 1] - hits[i])`.',
    complexity: ['Время: O(n).', 'Память: O(1).'],
    mistakes: [
      'Сумма `duration` по всем ударам без учёта перекрытий.',
      'Забыть последний удар: он всегда даёт полные `duration` секунд.',
      'Два удара в одну секунду: разность 0, вклад первого 0 — так и должно быть.',
    ],
    cases: [
      { name: 'example-apart', example: true, args: [[1, 4], 2], expected: 4 },
      { name: 'example-overlap', example: true, args: [[1, 2], 2], expected: 3 },
      { name: 'single', args: [[5], 3], expected: 3 },
      { name: 'zero-duration', args: [[1, 2, 3], 0], expected: 0 },
      { name: 'same-second', args: [[2, 2, 2], 4], expected: 4 },
      { name: 'chain', args: [[0, 1, 2, 10], 3], expected: 8 },
    ],
    check: (hits, duration) => covered(hits.map((t) => [t, t + duration - 1])).size,
  },

  // ---------- L1: лёгкие ----------
  {
    level: 1, order: 1, slug: 'determine-if-two-events-have-conflict', title: 'Clashing Events', leetcodeName: 'haveConflict',
    fn: 'eventsClash', params: ['event1', 'event2'],
    signature: 'eventsClash(event1: [string, string], event2: [string, string]): boolean',
    statement: `
Two events on the same day are given as \`[start, end]\` with times in \`"HH:MM"\` format (24-hour clock, inclusive ends). They clash if there is at least one minute that belongs to both.

Return \`true\` if the events clash.`,
    constraints: ['Times are valid `"HH:MM"` strings from `"00:00"` to `"23:59"`.', '`start <= end` for each event.'],
    hints: [
      'Можно ли сравнивать время в формате `"HH:MM"` прямо как строки?',
      'Проверка пересечения двух отрезков: каждый начинается не позже конца другого.',
      'Верни `event1[0] <= event2[1] && event2[0] <= event1[1]` — строки одинаковой длины с ведущими нулями сравниваются лексикографически в том же порядке, что и время.',
    ],
    solution: `
### Идея

Строки \`"HH:MM"\` одинаковой длины с ведущими нулями, поэтому лексикографический порядок совпадает с порядком времени: \`"09:30" < "10:00"\`. Значит, проверка пересечения отрезков из шаблона 1 конспекта «Интервалы» работает без перевода в минуты. Если формат может быть без ведущих нулей (\`"9:30"\`), переводи в минуты: \`h * 60 + m\`.`,
    code: `export function eventsClash(event1, event2) {
  return event1[0] <= event2[1] && event2[0] <= event1[1];
}`,
    why: 'Два отрезка с включёнными концами пересекаются тогда и только тогда, когда каждый начинается не позже конца другого. Сравнение строк фиксированного формата даёт тот же результат, что сравнение минут.',
    complexity: ['Время: O(1).', 'Память: O(1).'],
    mistakes: [
      '`<` вместо `<=`: события, которые касаются (`"02:00"` и `"02:00"`), по условию конфликтуют.',
      'Сравнивать строки разной длины, например `"9:30"` и `"10:00"`: `"9:30" > "10:00"` лексикографически.',
      'Проверять только одно условие — пропускается случай, когда второе событие целиком раньше первого.',
    ],
    cases: [
      { name: 'example-touch', example: true, args: [['01:15', '02:00'], ['02:00', '03:00']], expected: true },
      { name: 'example-overlap', example: true, args: [['01:00', '02:00'], ['01:20', '03:00']], expected: true },
      { name: 'example-apart', example: true, args: [['10:00', '11:00'], ['14:00', '15:00']], expected: false },
      { name: 'second-earlier', args: [['14:00', '15:00'], ['10:00', '11:00']], expected: false },
      { name: 'nested', args: [['08:00', '18:00'], ['12:00', '12:30']], expected: true },
      { name: 'one-minute-gap', args: [['09:00', '09:59'], ['10:00', '10:30']], expected: false },
      { name: 'whole-day', args: [['00:00', '23:59'], ['23:59', '23:59']], expected: true },
    ],
    check: (e1, e2) => {
      const min = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
      return covered([[min(e1[0]), min(e1[1])]]).size + covered([[min(e2[0]), min(e2[1])]]).size
        > covered([[min(e1[0]), min(e1[1])], [min(e2[0]), min(e2[1])]]).size;
    },
  },
  {
    level: 1, order: 2, slug: 'points-that-intersect-with-cars', title: 'Parking Coverage', leetcodeName: 'numberOfPoints',
    fn: 'parkingCoverage', params: ['cars'],
    signature: 'parkingCoverage(cars: [number, number][]): number',
    statement: `
A street has parking spots numbered by integers. Each parked car covers spots \`[start, end]\`, both ends inclusive; cars may overlap on the map because the data is noisy.

Return how many distinct spots are covered by at least one car.`,
    constraints: ['`1 <= cars.length <= 100`', '`1 <= start <= end <= 100`'],
    hints: [
      'Если отрезки пересекаются, простая сумма длин посчитает общие места дважды. Как избавиться от пересечений?',
      'Слияние отрезков (сортировка по началу), затем сумма длин.',
      'Отсортируй по началу, слей пересекающиеся, сложи `end - start + 1` по слитым отрезкам. Для маленьких координат подойдёт и массив отметок.',
    ],
    solution: `
### Идея

Количество покрытых мест — длина объединения отрезков. После слияния (шаблон 2 конспекта «Интервалы») отрезки не пересекаются, и их длины можно просто сложить. Для координат до 100 работает и массив флагов на 101 место, но слияние не зависит от диапазона координат.`,
    code: `export function parkingCoverage(cars) {
  const sorted = [...cars].sort((a, b) => a[0] - b[0]);
  let total = 0;
  let curStart = -Infinity;
  let curEnd = -Infinity;
  for (const [start, end] of sorted) {
    if (start <= curEnd) {
      curEnd = Math.max(curEnd, end);
    } else {
      if (curEnd !== -Infinity) total += curEnd - curStart + 1;
      curStart = start;
      curEnd = end;
    }
  }
  return total + (curEnd - curStart + 1);
}`,
    why: 'После сортировки слияние собирает непересекающиеся объединения, и каждое место попадает ровно в одно из них. Сумма их длин (`end - start + 1` при включённых концах) — число покрытых мест.',
    complexity: ['Время: O(n log n).', 'Память: O(n) на копию.'],
    mistakes: [
      'Длина отрезка `end - start` вместо `end - start + 1`: оба конца включены.',
      'Сложить длины без слияния — общие места посчитаются дважды.',
      'Забыть добавить последний слитый отрезок после цикла.',
    ],
    cases: [
      { name: 'example-overlap', example: true, args: [[[3, 6], [1, 5], [4, 7]]], expected: 7 },
      { name: 'example-apart', example: true, args: [[[1, 3], [5, 8]]], expected: 7 },
      { name: 'single-spot', args: [[[4, 4]]], expected: 1 },
      { name: 'nested', args: [[[1, 10], [2, 3]]], expected: 10 },
      { name: 'adjacent', args: [[[1, 2], [3, 4]]], expected: 4 },
      { name: 'duplicates', args: [[[5, 9], [5, 9]]], expected: 5 },
      { name: 'unsorted-chain', args: [[[50, 60], [1, 1], [55, 70]]], expected: 22 },
    ],
    check: (cars) => covered(cars).size,
  },
  {
    level: 1, order: 3, slug: 'check-if-all-the-integers-in-a-range-are-covered', title: 'Full Shift Coverage', leetcodeName: 'isCovered',
    fn: 'shiftCovered', params: ['shifts', 'left', 'right'],
    signature: 'shiftCovered(shifts: [number, number][], left: number, right: number): boolean',
    statement: `
A help desk must be staffed every hour from \`left\` to \`right\`, inclusive. \`shifts[i] = [start, end]\` means some agent works every hour from \`start\` to \`end\`, inclusive.

Return \`true\` if every hour in \`[left, right]\` is covered by at least one shift.`,
    constraints: ['`1 <= shifts.length <= 50`', '`1 <= start <= end <= 50`', '`1 <= left <= right <= 50`'],
    hints: [
      'Достаточно найти хотя бы один непокрытый час. Как пройти по часам, не проверяя каждую смену на каждом часе заново?',
      'Сортировка смен по началу и «покрыто до» — правая граница, до которой всё уже закрыто.',
      'Держи `need = left`. Иди по сменам в порядке начала: если смена начинается не позже `need` — сдвинь `need` за её конец; если начинается позже `need` — час `need` не покрыт.',
    ],
    solution: `
### Идея

Держим первый ещё не покрытый час \`need\`. Смены идут по возрастанию начала: если смена начинается не позже \`need\`, она закрывает всё до своего конца, и \`need\` сдвигается за конец. Если начинается позже — час \`need\` уже никто не закроет, потому что следующие смены начинаются ещё позже. Это слияние из конспекта «Интервалы», но только до первой дыры.`,
    code: `export function shiftCovered(shifts, left, right) {
  const sorted = [...shifts].sort((a, b) => a[0] - b[0]);
  let need = left; // first hour not covered yet
  for (const [start, end] of sorted) {
    if (start > need) break;
    need = Math.max(need, end + 1);
    if (need > right) return true;
  }
  return need > right;
}`,
    why: 'Инвариант: все часы `[left, need − 1]` покрыты сменами, которые уже просмотрены. Смена с началом не позже `need` продлевает покрытие до своего конца. Если очередная смена начинается позже `need`, то и все следующие тоже, и час `need` остаётся непокрытым.',
    complexity: ['Время: O(n log n).', 'Память: O(n) на копию.'],
    mistakes: [
      '`need = end + 1` без `Math.max`: короткая смена внутри уже покрытого отрезка отодвинет `need` назад.',
      'Условие `start >= need` вместо `start > need`: смена, начинающаяся ровно в часе `need`, его покрывает.',
      'Не учесть, что смены могут начинаться раньше `left`: они тоже покрывают нужные часы.',
    ],
    cases: [
      { name: 'example-covered', example: true, args: [[[1, 2], [3, 4], [5, 6]], 2, 5], expected: true },
      { name: 'example-gap', example: true, args: [[[1, 10], [10, 20]], 21, 21], expected: false },
      { name: 'unsorted', args: [[[25, 42], [7, 14], [2, 32], [25, 28], [39, 49], [1, 50], [29, 45], [18, 47]], 15, 38], expected: true },
      { name: 'hole-in-middle', args: [[[1, 3], [5, 7]], 1, 7], expected: false },
      { name: 'single-hour', args: [[[4, 4]], 4, 4], expected: true },
      { name: 'starts-before-left', args: [[[1, 9]], 5, 6], expected: true },
      { name: 'short-inside-long', args: [[[1, 10], [2, 3], [11, 12]], 1, 12], expected: true },
    ],
    check: (shifts, left, right) => {
      const c = covered(shifts);
      for (let x = left; x <= right; x++) if (!c.has(x)) return false;
      return true;
    },
  },

  // ---------- L2: вход в medium ----------
  {
    level: 2, order: 1, slug: 'non-overlapping-intervals', title: 'Cancel the Fewest', leetcodeName: 'eraseOverlapIntervals',
    fn: 'cancelFewest', params: ['meetings'],
    signature: 'cancelFewest(meetings: [number, number][]): number',
    statement: `
A room has requests \`meetings[i] = [start, end]\`. Here a meeting occupies \`[start, end)\`: one meeting may start exactly when another ends.

Return the minimum number of requests to cancel so that the remaining meetings do not overlap.`,
    constraints: ['`1 <= meetings.length <= 10^5`', '`-5 * 10^4 <= start < end <= 5 * 10^4`'],
    hints: [
      'Отменить как можно меньше — значит оставить как можно больше. Какую встречу выгоднее всего оставить первой?',
      'Жадный выбор: сортировка по **концу**.',
      'Отсортируй по концу; оставляй встречу, если она начинается не раньше конца последней оставленной, иначе отменяй. Ответ — число отменённых.',
    ],
    solution: `
### Идея

Минимум отмен = n − максимум непересекающихся встреч. Максимум набирается жадно: среди всех встреч лучше всего оставить ту, что **раньше всех кончается** — она оставляет больше всего времени для остальных. Затем то же для встреч, начинающихся после неё. Это шаблон 4 конспекта «Интервалы». Касание здесь не пересечение, поэтому сравнение \`start >= lastEnd\`.

Сортировка по началу не работает: длинная встреча с ранним началом вытеснит несколько коротких.`,
    code: `export function cancelFewest(meetings) {
  const sorted = [...meetings].sort((a, b) => a[1] - b[1]);
  let kept = 0;
  let lastEnd = -Infinity;
  for (const [start, end] of sorted) {
    if (start >= lastEnd) {
      kept++;
      lastEnd = end;
    }
  }
  return meetings.length - kept;
}`,
    why: 'Обмен: в любом оптимальном наборе первую встречу можно заменить встречей с самым ранним концом — она кончается не позже, поэтому с остальными не пересечётся, а размер набора не изменится. Дальше то же рассуждение применяется к встречам, начинающимся после неё.',
    complexity: ['Время: O(n log n).', 'Память: O(n) на копию.'],
    mistakes: [
      'Сортировать по началу: на `[[1, 100], [2, 3], [4, 5]]` оставится одна встреча вместо двух.',
      '`start > lastEnd`: касающиеся встречи `[1, 2]` и `[2, 3]` по условию совместимы.',
      'Считать оставленные и вернуть их число вместо числа отменённых.',
    ],
    cases: [
      { name: 'example-one', example: true, args: [[[1, 2], [2, 3], [3, 4], [1, 3]]], expected: 1 },
      { name: 'example-same', example: true, args: [[[1, 2], [1, 2], [1, 2]]], expected: 2 },
      { name: 'example-touch', example: true, args: [[[1, 2], [2, 3]]], expected: 0 },
      { name: 'long-vs-short', args: [[[1, 100], [2, 3], [4, 5]]], expected: 1 },
      { name: 'single', args: [[[0, 1]]], expected: 0 },
      { name: 'negatives', args: [[[-5, -1], [-3, 2], [0, 4]]], expected: 1 },
      { name: 'nested-chain', args: [[[1, 10], [2, 9], [3, 8], [4, 7]]], expected: 3 },
    ],
    check: (meetings) => {
      const ok = (set) => set.every((a, i) => set.every((b, j) => i >= j || a[1] <= b[0] || b[1] <= a[0]));
      return meetings.length - Math.max(...subsets(meetings).filter(ok).map((s) => s.length));
    },
  },
  {
    level: 2, order: 2, slug: 'minimum-number-of-arrows-to-burst-balloons', title: 'Fewest Sweeps', leetcodeName: 'findMinArrowShots',
    fn: 'fewestSweeps', params: ['spans'],
    signature: 'fewestSweeps(spans: [number, number][]): number',
    statement: `
A drone inspects antennas along a road. Antenna \`i\` is visible from any point \`x\` with \`spans[i][0] <= x <= spans[i][1]\`. One stop of the drone at point \`x\` inspects every antenna visible from \`x\`.

Return the minimum number of stops needed to inspect all antennas.`,
    constraints: ['`1 <= spans.length <= 10^5`', '`-2^31 <= spans[i][0] <= spans[i][1] <= 2^31 - 1`'],
    hints: [
      'Возьми антенну, видимость которой кончается раньше всех. Где выгоднее всего поставить остановку, чтобы её охватить?',
      'Жадный выбор по концу, как в задаче о непересекающихся отрезках.',
      'Отсортируй по концу; ставь остановку в конце первой непокрытой антенны и пропускай все антенны, которые начинаются не позже этой точки.',
    ],
    solution: `
### Идея

Антенну с самым ранним концом обязательно нужно охватить, и лучшая точка для этого — её конец: она охватывает и все антенны, которые начинаются не позже. Дальше то же для оставшихся. Это шаблон 4 конспекта «Интервалы», только касание здесь — пересечение (точка на границе видна с обеих сторон), поэтому новая остановка нужна при \`start > stop\`.

В JS разность \`a[1] - b[1]\` в компараторе безопасна. В языках с 32-битными целыми она переполняется на таких границах — там сравнивают через \`<\`.`,
    code: `export function fewestSweeps(spans) {
  const sorted = [...spans].sort((a, b) => a[1] - b[1]);
  let stops = 0;
  let stop = -Infinity;
  for (const [start, end] of sorted) {
    if (start > stop) {
      stops++;
      stop = end;
    }
  }
  return stops;
}`,
    why: 'Первая остановка в конце антенны с самым ранним концом охватывает её и все антенны, начинающиеся не позже, — любое оптимальное решение можно перестроить так, чтобы первая остановка стояла там же, не увеличив число остановок. Остальные антенны начинаются правее и решаются тем же рассуждением.',
    complexity: ['Время: O(n log n).', 'Память: O(n) на копию.'],
    mistakes: [
      '`start >= stop`: антенна, начинающаяся ровно в точке остановки, уже охвачена.',
      'Сортировать по началу и ставить остановку в начале: можно пропустить антенну, вложенную в длинную.',
      'В других языках — переполнение в компараторе `a[1] - b[1]` на границах 32-битных чисел.',
    ],
    cases: [
      { name: 'example-two', example: true, args: [[[10, 16], [2, 8], [1, 6], [7, 12]]], expected: 2 },
      { name: 'example-apart', example: true, args: [[[1, 2], [3, 4], [5, 6], [7, 8]]], expected: 4 },
      { name: 'example-chain', example: true, args: [[[1, 2], [2, 3], [3, 4], [4, 5]]], expected: 2 },
      { name: 'single', args: [[[0, 0]]], expected: 1 },
      { name: 'nested', args: [[[1, 10], [3, 4], [5, 6]]], expected: 2 },
      { name: 'extremes', args: [[[-2147483648, 2147483647], [0, 0]]], expected: 1 },
      { name: 'all-share-point', args: [[[1, 5], [2, 6], [3, 7], [4, 8]]], expected: 1 },
    ],
    check: (spans) => {
      const points = [...new Set(spans.flat())];
      const all = subsets(points).filter((ps) => spans.every(([s, e]) => ps.some((x) => s <= x && x <= e)));
      return Math.min(...all.map((ps) => ps.length));
    },
  },
  {
    level: 2, order: 3, slug: 'interval-list-intersections', title: 'Both Busy', leetcodeName: 'intervalIntersection',
    fn: 'bothBusy', params: ['first', 'second'],
    signature: 'bothBusy(first: [number, number][], second: [number, number][]): [number, number][]',
    statement: `
Two people share their busy calendars: \`first\` and \`second\` are lists of blocks \`[start, end]\` with inclusive ends. Each list is sorted by start, and its blocks do not overlap.

Return the list of time blocks when **both** are busy, sorted by start.`,
    constraints: ['`0 <= first.length, second.length <= 1000`', '`0 <= start <= end <= 10^9`', 'Each list is sorted, and its blocks are pairwise disjoint.'],
    hints: [
      'Оба списка отсортированы. Нужно ли сравнивать каждый блок первого списка с каждым блоком второго?',
      'Два указателя, по одному на каждый список, как при слиянии отсортированных массивов.',
      'Пересечение текущих блоков — `[max начал, min концов]`, если оно непусто. Затем сдвинь указатель того блока, который кончается раньше.',
    ],
    solution: `
### Идея

Указатели \`i\` и \`j\` стоят на текущих блоках двух списков. Их пересечение — \`[max(начал), min(концов)]\`, если начало не больше конца (шаблон 1 конспекта «Интервалы»). Блок, который кончается раньше, больше ни с чем пересечься не может: следующие блоки другого списка начинаются ещё позже. Поэтому его указатель сдвигаем. Это слияние двух отсортированных списков из темы двух указателей.`,
    code: `export function bothBusy(first, second) {
  const out = [];
  let i = 0;
  let j = 0;
  while (i < first.length && j < second.length) {
    const start = Math.max(first[i][0], second[j][0]);
    const end = Math.min(first[i][1], second[j][1]);
    if (start <= end) out.push([start, end]);
    if (first[i][1] < second[j][1]) i++;
    else j++;
  }
  return out;
}`,
    why: 'Блок, который кончается раньше, уже пересечён со всеми блоками другого списка, с которыми мог: предыдущие кончились раньше его начала, а следующие начинаются после конца текущего, который не раньше его конца. Значит, его можно выбросить, и каждая пара пересекающихся блоков будет рассмотрена.',
    complexity: ['Время: O(n + m).', 'Память: O(n + m) на ответ.'],
    mistakes: [
      'Сравнивать все пары блоков — O(n·m), не используя сортировку.',
      'Сдвигать оба указателя после пересечения: длинный блок может пересекаться со следующим блоком другого списка.',
      '`start < end`: пересечение в одну точку `[5, 5]` по условию тоже общее время.',
    ],
    cases: [
      { name: 'example-many', example: true, args: [[[0, 2], [5, 10], [13, 23], [24, 25]], [[1, 5], [8, 12], [15, 24], [25, 26]]], expected: [[1, 2], [5, 5], [8, 10], [15, 23], [24, 24], [25, 25]] },
      { name: 'example-empty-second', example: true, args: [[[1, 3], [5, 9]], []], expected: [] },
      { name: 'both-empty', args: [[], []], expected: [] },
      { name: 'no-overlap', args: [[[1, 2]], [[3, 4]]], expected: [] },
      { name: 'one-long', args: [[[0, 100]], [[1, 2], [5, 6], [90, 120]]], expected: [[1, 2], [5, 6], [90, 100]] },
      { name: 'identical', args: [[[3, 7]], [[3, 7]]], expected: [[3, 7]] },
      { name: 'touch-points', args: [[[1, 3], [6, 8]], [[3, 6]]], expected: [[3, 3], [6, 6]] },
    ],
    check: (first, second) => {
      const out = [];
      for (const a of first) for (const b of second) {
        const s = Math.max(a[0], b[0]);
        const e = Math.min(a[1], b[1]);
        if (s <= e) out.push([s, e]);
      }
      return out.sort((x, y) => x[0] - y[0]);
    },
  },
];
