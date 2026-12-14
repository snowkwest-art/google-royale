---
id: sd-request-control
status: draft
checked: 2026-12-14
---

# Управление запросами

## Зачем на интервью

В поиске, автодополнении и таблице с фильтрами интервьюер проверяет быстрый ввод, медленную сеть и отказ сервера. Ответ показывает, видите ли вы запрос как процесс во времени: когда слать, когда отменить, какой ответ принять и сколько раз повторить. Что можно повторять — в «Базе»: [Как работает интернет](../../base/internet.md).

## Ключевые идеи

- **Debounce для ввода, throttle для потока событий.** Debounce ждёт паузу и шлёт последнее значение; throttle пропускает не чаще раза в интервал. [MDN · Debounce](https://developer.mozilla.org/en-US/docs/Glossary/Debounce)
  - **Don't:** `onInput={(e) => search(e.target.value)}` — запрос на каждый символ, до 20 на одно слово.
  - **Do:** debounce 150–300 мс на поле, throttle на `scroll`; во время IME-композиции не слать.
- **Устаревший запрос отменяют.** `AbortController` обрывает `fetch`, промис отклоняется с `AbortError`. [MDN · AbortController](https://developer.mozilla.org/en-US/docs/Web/API/AbortController)
  - **Don't:** `catch (e) { showError(e) }` — каждая отмена выглядит для пользователя как ошибка.
  - **Do:**
    ```ts
    prev?.abort();
    prev = new AbortController();
    fetch(url, { signal: prev.signal }).catch((e) => {
      if (e.name !== 'AbortError') showError(e);
    });
    ```
- **Принимать только ответ на самый новый запрос.** Ответы приходят не по порядку, а отмена может опоздать. [React · You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect)
  - **Don't:** `setResults(await search(q))` — ответ на «po» приходит после ответа на «pol» и перетирает его.
  - **Do:** `const id = ++seq; const r = await search(q); if (id === seq) setResults(r);` — или эхо `q` в ответе.
- **Одинаковые запросы в полёте схлопывают.** Три компонента просят одного пользователя — уходит один запрос, все ждут один промис. [SWR · Performance](https://swr.vercel.app/docs/advanced/performance)
  - **Don't:** `fetch('/me')` в эффекте каждого компонента — три одинаковых запроса на старте.
  - **Do:**
    ```ts
    const inflight = new Map<string, Promise<unknown>>();
    const dedup = (key: string, run: () => Promise<unknown>) =>
      inflight.get(key) ??
      inflight
        .set(key, run().finally(() => inflight.delete(key)))
        .get(key)!;
    ```
- **Повтор — только безопасного и с растущей случайной паузой.** Повторяют сетевые ошибки, 5xx и 429 у идемпотентных запросов; jitter не даёт тысячам клиентов ударить по серверу одновременно. [AWS · Exponential Backoff And Jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/)
  - **Don't:** повтор сразу или через фиксированную паузу — после сбоя все клиенты повторяют синхронно и добивают сервер.
  - **Do:** `delay = random(0, min(cap, base * 2 ** attempt))` («full jitter»), 3 попытки; POST — только с ключом идемпотентности.
- **429 и `Retry-After` — сервер просит замедлиться.** Сервер сам говорит, когда можно снова. [MDN · 429 Too Many Requests](https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/429)
  - **Don't:** на 429 повторить по обычному backoff — запросы снова упираются в лимит.
  - **Do:** ждать `Retry-After` (секунды или дата), пока ждём — показывать кеш; после паузы один запрос, а не очередь накопленных.
- **Prefetch — запрос до того, как он нужен.** Ответ ложится в тот же кеш, и переход мгновенный. [TanStack Query · Prefetching](https://tanstack.com/query/latest/docs/framework/react/guides/prefetching)
  - **Don't:** prefetch всех ссылок экрана при загрузке — трафик и нагрузка ради переходов, которых не будет.
  - **Do:** prefetch по наведению или фокусу и следующую страницу списка; не при включённой экономии трафика.

## Варианты и компромиссы

| Подход | Когда брать | Цена | Пример задачи |
|---|---|---|---|
| Debounce + отмена + проверка новизны | поиск, автодополнение, фильтры | задержка; промежуточные ответы не попадают в кеш | [Search Autocomplete](../cards/w04-d1-autocomplete/design.md) |
| Загрузка с запасом + debounce на движение | карта и прокрутка: события идут непрерывно | лишние данные по краям, память | [Travel Booking Search](../cards/w08-d2-travel-booking-search/design.md) |
| `fetchRows(query, signal)`: компонент сам отменяет устаревшее | общий компонент грузит данные за потребителя | источник обязан принимать `AbortSignal` | [Data Table](../cards/w13-d2-data-table/design.md) |
| Повтор с backoff, jitter и бюджетом | временные сбои, 5xx, 429 у идемпотентных запросов | дольше до ошибки; без бюджета — лавина повторов | [Rate Limiter](../cards/w13-d1-rate-limiter/design.md) |

**По умолчанию:** debounce на вводе, отмена и проверка новизны на каждом чтении, до 3 повторов с full jitter только для идемпотентных; `Retry-After` важнее своего расписания.

## Ответ уровня L5

Фразы, которые можно сказать вслух:

1. "Typing is debounced at about 150 ms, each new request aborts the previous one, and I only render the response for the current query."
2. "Abort alone isn't enough: a response can land before the abort, so I also check it belongs to the latest request."
3. "Identical in-flight requests are deduplicated, so three components asking for the same user make one call."
4. "I retry only idempotent requests, on network errors, 5xx and 429, with exponential backoff and full jitter, at most three attempts."
5. "If the server sends Retry-After, that wins over my schedule; meanwhile the UI shows cached results."

| Слабо (L4) | L5 |
|---|---|
| «добавлю debounce» | debounce, отмена и проверка новизны: debounce не убирает гонки |
| повторяет всё, сразу и без конца | только идемпотентное, backoff с jitter, лимит попыток |
| отмена показывается как ошибка | `AbortError` отдельно от сетевой ошибки и таймаута |
| грузит по клику | prefetch по намерению и следующей страницы |

## Частые ошибки

| Don't | Do | Почему |
|---|---|---|
| Один `AbortController` на всё время жизни компонента | новый контроллер на каждый запрос | после первого `abort()` все следующие `fetch` падают сразу |
| Таймаут через `Promise.race` без отмены | `AbortSignal.timeout(ms)`, вместе с пользовательским — через `AbortSignal.any` | запрос продолжает висеть и занимать соединение |
| Отменить общий запрос, когда ушёл один подписчик | отменять, когда подписчиков не осталось | остальные компоненты получают `AbortError` |
| Повторять 400, 403, 404 | повторять сеть, 408, 429, 5xx; на 401 — один раз обновить токен | ошибка клиента от повтора не исчезнет |
| Повторы на каждом слое: клиент, шлюз, сервис | повторять в одном месте, остальные отвечают сразу | 3 попытки на трёх слоях — до 27 запросов к упавшему сервису |

## Проверь себя

1. **Почему debounce не решает гонку ответов?**
   Ориентир: после паузы ввод продолжается, и медленный старый запрос может ответить последним.
2. **Чем full jitter лучше чистой экспоненты?**
   Ориентир: без разброса клиенты, упавшие одновременно, и повторяют одновременно; случайная пауза размазывает их.
3. **Можно ли повторить POST после таймаута?**
   Ориентир: только с ключом идемпотентности: сервер мог выполнить запрос, а потерялся ответ.
4. **Сервер ответил 429 с `Retry-After: 30`. Что делает клиент?**
   Ориентир: 30 секунд молчит и показывает кеш; потом — один запрос.
5. **Когда throttle, а когда debounce?**
   Ориентир: debounce — важен итог (ввод); throttle — нужны промежуточные значения (прокрутка, перетаскивание).

## Источники

**Прочитать (20 минут)**

- [AWS Architecture Blog · Exponential Backoff And Jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/) — почему нужен jitter и какой.
- [Google SRE Book · Addressing Cascading Failures](https://sre.google/sre-book/addressing-cascading-failures/) — повторы на нескольких слоях.

**Справка**

- [MDN · AbortController](https://developer.mozilla.org/en-US/docs/Web/API/AbortController)
- [MDN · AbortSignal.timeout()](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static)
- [TanStack Query · Query Retries](https://tanstack.com/query/latest/docs/framework/react/guides/query-retries)
