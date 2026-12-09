# Ступени: Стек, очередь и разбор выражений

Дополнительные задачи к теме W3. Решать их необязательно: они не входят в 62 задачи плана, не влияют на КТ и не перерешиваются. Уровни открываются по очереди, любой можно пропустить.

- **Разогрев** (3) — когда открыт узел паттерна: пройдены предпосылки или началась его неделя, что раньше.
- **Лёгкие** (4) — после 2 решённых задач разогрева.
- **Вход в medium** (4) — после 2 решённых лёгких задач.

Конспект темы: [Стек, очередь и разбор выражений](../theory/stack.md)

## Разогрев

### stack-l0-1 · Stack Simulator

Ориентир: 10 мин · своя задача-разминка

`runStack(commands: string[]): (number | null)[]`

Simulate a stack of integers. Each command is one of:

- `"push x"` — put the integer `x` on top;
- `"pop"` — remove the top element and report it;
- `"peek"` — report the top element without removing it.

Return the reported values in order. When `pop` or `peek` meets an empty stack, report `null` and change nothing. Use a plain array as the stack.

#### Examples

**Example 1**

```
Input:  commands = ["push 3", "push 5", "pop", "peek"]
Output: [5, 3]
```

**Example 2**

```
Input:  commands = ["pop"]
Output: [null]
```

#### Constraints

- `0 <= commands.length <= 10^4`
- `-10^9 <= x <= 10^9`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какой конец массива удобен для вершины стека, чтобы операции были O(1)?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Массив: `push` и `pop` работают с концом за O(1); вершина — последний элемент.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Раздели команду по пробелу; для `pop` и `peek` сначала проверь, что стек не пуст.

</details>

### stack-l0-2 · Pop the Bubbles

Ориентир: 10 мин · оригинал: [Remove All Adjacent Duplicates In String](https://leetcode.com/problems/remove-all-adjacent-duplicates-in-string/) (LeetCode, easy)

`popBubbles(s: string): string`

In a bubble game, two adjacent bubbles of the same color pop and disappear, and the neighbours of the popped pair become adjacent. This repeats while any adjacent equal pair exists.

`s` lists the bubble colors as letters. Return the final string after all pops (the result is the same in whatever order pairs pop).

#### Examples

**Example 1**

```
Input:  s = "xyyxz"
Output: "z"
```

`yy` pops, then the new pair `xx` pops, leaving `z`.

**Example 2**

```
Input:  s = "aabb"
Output: ""
```

#### Constraints

- `0 <= s.length <= 10^5`
- `s` consists of lowercase English letters.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

После лопания пары рядом оказываются новые соседи. Какую букву нужно сравнивать с текущей?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Стек уже обработанных букв.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Если вершина стека равна текущей букве — сними вершину (пара лопнула), иначе положи букву в стек. Ответ — стек, склеенный в строку.

</details>

### stack-l0-3 · Deepest Bracket

Ориентир: 10 мин · оригинал: [Maximum Nesting Depth of the Parentheses](https://leetcode.com/problems/maximum-nesting-depth-of-the-parentheses/) (LeetCode, easy)

`deepestNesting(s: string): number`

`s` is a valid arithmetic expression with digits, the operators `+ - * /` and parentheses. Return the maximum nesting depth of its parentheses: the largest number of pairs that enclose any single character.

#### Examples

**Example 1**

```
Input:  s = "((7)+(2*(3)))"
Output: 3
```

**Example 2**

```
Input:  s = "8"
Output: 0
```

#### Constraints

- `1 <= s.length <= 100`
- Parentheses in `s` are balanced.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Нужен ли здесь сам стек или достаточно знать его размер?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Счётчик открытых скобок вместо стека.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

`(` увеличивает счётчик и обновляет максимум, `)` уменьшает; остальные символы пропускаем.

</details>

## Лёгкие

### stack-l1-1 · Next Taller Building

Ориентир: 20 мин · оригинал: [Next Greater Element I](https://leetcode.com/problems/next-greater-element-i/) (LeetCode, easy)

`nextTaller(queries: number[], heights: number[]): number[]`

`heights` lists distinct building heights along a street, from west to east. `queries` is a subset of these heights. For every queried building, find the first building to its east that is taller and return that height, or `-1` if there is none. Answers go in the order of `queries`.

#### Examples

**Example 1**

```
Input:  queries = [5, 2], heights = [2, 7, 5, 9]
Output: [9, 7]
```

**Example 2**

```
Input:  queries = [9], heights = [2, 7, 5, 9]
Output: [-1]
```

#### Constraints

- `1 <= queries.length <= heights.length <= 1000`
- All values in `heights` are distinct; every query occurs in `heights`.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как за один проход по улице найти «следующий выше» сразу для всех зданий?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Монотонный стек плюс `Map` «высота → следующий выше».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Иди по `heights`; пока текущее здание выше вершины стека, снимай вершину и записывай для неё ответ — текущую высоту. Затем положи текущее в стек. Для запросов читай ответы из `Map`, по умолчанию −1.

</details>

### stack-l1-2 · Stack From a Queue

Ориентир: 20 мин · оригинал: [Implement Stack using Queues](https://leetcode.com/problems/implement-stack-using-queues/) (LeetCode, easy)

`new StackFromQueue(); push(x: number): void; pop(): number; top(): number; empty(): boolean`

Build a stack using only queue operations: add to the back, take from the front, look at the front, and get the size. Implement:

- `push(x)` — put `x` on top;
- `pop()` — remove and return the top element;
- `top()` — return the top element;
- `empty()` — return whether the stack is empty.

`pop` and `top` are called only on a non-empty stack.

#### Examples

**Example 1**

```
Input:
  ["StackFromQueue", "push", "push", "top", "pop", "empty"]
  [[], [4], [9], [], [], []]
Output:
  [null, null, null, 9, 9, false]
```

**Example 2**

```
Input:
  ["StackFromQueue", "push", "pop", "empty"]
  [[], [7], [], []]
Output:
  [null, null, 7, true]
```

#### Constraints

- `1 <= x <= 9`
- At most 100 calls in total.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Очередь отдаёт самый старый элемент, а стек — самый новый. Как сделать новый элемент самым старым?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Одна очередь и «прокрутка» после каждого `push`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

После добавления x в конец переложи из начала в конец все элементы, кроме x: теперь x стоит первым.

</details>

### stack-l1-3 · Strip Outer Brackets

Ориентир: 20 мин · оригинал: [Remove Outermost Parentheses](https://leetcode.com/problems/remove-outermost-parentheses/) (LeetCode, easy)

`stripOuter(s: string): string`

`s` is a balanced string of `(` and `)`. Split it into primitive groups — the shortest non-empty balanced pieces that follow one another — and remove the outermost pair of brackets from every group. Return the result.

#### Examples

**Example 1**

```
Input:  s = "(())()"
Output: "()"
```

**Example 2**

```
Input:  s = "((()))"
Output: "(())"
```

#### Constraints

- `1 <= s.length <= 10^5`
- `s` is a balanced parentheses string.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как понять, что скобка — внешняя для своей группы?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Счётчик глубины вместо стека.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Записывай `(` в ответ, только если до неё глубина была больше 0; записывай `)`, только если после неё глубина больше 0.

</details>

### stack-l1-4 · Typed With Backspaces

Ориентир: 20 мин · оригинал: [Backspace String Compare](https://leetcode.com/problems/backspace-string-compare/) (LeetCode, easy)

`sameAfterTyping(a: string, b: string): boolean`

Two people typed on a keyboard where `#` means backspace: it deletes the previous character, if there is one. `a` and `b` are their keystrokes. Return `true` if both end up with the same text.

#### Examples

**Example 1**

```
Input:  a = "xy#z", b = "xz"
Output: true
```

**Example 2**

```
Input:  a = "#a", b = "a"
Output: true
```

#### Constraints

- `1 <= a.length, b.length <= 200`
- Strings contain lowercase letters and `#`.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какой символ удаляет backspace? Какая структура данных так работает?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Стек: буква — `push`, `#` — `pop`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Построй итоговый текст для обеих строк стеком и сравни. Follow-up на O(1) памяти: идти с конца и считать пропуски.

</details>

## Вход в medium

### stack-l2-1 · Days Until Warmer

Ориентир: 35 мин · оригинал: [Daily Temperatures](https://leetcode.com/problems/daily-temperatures/) (LeetCode, medium)

`daysUntilWarmer(temps: number[]): number[]`

`temps[i]` is the temperature on day `i`. For each day, return how many days you have to wait for a strictly warmer day, or `0` if no warmer day comes.

#### Examples

**Example 1**

```
Input:  temps = [10, 8, 12, 9, 15]
Output: [2, 1, 2, 1, 0]
```

**Example 2**

```
Input:  temps = [5, 5, 5]
Output: [0, 0, 0]
```

#### Constraints

- `1 <= temps.length <= 10^5`
- `-50 <= temps[i] <= 50`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Это «следующий больший элемент» (stack-l1-1), только ответ — расстояние, а не значение.

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Монотонный стек индексов.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока текущая температура выше температуры дня на вершине стека, сними этот день и запиши ответ `i − j`. Потом положи i.

</details>

### stack-l2-2 · Expand the Template

Ориентир: 35 мин · оригинал: [Decode String](https://leetcode.com/problems/decode-string/) (LeetCode, medium)

`expandTemplate(s: string): string`

A compact template uses `k[text]` to mean "`text` repeated `k` times". Templates can be nested, `k` is a positive integer that may have several digits, and letters can also stand outside any brackets.

Return the expanded string.

#### Examples

**Example 1**

```
Input:  s = "2[xy]z"
Output: "xyxyz"
```

**Example 2**

```
Input:  s = "2[k3[ab]]"
Output: "kabababkababab"
```

#### Constraints

- `1 <= s.length <= 30`
- `s` is a valid template of lowercase letters, digits and square brackets.
- The expanded string has at most `10^5` characters.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Встретив `]`, что нужно знать, чтобы раскрыть текущий блок?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Стек пар «строка до блока, число повторов».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Цифры копи в число. На `[` положи в стек (текущая строка, число) и начни новую строку. На `]` сними пару: строка = сохранённая + текущая.repeat(число).

</details>

### stack-l2-3 · Colliding Carts

Ориентир: 35 мин · оригинал: [Asteroid Collision](https://leetcode.com/problems/asteroid-collision/) (LeetCode, medium)

`afterCollisions(carts: number[]): number[]`

Carts stand on a track in the order of `carts`. The absolute value is a cart's mass, the sign is its direction: positive moves right, negative moves left. All carts move at the same speed.

When two carts meet, the lighter one is destroyed; equal masses destroy each other. Carts moving in the same direction never meet. Return the carts left after all collisions, in track order.

#### Examples

**Example 1**

```
Input:  carts = [4, -7, 7]
Output: [-7, 7]
```

`-7` destroys `4`; the last `7` moves right, away from `-7`.

**Example 2**

```
Input:  carts = [-3, 3]
Output: [-3, 3]
```

#### Constraints

- `2 <= carts.length <= 10^4`
- `-1000 <= carts[i] <= 1000`
- `carts[i] != 0`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какие пары тележек вообще могут встретиться?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Стек выживших тележек слева.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Тележка влево сталкивается с вершинами стека, идущими вправо: пока вершина положительная и легче — снимай её; равная — сними и уничтожь текущую; тяжелее — текущая погибает. Если выжила — положи в стек.

</details>

### stack-l2-4 · Normalize the Path

Ориентир: 35 мин · оригинал: [Simplify Path](https://leetcode.com/problems/simplify-path/) (LeetCode, medium)

`normalizePath(path: string): string`

`path` is an absolute Unix-style path. Return its canonical form:

- it starts with a single `/`, and directory names are separated by single slashes;
- it has no trailing slash, except for the root `/` itself;
- `.` means the current directory and is dropped; `..` moves to the parent directory, and at the root it stays at the root;
- any other name, including `...`, is a regular directory name.

#### Examples

**Example 1**

```
Input:  path = "/app//src/./components/../hooks/"
Output: "/app/src/hooks"
```

**Example 2**

```
Input:  path = "/../.."
Output: "/"
```

#### Constraints

- `1 <= path.length <= 3000`
- `path` starts with `/` and contains letters, digits, `.`, `/` and `_`.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как разбить путь на части и какие части что делают?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Стек имён каталогов.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Раздели по `/`; пустые части и `.` пропусти, `..` — `pop`, остальное — `push`. Ответ — `/` + стек через `/`.

</details>

---

## Разборы

Открывать после попытки.

### stack-l0-1 · Stack Simulator

#### Solution

##### Идея

Конец массива — вершина стека: `push` и `pop` там стоят O(1). `peek` — это чтение `stack[stack.length - 1]`. Пустой стек проверяем явно: `pop()` на пустом массиве возвращает `undefined`, а по условию нужен `null`.

Очередь на массиве устроена иначе: `shift()` сдвигает весь массив за O(n), поэтому очередь держат как массив плюс индекс головы (см. конспект «Стек»).

```js
export function runStack(commands) {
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
}
```

#### Why it works

Последний элемент массива всегда — последний положенный и ещё не снятый элемент, то есть вершина стека. Каждая команда меняет массив ровно так, как определена операция.

#### Complexity

- Время: O(1) на команду, O(n) всего.
- Память: O(n).

#### Common mistakes

- Вершина в начале массива: `unshift` и `shift` — O(n) на операцию.
- Вернуть `undefined` вместо `null` для пустого стека.
- Забыть `Number(value)`: в стек попадёт строка.

### stack-l0-2 · Pop the Bubbles

#### Solution

##### Идея

Стек хранит пузыри, которые остались после обработки префикса. Новый пузырь может лопнуть только с последним оставшимся — вершиной стека. Совпали — снимаем вершину, иначе кладём новый пузырь.

```js
export function popBubbles(s) {
  const stack = [];
  for (const ch of s) {
    if (stack.length > 0 && stack[stack.length - 1] === ch) stack.pop();
    else stack.push(ch);
  }
  return stack.join('');
}
```

На LeetCode функция называется `removeDuplicates` — переименуй перед отправкой.

#### Why it works

Инвариант: стек — результат всех лопаний для обработанного префикса, и в нём нет соседних одинаковых букв. Новая буква может образовать пару только с вершиной.

#### Complexity

- Время: O(n).
- Память: O(n).

#### Common mistakes

- `replace` пар в цикле, пока строка меняется: O(n²) на длинных цепочках.
- Строка в роли стека с `slice(0, -1)`: каждое удаление копирует строку.

### stack-l0-3 · Deepest Bracket

#### Solution

##### Идея

Скобки сбалансированы, поэтому стек хранил бы одни `(`, и важен только его размер. Размер стека — это текущая глубина. Максимум текущей глубины по всей строке и есть ответ.

```js
export function deepestNesting(s) {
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
}
```

На LeetCode функция называется `maxDepth` — переименуй перед отправкой.

#### Why it works

После каждой `(` счётчик равен числу открытых и ещё не закрытых пар вокруг следующего символа, то есть глубине. Максимум счётчика — наибольшая глубина.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Обновлять максимум после `)`: глубина там уже уменьшилась.
- Считать общее число скобок вместо вложенности.

### stack-l1-1 · Next Taller Building

#### Solution

##### Идея

Перебор «для каждого запроса искать справа» — O(n · m). Монотонный стек находит ответ для всех зданий за один проход: в стеке лежат здания, для которых «следующий выше» ещё не найден, по убыванию высоты. Новое здание закрывает все более низкие вершины стека.

```js
export function nextTaller(queries, heights) {
  const next = new Map();
  const stack = [];
  for (const h of heights) {
    while (stack.length > 0 && stack[stack.length - 1] < h) next.set(stack.pop(), h);
    stack.push(h);
  }
  return queries.map((q) => next.get(q) ?? -1);
}
```

На LeetCode функция называется `nextGreaterElement` — переименуй перед отправкой.

#### Why it works

Инвариант: стек убывает снизу вверх. Здание снимается в момент, когда встречается первое более высокое справа — это и есть его ответ. Оставшиеся в стеке не имеют более высоких справа.

#### Complexity

- Время: O(n + m) — каждое здание кладётся и снимается один раз.
- Память: O(n).

#### Common mistakes

- Перебор вправо для каждого запроса: O(n · m), а на похожих задачах с n = 10⁵ — слишком медленно.
- Хранить в стеке индексы и путать их с высотами (здесь удобнее высоты, потому что они различны).

### stack-l1-2 · Stack From a Queue

#### Solution

##### Идея

Держим очередь так, чтобы её начало было вершиной стека. После `push(x)` элемент x оказывается в конце — прокручиваем очередь: n − 1 раз берём элемент из начала и ставим в конец. Тогда `pop` и `top` — обычные операции с началом очереди.

Очередь здесь — массив и индекс головы: `shift()` в JS стоит O(n).

```js
class Queue {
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
}
```

На LeetCode класс называется `MyStack` — переименуй перед отправкой.

#### Why it works

Инвариант: элементы в очереди идут от вершины стека к дну. Прокрутка после `push` ставит новый элемент в начало, сохраняя порядок остальных.

#### Complexity

- `push`: O(n); `pop`, `top`, `empty`: O(1).
- Память: O(n).

#### Common mistakes

- Использовать `pop()` массива — это операция стека, а не очереди.
- Прокручивать n раз вместо n − 1: новый элемент снова уходит в конец.
- `shift()` для снятия с начала: O(n) на операцию в JS.

### stack-l1-3 · Strip Outer Brackets

#### Solution

##### Идея

Внешняя открывающая скобка группы — та, что открывается на глубине 0; внешняя закрывающая — та, после которой глубина снова 0. Все остальные скобки оставляем. Глубина — размер воображаемого стека, хватает счётчика.

```js
export function stripOuter(s) {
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
}
```

На LeetCode функция называется `removeOuterParentheses` — переименуй перед отправкой.

#### Why it works

Группа начинается, когда глубина 0 переходит в 1, и заканчивается, когда глубина возвращается к 0. Ровно эти две скобки не попадают в ответ.

#### Complexity

- Время: O(n) (конкатенация строк в V8 оптимизирована; для надёжности можно копить массив и `join`).
- Память: O(n).

#### Common mistakes

- Проверять глубину до изменения для обеих скобок одинаково: у `)` нужно сначала уменьшить.
- Искать группы через `indexOf` и `slice` — легко ошибиться в границах.

### stack-l1-4 · Typed With Backspaces

#### Solution

##### Идея

Backspace удаляет последний напечатанный символ — это `pop` стека. Строим итоговый текст каждой строки и сравниваем. `#` на пустом стеке ничего не делает — `pop()` пустого массива безопасен.

Вариант с O(1) памяти: идти по обеим строкам с конца, считая, сколько символов нужно пропустить из-за `#`, и сравнивать оставшиеся символы попарно.

```js
export function sameAfterTyping(a, b) {
  return typed(a) === typed(b);
}

function typed(keys) {
  const stack = [];
  for (const ch of keys) {
    if (ch === '#') stack.pop();
    else stack.push(ch);
  }
  return stack.join('');
}
```

На LeetCode функция называется `backspaceCompare` — переименуй перед отправкой.

#### Why it works

Стек после обработки префикса совпадает с текстом на экране: буква дописывается в конец, `#` стирает последний символ.

#### Complexity

- Время: O(n + m).
- Память: O(n + m); с проходом с конца — O(1).

#### Common mistakes

- Забыть, что `#` в начале строки ничего не стирает.
- Удалять символы через `slice` и строки — лишние копии.

### stack-l2-1 · Days Until Warmer

#### Solution

##### Идея

Стек хранит индексы дней, для которых тёплый день ещё не найден; температуры этих дней убывают снизу вверх. Новый день «закрывает» все более холодные дни на вершине. Индексы нужны, чтобы посчитать расстояние.

```js
export function daysUntilWarmer(temps) {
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
}
```

На LeetCode функция называется `dailyTemperatures` — переименуй перед отправкой.

#### Why it works

День снимается со стека в первый же день, который теплее него, — это и есть ответ. Дни, оставшиеся в стеке до конца, тёплого дня не дождались, и у них остаётся 0.

#### Complexity

- Время: O(n) — каждый индекс кладётся и снимается один раз.
- Память: O(n).

#### Common mistakes

- Перебор вперёд для каждого дня — O(n²), на 10⁵ дней не уложиться.
- `<=` вместо `<`: равная температура не считается теплее.
- Хранить в стеке температуры вместо индексов — расстояние не посчитать.

### stack-l2-2 · Expand the Template

#### Solution

##### Идея

Вложенность — работа для стека. Пока идём внутри блока, собираем его текст в `current`. На `[` запоминаем то, что было собрано до блока, и число повторов, и начинаем с пустой строки. На `]` текущий блок готов: повторяем его и приклеиваем к сохранённому префиксу. Число может быть многозначным: `num = num * 10 + digit`.

```js
export function expandTemplate(s) {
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
}
```

На LeetCode функция называется `decodeString` — переименуй перед отправкой.

#### Why it works

Стек хранит контексты всех открытых блоков снаружи внутрь. `]` всегда закрывает самый внутренний блок, его текст в `current` уже полностью раскрыт, поэтому повторение даёт верный результат.

#### Complexity

- Время: O(длина результата).
- Память: O(длина результата).

#### Common mistakes

- Читать число как одну цифру: `10[q]` раскроется как `0[q]`.
- Не обнулять `num` после `[`.
- Рекурсивный разбор без возврата позиции — легко потерять, где закончился вложенный блок.

### stack-l2-3 · Colliding Carts

#### Solution

##### Идея

Встретиться могут только тележка, идущая вправо, и тележка правее неё, идущая влево. Стек хранит выживших слева направо. Новая тележка вправо просто кладётся. Тележка влево сталкивается с вершинами стека, пока там идут тележки вправо, и либо уничтожает их, либо погибает.

```js
export function afterCollisions(carts) {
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
}
```

На LeetCode функция называется `asteroidCollision` — переименуй перед отправкой.

#### Why it works

Инвариант: в стеке нет пары, которая ещё столкнётся, — то есть нет «вправо», за которым идёт «влево». Новая тележка восстанавливает инвариант: сталкивается только с вершинами, идущими вправо, и только пока она жива.

#### Complexity

- Время: O(n) — каждая тележка кладётся и снимается один раз.
- Память: O(n).

#### Common mistakes

- Считать, что сталкиваются «влево» и «вправо» в любом порядке: `[-3, 3]` разъезжаются.
- Забыть, что при равной массе гибнут обе.
- Обрабатывать только одно столкновение для новой тележки: она может уничтожить несколько.

### stack-l2-4 · Normalize the Path

#### Solution

##### Идея

После `split('/')` подряд идущие слэши дают пустые строки — их просто пропускаем. Стек хранит текущий путь от корня: обычное имя углубляется (`push`), `..` поднимается (`pop`, на пустом стеке ничего не делает). Знакомая фронтенду задача: так же нормализуют URL и пути импортов.

```js
export function normalizePath(path) {
  const stack = [];
  for (const part of path.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') stack.pop();
    else stack.push(part);
  }
  return '/' + stack.join('/');
}
```

На LeetCode функция называется `simplifyPath` — переименуй перед отправкой.

#### Why it works

Стек после обработки каждой части — канонический путь до текущего каталога. Пустые части и `.` его не меняют, `..` убирает последний каталог, имя добавляет новый.

#### Complexity

- Время: O(n).
- Память: O(n).

#### Common mistakes

- Считать `...` специальным именем: это обычный каталог.
- Не обработать `..` в корне.
- Оставить завершающий слэш или двойные слэши в ответе.
