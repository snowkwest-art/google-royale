---
id: ex-22
slug: web-crawler
title: Polite Web Crawler
week: extra
tier: extra
level: L2
timer: 45
evidence: B
evidence_note: отчёт SWE в Google на PracHub (онсайт, август 2026); на странице только краткая постановка и темы — требования и оценки наши
theory: [sd-backend-3, sd-backend-2, sd-backend-1]
related:
  algorithms: [W7 куча, W1 хэш-таблица, W6 обход]
sources:
  - title: PracHub · Design a large-scale polite web crawler
    url: https://prachub.com/interview-questions/design-a-large-scale-polite-web-crawler
    used: масштаб и список тем пересказаны своими словами
---

# Polite Web Crawler

## Задача

### Prompt

> Design a distributed web crawler that keeps about ten billion pages fresh, recrawling them periodically. It must be polite: it respects robots.txt, never overloads a website, and backs off when a site struggles. It should avoid downloading the same content twice, not get stuck in infinite URL spaces, survive machine failures without losing or duplicating work, and resolve DNS efficiently. Walk through the frontier, politeness, deduplication, traps, ownership and recovery, and find the bottleneck that limits how many pages you can crawl in 24 hours.

### Requirements given

- ~10 billion pages; periodic recrawls.
- Host-aware frontier; robots.txt enforcement; adaptive politeness.
- URL and content deduplication; crawler-trap protection.
- Durable ownership of work; recovery from failures; DNS at scale.
- Capacity analysis for a 24-hour window and its bottlenecks.

### Out of scope

- Indexing and ranking of the fetched pages.
- Rendering JavaScript-heavy pages (follow-up).

### Как это может звучать в Google

Постановка из отчёта кандидата (доверие B); пересказана своими словами.

- *Design a polite distributed web crawler for about 10 billion pages with periodic recrawls: frontier, robots.txt, dedup, traps, ownership, recovery, DNS, 24-hour bottlenecks.* (PracHub, онсайт)

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | цикл пересканирования, типы контента, JS, свежесть важных страниц | требования |
| 5–12 | Оценки | страниц в секунду, полоса, хранение, DNS; узкое место — вежливость к большим хостам | расчёт |
| 12–20 | Архитектура | фронтир по хостам → сборщики → парсер → дедуп → фронтир; хранилище страниц; DNS-кэш | схема |
| 20–40 | Глубина | фронтир и вежливость, robots, дедуп, ловушки, владение и восстановление | путь URL |
| 40–45 | Итог | метрики, follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Как часто пересканировать? | ёмкость | в среднем раз в месяц, важные и часто меняющиеся — чаще |
| Только HTML? | парсинг и хранение | HTML и текст; медиа — только ссылки |
| JavaScript-рендеринг? | стоимость | нет; follow-up |
| Насколько вежливыми быть? | ограничения | по умолчанию 1 запрос в секунду на хост, по robots и по реакции сайта |
| Кому нужны страницы? | выход | индексатор читает хранилище страниц |

### Требования и оценки

**Функциональные**

1. Скачать страницу, извлечь ссылки, поставить новые URL во фронтир.
2. Соблюдать robots.txt и задержки; отступать при ошибках сайта.
3. Не скачивать одно и то же дважды; распознавать почти-дубли.
4. Пересканировать по расписанию, учитывая частоту изменений.

**Нефункциональные**

1. Ни один хост не получает больше разрешённого.
2. Сбой машины не теряет и не дублирует большие объёмы работы.
3. Пропускная способность ~4 тыс. страниц/с в среднем.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Страницы | 10 млрд за 30 дней ≈ 3,9 тыс./с | сотни сборщиков с асинхронным вводом-выводом |
| Полоса | 3,9 тыс. × 100 КБ ≈ 390 МБ/с ≈ 3 Гбит/с | распределить по дата-центрам |
| Хранение | 10 млрд × 100 КБ = 1 ПБ, сжатие ×4 ≈ 250 ТБ на версию | объектное хранилище, только последние версии |
| URL-множество | 10 млрд × 8 Б хэша = 80 ГБ | шардированное множество или фильтр Блума с допустимыми ложными «видел» |
| DNS | ~100 млн хостов | кэш с TTL; без кэша — миллионы запросов в секунду к резолверам |
| Большой хост | 50 млн страниц при 1 запросе/с ≈ 580 дней | вежливость, а не полоса, — главное узкое место: по согласованной частоте и приоритетам |

**Вне скоупа:** индексация, JS-рендеринг.

### Архитектура

```mermaid
flowchart LR
  SEEDS[Seeds and recrawl scheduler] --> FR[Frontier shards: owned by host hash]
  FR -->|URL when host is allowed| FE[Fetchers: async HTTP, robots cache, DNS cache]
  FE --> RAW[(Page store: content, headers, fetch time)]
  FE --> PARSE[Parser: links, canonical, meta robots]
  PARSE --> NORM[URL normalizer + trap filters]
  NORM --> SEEN[(URL seen-set, sharded)]
  SEEN -->|new URLs routed by host| FR
  FE --> CDEDUP[(Content hashes + simhash)]
  COORD[Coordinator: shard leases, checkpoints] --> FR
```

| Часть | Ответственность |
|---|---|
| Frontier shards | очереди URL по хостам, приоритеты, «когда можно следующий запрос» к каждому хосту; шард владеет хостами по хэшу |
| Fetchers | HTTP с таймаутами, кэш robots.txt и DNS, адаптивные задержки |
| Parser + normalizer | ссылки, канонизация URL, фильтры ловушек |
| Seen-set | «этот URL уже видели» — шардировано по хэшу URL |
| Content dedup | точные (хэш) и почти-дубли (simhash, ex-04) |
| Coordinator | аренды шардов, контрольные точки фронтира |

### Модель данных

```
url_state     PK url_hash -> url, host, status, last_fetch_at, last_change_at, next_fetch_at, content_hash, priority
host_state    PK host -> robots (parsed, fetched_at), crawl_delay, error_rate, next_allowed_at, ip (dns cache), budget_today
frontier      per shard: host -> FIFO of url_hash (priority buckets); heap of hosts by next_allowed_at
pages         object storage: (url_hash, fetch_time) -> compressed body + headers
```

### Интерфейсы

```
internal  enqueue(urls[])                       → routed to the frontier shard by hash(host)
internal  fetcher.lease(n) → [{ url, host, ip }]   ack(urlHash, result) | nack(urlHash, retryAfter)
internal  recrawl scheduler: next_fetch_at = last_fetch_at + interval(change rate, importance)
external  GET http(s)://host/robots.txt (cached 24 h) ; GET page with If-Modified-Since / If-None-Match
```

### Глубина

#### Фронтир с учётом хостов

- **Проблема.** Миллиарды URL; нужно обходить быстро, но к каждому хосту — не чаще разрешённого; важные страницы — раньше.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Одна очередь URL | просто | сборщики одновременно бьют в один хост |
| Очереди по хостам + куча хостов по «времени следующего разрешённого запроса» | вежливо по построению | память на хосты |
| Плюс входные очереди по приоритету (важность, частота изменений) | важное раньше | сложнее |

- **Выбор и почему.** Фронтир шардирован по `hash(host)`: все URL хоста — в одном шарде, вежливость решается локально. В шарде: очереди URL на хост (с приоритетными корзинами), куча хостов по `next_allowed_at`. Сборщик берёт хост с наименьшим временем, если оно наступило, получает один URL, хост возвращается в кучу с `now + delay`. Очереди большие — хранятся на диске, в памяти — головы.
- **Цена решения.** Неравномерность: шард с гигантскими хостами нагружен больше — балансировка по весу хостов.
- **Как измерить.** Запросов в секунду на хост (не выше лимита), простои сборщиков, глубина очередей.
- **Ответ за минуту.** «Шард по хэшу хоста, очереди по хостам и куча по времени следующего разрешённого запроса; приоритетные корзины внутри хоста».

#### robots.txt и адаптивная вежливость

- **Проблема.** Нужно соблюдать запреты и `Crawl-delay`, не скачивать robots.txt перед каждой страницей и замечать, что сайту плохо.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Скачивать robots перед каждой страницей | всегда свежо | удваивает запросы |
| Кэш robots на 24 ч в состоянии хоста | дёшево | изменения видны с задержкой |
| Фиксированная задержка | просто | либо медленно, либо грубо |
| Адаптивная задержка по времени ответа и ошибкам | вежливо и быстро | настройка |

- **Выбор и почему.** robots.txt — в состоянии хоста, обновляется раз в сутки; ошибка 5xx при загрузке robots — считать «всё запрещено» до следующей попытки, 404 — «всё разрешено». Правила — по группе нашего user-agent (иначе `*`), самое длинное совпадение побеждает, при равенстве — разрешение. Задержка = max(`Crawl-delay`, базовая, k × время ответа); на 429/503 — экспоненциальная пауза с `Retry-After`; рост ошибок — снижение частоты. User-agent с контактной страницей.
- **Цена решения.** Правила robots разных версий и расширений — тщательные тесты.
- **Как измерить.** Нарушения robots (ноль в аудите), доля 429/503, жалобы владельцев сайтов.
- **Ответ за минуту.** «robots кэшируется на сутки, самое длинное совпадение правил, задержка из Crawl-delay и времени ответа, отступление на 429/503».

#### Дедупликация URL и содержимого

- **Проблема.** Одна страница доступна по десяткам URL (параметры, регистр, `utm_…`); зеркала и копии с разным оформлением.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Сравнивать сырые URL | просто | огромные дубли |
| Нормализация URL + шардированное множество хэшей | дёшево и точно | хранение 80 ГБ хэшей |
| Фильтр Блума для «видели» | компактно | ложные «видели» — часть страниц не скачаем |
| Хэш содержимого + simhash для почти-дублей | ловит зеркала | вычисления на каждую страницу |

- **Выбор и почему.** Нормализация: нижний регистр хоста, без фрагмента, без порта по умолчанию, отсортированные параметры, без трекинговых (`utm_*`, `gclid`), учёт `rel=canonical`. Множество «видели» — шардированное хранилище хэшей (точное); фильтр Блума — в памяти шарда как быстрый первый уровень. Содержимое: точный хэш тела (не сохранять повтор), simhash для почти-дублей — канонической выбирается одна версия.
- **Цена решения.** Хранилище хэшей и вычисление simhash.
- **Как измерить.** Доля дублей по URL и по содержимому, ложные срабатывания.
- **Ответ за минуту.** «Нормализация URL + точное шардированное множество, Блум как быстрый уровень; содержимое — хэш и simhash».

#### Ловушки

- **Проблема.** Бесконечные календари, генерируемые параметры, сессионные id в URL, ссылки, порождающие всё более длинные пути, — сборщик застрянет в одном сайте навсегда.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Ручные чёрные списки | точно | не масштабируется |
| Эвристики: длина URL, глубина пути, повторяющиеся сегменты, бюджет страниц на хост, рост числа новых URL без нового содержимого | автоматически | ложные срабатывания |

- **Выбор и почему.** Фильтры при нормализации: длина URL (≤ 2 КБ), глубина (≤ 15), повторяющиеся сегменты пути, параметры-сессии. Бюджет на хост в зависимости от его важности; если хост порождает много новых URL с почти одинаковым содержимым (simhash), его бюджет снижается. Детектор периодически показывает подозрительные хосты для ручной проверки.
- **Цена решения.** Часть полезных страниц больших сайтов может не попасть в обход.
- **Как измерить.** URL на хост против уникального содержимого на хост.
- **Ответ за минуту.** «Лимиты длины и глубины, повторяющиеся сегменты, бюджет страниц на хост, снижение бюджета при росте URL без нового содержимого».

#### Владение, восстановление, пересканирование и DNS

- **Проблема.** Машина фронтира упала — её хосты не должны потеряться или удвоиться; страницы меняются с разной частотой; DNS — миллионы запросов.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Состояние фронтира только в памяти | быстро | потеря при сбое |
| Аренда шардов + журнал и контрольные точки | восстановление без потерь | дисковый ввод-вывод |
| Пересканирование всего с одинаковым интервалом | просто | тратит ресурсы на неизменные страницы |
| Интервал по частоте изменений и важности | эффективно | надо оценивать частоту |

- **Выбор и почему.** Координатор раздаёт аренды шардов фронтира (с версией — fencing). Шард пишет журнал добавлений и выдач и делает контрольные точки; новый владелец восстанавливает состояние. Сборщик берёт URL в аренду: не подтвердил за N минут — URL возвращается (возможен повтор одной страницы — это нормально). Пересканирование: условные запросы (`If-Modified-Since`, `ETag`); интервал уменьшается, если страница изменилась, и растёт, если нет. DNS — собственный кэширующий резолвер в каждом дата-центре, асинхронные запросы, IP в состоянии хоста.
- **Цена решения.** Журналы и контрольные точки; дублирующие загрузки после сбоев.
- **Как измерить.** Время восстановления шарда, повторные загрузки, доля 304 при пересканировании, попадания в DNS-кэш.
- **Ответ за минуту.** «Шарды фронтира по аренде с fencing и журналом; URL выдаются в аренду; пересканирование по частоте изменений с условными запросами; свой кэширующий DNS».

```mermaid
sequenceDiagram
  participant F as Frontier shard (owns host h)
  participant W as Fetcher
  participant H as Website h
  participant P as Parser
  F->>F: heap: host h allowed at t0
  F->>W: lease url u (h, cached ip, robots ok)
  W->>H: GET u (If-None-Match)
  H-->>W: 200 page
  W->>F: ack u#59; next allowed = now + max(crawl-delay, k * latency)
  W->>P: page
  P->>P: links -> normalize -> trap filters -> seen-set
  P->>F: new URLs routed by hash(host)
```

### Если интервьюер уходит в бэкенд

Карточка и есть бэкенд; фронтенд-часть (если спросят):

1. **JS-рендеринг:** отдельный пул безголовых браузеров для страниц, требующих рендеринга, с бюджетом.
2. **SEO со стороны сайта:** как фронтендер делает сайт удобным для обхода — SSR, канонические URL, `sitemap.xml`, `robots.txt` (w08-d2).

### Эксплуатация

**Метрики и логирование**

- Страниц в секунду, полоса, доля ошибок по классам, задержки.
- Нарушения вежливости (ноль), доля 429/503, жалобы.
- Дубли по URL и содержимому, срабатывания ловушек.
- Свежесть: средний возраст копии по классам важности.

**Тестирование**

- Тестовые сайты-ловушки; набор файлов robots.txt с краевыми случаями.
- Хаос: убить шард фронтира и сборщики — проверка потерь и дублей.

**Безопасность и приватность**

- Не обходить страницы за авторизацией; уважать `noindex`, `nofollow`.
- Изоляция парсеров (недоверенный ввод), лимиты размера страниц.

### Где попросят написать код

**1. Фронтир с вежливостью по хостам**

```js
// Per-host FIFO queues and a min-heap of hosts by the next allowed fetch time.
export function createFrontier({ delayMs = 1000, delayFor = () => null } = {}) {
  const queues = new Map();
  const nextAt = new Map();
  const heap = [];
  const less = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
  const push = (e) => {
    heap.push(e);
    for (let i = heap.length - 1; i > 0;) {
      const p = (i - 1) >> 1;
      if (!less(heap[i], heap[p])) break;
      [heap[i], heap[p]] = [heap[p], heap[i]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && less(heap[l], heap[m])) m = l;
        if (r < heap.length && less(heap[r], heap[m])) m = r;
        if (m === i) break;
        [heap[i], heap[m]] = [heap[m], heap[i]];
        i = m;
      }
    }
    return top;
  };
  return {
    add(url) {
      const host = new URL(url).host;
      if (!queues.has(host)) {
        queues.set(host, []);
        push([nextAt.get(host) ?? 0, host]);
      }
      queues.get(host).push(url);
    },
    next(now) {                                   // { url } or { url: null, waitMs }
      if (!heap.length) return { url: null, waitMs: null };
      if (heap[0][0] > now) return { url: null, waitMs: heap[0][0] - now };
      const [, host] = pop();
      const q = queues.get(host);
      const url = q.shift();
      const at = now + (delayFor(host) ?? delayMs);
      nextAt.set(host, at);
      if (q.length) push([at, host]);
      else queues.delete(host);
      return { url, waitMs: 0 };
    },
  };
}
```

**2. Упрощённая проверка robots.txt**

```js
// Picks the group for our user agent (or '*'); the longest matching rule wins, Allow wins ties.
// Supports '*' wildcards and a trailing '$'. Simplified: no other extensions.
export function parseRobots(text, agent) {
  const groups = [];
  let current = null;
  let lastWasAgent = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    const i = line.indexOf(':');
    if (!line || i === -1) continue;
    const field = line.slice(0, i).trim().toLowerCase();
    const value = line.slice(i + 1).trim();
    if (field === 'user-agent') {
      if (!lastWasAgent) { current = { agents: [], rules: [], delay: null }; groups.push(current); }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!current) continue;
    if ((field === 'allow' || field === 'disallow') && value) current.rules.push({ allow: field === 'allow', path: value });
    else if (field === 'crawl-delay') current.delay = Number(value);
  }
  const a = agent.toLowerCase();
  const mine = groups.filter((g) => g.agents.some((x) => x !== '*' && a.includes(x)));
  const chosen = mine.length ? mine : groups.filter((g) => g.agents.includes('*'));
  const toRegex = (p) => {
    const anchored = p.endsWith('$');
    const body = (anchored ? p.slice(0, -1) : p).split('*')
      .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*');
    return new RegExp(`^${body}${anchored ? '$' : ''}`);
  };
  const rules = chosen.flatMap((g) => g.rules).map((r) => ({ ...r, re: toRegex(r.path), len: r.path.length }));
  return {
    delay: chosen.map((g) => g.delay).find((d) => d != null) ?? null,
    allowed(path) {
      let best = null;
      for (const r of rules) {
        if (!r.re.test(path)) continue;
        if (!best || r.len > best.len || (r.len === best.len && r.allow && !best.allow)) best = r;
      }
      return best ? best.allow : true;
    },
  };
}
```

**3. Нормализация URL для дедупликации**

```js
const TRACKING = /^(utm_[a-z]+|gclid|fbclid)$/i;

// Returns a canonical string for http(s) URLs, or null for other schemes.
export function normalizeUrl(input, base) {
  let u;
  try { u = new URL(input, base); } catch { return null; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  u.hash = '';                                                  // URL already lowercases the host and drops default ports
  u.pathname = u.pathname.replace(/\/{2,}/g, '/');
  const params = [...u.searchParams].filter(([k]) => !TRACKING.test(k))
    .sort(([a, x], [b, y]) => (a < b ? -1 : a > b ? 1 : x < y ? -1 : x > y ? 1 : 0));
  u.search = new URLSearchParams(params).toString();
  return u.toString();
}
```

### Follow-up вопросы

1. **Что ограничивает число страниц за 24 часа?**
   Ориентир: не полоса, а вежливость к крупным хостам и DNS; приоритизация внутри хоста и согласованные лимиты.
2. **Сервер фронтира упал.**
   Ориентир: аренда переходит, журнал и контрольная точка, URL в аренде у сборщиков возвращаются по таймауту.
3. **Сайт стал отвечать медленно.**
   Ориентир: адаптивная задержка, отступление на 429/503, снижение частоты.
4. **Как выбрать, что пересканировать чаще?**
   Ориентир: оценка частоты изменений по истории, важность, условные запросы.
5. **Бесконечный календарь на сайте.**
   Ориентир: глубина, повторяющиеся сегменты, бюджет хоста, отсутствие нового содержимого.
6. **Страницы рендерятся JavaScript-ом.**
   Ориентир: отдельный пул рендеринга с бюджетом, приоритет страницам с малым количеством текста в HTML.
7. **Как не скачать зеркало сайта миллионы раз?**
   Ориентир: simhash и группировка хостов с одинаковым содержимым.

### Частые ошибки

- Одна общая очередь URL.
- robots.txt перед каждой страницей или не кэшировать вовсе.
- Сравнение сырых URL.
- Нет защиты от ловушек.
- Состояние фронтира только в памяти.
- Считать, что узкое место — полоса.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Фронтир | очередь | очереди по хостам, куча по времени, шард по хосту | плюс приоритеты, балансировка тяжёлых хостов |
| Вежливость | sleep | robots, адаптивная задержка, отступление | плюс согласование с крупными сайтами |
| Дедуп | Set URL | нормализация, шардированное множество, simhash | плюс зеркала и канонические версии |
| Надёжность | — | аренды, журнал, аренда URL | плюс узкие места 24 ч и DNS |

### Чек-лист самопроверки

- [ ] Оценки и главное узкое место.
- [ ] Фронтир по хостам.
- [ ] robots и адаптивная вежливость.
- [ ] Дедуп URL и содержимого.
- [ ] Ловушки.
- [ ] Владение и восстановление.
- [ ] Пересканирование и DNS.
- [ ] Метрики.

### Источники

- [PracHub · Design a large-scale polite web crawler](https://prachub.com/interview-questions/design-a-large-scale-polite-web-crawler) — темы пересказаны своими словами.
- [RFC 9309 · Robots Exclusion Protocol](https://www.rfc-editor.org/rfc/rfc9309)
- [Heydon & Najork · Mercator: A scalable, extensible Web crawler](https://www.cs.cornell.edu/courses/cs685/2002fa/mercator.pdf)
