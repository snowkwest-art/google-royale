---
id: unit-testing
title: Unit-тесты
summary: 'Мануал на одну страницу: как по памяти составить кейсы и написать тесты на node:test или Jest/Vitest. Шаблон, примеры и что сказать на собеседовании.'
order: 2
---

# Unit-тесты

На собеседовании звучит: «Как вы это протестируете?» Ответ — четыре шага.

```mermaid
flowchart LR
  A["1 · Кейсы<br/>назвать вслух"] --> B["2 · Прогон<br/>один кейс по коду"] --> C["3 · Тесты<br/>по шаблону"] --> D["4 · Перебор<br/>сверка на случайных"]
  classDef s fill:#dbe8f7,stroke:#3f72b0,color:#0f2747
  class A,B,C,D s
```

## 1. Кейсы

Пройдите список и возьмите подходящее:

| | Что проверить |
| --- | --- |
| Пример | тот, что в условии |
| Пусто | `[]`, `''`, `0`, `null` |
| Один элемент | `[5]` |
| Границы | первый и последний элемент, `k = 0`, `k = n` |
| Не найдено | меньше минимума, больше максимума, между |
| Повторы | все элементы равны |
| Знаки | отрицательные, ноль |
| Размер | максимальный `n` — ловит медленный алгоритм |

Как это звучит:

> «Пример из условия, пустой массив, один элемент, цель первая и последняя, цели нет, все элементы равны, n = 10⁵. И сверка с перебором на случайных входах».

## 2. Прогон

Возьмите маленький кейс и выпишите переменные на каждом шаге:

```text
binarySearch([1, 3, 5], 5)
lo=0 hi=2 mid=1  3 < 5  → lo=2
lo=2 hi=2 mid=2  5 = 5  → return 2 ✓
```

Так находятся ошибки на единицу до того, как их найдёт интервьюер.

## 3. Тесты

### Шаблон

```js
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

describe('binarySearch', () => {
  test('finds the middle element', () => {
    assert.equal(binarySearch([1, 3, 5], 3), 1);
  });

  test('returns -1 for an empty array', () => {
    assert.equal(binarySearch([], 1), -1);
  });
});
```

Запуск: `node --test`.

Четыре правила:

- один тест — один кейс;
- имя говорит, что проверяем;
- ожидаемое — литералом, не вычислением;
- новые данные в каждом тесте.

### Проверки

| Что | `node:assert` | Jest / Vitest |
| --- | --- | --- |
| Значение | `assert.equal(x, 3)` | `expect(x).toBe(3)` |
| Массив, объект | `assert.deepEqual(x, [1, 2])` | `expect(x).toEqual([1, 2])` |
| Исключение | `assert.throws(() => f())` | `expect(() => f()).toThrow()` |
| Async-ошибка | `await assert.rejects(f())` | `await expect(f()).rejects.toThrow()` |

Две ловушки: массивы сравнивают через `deepEqual` / `toEqual`, а исключение проверяют только через функцию `() => f()`.

### Класс

Тест класса — короткий сценарий:

```js
test('LRU evicts the least recently used key', () => {
  const cache = new LRUCache(2);
  cache.put(1, 'a');
  cache.put(2, 'b');
  cache.get(1);       // 1 is now the most recent
  cache.put(3, 'c');  // evicts 2

  assert.equal(cache.get(2), -1);
  assert.equal(cache.get(1), 'a');
});
```

### Много похожих кейсов

```js
const cases = [
  ['', true],
  ['a', true],
  ['abba', true],
  ['ab', false],
];

for (const [input, want] of cases) {
  test(`isPalindrome("${input}")`, () => {
    assert.equal(isPalindrome(input), want);
  });
}
```

## 4. Перебор

Медленное, но очевидно верное решение проверяет быстрое:

```js
test('matches brute force', () => {
  for (let i = 0; i < 1000; i++) {
    const nums = Array.from({ length: 6 }, () => Math.floor(Math.random() * 10) - 5);
    assert.equal(fast(nums), brute(nums), JSON.stringify(nums));
  }
});
```

Маленькие входы — чаще границы и повторы. Вход — в сообщении, чтобы воспроизвести падение.

## Время, сеть, случайность

Передайте зависимость параметром и подставьте свою в тесте:

```js
function isExpired(token, now = Date.now) {
  return token.expiresAt <= now();
}

test('expired exactly at expiresAt', () => {
  assert.equal(isExpired({ expiresAt: 1000 }, () => 1000), true);
});
```

Вместо сети — простая фейковая реализация. Проверяйте результат, а не то, какие методы вызывались.

## Ошибки

| Не так | Так |
| --- | --- |
| `toBe` для массива | `toEqual` |
| `expect(f()).toThrow()` | `expect(() => f()).toThrow()` |
| async-тест без `await` | `await` перед каждым промисом |
| `sleep` в тесте | время параметром или фейковые таймеры |
