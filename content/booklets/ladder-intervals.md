# Ступени: Интервалы

Дополнительные задачи к теме W5. Решать их необязательно: они не входят в 62 задачи плана, не влияют на КТ и не перерешиваются. Все уровни открыты сразу, любую задачу можно пропустить.

- **Разогрев** — 3
- **Лёгкие** — 3
- **Вход в medium** — 3

Конспект темы: [Интервалы](../theory/intervals.md)

## Разогрев

### intervals-l0-1 · Common Time

Ориентир: 10 мин · своя задача-разминка

`commonTime(a: [number, number], b: [number, number]): [number, number] | null`

Two colleagues each have one free slot: `a = [start, end]` and `b = [start, end]`, both ends inclusive (minutes of the day).

Return the slot when both are free, as `[start, end]`, or `null` if the slots do not share a single minute. Slots that only touch, like `[1, 4]` and `[4, 9]`, share minute 4.

#### Examples

**Example 1**

```
Input:  a = [60, 120], b = [90, 180]
Output: [90, 120]
```

**Example 2**

```
Input:  a = [1, 4], b = [4, 9]
Output: [4, 4]
```

**Example 3**

```
Input:  a = [10, 20], b = [30, 40]
Output: null
```

#### Constraints

- `0 <= start <= end <= 1440` for both slots

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Как выглядит общий отрезок двух отрезков, если он есть? Чем определяются его начало и конец?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Пересечение — от большего из начал до меньшего из концов.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Посчитай `start = max(a[0], b[0])` и `end = min(a[1], b[1])`; если `start <= end` — это ответ, иначе `null`.

</details>

### intervals-l0-2 · Seat Ranges

Ориентир: 10 мин · оригинал: [Summary Ranges](https://leetcode.com/problems/summary-ranges/) (LeetCode, easy)

`seatRanges(seats: number[]): string[]`

A theatre sold the seats listed in `seats`: distinct numbers in increasing order. The box office prints them compactly: every maximal run of consecutive seats `a, a + 1, …, b` becomes `"a->b"`, and a run of one seat becomes `"a"`.

Return the list of runs in order.

#### Examples

**Example 1**

```
Input:  seats = [0, 1, 2, 4, 5, 7]
Output: ["0->2", "4->5", "7"]
```

**Example 2**

```
Input:  seats = [0, 2, 3, 4, 6, 8, 9]
Output: ["0", "2->4", "6", "8->9"]
```

#### Constraints

- `0 <= seats.length <= 20`
- `-2^31 <= seats[i] <= 2^31 - 1`
- `seats` is strictly increasing.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Где кончается одна серия и начинается другая?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Один проход с запоминанием начала текущей серии.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Запомни `start = seats[i]`; пока следующий элемент на 1 больше текущего — иди дальше. Затем запиши `"start"` или `"start->end"` и начни новую серию.

</details>

### intervals-l0-3 · Poison Clock

Ориентир: 10 мин · оригинал: [Teemo Attacking](https://leetcode.com/problems/teemo-attacking/) (LeetCode, easy)

`poisonClock(hits: number[], duration: number): number`

In a game, every hit poisons the target for `duration` seconds: a hit at second `t` keeps it poisoned during `[t, t + duration - 1]`. A new hit while the target is still poisoned restarts the timer instead of adding to it.

`hits` lists the hit times in non-decreasing order. Return the total number of seconds the target is poisoned.

#### Examples

**Example 1**

```
Input:  hits = [1, 4], duration = 2
Output: 4
```

**Example 2**

```
Input:  hits = [1, 2], duration = 2
Output: 3
```

#### Constraints

- `1 <= hits.length <= 10^4`
- `0 <= hits[i] <= 10^7`
- `0 <= duration <= 10^7`
- `hits` is sorted in non-decreasing order.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Каждый удар даёт отрезок отравления. Как посчитать длину их объединения, если отрезки уже отсортированы?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Отсортированные интервалы одинаковой длины: вклад каждого удара зависит только от времени до следующего удара.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого удара, кроме последнего, прибавь `min(duration, hits[i + 1] - hits[i])`; для последнего — `duration`.

</details>

## Лёгкие

### intervals-l1-1 · Clashing Events

Ориентир: 20 мин · оригинал: [Determine if Two Events Have Conflict](https://leetcode.com/problems/determine-if-two-events-have-conflict/) (LeetCode, easy)

`eventsClash(event1: [string, string], event2: [string, string]): boolean`

Two events on the same day are given as `[start, end]` with times in `"HH:MM"` format (24-hour clock, inclusive ends). They clash if there is at least one minute that belongs to both.

Return `true` if the events clash.

#### Examples

**Example 1**

```
Input:  event1 = ["01:15", "02:00"], event2 = ["02:00", "03:00"]
Output: true
```

**Example 2**

```
Input:  event1 = ["01:00", "02:00"], event2 = ["01:20", "03:00"]
Output: true
```

**Example 3**

```
Input:  event1 = ["10:00", "11:00"], event2 = ["14:00", "15:00"]
Output: false
```

#### Constraints

- Times are valid `"HH:MM"` strings from `"00:00"` to `"23:59"`.
- `start <= end` for each event.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Можно ли сравнивать время в формате `"HH:MM"` прямо как строки?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Проверка пересечения двух отрезков: каждый начинается не позже конца другого.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Верни `event1[0] <= event2[1] && event2[0] <= event1[1]` — строки одинаковой длины с ведущими нулями сравниваются лексикографически в том же порядке, что и время.

</details>

### intervals-l1-2 · Parking Coverage

Ориентир: 20 мин · оригинал: [Points That Intersect With Cars](https://leetcode.com/problems/points-that-intersect-with-cars/) (LeetCode, easy)

`parkingCoverage(cars: [number, number][]): number`

A street has parking spots numbered by integers. Each parked car covers spots `[start, end]`, both ends inclusive; cars may overlap on the map because the data is noisy.

Return how many distinct spots are covered by at least one car.

#### Examples

**Example 1**

```
Input:  cars = [[3, 6], [1, 5], [4, 7]]
Output: 7
```

**Example 2**

```
Input:  cars = [[1, 3], [5, 8]]
Output: 7
```

#### Constraints

- `1 <= cars.length <= 100`
- `1 <= start <= end <= 100`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Если отрезки пересекаются, простая сумма длин посчитает общие места дважды. Как избавиться от пересечений?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Слияние отрезков (сортировка по началу), затем сумма длин.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Отсортируй по началу, слей пересекающиеся, сложи `end - start + 1` по слитым отрезкам. Для маленьких координат подойдёт и массив отметок.

</details>

### intervals-l1-3 · Full Shift Coverage

Ориентир: 20 мин · оригинал: [Check if All the Integers in a Range Are Covered](https://leetcode.com/problems/check-if-all-the-integers-in-a-range-are-covered/) (LeetCode, easy)

`shiftCovered(shifts: [number, number][], left: number, right: number): boolean`

A help desk must be staffed every hour from `left` to `right`, inclusive. `shifts[i] = [start, end]` means some agent works every hour from `start` to `end`, inclusive.

Return `true` if every hour in `[left, right]` is covered by at least one shift.

#### Examples

**Example 1**

```
Input:  shifts = [[1, 2], [3, 4], [5, 6]], left = 2, right = 5
Output: true
```

**Example 2**

```
Input:  shifts = [[1, 10], [10, 20]], left = 21, right = 21
Output: false
```

#### Constraints

- `1 <= shifts.length <= 50`
- `1 <= start <= end <= 50`
- `1 <= left <= right <= 50`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Достаточно найти хотя бы один непокрытый час. Как пройти по часам, не проверяя каждую смену на каждом часе заново?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Сортировка смен по началу и «покрыто до» — правая граница, до которой всё уже закрыто.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Держи `need = left`. Иди по сменам в порядке начала: если смена начинается не позже `need` — сдвинь `need` за её конец; если начинается позже `need` — час `need` не покрыт.

</details>

## Вход в medium

### intervals-l2-1 · Cancel the Fewest

Ориентир: 35 мин · оригинал: [Non-overlapping Intervals](https://leetcode.com/problems/non-overlapping-intervals/) (LeetCode, medium)

`cancelFewest(meetings: [number, number][]): number`

A room has requests `meetings[i] = [start, end]`. Here a meeting occupies `[start, end)`: one meeting may start exactly when another ends.

Return the minimum number of requests to cancel so that the remaining meetings do not overlap.

#### Examples

**Example 1**

```
Input:  meetings = [[1, 2], [2, 3], [3, 4], [1, 3]]
Output: 1
```

**Example 2**

```
Input:  meetings = [[1, 2], [1, 2], [1, 2]]
Output: 2
```

**Example 3**

```
Input:  meetings = [[1, 2], [2, 3]]
Output: 0
```

#### Constraints

- `1 <= meetings.length <= 10^5`
- `-5 * 10^4 <= start < end <= 5 * 10^4`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Отменить как можно меньше — значит оставить как можно больше. Какую встречу выгоднее всего оставить первой?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Жадный выбор: сортировка по **концу**.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Отсортируй по концу; оставляй встречу, если она начинается не раньше конца последней оставленной, иначе отменяй. Ответ — число отменённых.

</details>

### intervals-l2-2 · Fewest Sweeps

Ориентир: 35 мин · оригинал: [Minimum Number of Arrows to Burst Balloons](https://leetcode.com/problems/minimum-number-of-arrows-to-burst-balloons/) (LeetCode, medium)

`fewestSweeps(spans: [number, number][]): number`

A drone inspects antennas along a road. Antenna `i` is visible from any point `x` with `spans[i][0] <= x <= spans[i][1]`. One stop of the drone at point `x` inspects every antenna visible from `x`.

Return the minimum number of stops needed to inspect all antennas.

#### Examples

**Example 1**

```
Input:  spans = [[10, 16], [2, 8], [1, 6], [7, 12]]
Output: 2
```

**Example 2**

```
Input:  spans = [[1, 2], [3, 4], [5, 6], [7, 8]]
Output: 4
```

**Example 3**

```
Input:  spans = [[1, 2], [2, 3], [3, 4], [4, 5]]
Output: 2
```

#### Constraints

- `1 <= spans.length <= 10^5`
- `-2^31 <= spans[i][0] <= spans[i][1] <= 2^31 - 1`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Возьми антенну, видимость которой кончается раньше всех. Где выгоднее всего поставить остановку, чтобы её охватить?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Жадный выбор по концу, как в задаче о непересекающихся отрезках.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Отсортируй по концу; ставь остановку в конце первой непокрытой антенны и пропускай все антенны, которые начинаются не позже этой точки.

</details>

### intervals-l2-3 · Both Busy

Ориентир: 35 мин · оригинал: [Interval List Intersections](https://leetcode.com/problems/interval-list-intersections/) (LeetCode, medium)

`bothBusy(first: [number, number][], second: [number, number][]): [number, number][]`

Two people share their busy calendars: `first` and `second` are lists of blocks `[start, end]` with inclusive ends. Each list is sorted by start, and its blocks do not overlap.

Return the list of time blocks when **both** are busy, sorted by start.

#### Examples

**Example 1**

```
Input:  first = [[0, 2], [5, 10], [13, 23], [24, 25]], second = [[1, 5], [8, 12], [15, 24], [25, 26]]
Output: [[1, 2], [5, 5], [8, 10], [15, 23], [24, 24], [25, 25]]
```

**Example 2**

```
Input:  first = [[1, 3], [5, 9]], second = []
Output: []
```

#### Constraints

- `0 <= first.length, second.length <= 1000`
- `0 <= start <= end <= 10^9`
- Each list is sorted, and its blocks are pairwise disjoint.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Оба списка отсортированы. Нужно ли сравнивать каждый блок первого списка с каждым блоком второго?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два указателя, по одному на каждый список, как при слиянии отсортированных массивов.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пересечение текущих блоков — `[max начал, min концов]`, если оно непусто. Затем сдвинь указатель того блока, который кончается раньше.

</details>

---

## Разборы

Открывать после попытки.

### intervals-l0-1 · Common Time

#### Solution

##### Идея

Общая минута должна быть не раньше обоих начал и не позже обоих концов. Поэтому пересечение — `[max(начал), min(концов)]`, и оно пусто ровно тогда, когда это начало больше конца. Та же формула даёт проверку «пересекаются ли»: `a[0] <= b[1] && b[0] <= a[1]` (шаблон 1 конспекта «Интервалы»).

```js
export function commonTime(a, b) {
  const start = Math.max(a[0], b[0]);
  const end = Math.min(a[1], b[1]);
  return start <= end ? [start, end] : null;
}
```

#### Why it works

Минута x свободна у обоих, когда `a[0] <= x <= a[1]` и `b[0] <= x <= b[1]`, то есть `max(a[0], b[0]) <= x <= min(a[1], b[1])`. Такие x есть, только если левая граница не больше правой.

#### Complexity

- Время: O(1).
- Память: O(1).

#### Common mistakes

- Перебирать четыре случая взаимного расположения вручную: легко пропустить вложенный отрезок.
- `start < end` вместо `<=`: касающиеся слоты `[1, 4]` и `[4, 9]` потеряют общую минуту 4.
- Проверять только `a[0] <= b[1]`: если b целиком левее a, условие истинно, а пересечения нет.

### intervals-l0-2 · Seat Ranges

#### Solution

##### Идея

Серия рвётся ровно там, где соседние числа отличаются больше чем на 1. Идём по массиву, держим начало текущей серии и закрываем её, когда следующее число не продолжает её (или массив кончился). Это интервалы «наоборот»: из точек собираем отрезки.

```js
export function seatRanges(seats) {
  const out = [];
  let i = 0;
  while (i < seats.length) {
    const start = seats[i];
    while (i + 1 < seats.length && seats[i + 1] === seats[i] + 1) i++;
    out.push(start === seats[i] ? String(start) : `${start}->${seats[i]}`);
    i++;
  }
  return out;
}
```

На LeetCode функция называется `summaryRanges` — переименуй перед отправкой.

#### Why it works

Внутренний цикл доходит до последнего элемента серии, начавшейся в `start`: он останавливается на первом разрыве. Следующая итерация начинается сразу после разрыва, поэтому каждая серия выводится ровно один раз и максимальной длины.

#### Complexity

- Время: O(n).
- Память: O(1) кроме ответа.

#### Common mistakes

- Забыть закрыть последнюю серию после цикла (если серия закрывается только при разрыве).
- Проверять `seats[i + 1] - seats[i] === 1` на больших по модулю числах в языках с переполнением; в JS числа до 2⁵³ точны.
- Выводить `"a->a"` для серии из одного места.

### intervals-l0-3 · Poison Clock

#### Solution

##### Идея

Удар в момент t даёт отрезок `[t, t + duration − 1]`. Отрезки уже отсортированы по началу и одной длины, так что каждый пересекается только со следующим, и его новый вклад в объединение — до начала следующего удара, но не больше `duration`. Это слияние из шаблона 2 конспекта «Интервалы», где считаем длину, а не сами отрезки.

```js
export function poisonClock(hits, duration) {
  let total = 0;
  for (let i = 0; i < hits.length; i++) {
    const next = i + 1 < hits.length ? hits[i + 1] - hits[i] : Infinity;
    total += Math.min(duration, next);
  }
  return total;
}
```

На LeetCode функция называется `findPoisonedDuration` — переименуй перед отправкой.

#### Why it works

Секунды объединения разбиваются по ударам: секунда принадлежит последнему удару не позже неё. Удару i принадлежат секунды от `hits[i]` до начала следующего удара или до конца его действия — что раньше, то есть ровно `min(duration, hits[i + 1] - hits[i])`.

#### Complexity

- Время: O(n).
- Память: O(1).

#### Common mistakes

- Сумма `duration` по всем ударам без учёта перекрытий.
- Забыть последний удар: он всегда даёт полные `duration` секунд.
- Два удара в одну секунду: разность 0, вклад первого 0 — так и должно быть.

### intervals-l1-1 · Clashing Events

#### Solution

##### Идея

Строки `"HH:MM"` одинаковой длины с ведущими нулями, поэтому лексикографический порядок совпадает с порядком времени: `"09:30" < "10:00"`. Значит, проверка пересечения отрезков из шаблона 1 конспекта «Интервалы» работает без перевода в минуты. Если формат может быть без ведущих нулей (`"9:30"`), переводи в минуты: `h * 60 + m`.

```js
export function eventsClash(event1, event2) {
  return event1[0] <= event2[1] && event2[0] <= event1[1];
}
```

На LeetCode функция называется `haveConflict` — переименуй перед отправкой.

#### Why it works

Два отрезка с включёнными концами пересекаются тогда и только тогда, когда каждый начинается не позже конца другого. Сравнение строк фиксированного формата даёт тот же результат, что сравнение минут.

#### Complexity

- Время: O(1).
- Память: O(1).

#### Common mistakes

- `<` вместо `<=`: события, которые касаются (`"02:00"` и `"02:00"`), по условию конфликтуют.
- Сравнивать строки разной длины, например `"9:30"` и `"10:00"`: `"9:30" > "10:00"` лексикографически.
- Проверять только одно условие — пропускается случай, когда второе событие целиком раньше первого.

### intervals-l1-2 · Parking Coverage

#### Solution

##### Идея

Количество покрытых мест — длина объединения отрезков. После слияния (шаблон 2 конспекта «Интервалы») отрезки не пересекаются, и их длины можно просто сложить. Для координат до 100 работает и массив флагов на 101 место, но слияние не зависит от диапазона координат.

```js
export function parkingCoverage(cars) {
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
}
```

На LeetCode функция называется `numberOfPoints` — переименуй перед отправкой.

#### Why it works

После сортировки слияние собирает непересекающиеся объединения, и каждое место попадает ровно в одно из них. Сумма их длин (`end - start + 1` при включённых концах) — число покрытых мест.

#### Complexity

- Время: O(n log n).
- Память: O(n) на копию.

#### Common mistakes

- Длина отрезка `end - start` вместо `end - start + 1`: оба конца включены.
- Сложить длины без слияния — общие места посчитаются дважды.
- Забыть добавить последний слитый отрезок после цикла.

### intervals-l1-3 · Full Shift Coverage

#### Solution

##### Идея

Держим первый ещё не покрытый час `need`. Смены идут по возрастанию начала: если смена начинается не позже `need`, она закрывает всё до своего конца, и `need` сдвигается за конец. Если начинается позже — час `need` уже никто не закроет, потому что следующие смены начинаются ещё позже. Это слияние из конспекта «Интервалы», но только до первой дыры.

```js
export function shiftCovered(shifts, left, right) {
  const sorted = [...shifts].sort((a, b) => a[0] - b[0]);
  let need = left; // first hour not covered yet
  for (const [start, end] of sorted) {
    if (start > need) break;
    need = Math.max(need, end + 1);
    if (need > right) return true;
  }
  return need > right;
}
```

На LeetCode функция называется `isCovered` — переименуй перед отправкой.

#### Why it works

Инвариант: все часы `[left, need − 1]` покрыты сменами, которые уже просмотрены. Смена с началом не позже `need` продлевает покрытие до своего конца. Если очередная смена начинается позже `need`, то и все следующие тоже, и час `need` остаётся непокрытым.

#### Complexity

- Время: O(n log n).
- Память: O(n) на копию.

#### Common mistakes

- `need = end + 1` без `Math.max`: короткая смена внутри уже покрытого отрезка отодвинет `need` назад.
- Условие `start >= need` вместо `start > need`: смена, начинающаяся ровно в часе `need`, его покрывает.
- Не учесть, что смены могут начинаться раньше `left`: они тоже покрывают нужные часы.

### intervals-l2-1 · Cancel the Fewest

#### Solution

##### Идея

Минимум отмен = n − максимум непересекающихся встреч. Максимум набирается жадно: среди всех встреч лучше всего оставить ту, что **раньше всех кончается** — она оставляет больше всего времени для остальных. Затем то же для встреч, начинающихся после неё. Это шаблон 4 конспекта «Интервалы». Касание здесь не пересечение, поэтому сравнение `start >= lastEnd`.

Сортировка по началу не работает: длинная встреча с ранним началом вытеснит несколько коротких.

```js
export function cancelFewest(meetings) {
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
}
```

На LeetCode функция называется `eraseOverlapIntervals` — переименуй перед отправкой.

#### Why it works

Обмен: в любом оптимальном наборе первую встречу можно заменить встречей с самым ранним концом — она кончается не позже, поэтому с остальными не пересечётся, а размер набора не изменится. Дальше то же рассуждение применяется к встречам, начинающимся после неё.

#### Complexity

- Время: O(n log n).
- Память: O(n) на копию.

#### Common mistakes

- Сортировать по началу: на `[[1, 100], [2, 3], [4, 5]]` оставится одна встреча вместо двух.
- `start > lastEnd`: касающиеся встречи `[1, 2]` и `[2, 3]` по условию совместимы.
- Считать оставленные и вернуть их число вместо числа отменённых.

### intervals-l2-2 · Fewest Sweeps

#### Solution

##### Идея

Антенну с самым ранним концом обязательно нужно охватить, и лучшая точка для этого — её конец: она охватывает и все антенны, которые начинаются не позже. Дальше то же для оставшихся. Это шаблон 4 конспекта «Интервалы», только касание здесь — пересечение (точка на границе видна с обеих сторон), поэтому новая остановка нужна при `start > stop`.

В JS разность `a[1] - b[1]` в компараторе безопасна. В языках с 32-битными целыми она переполняется на таких границах — там сравнивают через `<`.

```js
export function fewestSweeps(spans) {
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
}
```

На LeetCode функция называется `findMinArrowShots` — переименуй перед отправкой.

#### Why it works

Первая остановка в конце антенны с самым ранним концом охватывает её и все антенны, начинающиеся не позже, — любое оптимальное решение можно перестроить так, чтобы первая остановка стояла там же, не увеличив число остановок. Остальные антенны начинаются правее и решаются тем же рассуждением.

#### Complexity

- Время: O(n log n).
- Память: O(n) на копию.

#### Common mistakes

- `start >= stop`: антенна, начинающаяся ровно в точке остановки, уже охвачена.
- Сортировать по началу и ставить остановку в начале: можно пропустить антенну, вложенную в длинную.
- В других языках — переполнение в компараторе `a[1] - b[1]` на границах 32-битных чисел.

### intervals-l2-3 · Both Busy

#### Solution

##### Идея

Указатели `i` и `j` стоят на текущих блоках двух списков. Их пересечение — `[max(начал), min(концов)]`, если начало не больше конца (шаблон 1 конспекта «Интервалы»). Блок, который кончается раньше, больше ни с чем пересечься не может: следующие блоки другого списка начинаются ещё позже. Поэтому его указатель сдвигаем. Это слияние двух отсортированных списков из темы двух указателей.

```js
export function bothBusy(first, second) {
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
}
```

На LeetCode функция называется `intervalIntersection` — переименуй перед отправкой.

#### Why it works

Блок, который кончается раньше, уже пересечён со всеми блоками другого списка, с которыми мог: предыдущие кончились раньше его начала, а следующие начинаются после конца текущего, который не раньше его конца. Значит, его можно выбросить, и каждая пара пересекающихся блоков будет рассмотрена.

#### Complexity

- Время: O(n + m).
- Память: O(n + m) на ответ.

#### Common mistakes

- Сравнивать все пары блоков — O(n·m), не используя сортировку.
- Сдвигать оба указателя после пересечения: длинный блок может пересекаться со следующим блоком другого списка.
- `start < end`: пересечение в одну точку `[5, 5]` по условию тоже общее время.
