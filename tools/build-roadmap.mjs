#!/usr/bin/env node
// Generates content/roadmap.json from the plan ("План Google L5.md", Детальный роадмап)
// with the 10 approved audit changes applied, then validates counts, dates and the pattern graph.
// Usage: node tools/build-roadmap.mjs

import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../content/roadmap.json');

// ---------- resources ----------

const VIDEO = 'https://www.youtube.com/watch?v=cpuRbnWEPio';
const video = (timecode, seconds, title) => ({
  kind: 'video', title: `Фатин: ${title}`, timecode,
  url: seconds ? `${VIDEO}&t=${seconds}s` : VIDEO,
});
const tih = (slug, title, note) => ({
  kind: 'tih', title: `TIH: ${title}`, url: `https://www.techinterviewhandbook.org/algorithms/${slug}/`, ...(note && { note }),
});
const top = (slug, title, extra = {}) => ({
  kind: 'top', title: `TOP: ${title}`, url: `https://www.theodinproject.com/lessons/${slug}`, ...extra,
});
const BCTCI_URL = 'https://interviewing.io/blog/nine-free-chapters-of-beyond-cracking-the-coding-interview';
const bctci = (title) => ({ kind: 'bctci', title: `BCtCI: глава ${title} (бесплатная)`, url: BCTCI_URL });
const bfe = (number, title, extra = {}) => ({
  kind: 'bfe', title: `BFE ${number}: ${title}`, number, url: 'https://bigfrontend.dev/problem', ...extra,
});
const lb = (title) => ({ kind: 'learnersbucket', title: `learnersbucket: ${title}`, url: 'https://learnersbucket.com/javascript-sde-cheat-sheet/' });
const lcWarmup = (slug, title, extra = {}) => ({ kind: 'leetcode', title: `LC: ${title}`, url: `https://leetcode.com/problems/${slug}/`, ...extra });

// ---------- problems ----------

const lc = (slug, title, difficulty) => ({
  site: 'LeetCode', title, url: `https://leetcode.com/problems/${slug}/`, difficulty,
});
const NOT_GRIND = new Set([
  'squares-of-a-sorted-array', 'range-sum-query-immutable', 'contains-duplicate-ii',
  'last-stone-weight', 'top-k-frequent-elements', 'kth-largest-element-in-an-array',
  'redundant-connection', 'network-delay-time', 'house-robber', 'random-pick-with-weight',
]);
const slugOf = (url) => url.split('/problems/')[1].replace(/\/$/, '');

function timerFor(weekId, format) {
  if (weekId === 'W0') return 30;
  return { solo: 40, group: 25, timed: 45 }[format];
}

// [date, slug, title, difficulty, patterns, format, extra]
function problems(weekId, rows) {
  const perDay = new Map();
  return rows.map(([date, slug, title, difficulty, patterns, format, extra = {}], i) => {
    const order = (perDay.get(date) ?? 0) + 1;
    perDay.set(date, order);
    return {
      id: `w${weekId.slice(1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`,
      date, order, format, timer_minutes: timerFor(weekId, format),
      source: lc(slug, title, difficulty), patterns, grind75: !NOT_GRIND.has(slug), ...extra,
    };
  });
}

const BEFORE_CALL = { note: 'решаем до группового созвона', audit: 3 };

// ---------- weeks ----------

const weeks = [
  {
    id: 'W0', phase: 1, start: '2026-12-14', end: '2026-12-23',
    workdays: ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-21', '2026-12-22', '2026-12-23'],
    topic: 'Big-O, массивы и строки в JS',
    theory: [
      video('0:00', 0, 'вступление'), video('7:49', 469, 'почему на интервью нет идей'),
      top('javascript-time-complexity', 'Time Complexity'), top('javascript-space-complexity', 'Space Complexity'),
      tih('array', 'Array'), tih('string', 'String'),
      { ...tih('matrix', 'Matrix'), minutes: 10, audit: 6, note: 'создание 2D-массива, обход, транспонирование и поворот' },
      { ...tih('binary', 'Binary'), minutes: 10, audit: 9, note: 'битовые операции: только теория и ловушки JS' },
    ],
    implement: [],
    warmups: [],
    js_notes: [
      '`shift()`, `unshift()` и `splice()` сдвигают элементы — O(n); `slice()` и конкатенация строк в цикле копируют данные.',
      '`Array(m).fill(Array(n).fill(0))` кладёт в матрицу m ссылок на одну строку; нужно `Array.from({ length: m }, () => Array(n).fill(0))`.',
      'Битовые операции приводят операнды к 32-битному знаковому целому: `1 << 31` отрицательно, `>>` и `>>>` различаются, `~~x` отбрасывает дробную часть.',
    ],
    group: 'собираем группу и трекер, проводим диагностику и pre-mortem',
    problems: problems('W0', [
      ['2026-12-15', 'best-time-to-buy-and-sell-stock', 'Best Time to Buy and Sell Stock', 'easy', ['big-o'], 'timed', { note: 'диагностика' }],
      ['2026-12-17', 'contains-duplicate', 'Contains Duplicate', 'easy', ['big-o', 'hash-map'], 'timed', { note: 'диагностика' }],
    ]),
    resolve_hint: [],
    checkpoint: 'start',
  },
  {
    id: 'W1', phase: 1, start: '2027-01-04', end: '2027-01-08',
    workdays: ['2027-01-04', '2027-01-05', '2027-01-07', '2027-01-08'],
    topic: 'Big-O на практике, хэш-таблицы: Map и Set',
    theory: [video('16:22', 982, 'хэш-таблицы'), tih('hash-table', 'Hash Table'), top('javascript-hashmap-data-structure', 'HashMap Data Structure')],
    implement: [top('javascript-hashmap', 'Project: HashMap', { note: 'пятница' })],
    warmups: [bfe(106, 'два числа с суммой 0'), bfe(105, 'первый повторяющийся символ')],
    js_notes: [],
    group: 'разбор Big-O',
    problems: problems('W1', [
      ['2027-01-04', 'two-sum', 'Two Sum', 'easy', ['hash-map'], 'solo'],
      ['2027-01-05', 'valid-anagram', 'Valid Anagram', 'easy', ['hash-map'], 'group', { note: 'после разбора Big-O' }],
      ['2027-01-07', 'ransom-note', 'Ransom Note', 'easy', ['hash-map'], 'group'],
    ]),
    resolve_hint: ['w00-01', 'w00-02'],
  },
  {
    id: 'W2', phase: 1, start: '2027-01-11', end: '2027-01-15',
    workdays: ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15'],
    topic: 'два указателя, сортировки и компаратор в JS, префиксные суммы',
    theory: [video('0:40', 40, 'два указателя'), video('43:11', 2591, 'префиксный массив'), tih('sorting-searching', 'Sorting and searching', 'часть про сортировки')],
    implement: [
      bfe(43, 'Quick Sort', { note: 'partition — это два указателя; рекурсию принимаем на доверии до W4', audit: 2 }),
      { kind: 'drill', title: 'Компаратор в JS: числа, несколько ключей, стабильность sort (ES2019), localeCompare', url: null, minutes: 30, audit: 2, note: 'вместо BFE 41 Merge Sort — он есть в проекте TOP Recursion на W4' },
    ],
    warmups: [lb('Number of subarrays with given sum k')],
    js_notes: ['`sort()` без компаратора сравнивает числа как строки: `[10, 9, 1]` → `[1, 10, 9]`.'],
    group: 'брейншторм-разбор ×2',
    problems: problems('W2', [
      ['2027-01-11', 'valid-palindrome', 'Valid Palindrome', 'easy', ['two-pointers'], 'solo'],
      ['2027-01-12', 'product-of-array-except-self', 'Product of Array Except Self', 'medium', ['prefix-sum'], 'group'],
      ['2027-01-13', 'squares-of-a-sorted-array', 'Squares of a Sorted Array', 'easy', ['two-pointers'], 'solo'],
      ['2027-01-14', 'range-sum-query-immutable', 'Range Sum Query - Immutable', 'easy', ['prefix-sum'], 'group'],
    ]),
    resolve_hint: ['w01-02', 'w01-03'],
  },
  {
    id: 'W3', phase: 1, start: '2027-01-18', end: '2027-01-22',
    workdays: ['2027-01-18', '2027-01-19', '2027-01-20', '2027-01-21', '2027-01-22'],
    topic: 'стек, очередь, связный список',
    theory: [video('34:36', 2076, 'стек'), video('49:24', 2964, 'связный список'), tih('stack', 'Stack'), tih('queue', 'Queue'), tih('linked-list', 'Linked List')],
    implement: [
      top('javascript-linked-lists', 'Project: Linked Lists'),
      { kind: 'drill', title: 'Двусвязный список с фиктивными головой и хвостом: вставка и удаление узла за O(1)', url: null, minutes: 20, audit: 10, note: 'база для LRU Cache на W11' },
    ],
    warmups: [
      lcWarmup('baseball-game', 'Baseball Game', { audit: 1, note: 'стек и разбор токенов; вместо BFE 47 и 100 — дублей задач недели' }),
      bfe(13, 'очередь через стеки'),
    ],
    js_notes: ['Очередь — массив и индекс головы, а не `shift()`.'],
    group: 'брейншторм-разбор ×2',
    problems: problems('W3', [
      ['2027-01-18', 'valid-parentheses', 'Valid Parentheses', 'easy', ['stack'], 'solo'],
      ['2027-01-19', 'merge-two-sorted-lists', 'Merge Two Sorted Lists', 'easy', ['linked-list'], 'group'],
      ['2027-01-20', 'reverse-linked-list', 'Reverse Linked List', 'easy', ['linked-list'], 'solo'],
      ['2027-01-21', 'linked-list-cycle', 'Linked List Cycle', 'easy', ['linked-list', 'two-pointers'], 'group'],
    ]),
    resolve_hint: ['w02-02', 'w02-04'],
  },
  {
    id: 'W4', phase: 1, start: '2027-01-25', end: '2027-01-29',
    workdays: ['2027-01-25', '2027-01-26', '2027-01-27', '2027-01-28', '2027-01-29'],
    topic: 'бинарный поиск, рекурсия',
    theory: [
      video('29:23', 1763, 'бинарный поиск'), tih('recursion', 'Recursion'),
      tih('sorting-searching', 'Sorting and searching', 'часть про бинарный поиск'),
      bctci('Binary Search'), top('javascript-recursive-methods', 'Recursive Methods'),
    ],
    implement: [top('javascript-recursion', 'Project: Recursion', { note: 'fibs и mergeSort' })],
    warmups: [{ ...bfe(48, 'варианты бинарного поиска с дубликатами'), title: 'BFE 48–51: варианты бинарного поиска с дубликатами' }],
    js_notes: [],
    group: 'брейншторм-разбор ×2; контрольная точка 1',
    problems: problems('W4', [
      ['2027-01-25', 'binary-search', 'Binary Search', 'easy', ['binary-search'], 'solo'],
      ['2027-01-26', 'search-in-rotated-sorted-array', 'Search in Rotated Sorted Array', 'medium', ['binary-search'], 'group'],
      ['2027-01-27', 'first-bad-version', 'First Bad Version', 'easy', ['binary-search'], 'solo'],
      ['2027-01-28', 'climbing-stairs', 'Climbing Stairs', 'easy', ['recursion'], 'group'],
    ]),
    resolve_hint: ['w03-02', 'w03-04'],
    checkpoint: 'KT1',
  },
  {
    id: 'W5', phase: 2, start: '2027-02-01', end: '2027-02-05',
    workdays: ['2027-02-01', '2027-02-02', '2027-02-03', '2027-02-04', '2027-02-05'],
    topic: 'скользящее окно, интервалы',
    theory: [video('8:34', 514, 'скользящее окно'), video('21:04', 1264, 'точки и отрезки'), bctci('Sliding Windows'), tih('interval', 'Interval')],
    implement: [],
    warmups: [
      lcWarmup('maximum-average-subarray-i', 'Maximum Average Subarray I', { audit: 1, note: 'окно фиксированной ширины с суммой; вместо BFE 87 — дубля Longest Substring' }),
      bfe(82, 'свободные слоты для встреч'),
    ],
    js_notes: [],
    group: 'брейншторм-разбор ×2',
    problems: problems('W5', [
      ['2027-02-01', 'contains-duplicate-ii', 'Contains Duplicate II', 'easy', ['sliding-window', 'hash-map'], 'solo'],
      ['2027-02-02', 'longest-substring-without-repeating-characters', 'Longest Substring Without Repeating Characters', 'medium', ['sliding-window', 'hash-map'], 'group'],
      ['2027-02-02', 'merge-intervals', 'Merge Intervals', 'medium', ['intervals'], 'solo'],
      ['2027-02-03', 'insert-interval', 'Insert Interval', 'medium', ['intervals'], 'solo'],
      ['2027-02-04', 'container-with-most-water', 'Container With Most Water', 'medium', ['two-pointers'], 'group'],
    ]),
    resolve_hint: ['w04-02', 'w04-04'],
  },
  {
    id: 'W6', phase: 2, start: '2027-02-08', end: '2027-02-12',
    workdays: ['2027-02-08', '2027-02-09', '2027-02-10', '2027-02-11', '2027-02-12'],
    topic: 'деревья: DFS, BFS, BST',
    theory: [video('1:07:16', 4036, 'деревья'), tih('tree', 'Tree')],
    implement: [top('javascript-binary-search-trees', 'Project: Binary Search Trees', { note: 'вставка, удаление, поиск, обходы; не уложились — доделываем на W7 вместо разминки' })],
    warmups: [
      lcWarmup('same-tree', 'Same Tree', { audit: 1, note: 'сравнение деревьев, пара к BFE 69 _.isEqual; вместо BFE 91 — дубля Invert Binary Tree' }),
      bfe(58, 'высота DOM-дерева'),
    ],
    js_notes: [],
    group: 'брейншторм-разбор ×2',
    problems: problems('W6', [
      ['2027-02-08', 'invert-binary-tree', 'Invert Binary Tree', 'easy', ['tree'], 'solo'],
      ['2027-02-09', 'maximum-depth-of-binary-tree', 'Maximum Depth of Binary Tree', 'easy', ['tree'], 'solo', BEFORE_CALL],
      ['2027-02-09', 'diameter-of-binary-tree', 'Diameter of Binary Tree', 'easy', ['tree'], 'group'],
      ['2027-02-10', 'binary-tree-level-order-traversal', 'Binary Tree Level Order Traversal', 'medium', ['tree'], 'solo'],
      ['2027-02-11', 'validate-binary-search-tree', 'Validate Binary Search Tree', 'medium', ['tree'], 'group'],
    ]),
    resolve_hint: ['w05-02', 'w05-05'],
  },
  {
    id: 'W7', phase: 2, start: '2027-02-15', end: '2027-02-19',
    workdays: ['2027-02-15', '2027-02-16', '2027-02-17', '2027-02-18', '2027-02-19'],
    topic: 'куча и top-K, своя MinHeap на JS',
    theory: [tih('heap', 'Heap', 'в видео главы про кучу нет')],
    implement: [bfe(24, 'Priority Queue', { note: 'понедельник, до задач; шаблон для всей недели и интервью' })],
    warmups: [
      { kind: 'drill', title: 'MinHeap по памяти на таймер', url: null, minutes: 10, audit: 1, note: 'цель плана — куча за 10 минут; вместо BFE 45 — дубля Kth Largest' },
      bfe(152, 'top-k'),
    ],
    js_notes: ['Встроенной кучи в JS нет: на интервью пишем свою (lib/heap.js — эталон).'],
    group: 'брейншторм-разбор ×2',
    problems: problems('W7', [
      ['2027-02-15', 'last-stone-weight', 'Last Stone Weight', 'easy', ['heap'], 'solo'],
      ['2027-02-16', 'kth-largest-element-in-an-array', 'Kth Largest Element in an Array', 'medium', ['heap'], 'solo', BEFORE_CALL],
      ['2027-02-16', 'top-k-frequent-elements', 'Top K Frequent Elements', 'medium', ['heap', 'hash-map'], 'group'],
      ['2027-02-17', 'k-closest-points-to-origin', 'K Closest Points to Origin', 'medium', ['heap'], 'solo'],
      ['2027-02-18', 'task-scheduler', 'Task Scheduler', 'medium', ['heap'], 'group'],
    ]),
    resolve_hint: ['w06-03', 'w06-05'],
  },
  {
    id: 'W8', phase: 2, start: '2027-02-22', end: '2027-02-26',
    workdays: ['2027-02-22', '2027-02-23', '2027-02-24', '2027-02-25', '2027-02-26'],
    topic: 'графы: обход сетки, топологическая сортировка, union-find',
    theory: [
      video('1:17:38', 4658, 'графы'), tih('graph', 'Graph'),
      { kind: 'article', title: 'cp-algorithms: Disjoint Set Union', url: 'https://cp-algorithms.com/data_structures/disjoint_set_union.html', minutes: 15, audit: 4, note: 'до Redundant Connection: сжатие путей и объединение по рангу' },
    ],
    implement: [top('javascript-knights-travails', 'Project: Knights Travails', { minutes: 45, audit: 5, note: 'таймбокс 45 мин: BFS и восстановление пути через карту родителей' })],
    warmups: [],
    js_notes: [],
    group: 'брейншторм-разбор ×2',
    problems: problems('W8', [
      ['2027-02-22', 'flood-fill', 'Flood Fill', 'easy', ['graph'], 'solo'],
      ['2027-02-23', 'rotting-oranges', 'Rotting Oranges', 'medium', ['graph'], 'solo', BEFORE_CALL],
      ['2027-02-23', 'number-of-islands', 'Number of Islands', 'medium', ['graph'], 'group'],
      ['2027-02-24', 'course-schedule', 'Course Schedule', 'medium', ['graph'], 'solo'],
      ['2027-02-25', 'redundant-connection', 'Redundant Connection', 'medium', ['graph'], 'group'],
    ]),
    resolve_hint: ['w07-03', 'w07-05'],
  },
  {
    id: 'W9', phase: 2, start: '2027-03-01', end: '2027-03-05',
    workdays: ['2027-03-01', '2027-03-02', '2027-03-03', '2027-03-04', '2027-03-05'],
    topic: 'бэктрекинг, trie, Дейкстра (A* — на уровне идеи)',
    theory: [
      video('59:42', 3582, 'перебор комбинаций'), tih('trie', 'Trie'),
      { kind: 'article', title: 'Red Blob Games: Introduction to A*', url: 'https://www.redblobgames.com/pathfinding/a-star/introduction.html', minutes: 20, audit: 4, note: 'до Network Delay Time: BFS → Дейкстра → A* на сетке' },
    ],
    implement: [],
    warmups: [],
    js_notes: [],
    group: 'первые mock ×2; созвон: 60 мин mock + 30 мин брейншторм',
    problems: problems('W9', [
      ['2027-03-01', 'subsets', 'Subsets', 'medium', ['backtracking'], 'solo'],
      ['2027-03-02', 'permutations', 'Permutations', 'medium', ['backtracking'], 'group', { note: '30 минут после mock' }],
      ['2027-03-02', 'implement-trie-prefix-tree', 'Implement Trie (Prefix Tree)', 'medium', ['trie'], 'solo'],
      ['2027-03-03', 'network-delay-time', 'Network Delay Time', 'medium', ['graph', 'heap'], 'solo', { note: 'Дейкстра на своей куче' }],
      ['2027-03-04', 'combination-sum', 'Combination Sum', 'medium', ['backtracking'], 'group', { note: '30 минут после mock' }],
    ]),
    resolve_hint: ['w08-03', 'w08-05'],
  },
  {
    id: 'W10', phase: 2, start: '2027-03-08', end: '2027-03-12',
    workdays: ['2027-03-08', '2027-03-09', '2027-03-10', '2027-03-11', '2027-03-12'],
    topic: 'DP 1D и 2D, жадные алгоритмы, комбинаторика и вероятность',
    theory: [video('1:34:14', 5654, 'динамическое программирование'), tih('dynamic-programming', 'Dynamic programming'), tih('math', 'Math', 'комбинаторика и вероятность')],
    implement: [],
    warmups: [bfe(86, 'числа Фибоначчи'), lb('Longest Common Subsequence')],
    js_notes: [],
    group: 'mock ×2; контрольная точка 2 — решение о подаче',
    problems: problems('W10', [
      ['2027-03-08', 'house-robber', 'House Robber', 'medium', ['dp'], 'solo'],
      ['2027-03-09', 'coin-change', 'Coin Change', 'medium', ['dp'], 'group', { note: '30 минут после mock' }],
      ['2027-03-09', 'maximum-subarray', 'Maximum Subarray', 'medium', ['dp'], 'solo'],
      ['2027-03-10', 'unique-paths', 'Unique Paths', 'medium', ['dp'], 'solo'],
      ['2027-03-11', 'random-pick-with-weight', 'Random Pick with Weight', 'medium', ['prefix-sum', 'binary-search'], 'group', { note: '30 минут после mock' }],
    ]),
    resolve_hint: ['w09-02', 'w09-05'],
    checkpoint: 'KT2',
  },
  {
    id: 'W11', phase: 3, start: '2027-03-15', end: '2027-03-19',
    workdays: ['2027-03-15', '2027-03-16', '2027-03-17', '2027-03-18', '2027-03-19'],
    topic: 'смешанные medium на таймер',
    theory: [], implement: [], warmups: [], js_notes: [],
    group: 'mock ×3',
    problems: problems('W11', [
      ['2027-03-15', 'lru-cache', 'LRU Cache', 'medium', ['hash-map', 'linked-list'], 'timed'],
      ['2027-03-15', 'time-based-key-value-store', 'Time Based Key-Value Store', 'medium', ['hash-map', 'binary-search'], 'timed'],
      ['2027-03-17', 'clone-graph', 'Clone Graph', 'medium', ['graph', 'hash-map'], 'timed'],
      ['2027-03-18', 'evaluate-reverse-polish-notation', 'Evaluate Reverse Polish Notation', 'medium', ['stack'], 'timed', { audit: 7, note: 'вместо Min Stack: разбор выражений' }],
    ]),
    resolve_hint: [],
  },
  {
    id: 'W12', phase: 3, start: '2027-03-22', end: '2027-03-26',
    workdays: ['2027-03-22', '2027-03-23', '2027-03-24', '2027-03-25', '2027-03-26'],
    topic: 'смешанные; одна сессия code comprehension с ИИ',
    theory: [], implement: [], warmups: [], js_notes: [],
    group: 'mock ×3',
    problems: problems('W12', [
      ['2027-03-22', 'word-search', 'Word Search', 'medium', ['backtracking'], 'timed'],
      ['2027-03-22', 'kth-smallest-element-in-a-bst', 'Kth Smallest Element in a BST', 'medium', ['tree'], 'timed'],
      ['2027-03-24', 'longest-palindromic-substring', 'Longest Palindromic Substring', 'medium', ['two-pointers'], 'timed'],
      ['2027-03-25', '3sum', '3Sum', 'medium', ['two-pointers'], 'timed'],
    ]),
    resolve_hint: [],
  },
  {
    id: 'W13', phase: 3, start: '2027-03-29', end: '2027-04-02',
    workdays: ['2027-03-30', '2027-03-31', '2027-04-01', '2027-04-02'],
    topic: 'смешанные',
    theory: [], implement: [], warmups: [], js_notes: [],
    group: 'mock ×3; платный mock (опционально)',
    problems: problems('W13', [
      ['2027-03-30', 'lowest-common-ancestor-of-a-binary-tree', 'Lowest Common Ancestor of a Binary Tree', 'medium', ['tree'], 'timed'],
      ['2027-03-31', 'word-break', 'Word Break', 'medium', ['dp'], 'timed'],
      ['2027-04-01', 'spiral-matrix', 'Spiral Matrix', 'medium', ['matrix'], 'timed'],
    ]),
    resolve_hint: [],
  },
  {
    id: 'W14', phase: 3, start: '2027-04-05', end: '2027-04-09',
    workdays: ['2027-04-05', '2027-04-06', '2027-04-07', '2027-04-08', '2027-04-09'],
    topic: 'смешанные, 1–2 hard',
    theory: [], implement: [], warmups: [], js_notes: [],
    group: 'mock ×3; контрольная точка 3',
    problems: problems('W14', [
      ['2027-04-05', 'trapping-rain-water', 'Trapping Rain Water', 'hard', ['two-pointers', 'prefix-sum'], 'timed'],
      ['2027-04-05', 'find-all-anagrams-in-a-string', 'Find All Anagrams in a String', 'medium', ['sliding-window', 'hash-map'], 'timed', { audit: 8, note: 'вместо Binary Tree Right Side View: скользящее окно' }],
      ['2027-04-07', 'merge-k-sorted-lists', 'Merge k Sorted Lists', 'hard', ['heap', 'linked-list'], 'timed'],
      ['2027-04-08', 'partition-equal-subset-sum', 'Partition Equal Subset Sum', 'medium', ['dp'], 'timed'],
    ]),
    resolve_hint: [],
    checkpoint: 'KT3',
  },
];

const RESOLVE_DAYS = {
  mon: 'смешанный прогон: куратор случайно выбирает две задачи со статусом «чисто» из разных фаз, решаем на таймер',
  tue: 'соло после mock: задачи со статусом «не решил» или «с подсказкой», независимо от срока',
  wed: 'соло после mock: задачи со статусом «не решил» или «с подсказкой», независимо от срока',
  thu: 'соло после mock: задачи со статусом «не решил» или «с подсказкой», независимо от срока',
  fri: 'задачи из mock этой недели, которые не довели до конца',
};
for (const [id, start, end, group] of [
  ['W15', '2027-04-12', '2027-04-16', 'mock ×3, один — с незнакомым человеком'],
  ['W16', '2027-04-19', '2027-04-23', 'mock ×2–3'],
]) {
  const days = [];
  for (let d = new Date(`${start}T12:00:00Z`); d <= new Date(`${end}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) days.push(d.toISOString().slice(0, 10));
  weeks.push({
    id, phase: 4, start, end, workdays: days, mode: 'resolve-only',
    topic: 'новых задач нет, только перерешивание', theory: [], implement: [], warmups: [], js_notes: [],
    group, problems: [], resolve_hint: [], day_rules: RESOLVE_DAYS,
  });
}
for (const w of weeks) w.mode ??= 'new';

// ---------- pattern map ----------

const patterns = [
  ['big-o', 'Big-O и проход по массиву', 'foundation', 'W0', []],
  ['matrix', 'Матрицы и симуляция', 'foundation', 'W0', ['big-o']],
  ['hash-map', 'Хэш-таблицы', 'pattern', 'W1', ['big-o']],
  ['two-pointers', 'Два указателя', 'pattern', 'W2', ['big-o']],
  ['prefix-sum', 'Префиксные суммы', 'pattern', 'W2', ['big-o']],
  ['stack', 'Стек, очередь и разбор выражений', 'pattern', 'W3', ['big-o']],
  ['linked-list', 'Связный список', 'pattern', 'W3', ['big-o']],
  ['recursion', 'Рекурсия и мемоизация', 'pattern', 'W4', ['big-o']],
  ['binary-search', 'Бинарный поиск', 'pattern', 'W4', ['big-o']],
  ['sliding-window', 'Скользящее окно', 'pattern', 'W5', ['two-pointers', 'hash-map']],
  ['intervals', 'Интервалы', 'pattern', 'W5', ['two-pointers']],
  ['tree', 'Деревья: DFS, BFS, BST', 'pattern', 'W6', ['recursion', 'stack', 'linked-list']],
  ['heap', 'Куча и top-K', 'pattern', 'W7', ['tree']],
  ['graph', 'Графы: обход, топосортировка, union-find, Дейкстра', 'pattern', 'W8', ['tree', 'heap']],
  ['backtracking', 'Бэктрекинг', 'pattern', 'W9', ['recursion', 'tree']],
  ['trie', 'Trie', 'pattern', 'W9', ['tree', 'hash-map']],
  ['dp', 'DP и жадные алгоритмы', 'pattern', 'W10', ['backtracking']],
].map(([id, title, kind, week, prerequisites]) => ({
  id, title, kind, week, prerequisites, theory: kind === 'pattern' ? `theory/${id}.md` : null,
}));

// ---------- checkpoints ----------

const checkpoints = [
  {
    id: 'start', title: 'Старт', date: '2026-12-23', week: 'W0', boss: null,
    criteria: [
      { id: 'tracker', text: 'трекер создан', source: 'manual' },
      { id: 'schedule', text: 'расписание созвонов закреплено', source: 'manual' },
      { id: 'diagnostic', text: 'диагностика: 2 easy на таймер', source: 'auto', metric: 'diagnosticDone', op: '>=', value: 2, params: { problems: ['w00-01', 'w00-02'] } },
      { id: 'self-assessment', text: 'самооценка после диагностики', source: 'manual' },
    ],
    on_fail: 'начать W1 с организации, сдвинув теорию на день',
  },
  {
    id: 'KT1', title: 'КТ 1 — фундамент', date: '2027-01-29', week: 'W4',
    boss: 'Куратор выбирает три пройденные задачи из разных недель W1–W3. Каждый перерешивает их на таймер по 30 минут и называет сложность по времени и памяти.',
    criteria: [
      { id: 'boss', text: 'не меньше двух из трёх задач теста решены чисто', source: 'auto', metric: 'bossClean', op: '>=', value: 2, params: { of: 3, timer_minutes: 30, weeks: ['W1', 'W2', 'W3'] } },
      { id: 'count', text: '≥15 задач (цель — 17)', source: 'auto', metric: 'problemsAttempted', op: '>=', value: 15, target: 17 },
      { id: 'complexity', text: 'сложность каждого решения называется без подсказок', source: 'auto', metric: 'complexityStatedAll', op: '>=', value: 1 },
      { id: 'unsolved', text: 'после перерешивания в списке «не решил» ≤ 30% задач', source: 'auto', metric: 'unsolvedShare', op: '<=', value: 0.3 },
    ],
    on_fail: 'W5 становится повторной неделей фундамента; фаза 2 сдвигается на 1 неделю',
  },
  {
    id: 'KT2', title: 'КТ 2 — решение о подаче', date: '2027-03-12', week: 'W10',
    boss: 'Куратор даёт каждому три незнакомые medium из Grind 169, которых нет в плане, среди разминок и в ступенях. На каждую 5 минут: назвать паттерн и ожидаемую сложность. Одну из трёх решаем на таймер 45 минут.',
    criteria: [
      { id: 'recognition', text: 'паттерн незнакомого medium узнан за 5 минут в 2 из 3 попыток', source: 'auto', metric: 'recognitionHits', op: '>=', value: 2, params: { of: 3, minutes: 5 } },
      { id: 'count', text: '≥40 задач (цель — 47)', source: 'auto', metric: 'problemsAttempted', op: '>=', value: 40, target: 47 },
      { id: 'families', text: 'из ≥7 семейств паттернов', source: 'auto', metric: 'patternFamiliesAttempted', op: '>=', value: 7 },
      { id: 'mocks', text: '2 mock с оценкой Lean Hire или выше', source: 'auto', metric: 'mocksAtLeast', op: '>=', value: 2, params: { rating: 'Lean Hire' } },
      { id: 'designs', text: '4 дизайна по RADIO', source: 'manual' },
    ],
    on_fail: '+2 недели на слабые паттерны, перепроверка на W12; при повторном провале подача сдвигается на 4–6 недель',
  },
  {
    id: 'KT3', title: 'КТ 3 — готовность к скринингу', date: '2027-04-09', week: 'W14',
    boss: 'Берём 10 последних задач на таймер из W12–W14 и считаем те, что решены чисто за 45 минут.',
    criteria: [
      { id: 'timed', text: 'из последних 10 задач на таймер ≥6 решены чисто за 45 минут', source: 'auto', metric: 'timedCleanInLast', op: '>=', value: 6, params: { last: 10, weeks: ['W12', 'W13', 'W14'], minutes: 45 } },
      { id: 'count', text: '≥55 задач (цель — 62)', source: 'auto', metric: 'problemsAttempted', op: '>=', value: 55, target: 62 },
      { id: 'mocks', text: '3 mock подряд ≥ Lean Hire', source: 'auto', metric: 'mocksConsecutiveAtLeast', op: '>=', value: 3, params: { rating: 'Lean Hire' } },
      { id: 'stories', text: '6 историй и 2 ретро проектов готовы', source: 'manual' },
      { id: 'designs', text: '8 дизайнов', source: 'manual' },
    ],
    on_fail: 'если дата скрининга уже назначена, просим у рекрутера перенос на 2–4 недели',
  },
  {
    id: 'pre-onsite', title: 'Перед онсайтом', date: null, week: null, boss: null,
    criteria: [
      { id: 'loops', text: '3 полных прогона лупа из 5 раундов', source: 'manual' },
      { id: 'paid-mock', text: 'минимум 1 платный mock с бывшим интервьюером Google', source: 'manual' },
      { id: 'format', text: 'у рекрутера уточнён формат лупа', source: 'manual' },
    ],
    on_fail: 'просим у рекрутера ещё 1–2 недели',
  },
];

// ---------- pool ----------

const poolLevels = [
  [1, 'Medium на уже пройденные паттерны', 'первые 3 недели после W16', [
    ['01-matrix', '01 Matrix', 'medium', ['graph']],
    ['binary-tree-right-side-view', 'Binary Tree Right Side View', 'medium', ['tree'], 8],
    ['accounts-merge', 'Accounts Merge', 'medium', ['graph']],
    ['sort-colors', 'Sort Colors', 'medium', ['two-pointers']],
    ['min-stack', 'Min Stack', 'medium', ['stack'], 7],
    ['letter-combinations-of-a-phone-number', 'Letter Combinations of a Phone Number', 'medium', ['backtracking']],
    ['construct-binary-tree-from-preorder-and-inorder-traversal', 'Construct Binary Tree from Preorder and Inorder Traversal', 'medium', ['tree', 'hash-map']],
    ['minimum-height-trees', 'Minimum Height Trees', 'medium', ['graph']],
    ['string-to-integer-atoi', 'String to Integer (atoi)', 'medium', ['stack']],
  ]],
  [2, 'Hard', 'следующие 2–3 недели', [
    ['minimum-window-substring', 'Minimum Window Substring', 'hard', ['sliding-window', 'hash-map']],
    ['serialize-and-deserialize-binary-tree', 'Serialize and Deserialize Binary Tree', 'hard', ['tree']],
    ['find-median-from-data-stream', 'Find Median from Data Stream', 'hard', ['heap']],
    ['word-ladder', 'Word Ladder', 'hard', ['graph']],
    ['largest-rectangle-in-histogram', 'Largest Rectangle in Histogram', 'hard', ['stack']],
    ['basic-calculator', 'Basic Calculator', 'hard', ['stack']],
    ['maximum-profit-in-job-scheduling', 'Maximum Profit in Job Scheduling', 'hard', ['dp', 'binary-search']],
  ]],
  [3, 'Easy для разминки', 'в день перед интервью или в тяжёлую неделю', [
    ['lowest-common-ancestor-of-a-binary-search-tree', 'Lowest Common Ancestor of a Binary Search Tree', 'easy', ['tree']],
    ['balanced-binary-tree', 'Balanced Binary Tree', 'easy', ['tree']],
    ['implement-queue-using-stacks', 'Implement Queue using Stacks', 'easy', ['stack']],
    ['longest-palindrome', 'Longest Palindrome', 'easy', ['hash-map']],
    ['majority-element', 'Majority Element', 'easy', ['hash-map']],
    ['add-binary', 'Add Binary', 'easy', ['big-o']],
    ['middle-of-the-linked-list', 'Middle of the Linked List', 'easy', ['linked-list']],
  ]],
];
let poolCounter = 0;
const pool = {
  levels: poolLevels.map(([level, title, when, rows]) => ({
    level, title, when,
    problems: rows.map(([slug, t, difficulty, pats, audit]) => ({
      id: `pool-${String(++poolCounter).padStart(2, '0')}`,
      source: lc(slug, t, difficulty), patterns: pats, grind75: true, ...(audit && { audit }),
    })),
  })),
};


// ---------- ladders: optional steps inside each pattern (Firecode-like levels) ----------

const own = (title) => ({ site: 'Original', title, url: null, difficulty: 'easy' });
const LADDER_TITLES = { 0: 'Разогрев', 1: 'Лёгкие', 2: 'Вход в medium' };
// [pattern, level, slug, source]
const L = (slug, title, difficulty) => [slug, lc(slug, title, difficulty)];
const O = (slug, title) => [slug, own(title)];
const ladderRows = {
  'big-o': [
    [O('min-max-sum', 'Min, Max and Sum'), L('concatenation-of-array', 'Concatenation of Array', 'easy'), L('richest-customer-wealth', 'Richest Customer Wealth', 'easy')],
    [L('plus-one', 'Plus One', 'easy'), L('pascals-triangle', "Pascal's Triangle", 'easy'), L('third-maximum-number', 'Third Maximum Number', 'easy'), L('find-all-numbers-disappeared-in-an-array', 'Find All Numbers Disappeared in an Array', 'easy')],
    [L('rotate-array', 'Rotate Array', 'medium'), L('best-time-to-buy-and-sell-stock-ii', 'Best Time to Buy and Sell Stock II', 'medium'), L('find-all-duplicates-in-an-array', 'Find All Duplicates in an Array', 'medium')],
  ],
  // TASK-004: matrix has no plan problem in W0 (Spiral Matrix is in W13), so its steps start on the first workday.
  matrix: [
    [O('grid-basics', 'Grid Basics'), L('matrix-diagonal-sum', 'Matrix Diagonal Sum', 'easy'), L('flipping-an-image', 'Flipping an Image', 'easy')],
    [L('transpose-matrix', 'Transpose Matrix', 'easy'), L('toeplitz-matrix', 'Toeplitz Matrix', 'easy'), L('reshape-the-matrix', 'Reshape the Matrix', 'easy')],
    [L('rotate-image', 'Rotate Image', 'medium'), L('set-matrix-zeroes', 'Set Matrix Zeroes', 'medium'), L('spiral-matrix-ii', 'Spiral Matrix II', 'medium')],
  ],
  'hash-map': [
    [O('most-frequent-word', 'Most Frequent Word'), L('jewels-and-stones', 'Jewels and Stones', 'easy'), L('number-of-good-pairs', 'Number of Good Pairs', 'easy')],
    [L('first-unique-character-in-a-string', 'First Unique Character in a String', 'easy'), L('intersection-of-two-arrays', 'Intersection of Two Arrays', 'easy'), L('isomorphic-strings', 'Isomorphic Strings', 'easy'), L('word-pattern', 'Word Pattern', 'easy')],
    [L('group-anagrams', 'Group Anagrams', 'medium'), L('longest-consecutive-sequence', 'Longest Consecutive Sequence', 'medium'), L('insert-delete-getrandom-o1', 'Insert Delete GetRandom O(1)', 'medium')],
  ],
  'two-pointers': [
    [O('sorted-pair-exists', 'Sorted Pair Exists'), L('reverse-string', 'Reverse String', 'easy'), L('sort-array-by-parity', 'Sort Array By Parity', 'easy')],
    [L('move-zeroes', 'Move Zeroes', 'easy'), L('merge-sorted-array', 'Merge Sorted Array', 'easy'), L('remove-duplicates-from-sorted-array', 'Remove Duplicates from Sorted Array', 'easy'), L('is-subsequence', 'Is Subsequence', 'easy')],
    [L('two-sum-ii-input-array-is-sorted', 'Two Sum II - Input Array Is Sorted', 'medium'), L('boats-to-save-people', 'Boats to Save People', 'medium'), L('remove-duplicates-from-sorted-array-ii', 'Remove Duplicates from Sorted Array II', 'medium')],
  ],
  'prefix-sum': [
    [O('prefix-array', 'Prefix Array'), L('running-sum-of-1d-array', 'Running Sum of 1d Array', 'easy'), L('find-the-highest-altitude', 'Find the Highest Altitude', 'easy')],
    [L('find-pivot-index', 'Find Pivot Index', 'easy'), L('minimum-value-to-get-positive-step-by-step-sum', 'Minimum Value to Get Positive Step by Step Sum', 'easy'), L('sum-of-all-odd-length-subarrays', 'Sum of All Odd Length Subarrays', 'easy'), L('left-and-right-sum-differences', 'Left and Right Sum Differences', 'easy')],
    [L('contiguous-array', 'Contiguous Array', 'medium'), L('subarray-sums-divisible-by-k', 'Subarray Sums Divisible by K', 'medium'), L('continuous-subarray-sum', 'Continuous Subarray Sum', 'medium')],
  ],
  stack: [
    [O('stack-and-queue', 'Stack and Queue Basics'), L('remove-all-adjacent-duplicates-in-string', 'Remove All Adjacent Duplicates In String', 'easy'), L('maximum-nesting-depth-of-the-parentheses', 'Maximum Nesting Depth of the Parentheses', 'easy')],
    [L('next-greater-element-i', 'Next Greater Element I', 'easy'), L('implement-stack-using-queues', 'Implement Stack using Queues', 'easy'), L('remove-outermost-parentheses', 'Remove Outermost Parentheses', 'easy'), L('backspace-string-compare', 'Backspace String Compare', 'easy')],
    [L('daily-temperatures', 'Daily Temperatures', 'medium'), L('decode-string', 'Decode String', 'medium'), L('asteroid-collision', 'Asteroid Collision', 'medium'), L('simplify-path', 'Simplify Path', 'medium')],
  ],
  'linked-list': [
    [O('list-basics', 'Linked List Basics'), L('convert-binary-number-in-a-linked-list-to-integer', 'Convert Binary Number in a Linked List to Integer', 'easy'), L('remove-duplicates-from-sorted-list', 'Remove Duplicates from Sorted List', 'easy')],
    [L('remove-linked-list-elements', 'Remove Linked List Elements', 'easy'), L('palindrome-linked-list', 'Palindrome Linked List', 'easy'), L('intersection-of-two-linked-lists', 'Intersection of Two Linked Lists', 'easy')],
    [L('remove-nth-node-from-end-of-list', 'Remove Nth Node From End of List', 'medium'), L('add-two-numbers', 'Add Two Numbers', 'medium'), L('swap-nodes-in-pairs', 'Swap Nodes in Pairs', 'medium'), L('odd-even-linked-list', 'Odd Even Linked List', 'medium')],
  ],
  'binary-search': [
    [O('lower-bound', 'Lower Bound'), L('search-insert-position', 'Search Insert Position', 'easy'), L('guess-number-higher-or-lower', 'Guess Number Higher or Lower', 'easy')],
    [L('sqrtx', 'Sqrt(x)', 'easy'), L('find-smallest-letter-greater-than-target', 'Find Smallest Letter Greater Than Target', 'easy'), L('valid-perfect-square', 'Valid Perfect Square', 'easy'), L('arranging-coins', 'Arranging Coins', 'easy')],
    [L('find-minimum-in-rotated-sorted-array', 'Find Minimum in Rotated Sorted Array', 'medium'), L('koko-eating-bananas', 'Koko Eating Bananas', 'medium'), L('search-a-2d-matrix', 'Search a 2D Matrix', 'medium')],
  ],
  recursion: [
    [O('recursive-sum', 'Recursive Sum'), L('fibonacci-number', 'Fibonacci Number', 'easy'), L('power-of-two', 'Power of Two', 'easy')],
    [L('n-th-tribonacci-number', 'N-th Tribonacci Number', 'easy'), L('power-of-three', 'Power of Three', 'easy'), L('evaluate-boolean-binary-tree', 'Evaluate Boolean Binary Tree', 'easy'), L('range-sum-of-bst', 'Range Sum of BST', 'easy')],
    [L('powx-n', 'Pow(x, n)', 'medium'), L('k-th-symbol-in-grammar', 'K-th Symbol in Grammar', 'medium'), L('find-the-winner-of-the-circular-game', 'Find the Winner of the Circular Game', 'medium'), L('count-and-say', 'Count and Say', 'medium')],
  ],
  // ---------- phase 2 (TASK-004): one package per week, with the conspectus and plan cards ----------
  'sliding-window': [
    [O('window-sums', 'Window Sums'), L('substrings-of-size-three-with-distinct-characters', 'Substrings of Size Three with Distinct Characters', 'easy'), L('minimum-difference-between-highest-and-lowest-of-k-scores', 'Minimum Difference Between Highest and Lowest of K Scores', 'easy')],
    [L('minimum-recolors-to-get-k-consecutive-black-blocks', 'Minimum Recolors to Get K Consecutive Black Blocks', 'easy'), L('find-the-k-beauty-of-a-number', 'Find the K-Beauty of a Number', 'easy'), L('defuse-the-bomb', 'Defuse the Bomb', 'easy'), L('longest-even-odd-subarray-with-threshold', 'Longest Even Odd Subarray With Threshold', 'easy')],
    [L('max-consecutive-ones-iii', 'Max Consecutive Ones III', 'medium'), L('minimum-size-subarray-sum', 'Minimum Size Subarray Sum', 'medium'), L('fruit-into-baskets', 'Fruit Into Baskets', 'medium')],
  ],
  intervals: [
    [O('intervals-overlap', 'Do Two Intervals Overlap'), L('summary-ranges', 'Summary Ranges', 'easy'), L('teemo-attacking', 'Teemo Attacking', 'easy')],
    [L('determine-if-two-events-have-conflict', 'Determine if Two Events Have Conflict', 'easy'), L('points-that-intersect-with-cars', 'Points That Intersect With Cars', 'easy'), L('check-if-all-the-integers-in-a-range-are-covered', 'Check if All the Integers in a Range Are Covered', 'easy')],
    [L('non-overlapping-intervals', 'Non-overlapping Intervals', 'medium'), L('minimum-number-of-arrows-to-burst-balloons', 'Minimum Number of Arrows to Burst Balloons', 'medium'), L('interval-list-intersections', 'Interval List Intersections', 'medium')],
  ],
};
const ladders = Object.entries(ladderRows).map(([pattern, levels]) => ({
  pattern,
  levels: levels.map((rows, level) => ({
    level,
    title: LADDER_TITLES[level],
    problems: rows.map(([slug, source], i) => ({ id: `${pattern}-l${level}-${i + 1}`, slug, source })),
  })),
}));
const ladder_rules = {
  optional: true,
  counts_toward_plan: false,
  resolve: 'none',
  skip_allowed: true,
  levels: [
    // All levels are open at once: a personal project, nothing to unlock (decision of 2026-12-09).
    { level: 0, title: LADDER_TITLES[0], opens: 'сразу' },
    { level: 1, title: LADDER_TITLES[1], opens: 'сразу' },
    { level: 2, title: LADDER_TITLES[2], opens: 'сразу' },
  ],
};

// ---------- assemble ----------

const roadmap = {
  version: '2026-12-08',
  timezone: 'Europe/Warsaw',
  holidays: ['2026-12-24', '2026-12-25', '2026-12-26', '2027-01-01', '2027-01-06', '2027-03-29'],
  phases: [
    { id: 1, title: 'Фундамент', weeks: ['W0', 'W1', 'W2', 'W3', 'W4'] },
    { id: 2, title: 'Паттерны', weeks: ['W5', 'W6', 'W7', 'W8', 'W9', 'W10'] },
    { id: 3, title: 'Режим интервью', weeks: ['W11', 'W12', 'W13', 'W14'] },
    { id: 4, title: 'Шлифовка', weeks: ['W15', 'W16'] },
  ],
  patterns,
  weeks,
  checkpoints,
  resolve_rules: {
    clean: { after_days: [] },
    hint: { after_days: [7], on_fail_extra_days: 21 },
    unsolved: { after_days: [3, 10], on_fail_extra_days: 30 },
    group_status_cap: 'hint',
    timer: { fraction_of_first: 0.5, max_minutes: 30 },
    doc_only_from: 'W11',
    reschedule_to: ['thu', 'fri'],
  },
  pool,
  ladder_rules,
  ladders,
  audit: [
    { row: 1, title: 'Разминки-дубли заменены (W3, W5, W6, W7, W9)' },
    { row: 2, title: 'W2: BFE 41 Merge Sort убран, вместо него — компаратор в JS' },
    { row: 3, title: 'Вторник W6–W8: соло-задача до созвона' },
    { row: 4, title: 'Union-find и Дейкстра: теория до попытки' },
    { row: 5, title: 'W8: без BFE 104, Knights Travails — таймбокс 45 мин' },
    { row: 6, title: 'W0: TIH Matrix' },
    { row: 7, title: 'W11: Min Stack → Evaluate Reverse Polish Notation' },
    { row: 8, title: 'W14: Binary Tree Right Side View → Find All Anagrams in a String' },
    { row: 9, title: 'Биты: TIH Binary в W0, XOR как follow-up' },
    { row: 10, title: 'W3: двусвязный список до LRU' },
  ],
};

// ---------- validate ----------

const errors = [];
const check = (cond, msg) => { if (!cond) errors.push(msg); };
const planned = weeks.flatMap((w) => w.problems.map((p) => ({ ...p, week: w })));
const perWeek = weeks.filter((w) => w.mode === 'new').map((w) => w.problems.length);
check(planned.length === 62, `total ${planned.length} != 62`);
check(perWeek.join(',') === '2,3,4,4,4,5,5,5,5,5,5,4,4,3,4', `per-week ${perWeek}`);
const diff = (phase) => ['easy', 'medium', 'hard'].map((d) => planned.filter((p) => p.week.phase === phase && p.source.difficulty === d).length).join('/');
check(diff(1) === '15/2/0', `phase 1 difficulty ${diff(1)}`);
check(diff(2) === '6/24/0', `phase 2 difficulty ${diff(2)}`);
check(diff(3) === '0/13/2', `phase 3 difficulty ${diff(3)}`);
check(planned.filter((p) => p.grind75).length === 52, 'grind75 split != 52/10');
const poolAll = pool.levels.flatMap((l) => l.problems);
check(pool.levels.map((l) => l.problems.length).join(',') === '9,7,7', 'pool levels != 9/7/7');
const slugs = [...planned, ...poolAll].map((p) => slugOf(p.source.url));
check(new Set(slugs).size === slugs.length, 'duplicate slug across plan and pool');
check(new Set([...planned.filter((p) => p.grind75), ...poolAll].map((p) => slugOf(p.source.url))).size === 75, 'grind75 plan + pool != 75');
const ids = planned.map((p) => p.id);
check(new Set(ids).size === ids.length, 'duplicate ids');
for (const p of planned) {
  check(p.id.startsWith(`w${p.week.id.slice(1).padStart(2, '0')}-`), `bad id ${p.id} for ${p.week.id}`);
  check(p.week.workdays.includes(p.date), `${p.id} ${p.date} not a workday of ${p.week.id}`);
  check(!roadmap.holidays.includes(p.date), `${p.id} on holiday`);
  const dow = new Date(`${p.date}T12:00:00Z`).getUTCDay();
  check(dow >= 1 && dow <= 5, `${p.id} on weekend`);
  for (const pat of p.patterns) check(patterns.some((n) => n.id === pat), `${p.id}: unknown pattern ${pat}`);
}
for (const w of weeks) {
  for (const d of w.workdays) {
    const dow = new Date(`${d}T12:00:00Z`).getUTCDay();
    check(dow >= 1 && dow <= 5 && !roadmap.holidays.includes(d), `${w.id}: bad workday ${d}`);
  }
  const days = new Map();
  for (const p of w.problems) days.set(p.date, [...(days.get(p.date) ?? []), p]);
  for (const list of days.values()) list.forEach((p, i) => check(p.order === i + 1, `${p.id}: order`));
}
const weekNum = (id) => Number(id.slice(1));
for (const n of patterns) {
  for (const pre of n.prerequisites) {
    const p = patterns.find((x) => x.id === pre);
    check(p, `${n.id}: unknown prerequisite ${pre}`);
    if (p) check(weekNum(p.week) <= weekNum(n.week), `${n.id} (${n.week}) before prerequisite ${pre} (${p.week})`);
  }
}
for (const p of planned) {
  const primary = patterns.find((n) => n.id === p.patterns[0]);
  check(weekNum(primary.week) <= weekNum(p.week.id), `${p.id} in ${p.week.id} before its pattern ${primary.id} (${primary.week})`);
}
const covered = new Set(planned.flatMap((p) => p.patterns));
for (const n of patterns) check(covered.has(n.id), `pattern ${n.id} has no plan problems`);
for (const id of weeks.flatMap((w) => w.resolve_hint)) check(ids.includes(id), `resolve_hint ${id} unknown`);
// ladders
const ladderAll = ladders.flatMap((l) => l.levels.flatMap((lv) => lv.problems.map((p) => ({ ...p, pattern: l.pattern, level: lv.level }))));
const ladderSlugs = ladderAll.map((p) => p.slug);
check(new Set(ladderSlugs).size === ladderSlugs.length, 'duplicate ladder slug');
for (const p of ladderAll) {
  check(patterns.some((n) => n.id === p.pattern), `ladder ${p.id}: unknown pattern`);
  if (p.source.site === 'LeetCode') {
    check(!slugs.includes(slugOf(p.source.url)), `ladder ${p.id} duplicates a plan/pool problem`);
    check(slugOf(p.source.url) === p.slug, `ladder ${p.id}: slug != LeetCode slug`);
    const want = p.level === 2 ? 'medium' : 'easy';
    check(p.source.difficulty === want, `ladder ${p.id}: difficulty ${p.source.difficulty}, level ${p.level} expects ${want}`);
  } else {
    check(p.source.site === 'Original' && p.source.url === null && p.level === 0, `ladder ${p.id}: own drills only at level 0`);
  }
}
const warmupUrls = new Set(weeks.flatMap((w) => w.warmups.map((r) => r.url)).filter((u) => u && u.includes('leetcode.com')));
for (const p of ladderAll) check(!warmupUrls.has(p.source.url), `ladder ${p.id} duplicates a warm-up`);

const audits = new Set(JSON.stringify(roadmap).match(/"audit":\d+/g).map((s) => Number(s.split(':')[1])));
for (let r = 1; r <= 10; r++) check(audits.has(r), `audit row ${r} not applied anywhere`);

if (errors.length) {
  console.error('Roadmap validation failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
await writeFile(OUT, JSON.stringify(roadmap, null, 2) + '\n');
console.log(`ladders: ${ladders.length} patterns, ${ladderAll.length} problems (${ladderAll.filter((p) => p.source.site === 'Original').length} own drills)`);
console.log(`roadmap.json: ${planned.length} problems, weeks ${perWeek.join(',')}, difficulty ${diff(1)} | ${diff(2)} | ${diff(3)}, pool ${poolAll.length}, patterns ${patterns.length}, audit rows ${[...audits].sort((a, b) => a - b).join(',')}`);
