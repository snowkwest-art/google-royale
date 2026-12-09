# Ступени: Хэш-таблицы

Дополнительные задачи к теме W1. Решать их необязательно: они не входят в 62 задачи плана, не влияют на КТ и не перерешиваются. Уровни открываются по очереди, любой можно пропустить.

- **Разогрев** (3) — когда открыт узел паттерна: пройдены предпосылки или началась его неделя, что раньше.
- **Лёгкие** (4) — после 2 решённых задач разогрева.
- **Вход в medium** (3) — после 2 решённых лёгких задач.

Конспект темы: [Хэш-таблицы](../theory/hash-map.md)

## Разогрев

### hash-map-l0-1 · Most Frequent Word

Ориентир: 10 мин · своя задача-разминка

`mostFrequentWord(words: string[]): string`

A chat app wants to know which word its members type most often. Given a non-empty list `words`, return the word that occurs the most times. If several words share the top count, return the one that comes first alphabetically.

This drill is about counting with a `Map`.

#### Examples

**Example 1**

```
Input:  words = ["ok", "lol", "ok", "brb"]
Output: "ok"
```

**Example 2**

```
Input:  words = ["yes", "no", "no", "yes"]
Output: "no"
```

Both words appear twice; "no" comes first alphabetically.

#### Constraints

- `1 <= words.length <= 10^5`
- `1 <= words[i].length <= 12`
- Words consist of lowercase English letters.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Сначала посчитай, сколько раз встречается каждое слово, потом выбирай.

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

`Map` «слово → сколько раз».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Второй проход по `Map`: берём слово с большим счётчиком, при равенстве — меньшее по алфавиту (`<` для строк).

</details>

### hash-map-l0-2 · Precious Pebbles

Ориентир: 10 мин · оригинал: [Jewels and Stones](https://leetcode.com/problems/jewels-and-stones/) (LeetCode, easy)

`countPrecious(precious: string, pebbles: string): number`

A beachcomber sorts pebbles by type; every type is a single letter, and `'a'` and `'A'` are different types. The string `precious` lists the valuable types, each at most once. The string `pebbles` describes the collected pebbles, one letter per pebble.

Return how many of the collected pebbles are valuable.

#### Examples

**Example 1**

```
Input:  precious = "xY", pebbles = "xxYyz"
Output: 3
```

**Example 2**

```
Input:  precious = "q", pebbles = "QQQ"
Output: 0
```

#### Constraints

- `0 <= precious.length <= 52`
- `0 <= pebbles.length <= 10^5`
- Both strings contain only English letters; letters in `precious` are distinct.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Для каждого камня нужно быстро ответить: ценный ли он?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

`Set` из ценных типов.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Построй `Set` из `precious`, пройди по `pebbles` и считай камни, которые есть в `Set`.

</details>

### hash-map-l0-3 · Matching Socks

Ориентир: 10 мин · оригинал: [Number of Good Pairs](https://leetcode.com/problems/number-of-good-pairs/) (LeetCode, easy)

`countMatchingPairs(colors: number[]): number`

A drawer holds socks; `colors[i]` is the color code of sock `i`. Count how many pairs of positions `(i, j)` with `i < j` hold socks of the same color. Each pair of positions is counted once.

#### Examples

**Example 1**

```
Input:  colors = [4, 7, 4, 4]
Output: 3
```

Pairs of positions (0, 2), (0, 3) and (2, 3).

**Example 2**

```
Input:  colors = [5, 6, 7]
Output: 0
```

#### Constraints

- `0 <= colors.length <= 10^5`
- `1 <= colors[i] <= 10^9`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Цвет уже встретился k раз. Со сколькими прошлыми носками образует пару новый носок этого цвета?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

`Map` «цвет → сколько носков этого цвета уже видели».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого носка прибавь к ответу текущий счётчик его цвета, потом увеличь счётчик.

</details>

## Лёгкие

### hash-map-l1-1 · First Lonely Letter

Ориентир: 20 мин · оригинал: [First Unique Character in a String](https://leetcode.com/problems/first-unique-character-in-a-string/) (LeetCode, easy)

`firstLonelyIndex(s: string): number`

A letter is lonely if it occurs in `s` exactly once. Return the index of the first lonely letter, or `-1` if `s` has none.

#### Examples

**Example 1**

```
Input:  s = "racecar"
Output: 3
```

**Example 2**

```
Input:  s = "aabbcdc"
Output: 5
```

**Example 3**

```
Input:  s = "xyxy"
Output: -1
```

#### Constraints

- `0 <= s.length <= 10^5`
- `s` consists of lowercase English letters.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Чтобы понять, что буква одинока, нужно знать всю строку. Сколько проходов понадобится?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Подсчёт частот: массив на 26 счётчиков или `Map`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Первый проход считает буквы, второй ищет первый индекс с частотой 1.

</details>

### hash-map-l1-2 · Common Tags

Ориентир: 20 мин · оригинал: [Intersection of Two Arrays](https://leetcode.com/problems/intersection-of-two-arrays/) (LeetCode, easy)

`commonTags(a: number[], b: number[]): number[]`

Two articles are tagged with numeric tag IDs; a list may contain the same ID more than once. Return every tag ID that appears in both lists, each ID exactly once. The order of the result does not matter.

#### Examples

**Example 1**

```
Input:  a = [3, 8, 8, 1], b = [8, 2, 3, 3]
Output: [3, 8]
```

**Example 2**

```
Input:  a = [5, 6], b = [7]
Output: []
```

#### Constraints

- `0 <= a.length, b.length <= 10^5`
- `0 <= a[i], b[i] <= 10^9`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Повторы в ответе не нужны. Какая структура хранит только уникальные значения?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

`Set` из первого массива.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Пройди по второму массиву: если элемент есть в `Set`, добавь его в ответ и удали из `Set`, чтобы не добавить второй раз.

</details>

### hash-map-l1-3 · Cipher Pattern

Ориентир: 20 мин · оригинал: [Isomorphic Strings](https://leetcode.com/problems/isomorphic-strings/) (LeetCode, easy)

`samePattern(s: string, t: string): boolean`

A substitution cipher replaces every character with another character: all occurrences of one character get the same replacement, and two different characters never get the same replacement. A character may stay itself.

Return `true` if some substitution cipher turns `s` into `t`, and `false` otherwise.

#### Examples

**Example 1**

```
Input:  s = "abca", t = "zxyz"
Output: true
```

**Example 2**

```
Input:  s = "abca", t = "zxyx"
Output: false
```

**Example 3**

```
Input:  s = "abc", t = "zzz"
Output: false
```

#### Constraints

- `0 <= s.length, t.length <= 10^5`
- Both strings consist of English letters and digits.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Соответствие должно работать в обе стороны. Почему одной таблицы мало?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два `Map`: из `s` в `t` и из `t` в `s`.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждой позиции проверь обе таблицы: запись есть и не совпадает — `false`; записи нет — создай.

</details>

### hash-map-l1-4 · Pattern of Words

Ориентир: 20 мин · оригинал: [Word Pattern](https://leetcode.com/problems/word-pattern/) (LeetCode, easy)

`followsPattern(pattern: string, sentence: string): boolean`

A `pattern` is a string of letters, and `sentence` is a string of lowercase words separated by single spaces. The sentence follows the pattern when letters and words match one to one: the same letter always stands for the same word, and different letters always stand for different words.

Return `true` if `sentence` follows `pattern`, and `false` otherwise.

#### Examples

**Example 1**

```
Input:  pattern = "xyx", sentence = "red blue red"
Output: true
```

**Example 2**

```
Input:  pattern = "xyx", sentence = "red red red"
Output: false
```

**Example 3**

```
Input:  pattern = "xx", sentence = "go go go"
Output: false
```

#### Constraints

- `1 <= pattern.length <= 300`
- `1 <= sentence.length <= 3000`
- Words are separated by single spaces; no leading or trailing spaces.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Это та же задача, что Cipher Pattern (hash-map-l1-3), только символам строки соответствуют слова.

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Два `Map`: «буква → слово» и «слово → буква».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Раздели предложение по пробелам. Разное число букв и слов — сразу `false`. Дальше на каждой позиции проверь обе таблицы.

</details>

## Вход в medium

### hash-map-l2-1 · Rearrangement Groups

Ориентир: 35 мин · оригинал: [Group Anagrams](https://leetcode.com/problems/group-anagrams/) (LeetCode, medium)

`groupRearrangements(words: string[]): string[][]`

A puzzle editor wants to cluster words that are made of exactly the same letters, such as `"listen"` and `"silent"`.

Group `words` so that two words are in the same group if and only if one is a rearrangement of the other. Repeated words stay in the result. The groups, and the words inside each group, may come in any order.

#### Examples

**Example 1**

```
Input:  words = ["listen", "enlist", "google", "silent", "gogole"]
Output: [["listen", "enlist", "silent"], ["google", "gogole"]]
```

**Example 2**

```
Input:  words = ["ab", "ba", "c"]
Output: [["ab", "ba"], ["c"]]
```

#### Constraints

- `0 <= words.length <= 2 * 10^4`
- `0 <= words[i].length <= 20`
- Words consist of lowercase English letters.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Какой «ключ» одинаков у всех перестановок одного слова и различен у разных наборов букв?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

`Map` «канонический ключ → список слов».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Ключ — отсортированные буквы слова или строка из 26 счётчиков с разделителями. Добавляй слово в список своего ключа; ответ — значения `Map`.

</details>

### hash-map-l2-2 · Longest Login Streak

Ориентир: 35 мин · оригинал: [Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/) (LeetCode, medium)

`longestStreak(days: number[]): number`

A learning app logs the day numbers on which a user opened it; the log is unsorted and may contain the same day several times.

Return the length of the longest streak: the longest run of consecutive integers that all appear in `days`. Aim for O(n) time.

#### Examples

**Example 1**

```
Input:  days = [10, 4, 12, 11, 5, 13]
Output: 4
```

The streak is 10, 11, 12, 13.

**Example 2**

```
Input:  days = [7, 7, 8]
Output: 2
```

**Example 3**

```
Input:  days = []
Output: 0
```

#### Constraints

- `0 <= days.length <= 10^5`
- `-10^9 <= days[i] <= 10^9`

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

С сортировкой задача решается за O(n log n). Как без сортировки узнать, где серия начинается?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

`Set` всех дней. Начало серии — такое x, для которого x − 1 в `Set` нет.

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

Для каждого начала шагай x + 1, x + 2, … пока числа есть в `Set`, и обновляй максимум.

</details>

### hash-map-l2-3 · Lucky Draw

Ориентир: 35 мин · оригинал: [Insert Delete GetRandom O(1)](https://leetcode.com/problems/insert-delete-getrandom-o1/) (LeetCode, medium)

`new LuckyDraw(); add(id: number): boolean; remove(id: number): boolean; draw(): number`

A giveaway keeps a set of participant IDs. Implement the class:

- `add(id)` adds the participant if absent and returns `true`; returns `false` if the ID is already in.
- `remove(id)` removes the participant if present and returns `true`; returns `false` otherwise.
- `draw()` returns a random current participant; every participant must be equally likely. It is called only when the set is non-empty.

Every operation must run in O(1) on average.

#### Examples

**Example 1**

```
Input:
  ["LuckyDraw", "add", "add", "add", "remove", "draw"]
  [[], [5], [5], [8], [5], []]
Output:
  [null, true, false, true, true, 8]
```

Only participant 8 is left, so the draw is certain.

**Example 2**

```
Input:
  ["LuckyDraw", "remove", "add", "remove", "remove"]
  [[], [3], [3], [3], [3]]
Output:
  [null, false, true, true, false]
```

#### Constraints

- `-2^31 <= id <= 2^31 - 1`
- At most `2 * 10^5` calls in total.
- `draw` is called only on a non-empty set.

#### Hints

<details>
<summary>Подсказка 1 · направление</summary>

Массив даёт случайный элемент по индексу за O(1), но удаление из середины стоит O(n). Как удалять быстрее?

</details>

<details>
<summary>Подсказка 2 · структура данных или паттерн</summary>

Массив значений плюс `Map` «значение → индекс в массиве».

</details>

<details>
<summary>Подсказка 3 · почти алгоритм</summary>

При удалении поставь последний элемент массива на место удаляемого, обнови его индекс в `Map` и сделай `pop()`.

</details>

---

## Разборы

Открывать после попытки.

### hash-map-l0-1 · Most Frequent Word

#### Solution

##### Идея

Два этапа. Сначала один проход по словам с подсчётом в `Map`. Затем проход по записям `Map`: лучшее слово — с наибольшим счётчиком, а при равных счётчиках — меньшее по алфавиту. Обычный объект здесь опасен: у `{}` есть унаследованные ключи вроде `constructor`.

```js
export function mostFrequentWord(words) {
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
}
```

#### Why it works

После первого прохода `counts` хранит точное число вхождений каждого слова. Второй проход сравнивает все слова по паре (счётчик, алфавит), поэтому выбирается ровно то слово, которое требует условие.

#### Complexity

- Время: O(n · L), где L — длина слова (хэширование строки).
- Память: O(k · L) для k различных слов.

#### Common mistakes

- `counts[w]++` без инициализации даёт `NaN`.
- Объект вместо `Map`: для слова `constructor` значение `counts['constructor']` уже существует — это функция (тест `inherited-key-trap`).
- Забыть правило при равенстве: вернуть первое встреченное слово, а не первое по алфавиту.

### hash-map-l0-2 · Precious Pebbles

#### Solution

##### Идея

Вопрос «есть ли элемент в наборе» — работа для `Set`: проверка за O(1). Строим множество ценных типов и один раз проходим по камням.

```js
export function countPrecious(precious, pebbles) {
  const valuable = new Set(precious);
  let count = 0;
  for (const ch of pebbles) {
    if (valuable.has(ch)) count++;
  }
  return count;
}
```

На LeetCode функция называется `numJewelsInStones` — переименуй перед отправкой.

#### Why it works

Каждый камень проверяется ровно один раз, и проверка отвечает точно, входит ли его тип в список ценных.

#### Complexity

- Время: O(p + n), где p — длина `precious`, n — длина `pebbles`.
- Память: O(p).

#### Common mistakes

- Приводить строки к одному регистру: `'a'` и `'A'` — разные типы.
- `precious.includes(ch)` внутри цикла: здесь `precious` короткий, но привычка даёт O(n · p) на больших данных.

### hash-map-l0-3 · Matching Socks

#### Solution

##### Идея

Перебор всех пар — O(n²). Быстрее заметить, что новый носок цвета c образует пары со всеми уже виденными носками того же цвета. Если держать их число в `Map`, каждый носок обрабатывается за O(1). Другой вариант — посчитать частоты и сложить k · (k − 1) / 2 по каждому цвету.

```js
export function countMatchingPairs(colors) {
  const seen = new Map();
  let pairs = 0;
  for (const c of colors) {
    const k = seen.get(c) ?? 0;
    pairs += k;
    seen.set(c, k + 1);
  }
  return pairs;
}
```

На LeetCode функция называется `numIdenticalPairs` — переименуй перед отправкой.

#### Why it works

Каждая пара (i, j) с i < j учитывается ровно один раз — в момент обработки j, когда носок i уже посчитан в `seen`.

#### Complexity

- Время: O(n).
- Память: O(k) для k различных цветов.

#### Common mistakes

- Двойной цикл: на 10⁵ носках это 5·10⁹ сравнений.
- Сначала увеличить счётчик, потом прибавить: носок образует пару сам с собой.
- Считать упорядоченные пары: ответ получится вдвое больше.

### hash-map-l1-1 · First Lonely Letter

#### Solution

##### Идея

За один проход по строке нельзя знать, повторится ли буква дальше. Поэтому проходов два: сначала считаем частоты всех букв, затем идём по строке слева направо и возвращаем первый индекс, чья буква встречается один раз.

```js
export function firstLonelyIndex(s) {
  const counts = new Array(26).fill(0);
  for (let i = 0; i < s.length; i++) counts[s.charCodeAt(i) - 97]++;
  for (let i = 0; i < s.length; i++) {
    if (counts[s.charCodeAt(i) - 97] === 1) return i;
  }
  return -1;
}
```

На LeetCode функция называется `firstUniqChar` — переименуй перед отправкой.

#### Why it works

После первого прохода частоты точные. Второй проход идёт слева направо, поэтому первая найденная одинокая буква — самая левая.

#### Complexity

- Время: O(n).
- Память: O(1) — 26 счётчиков.

#### Common mistakes

- Искать одиночные буквы во втором проходе по счётчикам, а не по строке: найдётся первая по алфавиту, а не первая по позиции.
- `s.indexOf(ch) === s.lastIndexOf(ch)` для каждой буквы — O(n) на букву, в худшем случае O(n²).
- Забыть вернуть −1, когда одиноких букв нет.

### hash-map-l1-2 · Common Tags

#### Solution

##### Идея

`Set` из первого списка отвечает на вопрос «есть ли ID в первой статье» за O(1). Проходим по второму списку; найденный ID кладём в ответ и сразу удаляем из множества — так повтор во втором списке не попадёт в ответ дважды.

```js
export function commonTags(a, b) {
  const inA = new Set(a);
  const out = [];
  for (const x of b) {
    if (inA.has(x)) {
      out.push(x);
      inA.delete(x);
    }
  }
  return out;
}
```

На LeetCode функция называется `intersection` — переименуй перед отправкой.

#### Why it works

ID попадает в ответ, только если он есть в `a` (проверка `Set`) и встретился в `b`. После добавления он удаляется из множества, поэтому каждый общий ID выводится ровно один раз.

#### Complexity

- Время: O(n + m).
- Память: O(n) на множество.

#### Common mistakes

- Повторы в ответе: на `[2, 2, 2]` и `[2]` нужно вернуть `[2]`.
- `a.includes(x)` внутри цикла по `b` — O(n · m), перф-тест такое не пропустит.
- Сортировать и сравнивать порядок ответа: порядок по условию не важен.

### hash-map-l1-3 · Cipher Pattern

#### Solution

##### Идея

Шифр — это взаимно однозначное соответствие символов. Одна таблица `s → t` ловит случай «один символ превращается в разные», но пропускает «разные символы превращаются в один» — например, `"ab"` и `"cc"`. Поэтому держим две таблицы и проверяем обе на каждой позиции. Разная длина строк сразу даёт `false`.

```js
export function samePattern(s, t) {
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
}
```

На LeetCode функция называется `isIsomorphic` — переименуй перед отправкой.

#### Why it works

Таблица `forward` гарантирует, что каждый символ `s` всегда заменяется одинаково, а `backward` — что никакие два разных символа не дают один и тот же символ `t`. Вместе это и есть определение шифра из условия.

#### Complexity

- Время: O(n).
- Память: O(k) — по одной записи на различный символ.

#### Common mistakes

- Одна таблица вместо двух: `"ab"` и `"cc"` пройдут, хотя `a` и `b` превращаются в один символ (тест `one-direction-trap`).
- Забыть сравнить длины.
- Сравнивать позиции через `indexOf` для каждого символа — O(n²).

### hash-map-l1-4 · Pattern of Words

#### Solution

##### Идея

Соответствие должно быть взаимно однозначным, поэтому таблиц две. Одна ловит «одна буква — разные слова», другая — «разные буквы — одно слово». Слова удобно получить через `sentence.split(' ')`. В `Map` ключом может быть любое слово, в том числе `constructor`, — с обычным объектом так не выйдет.

```js
export function followsPattern(pattern, sentence) {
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
}
```

На LeetCode функция называется `wordPattern` — переименуй перед отправкой.

#### Why it works

Первая таблица гарантирует, что каждая буква всегда соответствует одному слову, вторая — что каждое слово соответствует одной букве. Вместе это и есть взаимно однозначное соответствие из условия.

#### Complexity

- Время: O(n + L), где L — длина предложения.
- Память: O(n + L).

#### Common mistakes

- Забыть сравнить число букв и слов.
- Одна таблица вместо двух: `"ab"` и `"go go"` пройдут.
- Объект вместо `Map`: слово `constructor` уже есть у `{}` как унаследованный ключ.

### hash-map-l2-1 · Rearrangement Groups

#### Solution

##### Идея

Полный перебор — сравнивать каждое слово с представителем каждой группы проверкой из w01-02: O(n² · L).

Быстрее дать каждому слову канонический ключ, одинаковый у всех его перестановок. Отсортированные буквы — самый простой ключ, O(L log L). Строка из 26 счётчиков — O(L), но счётчики нужно разделять, например `#`: иначе «11, 1» и «1, 11» склеятся в одну строку.

```js
export function groupRearrangements(words) {
  const groups = new Map();
  for (const w of words) {
    const key = [...w].sort().join('');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(w);
  }
  return [...groups.values()];
}
```

На LeetCode функция называется `groupAnagrams` — переименуй перед отправкой.

#### Why it works

Два слова — перестановки друг друга тогда и только тогда, когда их отсортированные буквы совпадают. Значит, слова с одинаковым ключом образуют ровно одну группу, а с разными ключами — разные группы.

#### Complexity

- Время: O(n · L log L) с сортировкой букв, O(n · L) со счётчиками.
- Память: O(n · L).

#### Common mistakes

- Ключ — отсортированный массив без `join`: массивы сравниваются по ссылке, каждое слово попадёт в свою группу.
- Ключ из счётчиков без разделителя: разные наборы букв дают одинаковую строку.
- Выбрасывать повторяющиеся слова: `["ab", "ab"]` — одна группа из двух слов.

### hash-map-l2-2 · Longest Login Streak

#### Solution

##### Идея

С сортировкой: отсортировать с компаратором и пройти, считая длину текущей серии, — O(n log n).

За O(n): кладём все дни в `Set`. Серию имеет смысл проходить только от её начала — числа x, у которого нет x − 1. Тогда каждая серия проходится ровно один раз. Если начинать с каждого числа, одна длинная серия даст O(n²).

```js
export function longestStreak(days) {
  const set = new Set(days);
  let best = 0;
  for (const x of set) {
    if (set.has(x - 1)) continue; // x is not the start of a streak
    let length = 1;
    while (set.has(x + length)) length++;
    if (length > best) best = length;
  }
  return best;
}
```

На LeetCode функция называется `longestConsecutive` — переименуй перед отправкой.

#### Why it works

Каждая серия начинается ровно с одного числа, у которого нет предшественника, и от него `while` проходит всю серию. Все остальные числа пропускаются, поэтому каждое число участвует в шагах `while` не больше одного раза — всего O(n).

#### Complexity

- Время: O(n).
- Память: O(n) на множество.

#### Common mistakes

- Начинать проход с каждого числа, без проверки x − 1: на одной длинной серии это O(n²) (тест `perf-shuffled-1e5`).
- Перебирать `days`, а не `set`: повторы начала серии проходят её заново.
- `sort()` без компаратора: отрицательные и многозначные числа отсортируются как строки.

### hash-map-l2-3 · Lucky Draw

#### Solution

##### Идея

`Set` умеет добавлять и удалять за O(1), но случайный элемент из него не достать без перебора. Массив, наоборот, даёт случайный элемент по индексу, но удаление из середины сдвигает хвост. Объединяем: массив хранит значения, а `Map` — индекс каждого значения в массиве.

Ключевой приём удаления: порядок в массиве не важен, поэтому удаляемый элемент заменяем последним и делаем `pop()` — никаких сдвигов. Важно обновить индекс в `Map` до удаления ключа: если удаляется сам последний элемент, порядок «сначала set, потом delete» оставляет таблицу верной.

```js
export class LuckyDraw {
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
}
```

На LeetCode класс называется `RandomizedSet` — переименуй перед отправкой.

#### Why it works

Инвариант: массив содержит ровно текущих участников, а `Map` хранит для каждого его индекс в массиве. `add` дописывает в конец, `remove` переносит последний элемент в освободившуюся ячейку и исправляет его индекс — инвариант сохраняется. Случайный индекс равновероятно выбирает любого участника.

#### Complexity

- `add`, `remove`, `draw`: O(1) в среднем.
- Память: O(n).

#### Common mistakes

- `splice(i, 1)` при удалении — сдвиг хвоста, O(n).
- Удалить ключ из `Map` до обновления индекса последнего элемента: когда удаляется последний элемент, его запись «воскресает».
- `Array.from(set)` внутри `draw` — O(n) на каждый вызов.
