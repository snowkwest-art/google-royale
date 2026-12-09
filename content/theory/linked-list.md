---
id: linked-list
title: Связный список
week: W3
prerequisites: [big-o]
anchor_problems: [w03-02, w03-03, w03-04]
unlocks: [tree]
---

# Связный список

Главная идея: узлы связаны указателями, поэтому вставка и удаление по известному узлу — O(1), а доступ по индексу — O(n). Почти все задачи решаются тремя приёмами: фиктивная голова, разворот указателей и медленный с быстрым указатели.

## Как узнать по условию

| Признак в условии | Приём |
| --- | --- |
| вход — `ListNode`, результат — изменённый список | перецепление указателей, не копирование |
| голова может измениться или удалиться | фиктивная голова (`dummy`) |
| развернуть весь список или его часть | `prev` / `curr` / `next` |
| середина, цикл, k-й узел с конца | медленный и быстрый указатели |
| слить отсортированные списки | фиктивная голова + хвост |
| кэш с вытеснением по давности (LRU) | двусвязный список + `Map` |

## Шаблоны кода на JS

**1. Фиктивная голова и хвост.**

```js
const dummy = new ListNode();
let tail = dummy;
// tail.next = node; tail = tail.next;
return dummy.next;
```

**2. Итеративный разворот.**

```js
let prev = null;
let curr = head;
while (curr) {
  const next = curr.next;
  curr.next = prev;
  prev = curr;
  curr = next;
}
return prev;
```

**3. Медленный и быстрый** — см. конспект «Два указателя», шаблон 4.

**4. Двусвязный список с ограничителями** (добавлен по аудиту для LRU Cache на W11). Фиктивные голова и хвост убирают все проверки на null.

```js
class DNode {
  constructor(key, val) {
    this.key = key;
    this.val = val;
    this.prev = null;
    this.next = null;
  }
}

const head = new DNode();
const tail = new DNode();
head.next = tail;
tail.prev = head;

function insertAfter(node, anchor) { // O(1)
  node.prev = anchor;
  node.next = anchor.next;
  anchor.next.prev = node;
  anchor.next = node;
}

function remove(node) { // O(1)
  node.prev.next = node.next;
  node.next.prev = node.prev;
}
```

## Сложность

- Доступ к k-му узлу: O(k).
- Вставка и удаление по известному узлу: O(1) — в двусвязном списке; в односвязном нужен предыдущий узел.
- Разворот, слияние, поиск цикла: O(n) времени, O(1) памяти.

## Частые ошибки

- Перецепить `curr.next`, не сохранив его, — остаток списка теряется.
- Обращаться к `node.next.next`, не проверив `node.next`.
- Рекурсия на длинном списке: стек в JS вмещает порядка 10⁴ вызовов, хвостовой оптимизации в V8 нет.
- Сравнивать значения вместо ссылок на узлы (цикл, пересечение списков).
- Вернуть `dummy` вместо `dummy.next` или старую голову после разворота.

## Опорные задачи

- [w03-02 Merge Delivery Routes](../problems/w03-02-merge-delivery-routes/problem.md) — фиктивная голова и слияние.
- [w03-03 Reverse Undo History](../problems/w03-03-reverse-undo-history/problem.md) — разворот указателей.
- [w03-04 Looping Playlist](../problems/w03-04-looping-playlist/problem.md) — медленный и быстрый.

Дальше в плане: LRU Cache (W11) и Merge k Sorted Lists (W14).

Дополнительные ступени темы, по желанию: [разогрев, лёгкие и вход в medium](../booklets/ladder-linked-list.md).

## Теория из плана

- [Видео Фатина, 49:24 — связный список](https://www.youtube.com/watch?v=cpuRbnWEPio&t=2964s)
- [Tech Interview Handbook: Linked List](https://www.techinterviewhandbook.org/algorithms/linked-list/)
- [The Odin Project: Project Linked Lists](https://www.theodinproject.com/lessons/javascript-linked-lists) — реализация с нуля на W3; по аудиту к нему добавлен двусвязный список (шаблон 4).
- Beyond Cracking the Coding Interview: в бесплатных главах темы нет.

## Связи в карте паттернов

- **Предпосылки:** `big-o`.
- **Открывает:** `tree` (W6) — дерево устроено как список, у узла которого два «следующих».
- **Используется внутри:** `hash-map` + список дают LRU Cache; `heap` + списки — слияние k списков.
