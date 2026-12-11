---
id: w08-d2
slug: travel-booking-search
title: Travel Booking Search
week: W8
tier: mandatory
level: L1
timer: 45
evidence: D
evidence_note: тема GreatFrontEnd (Airbnb); у Google есть свои продукты поиска путешествий, но отчётов о такой задаче в источниках нет
theory: [sd-radio, sd-rendering, sd-network-api, sd-request-control, sd-media, sd-perf, sd-canvas]
related:
  algorithms: [W4 бинарный поиск, W1 хэш-таблица]
sources:
  - title: GreatFrontEnd · Travel Booking (e.g. Airbnb) (разбор по подписке)
    url: https://www.greatfrontend.com/questions/system-design/travel-booking-airbnb
    used: сверка скоупа; постановка и решение свои
---

# Travel Booking Search

## Задача

### Prompt

> Design the web app for booking places to stay. Users search by destination, dates and number of guests, refine results with filters, browse results as a list and on a map side by side, open a listing page with photos and an availability calendar, and book. Many users arrive from search engines, so result and listing pages must load fast and be indexable. Users come from many countries. Explain rendering, the search experience, how the map and the list work together, and what happens when the user presses "Book".

### Requirements given

- Search by place, check-in and check-out dates, guests; filters (price, type, amenities); sort.
- List and map in sync; "search as I move the map".
- Listing page: photos, description, calendar, price breakdown.
- Booking with payment; the price shown must be the price charged.
- SEO for search and listing pages; international users.

### Out of scope

- Host tools, reviews writing, messaging.
- Ranking of results on the server.

### Как это может звучать в Google

Формулировки наши (доверие D).

- *Design the hotel search results page with a map, like a travel search product.*
- *Design a search results page that must be indexable and fast on mobile, with filters and a map.*

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | SEO, устройства, страны и валюты, вход перед бронированием; темы: рендеринг, поиск, карта, бронирование | требования |
| 5–12 | Архитектура | SSR страниц поиска и объекта, клиентская навигация, ленивое подключение карты | схема |
| 12–17 | Модель данных | состояние поиска, карточка результата, котировка цены | типы |
| 17–24 | Интерфейсы | search, listing, quote, reservation | API |
| 24–42 | Глубина | SEO, состояние поиска и запросы, карта + список, даты и деньги, бронирование | URL и поток бронирования |
| 42–45 | Итог | метрики и follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Откуда приходят пользователи? | рендеринг и SEO | много из поисковиков |
| Мобильные или десктоп? | вёрстка карты | оба; на мобильном карта отдельным режимом |
| Страны и валюты? | i18n, форматы, деньги | десятки локалей, валюта пользователя |
| Нужен ли вход для поиска? | кэширование | поиск без входа, бронирование — с входом |
| Мгновенное бронирование или запрос хозяину? | поток бронирования | мгновенное |
| Сколько результатов на страницу? | пагинация | 20, номера страниц (SEO) |

### Требования и оценки

**Функциональные**

1. Поиск: место (с автодополнением), даты, гости; фильтры; сортировка; пагинация.
2. Карта с ценами-маркерами; список и карта синхронизированы; перезапрос при движении карты.
3. Страница объекта: фото, описание, календарь доступности, расчёт цены.
4. Бронирование: проверка цены и доступности, оплата, подтверждение.

**Нефункциональные**

1. LCP ≤ 2,5 с на p75 мобильных; страницы индексируются.
2. Ссылку на поиск можно отправить — откроется тот же поиск.
3. Цена на экране оплаты = списанная цена; никакого двойного бронирования и двойной оплаты.
4. Локализация: язык, валюта, форматы дат и чисел, RTL.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| JS карты | 150–250 КБ | грузить лениво, не на критическом пути |
| Фото в результатах | 20 × ~40 КБ | srcset, lazy кроме первых, плейсхолдеры |
| Маркеры | до сотен на вьюпорт | DOM-маркеры ок до ~200, дальше кластеризация или canvas |
| Частота запросов при движении карты | без защиты — десятки в секунду | дебаунс 300 мс, перезапрос только при выходе за загруженную область |

**Вне скоупа:** инструменты хозяев, отзывы, сообщения.

### Архитектура

```mermaid
flowchart LR
  U[Browser] -->|GET /s/Lisbon?checkin&checkout&guests&filters| EDGE[CDN / edge cache]
  EDGE --> SSR[SSR server: search page, listing page]
  SSR --> API[Search API, Listing API, Pricing API]
  U -->|client navigation: JSON| API
  U -->|lazy: map chunk| MAP[Map library + tiles]
  U -->|book| BOOK[Booking API: quote check, hold, payment]
  BOOK --> PAY[Payment provider: 3-D Secure redirect]
```

| Часть | Ответственность |
|---|---|
| SSR | HTML поиска и объекта для поисковиков и быстрого LCP; канонические URL |
| Клиентское приложение | фильтры, пагинация и переходы без перезагрузки; URL — источник состояния |
| Карта | ленивый чанк; маркеры с ценами; синхронизация со списком |
| Pricing API | котировка с итоговой суммой и сроком действия |
| Booking API | проверка котировки и доступности, удержание дат, оплата, идемпотентность |

### Модель данных

```ts
type SearchState = {                        // lives in the URL
  place: { id: string; label: string };
  checkIn?: string; checkOut?: string;      // 'YYYY-MM-DD' — calendar dates, not instants
  guests: { adults: number; children: number };
  filters: { priceMin?: number; priceMax?: number; types: string[]; amenities: string[] };
  bounds?: { west: number; south: number; east: number; north: number };   // set by "search as I move the map"
  sort: 'recommended' | 'price_asc';
  page: number;
};

type ResultCard = {
  id: string; title: string; photo: Media; lat: number; lng: number;
  nightlyPrice: Money; totalPrice?: Money;  // total only when dates are known
  rating?: number;
};

type Money = { amountMinor: number; currency: string };   // integers in minor units, never floats

type Quote = { id: string; listingId: string; checkIn: string; checkOut: string; lines: { label: string; amount: Money }[]; total: Money; expiresAt: string };
```

### Интерфейсы

```
GET  /v1/search?place&checkin&checkout&adults&children&priceMin&priceMax&types&amenities&bounds&sort&page&currency&locale
     → { results: ResultCard[], total, page, pageSize, mapPins: { id, lat, lng, price }[] }
GET  /v1/listings/:id?checkin&checkout&currency&locale         → listing, photos, amenities, policies
GET  /v1/listings/:id/availability?from=2026-12-01&months=3  → { blocked: string[], minNights, checkInDays }
POST /v1/quotes        { listingId, checkIn, checkOut, guests, currency }      → Quote (valid 15 min)
POST /v1/reservations  Idempotency-Key  { quoteId, guestDetails, paymentMethodToken }
     → { status: 'confirmed' } | { status: 'requires_action', redirectUrl } | 409 { reason: 'PRICE_CHANGED' | 'UNAVAILABLE', newQuote? }
```

### Глубина

#### Рендеринг и SEO

- **Проблема.** Страницы поиска и объекта — точки входа из поисковиков; на мобильных нужен быстрый первый экран; результаты зависят от дат и валюты.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| CSR (SPA) | просто деплоить | медленный LCP, слабое индексирование |
| SSR на каждый запрос | свежие цены, индексируемо | нагрузка на сервер |
| SSG/ISR популярных направлений без дат + SSR с датами | дешево для частых, свежо для конкретных | две ветки; цены без дат «от» |

- **Выбор и почему.** Страницы направлений без дат («Апартаменты в Лиссабоне») — пререндер с периодическим обновлением и кэшем на CDN; поиск с датами и объект — SSR со стримингом (первый экран — фото и цена, остальное догружается). Канонический URL без параметров сессии, `hreflang` для локалей, разметка структурированных данных для объектов. После загрузки — клиентская навигация.
- **Цена решения.** Две стратегии рендеринга; кэш по ключу «URL + локаль + валюта».
- **Как измерить.** LCP и INP в поле по типам страниц; индексация; доля трафика из поиска.
- **Ответ за минуту.** «Направления без дат — пререндер на CDN, поиск с датами и объект — SSR со стримингом, канонические URL и hreflang, дальше SPA».

#### Состояние поиска и запросы

- **Проблема.** Фильтры, даты, страница и область карты должны жить в URL (поделиться, назад/вперёд, SEO), а быстрые изменения фильтров не должны создавать гонки ответов.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Состояние в памяти | просто | ссылка не воспроизводит поиск, «назад» ломается |
| URL — источник правды, канонический порядок параметров | ссылки, история, кэш по ключу | парсинг и валидация |
| Плюс отмена устаревших запросов и кэш по ключу URL | нет гонок, мгновенное «назад» | память |

- **Выбор и почему.** URL — единственный источник состояния (как в w06-d2): сериализация с каноническим порядком, `replaceState` для промежуточных изменений (ползунок цены), `pushState` для значимых (новая страница, новый поиск). Запрос по ключу канонического URL, предыдущий — `AbortController`; ответ применяется, только если ключ совпадает с текущим. Кэш последних 20 поисков — «назад» мгновенно.
- **Цена решения.** Код сериализации и валидации; аккуратность с `push` и `replace`.
- **Как измерить.** Доля отменённых запросов; время отклика на изменение фильтра.
- **Ответ за минуту.** «URL — источник правды, push для значимых шагов и replace для промежуточных, запрос по каноническому ключу с отменой предыдущего и кэшем для “назад”».

#### Карта и список вместе

- **Проблема.** Двигая карту, пользователь ожидает новых результатов, но запрос на каждый кадр перемещения убьёт API и интерфейс. Наведение на карточку должно подсвечивать маркер и наоборот. Карта тяжёлая.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Запрос на каждое событие перемещения | свежо | лавина запросов |
| Дебаунс + перезапрос только при выходе за загруженную область (с запасом) или сильном приближении | мало запросов | логика границ |
| Кнопка «Искать в этой области» | контроль у пользователя | лишний клик |

- **Выбор и почему.** Загружаем результаты для области с запасом 50 % по сторонам; при движении — дебаунс 300 мс и перезапрос только если видимая область вышла за загруженную или пользователь сильно приблизился (иначе результатов в маленькой области меньше, чем есть на самом деле). Флажок «искать при движении карты» включён по умолчанию; выключен — кнопка. Маркеры с ценой — DOM до ~200, дальше кластеры; наведение синхронизируется через общий `hoveredId` в сторе. Чанк карты грузится лениво после первого экрана; на мобильном карта — отдельный режим.
- **Цена решения.** Логика границ и зума; две модели наведения.
- **Как измерить.** Запросов на сессию, INP при перемещении карты, время загрузки чанка карты.
- **Ответ за минуту.** «Загружаю область с запасом, перезапрашиваю с дебаунсом только при выходе за неё или сильном приближении; общий hoveredId для списка и карты; карту гружу лениво».

#### Даты и деньги

- **Проблема.** Дата заезда — это календарная дата в месте объекта, а не момент времени; `new Date('2026-03-29')` в браузере пользователя с переходом на летнее время даёт «неправильное число ночей». Деньги во float теряют копейки. Валюта пользователя отличается от валюты хозяина.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| `Date` и локальное время браузера | привычно | сдвиги на часовых поясах и DST |
| Строки `YYYY-MM-DD`, арифметика в UTC-днях | без сдвигов | нужно не смешивать с моментами времени |
| Деньги — целые в минимальных единицах + код валюты; расчёт на сервере | точно | форматирование через `Intl.NumberFormat` |

- **Выбор и почему.** Даты — строки календарных дат везде (URL, API, состояние); число ночей — разница UTC-дней. Время заезда («после 15:00») — в часовом поясе объекта. Цены считает сервер в минимальных единицах; клиент только форматирует (`Intl.NumberFormat(locale, { style: 'currency', currency })`) и показывает, что сумма в валюте пользователя приблизительная, если списание идёт в валюте хозяина.
- **Цена решения.** Дисциплина типов: `CalendarDate` и `Instant` не смешиваются.
- **Как измерить.** Ошибки «неправильное число ночей» в поддержке; расхождения клиентского превью и серверной котировки.
- **Ответ за минуту.** «Даты заезда — календарные даты без часового пояса, арифметика в UTC-днях. Деньги — целые минимальные единицы, считает сервер, клиент форматирует через Intl».

#### Бронирование: цена, доступность, оплата

- **Проблема.** Между поиском и оплатой цена может измениться, даты — уйти другому гостю; оплата может потребовать редиректа на 3-D Secure; двойной клик не должен создать две брони.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Отправить даты и надеяться | просто | сюрпризы на этапе оплаты |
| Котировка со сроком + проверка при бронировании + удержание дат | честная цена, понятные ошибки | срок котировки, удержания |
| Плюс идемпотентность бронирования и возврат после 3-D Secure | без дублей | состояние между редиректами |

- **Выбор и почему.** На странице оплаты — котировка с `expiresAt` (15 минут) и разбивкой. `POST /reservations` с ключом идемпотентности и `quoteId`: сервер проверяет котировку и доступность атомарно, удерживает даты, проводит оплату. `409 PRICE_CHANGED` → показываем новую цену и просим подтвердить; `UNAVAILABLE` → предлагаем похожие. `requires_action` → редирект банка, возврат на страницу статуса, которая опрашивает статус брони по ключу. Кнопка блокируется, но гарантия — на сервере.
- **Цена решения.** Удержания дат и их освобождение по таймауту; страница статуса.
- **Как измерить.** Конверсия по шагам, доля `PRICE_CHANGED` и `UNAVAILABLE`, ошибки оплаты, дубли (ноль).
- **Ответ за минуту.** «Котировка со сроком, бронирование с ключом идемпотентности, атомарная проверка цены и доступности на сервере, понятные 409, возврат после 3-D Secure на страницу статуса».

```mermaid
sequenceDiagram
  participant U as User
  participant C as Checkout page
  participant B as Booking API
  participant P as Payment provider
  U->>C: open checkout
  C->>B: POST /quotes
  B-->>C: quote q1 (total, expires in 15 min)
  U->>C: Book (double click)
  C->>B: POST /reservations { quoteId: q1 } Idempotency-Key k
  C->>B: same request, same key
  B->>B: check quote + availability, hold dates (once)
  B->>P: charge
  P-->>B: requires 3-D Secure
  B-->>C: requires_action, redirectUrl
  U->>P: confirm in bank page
  P-->>C: return to /reservations/status?key=k
  C->>B: GET status by key
  B-->>C: confirmed
```

### Если интервьюер уходит в бэкенд

1. **Поиск:** индекс объектов с геопоиском (geohash или S2-ячейки) и фильтрами; доступность по датам — отдельная структура (битовые карты занятых дней), пересечение в запросе.
2. **Цены:** сервис ценообразования с правилами (сезон, скидки на неделю, сборы, налоги по юрисдикции).
3. **Бронирование:** условная запись на диапазон дат объекта (или блокировка строки объекта) — гарантия от двойного бронирования; удержание с TTL.
4. **Кэши:** поиск без дат кэшируется на CDN; с датами — короткий кэш по ключу запроса.

### Эксплуатация

**Метрики и логирование**

- LCP/INP/CLS по типам страниц; время до интерактивной карты.
- Воронка: поиск → объект → оплата → бронь; отказы на каждом шаге.
- Доля `PRICE_CHANGED`, `UNAVAILABLE`, ошибок оплаты; запросов поиска на сессию.

**Тестирование**

- Модульные тесты дат (DST, високосные годы, конец месяца) и границ карты.
- e2e бронирования с имитацией 3-D Secure и двойного клика.
- Проверка SSR-разметки и канонических ссылок; визуальные тесты RTL.

**Безопасность и приватность**

- Платёжные данные — только через поля провайдера (токенизация), не через наши формы.
- Точный адрес объекта — после бронирования; до — приблизительная область на карте.
- Защита от скрейпинга цен: лимиты по IP и токенам.

### Где попросят написать код

**1. Ночи между календарными датами и разбивка цены в минимальных единицах**

```js
// Calendar dates 'YYYY-MM-DD' are not instants: count whole days in UTC so DST never shifts them.
export function nightsBetween(checkIn, checkOut) {
  const toDay = (s) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) throw new Error(`bad date ${s}`);
    const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (new Date(t).toISOString().slice(0, 10) !== s) throw new Error(`bad date ${s}`);   // e.g. 2026-02-30
    return t / 86_400_000;
  };
  return toDay(checkOut) - toDay(checkIn);
}

// All amounts are integers in minor units (cents). Rates are fractions. The server owns the real quote.
export function priceLines(nightlyMinor, { cleaningMinor = 0, serviceRate = 0, taxRate = 0 } = {}) {
  const nights = nightlyMinor.reduce((sum, p) => sum + p, 0);
  const service = Math.round((nights + cleaningMinor) * serviceRate);
  const tax = Math.round((nights + cleaningMinor + service) * taxRate);
  return { nights, cleaning: cleaningMinor, service, tax, total: nights + cleaningMinor + service + tax };
}
```

**2. Когда перезапрашивать результаты при движении карты**

```js
// Bounds in degrees { west, south, east, north }; antimeridian crossing is out of scope here.
export function padBounds(b, ratio = 0.5) {
  const dx = (b.east - b.west) * ratio;
  const dy = (b.north - b.south) * ratio;
  return { west: b.west - dx, south: Math.max(-90, b.south - dy), east: b.east + dx, north: Math.min(90, b.north + dy) };
}

// Refetch when the view leaves the fetched (padded) area, or when it zoomed in so far that the
// fetched top-N results no longer represent the small visible area.
export function needsRefetch(fetched, view, { minAreaShare = 1 / 16 } = {}) {
  if (!fetched) return true;
  const inside = view.west >= fetched.west && view.east <= fetched.east
    && view.south >= fetched.south && view.north <= fetched.north;
  if (!inside) return true;
  const area = (b) => (b.east - b.west) * (b.north - b.south);
  return area(view) / area(fetched) < minAreaShare;
}
```

### Follow-up вопросы

1. **Пользователь открыл ссылку на поиск из письма через неделю — цены другие.**
   Ориентир: URL хранит критерии, а не результаты; цены всегда свежие; котировка — только на оплате.
2. **Как не сломать SEO с бесконечными комбинациями фильтров?**
   Ориентир: канонический URL на страницу направления, `noindex` для глубоких комбинаций, пререндер популярных.
3. **Почему число ночей «прыгает» у пользователей в некоторых странах?**
   Ориентир: `Date` с локальным временем и DST; календарные даты и UTC-дни.
4. **Маркеров 3000 в видимой области.**
   Ориентир: кластеризация на сервере или клиенте, маркеры на canvas/WebGL, цены только у топ-N.
5. **Цена изменилась между страницей объекта и оплатой.**
   Ориентир: котировка со сроком, 409 с новой ценой и явное подтверждение.
6. **Как сделать календарь доступности доступным?**
   Ориентир: сетка с ролями `grid`, стрелки, объявление выбранного диапазона, недоступные дни — `aria-disabled` с причиной.
7. **Как поддержать RTL и разные форматы дат?**
   Ориентир: логические CSS-свойства, `Intl.DateTimeFormat`, первый день недели по локали.
8. **Карта на мобильном.**
   Ориентир: отдельный режим с листом результатов снизу, ленивый чанк, меньше маркеров.

### Частые ошибки

- CSR для страниц, которые должны индексироваться.
- Состояние поиска не в URL.
- Запрос на каждое событие перемещения карты.
- `new Date('YYYY-MM-DD')` и локальное время для дат заезда.
- Деньги во float и расчёт итога на клиенте.
- Бронирование без котировки и идемпотентности.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Рендеринг | «SSR для SEO» | пререндер направлений + SSR с датами, канонические URL, hreflang | плюс кэш на краю по локали и валюте, бюджеты |
| Поиск | состояние в компоненте | URL как источник правды, отмена, кэш для «назад» | плюс аналитика фильтров и A/B |
| Карта | маркеры на всё | область с запасом, дебаунс, кластеры, ленивый чанк | плюс canvas/WebGL и серверная агрегация |
| Деньги и даты | float и `Date` | минимальные единицы, календарные даты, серверная котировка | плюс мультивалютность и налоги по юрисдикциям |
| Бронирование | один POST | котировка, идемпотентность, 409, 3-D Secure | плюс удержания и восстановление после сбоев оплаты |

### Чек-лист самопроверки

- [ ] Стратегия рендеринга по типам страниц и SEO.
- [ ] URL как источник состояния поиска.
- [ ] Отмена устаревших запросов.
- [ ] Карта: когда перезапрашивать, кластеры, ленивая загрузка.
- [ ] Календарные даты и деньги в минимальных единицах.
- [ ] Котировка, идемпотентное бронирование, 3-D Secure.
- [ ] i18n и доступность календаря.
- [ ] Метрики воронки и производительности.

### Источники

- [GreatFrontEnd · Travel Booking](https://www.greatfrontend.com/questions/system-design/travel-booking-airbnb) — разбор для чтения по своей подписке; текст карточки свой.
- [Google Search Central · Consolidate duplicate URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)
- [MDN · Intl.NumberFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat)
