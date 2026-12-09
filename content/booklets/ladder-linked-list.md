# Ступени: Связный список

Дополнительные задачи к теме W3. Решать их необязательно: они не входят в 62 задачи плана, не влияют на КТ и не перерешиваются. Уровни открываются по очереди, любой можно пропустить.

- **Разогрев** (3) — когда открыт узел паттерна: пройдены предпосылки или началась его неделя, что раньше.
- **Лёгкие** (3) — после 2 решённых задач разогрева.
- **Вход в medium** (4) — после 2 решённых лёгких задач.

Конспект темы: [Связный список](../theory/linked-list.md)

## Разогрев

### linked-list-l0-1 · Walk the Chain

Ориентир: 10 мин · своя задача-разминка

`lengthAndSum(head: ListNode | null): [number, number]`

A singly linked list is made of `ListNode` objects with fields `val` and `next` (see `lib/structures.js`); `head` is its first node or `null` for an empty list.

Walk the list once and return a pair `[length, sum]`: the number of nodes and the sum of their values. Do not convert the list to an array.

In examples the list is written as an array of values from head to tail.

#### Examples

**Example 1**

```
Input:  head = [3, 1, 4]
Output: [3, 8]
```

**Example 2**

```
Input:  head = []
Output: [0, 0]
```

#### Constraints

- `0 <= number of nodes <= 10^4`
- `-1000 <= Node.val <= 1000`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как перейти от одного узла к следующему и как понять, что список кончился?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Указатель `node`, который идёт от `head` по `next`, пока не станет `null`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Цикл `while (node !== null)`: увеличь счётчик, добавь `node.val` к сумме, сдвинь `node = node.next`.

</details>

### linked-list-l0-2 · Bits on a Chain

Ориентир: 10 мин · оригинал: [Convert Binary Number in a Linked List to Integer](https://leetcode.com/problems/convert-binary-number-in-a-linked-list-to-integer/) (LeetCode, easy)

`bitsToNumber(head: ListNode): number`

A sensor sends a binary number one bit at a time, most significant bit first, and the bits are stored in a singly linked list in arrival order. Return the decimal value of the number.

#### Examples

**Example 1**

```
Input:  head = [1, 1, 0]
Output: 6
```

**Example 2**

```
Input:  head = [0, 0, 1, 1]
Output: 3
```

#### Constraints

- `1 <= number of nodes <= 30`
- `Node.val` is `0` or `1`.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Ты не знаешь длину заранее. Как меняется число, когда справа дописывают ещё одну цифру?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Накопитель: одно число, которое обновляется на каждом узле.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

`value = value * 2 + node.val` для каждого узла слева направо.

</details>

### linked-list-l0-3 · Dedupe a Sorted Chain

Ориентир: 10 мин · оригинал: [Remove Duplicates from Sorted List](https://leetcode.com/problems/remove-duplicates-from-sorted-list/) (LeetCode, easy)

`dedupeSorted(head: ListNode | null): ListNode | null`

`head` is a singly linked list sorted in non-decreasing order. Remove nodes so that every value appears once, keeping the list sorted, and return the head. Change `next` links; do not create new nodes.

#### Examples

**Example 1**

```
Input:  head = [2, 2, 2, 5]
Output: [2, 5]
```

**Example 2**

```
Input:  head = [1, 4, 4, 6, 6]
Output: [1, 4, 6]
```

#### Constraints

- `0 <= number of nodes <= 300`
- `-100 <= Node.val <= 100`
- The list is sorted in non-decreasing order.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Где в отсортированном списке стоят одинаковые значения?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Один указатель `node` и перешивка `node.next`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока `node.next` существует: если его значение равно `node.val` — выкинь его (`node.next = node.next.next`), иначе сдвинь `node`.

</details>

## Лёгкие

### linked-list-l1-1 · Skip the Closed Stops

Ориентир: 20 мин · оригинал: [Remove Linked List Elements](https://leetcode.com/problems/remove-linked-list-elements/) (LeetCode, easy)

`removeStops(head: ListNode | null, closed: number): ListNode | null`

A bus route is a singly linked list of stop numbers. Stop `closed` is shut for repairs and may appear several times on the route. Remove every node with value `closed` and return the new head (it may change, and the list may become empty).

#### Examples

**Example 1**

```
Input:  head = [5, 3, 5, 8], closed = 5
Output: [3, 8]
```

**Example 2**

```
Input:  head = [9, 9], closed = 9
Output: []
```

#### Constraints

- `0 <= number of nodes <= 10^4`
- `1 <= Node.val, closed <= 50`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Чем удаление первого узла отличается от удаления узла в середине?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Фиктивный узел (dummy) перед головой.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Создай `dummy` с `next = head`, иди указателем `prev` от `dummy`: если `prev.next.val === closed` — перешей `prev.next`, иначе сдвинь `prev`. Верни `dummy.next`.

</details>

### linked-list-l1-2 · Mirror Chain

Ориентир: 20 мин · оригинал: [Palindrome Linked List](https://leetcode.com/problems/palindrome-linked-list/) (LeetCode, easy)

`isMirrorChain(head: ListNode): boolean`

Return `true` if the values of a singly linked list read the same from head to tail and from tail to head.

Follow-up: can you do it in O(n) time and O(1) extra memory?

#### Examples

**Example 1**

```
Input:  head = [3, 7, 3]
Output: true
```

**Example 2**

```
Input:  head = [4, 4, 5]
Output: false
```

#### Constraints

- `1 <= number of nodes <= 10^5`
- `0 <= Node.val <= 9`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Простой путь — скопировать значения в массив. Для O(1) памяти: какую половину списка нужно прочитать задом наперёд?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Быстрый и медленный указатели, затем разворот второй половины.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Найди середину (slow/fast), разверни список от середины, сравни узлы с начала и с конца развёрнутой половины, пока она не кончится.

</details>

### linked-list-l1-3 · Where the Routes Merge

Ориентир: 20 мин · оригинал: [Intersection of Two Linked Lists](https://leetcode.com/problems/intersection-of-two-linked-lists/) (LeetCode, easy)

`mergePoint(headA: ListNode | null, headB: ListNode | null): ListNode | null`

Two singly linked lists may merge: from some node on, they share the same node objects up to the end. Return the first shared node, or `null` if the lists never merge. Do not change the lists.

Examples describe the lists by three arrays: list A is `a` followed by `shared`, list B is `b` followed by `shared`, and the `shared` part is the same nodes in both lists. Your function receives only the two heads. Equal values do not mean a shared node — compare nodes, not values.

#### Examples

**Example 1**

```
Input:  a = [3, 7], b = [9], shared = [2, 6]
Output: the node with value 2
```

**Example 2**

```
Input:  a = [6, 2], b = [2], shared = [9]
Output: the node with value 9
```

The `2` in list A and the `2` in list B are different nodes; the first shared node holds `9`.

#### Constraints

- `0 <= a.length, b.length, shared.length <= 3 · 10^4`
- `1 <= Node.val <= 10^5`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если бы списки были одинаковой длины, как найти общий узел за один проход?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Выравнивание длин: либо посчитать длины, либо два указателя, которые меняют список в конце.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

`p` идёт по A, затем перескакивает на голову B; `q` — по B, затем на голову A. Оба пройдут `a + b + shared` шагов и встретятся на первом общем узле (или оба станут `null`).

</details>

## Вход в medium

### linked-list-l2-1 · Drop From the End

Ориентир: 35 мин · оригинал: [Remove Nth Node From End of List](https://leetcode.com/problems/remove-nth-node-from-end-of-list/) (LeetCode, medium)

`dropFromEnd(head: ListNode, k: number): ListNode | null`

Remove the `k`-th node from the end of a singly linked list (`k = 1` is the last node) and return the head.

Follow-up: do it in one pass.

#### Examples

**Example 1**

```
Input:  head = [6, 7, 8, 9], k = 4
Output: [7, 8, 9]
```

**Example 2**

```
Input:  head = [6, 7, 8, 9], k = 1
Output: [6, 7, 8]
```

#### Constraints

- `1 <= number of nodes <= 30`
- `1 <= k <= number of nodes`
- `0 <= Node.val <= 100`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как за один проход узнать, где стоит k-й с конца, не зная длины?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя на фиксированном расстоянии плюс `dummy`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Передний указатель уходит на k шагов вперёд от `dummy`. Потом оба идут вместе, пока передний не дойдёт до последнего узла. Задний стоит перед удаляемым — перешей его `next`.

</details>

### linked-list-l2-2 · Add Reversed Digits

Ориентир: 35 мин · оригинал: [Add Two Numbers](https://leetcode.com/problems/add-two-numbers/) (LeetCode, medium)

`addReversed(l1: ListNode, l2: ListNode): ListNode`

Two non-negative integers are stored as singly linked lists of digits in reverse order: the head holds the ones digit. Return their sum as a list in the same format. The numbers can have up to 100 digits, so do not convert them to `Number`.

#### Examples

**Example 1**

```
Input:  l1 = [5, 1], l2 = [7, 2]
Output: [2, 4]
```

15 + 27 = 42.

**Example 2**

```
Input:  l1 = [9, 9], l2 = [1]
Output: [0, 0, 1]
```

99 + 1 = 100.

#### Constraints

- `1 <= number of nodes in each list <= 100`
- `0 <= Node.val <= 9`
- No leading zeros, except the number 0 itself.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как складывают числа столбиком и почему обратный порядок цифр здесь удобен?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя, перенос (carry) и `dummy` для результата.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока есть цифры хотя бы в одном списке или перенос: сумма = цифра1 + цифра2 + carry, новый узел `sum % 10`, `carry = Math.floor(sum / 10)`.

</details>

### linked-list-l2-3 · Swap Neighbours

Ориентир: 35 мин · оригинал: [Swap Nodes in Pairs](https://leetcode.com/problems/swap-nodes-in-pairs/) (LeetCode, medium)

`swapNeighbours(head: ListNode | null): ListNode | null`

Swap every two adjacent nodes of a singly linked list — the 1st with the 2nd, the 3rd with the 4th, and so on — and return the new head. A last node without a pair stays in place. Rearrange the nodes themselves; changing `val` fields is not allowed.

#### Examples

**Example 1**

```
Input:  head = [5, 6, 7, 8, 9]
Output: [6, 5, 8, 7, 9]
```

**Example 2**

```
Input:  head = [4, 2]
Output: [2, 4]
```

#### Constraints

- `0 <= number of nodes <= 100`
- `0 <= Node.val <= 100`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сколько ссылок `next` меняется при обмене одной пары и чья ссылка указывает на эту пару?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

`dummy` и указатель `prev` на узел перед текущей парой.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пара `first = prev.next`, `second = first.next`: `first.next = second.next`, `second.next = first`, `prev.next = second`; затем `prev = first`.

</details>

### linked-list-l2-4 · Odd Positions First

Ориентир: 35 мин · оригинал: [Odd Even Linked List](https://leetcode.com/problems/odd-even-linked-list/) (LeetCode, medium)

`oddPositionsFirst(head: ListNode | null): ListNode | null`

Reorder a singly linked list so that all nodes at odd positions (1st, 3rd, 5th, …) come first, followed by all nodes at even positions. Keep the relative order inside each group. Positions count from 1 and do not depend on values. Use O(1) extra memory.

#### Examples

**Example 1**

```
Input:  head = [10, 20, 30, 40]
Output: [10, 30, 20, 40]
```

**Example 2**

```
Input:  head = [9, 1, 9]
Output: [9, 9, 1]
```

#### Constraints

- `0 <= number of nodes <= 10^4`
- `-10^6 <= Node.val <= 10^6`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Можно ли собрать две отдельные цепочки и потом их склеить?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два хвоста: `odd` и `even`, плюс запомненная голова чётной цепочки.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пока у `even` есть следующий: `odd.next = even.next`, `odd = odd.next`, `even.next = odd.next`, `even = even.next`. В конце `odd.next = evenHead`.

</details>

---

## Разборы

Открывать после попытки.

### linked-list-l0-1 · Walk the Chain

#### Solution

##### Идея

Базовый обход списка: указатель начинается с `head` и сдвигается по `next`. Конец списка — `null`, поэтому пустой список (`head === null`) обрабатывается тем же циклом без отдельной ветки.

Этот цикл — каркас почти всех задач на списки: меняется только то, что делаем с текущим узлом.

```js
export function lengthAndSum(head) {
  let length = 0;
  let sum = 0;
  for (let node = head; node !== null; node = node.next) {
    length++;
    sum += node.val;
  }
  return [length, sum];
}
```

#### Why it works

Перед каждой итерацией `node` — первый ещё не посчитанный узел, а `length` и `sum` описывают все узлы до него. Когда `node` становится `null`, посчитаны все.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Условие `node.next !== null`: последний узел не попадёт в подсчёт, а на пустом списке будет TypeError.
- Рекурсивный обход: на 10⁴ узлах близко к пределу стека вызовов V8.

### linked-list-l0-2 · Bits on a Chain

#### Solution

##### Идея

Дописать бит справа — значит умножить текущее значение на 2 и прибавить бит (как дописать десятичную цифру: умножить на 10). Поэтому длина списка не нужна: идём от головы и обновляем накопитель.

```js
export function bitsToNumber(head) {
  let value = 0;
  for (let node = head; node !== null; node = node.next) {
    value = value * 2 + node.val;
  }
  return value;
}
```

На LeetCode функция называется `getDecimalValue` — переименуй перед отправкой.

#### Why it works

После обработки k узлов `value` равно числу, записанному первыми k битами. Новый бит сдвигает их на разряд влево и занимает младший разряд.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Сначала считать длину и степени двойки — лишний проход.
- `(value << 1) | bit` работает только до 31 бита: побитовые операции в JS 32-битные со знаком.

### linked-list-l0-3 · Dedupe a Sorted Chain

#### Solution

##### Идея

В отсортированном списке дубликаты стоят подряд. Стоим на узле и смотрим на следующий: совпал — пропускаем его перешивкой `next` и **не сдвигаемся**, потому что за ним может быть ещё один такой же. Не совпал — идём дальше.

```js
export function dedupeSorted(head) {
  let node = head;
  while (node !== null && node.next !== null) {
    if (node.next.val === node.val) node.next = node.next.next;
    else node = node.next;
  }
  return head;
}
```

На LeetCode функция называется `deleteDuplicates` — переименуй перед отправкой.

#### Why it works

Инвариант: от `head` до `node` все значения уникальны. Узел-дубликат выбрасывается сразу, поэтому, когда `node` сдвигается, его следующий узел точно больше.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Сдвигать `node` после удаления: из трёх одинаковых подряд останутся два.
- Не проверить `head === null` перед обращением к `head.next`.

### linked-list-l1-1 · Skip the Closed Stops

#### Solution

##### Идея

Чтобы удалить узел, нужно изменить `next` у его предыдущего. У головы предыдущего нет — отсюда отдельные ветки и ошибки. Фиктивный узел `dummy` перед головой даёт предыдущий узел всем, и голова удаляется тем же кодом. Ответ — `dummy.next`.

```js
export function removeStops(head, closed) {
  const dummy = new ListNode(0, head);
  let prev = dummy;
  while (prev.next !== null) {
    if (prev.next.val === closed) prev.next = prev.next.next;
    else prev = prev.next;
  }
  return dummy.next;
}
```

На LeetCode функция называется `removeElements` — переименуй перед отправкой.

#### Why it works

Инвариант: от `dummy` до `prev` закрытых остановок нет. Каждый шаг либо выбрасывает `prev.next`, либо сдвигает `prev` на проверенный узел.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Вернуть исходный `head`, хотя его удалили.
- Сдвигать `prev` после удаления: подряд идущие закрытые остановки останутся.

### linked-list-l1-2 · Mirror Chain

#### Solution

##### 1. Массив

Скопировать значения в массив и проверить палиндром двумя указателями. O(n) памяти — для интервью нормальный первый ответ.

##### 2. O(1) памяти

1. `slow` идёт на шаг, `fast` на два; когда `fast` дошёл до конца, `slow` — в середине (для нечётной длины средний узел уходит во вторую половину, сравнение его не задевает).
2. Разворачиваем список от `slow` (задача w03-03).
3. Сравниваем первую половину и развёрнутую вторую, пока вторая не кончится.

Хорошая привычка — вернуть список в исходный вид вторым разворотом, если вызывающий код его ещё использует.

```js
export function isMirrorChain(head) {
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
}
```

На LeetCode функция называется `isPalindrome` — переименуй перед отправкой.

#### Why it works

После разворота вторая половина читается с конца исходного списка. Узел первой половины, на который указывает `left`, всё ещё ведёт в середину, поэтому сравнение идёт пара за парой: k-й с начала против k-го с конца.

#### Complexity

- Время: O(n).
- Память: O(1) (вариант с массивом — O(n)).

#### Common mistakes

- Сравнивать, пока не кончится `left`: в первой половине на узел больше, и `right` станет `null` раньше.
- Сравнивать строки `JSON.stringify` прямого и обратного массива — работает, но на интервью ждут разбор указателей.
- Рекурсивная проверка с конца: на 10⁵ узлах переполнит стек.

### linked-list-l1-3 · Where the Routes Merge

#### Solution

##### 1. Set

Положить все узлы A в `Set` (узлы, не значения), идти по B до первого узла из множества. O(n + m) времени и O(n) памяти.

##### 2. Два указателя, O(1) памяти

Длины частей до слияния — `a` и `b`. Указатель `p` проходит A (`a + shared`), затем начинает B и через `b` шагов оказывается на первом общем узле — всего `a + shared + b` шагов. Указатель `q` симметрично проходит то же число шагов. Поэтому они приходят на первый общий узел одновременно. Если общего нет, оба одновременно станут `null`.

```js
export function mergePoint(headA, headB) {
  let p = headA;
  let q = headB;
  while (p !== q) {
    p = p === null ? headB : p.next;
    q = q === null ? headA : q.next;
  }
  return p;
}
```

На LeetCode функция называется `getIntersectionNode` — переименуй перед отправкой.

#### Why it works

Оба указателя делают одинаковое число шагов `a + b + shared` до первого общего узла. До этого они не могут совпасть: совпадение означало бы общий узел раньше. Без общей части оба через `a + b` шагов (плюс переходы) равны `null`, и цикл заканчивается.

#### Complexity

- Время: O(n + m).
- Память: O(1) (вариант с `Set` — O(n)).

#### Common mistakes

- Сравнивать значения `p.val === q.val`: одинаковые значения бывают и до слияния.
- Перескакивать на чужую голову с `p.next === null` вместо `p === null`: без общей части цикл не закончится.

### linked-list-l2-1 · Drop From the End

#### Solution

##### 1. Два прохода

Посчитать длину `n`, затем дойти до узла номер `n − k` (перед удаляемым) и перешить ссылку.

##### 2. Один проход

Держим два указателя с разрывом k узлов. Когда передний стоит на последнем узле, задний — ровно перед k-м с конца. `dummy` перед головой нужен на случай `k = n`: удаляется голова, и у неё нет предыдущего узла.

```js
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
}
```

На LeetCode функция называется `removeNthFromEnd` — переименуй перед отправкой.

#### Why it works

Между `back` и `front` всегда k узлов. Когда `front` — последний узел, после `back` идут ровно k узлов, и первый из них — k-й с конца.

#### Complexity

- Время: O(n), один проход.
- Память: O(1).

#### Common mistakes

- Без `dummy`: при `k = n` (удалить голову) код падает или удаляет не тот узел.
- Ошибка на единицу в разрыве: проверь на списке из одного узла с `k = 1`.

### linked-list-l2-2 · Add Reversed Digits

#### Solution

##### Идея

Сложение столбиком идёт от младших разрядов — а они как раз в голове списков. Идём по обоим спискам одновременно; если один кончился, его цифра — 0. Перенос после последних цифр даёт ещё один узел.

Перевод в `Number` ломается после 2⁵³ (≈ 16 цифр), а через `BigInt` — работает, но обходит суть задачи.

```js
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
}
```

На LeetCode функция называется `addTwoNumbers` — переименуй перед отправкой.

#### Why it works

После k шагов построенные k узлов — младшие k цифр суммы, а `carry` — перенос в следующий разряд. Цикл не заканчивается, пока остаётся хоть одна цифра или перенос.

#### Complexity

- Время: O(max(n, m)).
- Память: O(max(n, m)) на результат.

#### Common mistakes

- Забыть последний перенос: `[9,9] + [1]` даст `[0,0]` вместо `[0,0,1]`.
- Перевести списки в `Number`: на длинных числах теряется точность.

### linked-list-l2-3 · Swap Neighbours

#### Solution

##### Идея

Обмен пары меняет три ссылки: у узла перед парой, у первого и у второго узла пары. Узел перед первой парой — `dummy`. После обмена `first` стоит вторым, он и становится «узлом перед следующей парой».

Рисуй стрелки на бумаге: в задачах на перешивку порядок присваиваний — главный источник ошибок.

```js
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
}
```

На LeetCode функция называется `swapPairs` — переименуй перед отправкой.

#### Why it works

Инвариант: до `prev` включительно все пары уже обменяны, а `prev.next` — начало необработанной части. Три присваивания обменивают одну пару и сохраняют связь с остатком списка.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Порядок присваиваний: если сначала `second.next = first`, ссылка на остаток списка теряется.
- Менять местами `val` вместо узлов — запрещено условием.

### linked-list-l2-4 · Odd Positions First

#### Solution

##### Идея

Расплетаем список на две цепочки: нечётные позиции и чётные. Узлы идут через один, поэтому каждый хвост цепляет узел, следующий за другим хвостом. Голову чётной цепочки запоминаем заранее и приклеиваем её к хвосту нечётной.

```js
export function oddPositionsFirst(head) {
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
}
```

На LeetCode функция называется `oddEvenList` — переименуй перед отправкой.

#### Why it works

Инвариант: `odd` — хвост цепочки нечётных позиций, `even` — хвост чётных, и `even.next` — первый необработанный узел (он на нечётной позиции). Каждая итерация переносит один нечётный и один чётный узел в свои цепочки.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Делить по чётности значений, а не позиций.
- Не запомнить `evenHead`: после перешивки до чётной цепочки не добраться.
- Условие цикла только `even !== null`: на нечётной длине упадёт на `even.next.next`.
