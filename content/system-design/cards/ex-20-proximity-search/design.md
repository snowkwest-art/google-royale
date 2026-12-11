---
id: ex-20
slug: proximity-search
title: Proximity Search
week: extra
tier: extra
level: L2
timer: 45
evidence: B
evidence_note: вопрос Google на PracHub о ближайшем свободном такси (технический скрининг, 2026) — одна строка постановки; требования и числа — из открытого вопроса про сервис мест (General)
theory: [sd-backend-1, sd-backend-3, sd-client-cache, sd-canvas]
related:
  algorithms: [W4 бинарный поиск, W7 куча и top-K, W1 хэш-таблица]
sources:
  - title: PracHub · Design nearest available taxi lookup with updates (Google)
    url: https://prachub.com/interview-questions/design-nearest-available-taxi-lookup-with-updates
    used: тема и направления (пространственный индекс, состояние в реальном времени, шардирование)
  - title: PracHub · Design a Yelp-style proximity service with nearby search and reviews
    url: https://prachub.com/interview-questions/design-a-yelp-style-proximity-service-with-nearby-search-and-reviews
    used: требования, числа и follow-up пересказаны своими словами; помечено General
---

# Proximity Search

## Задача

### Prompt

> Design a service that answers "what is near me?". Part one: places (cafés, museums) that users can add, search within a radius with filters, and review with a rating and comment. Part two: moving objects — find the nearest available taxi to a rider, when thousands of drivers report their position every few seconds. Search must be fast everywhere: in dense city centres and empty countryside, and near the edges of whatever cells you use. Discuss the geospatial index, the read and write paths for places and for moving drivers, ratings that stay correct under frequent reviews, and how it scales.

### Requirements given

- Places: create, search nearby with filters (category, open now), review (rating + optional comment).
- Drivers: frequent location updates; nearest available drivers for a rider; claim a driver without double assignment.
- Nearby search p95 < 300 ms; search 99.99 % available; availability over consistency (new places and reviews may appear after a short delay).
- Scale (places): ~50M DAU, ~1000 new places a day, ~2 reviews and ~20 reads per user per month.

### Out of scope

- Ranking by personal preferences.
- Payments and trip lifecycle beyond assignment.

### Как это может звучать в Google

Тема из отчёта кандидата в Google (доверие B); детали — из смежной постановки (General).

- *Design a nearest-available-taxi lookup that handles frequent location updates and queries.* (PracHub, технический скрининг Google)
- *Design a proximity service like Yelp: nearby search, reviews, ratings.* (PracHub, General)
- *How do you keep the average rating of a popular place correct and cheap to read?* (follow-up там же)

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | места против движущихся объектов, радиусы, фильтры, свежесть | требования |
| 5–10 | Оценки | чтения и записи мест, обновления позиций водителей | расчёт |
| 10–17 | Архитектура | места: БД → индексатор → геоиндекс → поиск + кэш; водители: приём позиций → шардированный индекс в памяти | схема |
| 17–22 | Модель данных и API | место, отзыв, агрегат рейтинга, позиция водителя | таблицы и эндпоинты |
| 22–42 | Глубина | геоиндекс, пути чтения и записи мест, рейтинги, водители в реальном времени, масштаб | обход ячеек |
| 42–45 | Итог | метрики, follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Радиусы поиска? | размер ячеек | 0,5–20 км |
| Насколько свежими должны быть новые места? | синхронная или асинхронная индексация | минуты допустимы |
| Как часто водители шлют позицию? | нагрузка | раз в 4 с во время смены |
| Сколько водителей онлайн? | память индекса | ~1 млн по миру, до 50 тыс. в городе |
| Сколько водителей вернуть? | top-K | 10 ближайших свободных |
| Ближайший по прямой или по дорогам? | ETA | по прямой для кандидатов, по дорогам — уточнение (ex-21) |

### Требования и оценки

**Функциональные**

1. Места: создание, поиск в радиусе с фильтрами и сортировкой (расстояние, рейтинг), отзывы.
2. Водители: обновление позиции и статуса; поиск K ближайших свободных; захват водителя.

**Нефункциональные**

1. Поиск мест p95 < 300 мс, 99,99 %; задержка появления новых данных — минуты.
2. Поиск водителей — по позициям не старше ~10 с; один водитель — одна поездка.
3. Одинаково быстро в плотных и пустых районах.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Поиск мест | 50 млн × 20 / 30 дней ≈ 33 млн/день ≈ 400/с, пик ×5 ≈ 2 тыс./с | индекс в памяти с репликами, кэш |
| Отзывы | 50 млн × 2 / 30 ≈ 3,3 млн/день ≈ 40/с | лёгкая запись; агрегаты рейтинга обновлять инкрементально |
| Места | ~1000 новых в день × 500 КБ (с фото) | метаданные — небольшие; медиа — в объектном хранилище |
| Позиции водителей | 1 млн ÷ 4 с ≈ 250 тыс. обновлений/с | только в памяти, без записи каждого в БД |
| Индекс водителей | 1 млн × ~50 Б | 50 МБ — помещается в одну машину; шардируем ради записи и отказоустойчивости |

**Вне скоупа:** персонализация, оплата.

### Архитектура

```mermaid
flowchart LR
  subgraph Places
    W[Write API: places, reviews] --> PDB[(Places DB: source of truth)]
    PDB -->|change stream| IDX[Indexer]
    IDX --> GEO[(Geo search replicas: cells -> place summaries)]
    R[Search API] --> CACHE[(Cache: cell + filters)]
    CACHE --> GEO
    W --> AGG[Rating aggregator: sum, count per place]
    AGG --> PDB
  end
  subgraph Drivers
    D[Driver apps: location every 4 s] --> LOC[Location ingest]
    LOC --> DIDX[Driver index in memory, sharded by city cell, TTL]
    RIDER[Rider request] --> MATCH[Matcher: ring search, atomic claim]
    MATCH --> DIDX
  end
```

| Часть | Ответственность |
|---|---|
| Places DB | источник правды: места, отзывы, агрегаты рейтинга |
| Indexer | из потока изменений строит записи поискового индекса (ячейка → краткие данные места) |
| Geo search | реплики индекса в памяти; запрос радиуса — обход ячеек и точная фильтрация |
| Rating aggregator | сумма и количество оценок, идемпотентно по отзыву |
| Driver index | позиции и статусы водителей в памяти, по ячейкам, с TTL |
| Matcher | поиск кольцами от ячейки пассажира, атомарный захват водителя |

### Модель данных

```
places        PK place_id -> name, category, lat, lng, cell_id, hours, rating_sum, rating_count, updated_at
reviews       PK (place_id, review_id) -> user_id, rating (1..5), comment, created_at, status
user_reviews  PK (user_id, place_id) -> review_id                -- one review per user per place
geo_index     cell_id -> [{ place_id, lat, lng, category, rating, open_hours }]   (in memory, rebuilt from the stream)
drivers       in memory: driver_id -> { lat, lng, cell, status: available | busy | offline, updated_at, version }
cells         in memory: cell -> Set(driver_id)
```

### Интерфейсы

```
POST /v1/places                          { name, category, lat, lng, hours } → place (visible in search within minutes)
GET  /v1/places/nearby?lat&lng&radiusKm=2&category=cafe&openNow=true&sort=distance|rating&limit=20
POST /v1/places/:id/reviews              Idempotency-Key  { rating, comment }   (edit = same user, new rating)
PUT  /v1/drivers/me/location             { lat, lng, heading, status, seq }       (every 4 s)
POST /v1/matches                         { riderId, lat, lng } → { driverId, etaSec } | 404 NO_DRIVERS
```

### Глубина

#### Геопространственный индекс

- **Проблема.** Запрос «в радиусе 2 км» должен быть быстрым и в центре мегаполиса (тысячи мест в квартале), и за городом; точки у границы ячейки не должны теряться.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Фильтр `lat BETWEEN … AND lng BETWEEN …` в БД | просто | плохо масштабируется, двумерный диапазон по одному индексу |
| Равномерная сетка или geohash | простые ключи, легко шардировать | плотность разная: в центре ячейка переполнена, за городом — пуста |
| Квадродерево (делим ячейку, пока в ней больше N мест) | подстраивается под плотность | дерево в памяти, перестройка |
| Иерархические ячейки на сфере (S2, H3) | покрытие круга набором ячеек разных уровней, без искажений у полюсов | библиотека и понимание |

- **Выбор и почему.** Иерархические ячейки: радиус покрывается набором ячеек (включая соседние — так решается проблема границ), кандидаты из ячеек фильтруются точным расстоянием (формула гаверсинуса) и фильтрами, затем сортировка. Плотность — уровнем ячеек: для маленьких радиусов в центре — мелкие ячейки, для больших — крупные. Индекс мест мал (сотни миллионов мест × ~100 Б ≈ десятки ГБ) — реплики в памяти по регионам.
- **Цена решения.** Покрытие кругом ячеек даёт лишних кандидатов — точная фильтрация обязательна.
- **Как измерить.** Кандидатов на запрос против результатов, p95 поиска по плотности района.
- **Ответ за минуту.** «Иерархические ячейки, покрытие радиуса ячейками с соседями, точная фильтрация по расстоянию; уровень ячеек под плотность и радиус».

#### Пути чтения и записи мест

- **Проблема.** Чтений в десятки раз больше, чем записей; новые места и правки могут появляться с задержкой, а поиск должен быть доступен всегда.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Поиск прямо по основной БД | свежо | нагрузка и задержка |
| Синхронная запись в БД и индекс | свежо | запись зависит от индекса |
| БД — источник правды, индекс обновляется из потока изменений, поиск через кэш | доступность и скорость | отставание индекса на секунды-минуты |

- **Выбор и почему.** Запись идёт в БД; поток изменений (outbox/CDC) обновляет реплики индекса; поиск читает индекс и кэш по ключу «ячейка + фильтры» с коротким TTL. Закрытие или переезд места — изменение в потоке: индекс убирает старую ячейку и добавляет новую, кэши затронутых ячеек инвалидируются. Автор места видит его сразу (чтение своей записи из БД на странице места).
- **Цена решения.** Устаревание до минуты — оговорено.
- **Как измерить.** Отставание индекса, попадания в кэш, p95.
- **Ответ за минуту.** «БД — правда, индекс и кэш — из потока изменений; поиск всегда доступен, устаревание — секунды; автор видит свою запись сразу».

#### Рейтинг под частыми отзывами

- **Проблема.** У популярного места тысячи отзывов в день; средний рейтинг должен быть точным и читаться дёшево; пользователь может изменить свой отзыв; повтор запроса не должен засчитаться дважды.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Считать среднее при каждом чтении | точно | дорого |
| Хранить сумму и количество, обновлять инкрементально и идемпотентно | O(1) чтение и запись | горячая строка у очень популярных мест |
| Плюс шардированные счётчики для горячих мест | снимает горячую точку | чтение суммирует шарды |

- **Выбор и почему.** В месте хранятся `rating_sum` и `rating_count`; новый отзыв — `+rating, +1`, правка — `+(new − old), +0`, удаление — `−old, −1`, всё в одной транзакции с записью отзыва (или идемпотентно по `review_id` из потока). Для горячих мест — N шардов счётчиков, агрегат собирается раз в минуту. В индекс попадает округлённый рейтинг.
- **Цена решения.** Шарды счётчиков для горячих мест.
- **Как измерить.** Расхождение с пересчётом из отзывов (периодическая сверка), конфликты записи на горячих местах.
- **Ответ за минуту.** «Сумма и количество с инкрементами по отзыву, правка — разница, идемпотентно по review_id; горячие места — шардированные счётчики».

#### Движущиеся объекты: ближайший свободный водитель

- **Проблема.** 250 тыс. обновлений позиций в секунду; позиции быстро устаревают; двух пассажиров нельзя назначить одному водителю.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Писать позиции в БД и искать запросом | надёжно | 250 тыс. записей/с и медленные запросы |
| Индекс в памяти по ячейкам, шардированный по городу или крупной ячейке | быстро | потеря узла — потеря позиций (восстанавливаются за 4 с) |
| Поиск кольцами ячеек вокруг пассажира | рано останавливается | — |

- **Выбор и почему.** Обновление: если ячейка изменилась — перенести водителя между множествами ячеек; хранить `updated_at`, игнорировать позиции старше 10 с и устаревшие по `seq`. Поиск: кольца ячеек вокруг пассажира, собираем свободных и останавливаемся, когда найдено K и следующее кольцо заведомо дальше K-го кандидата; точное расстояние или ETA по дорогам для финального выбора. Захват — условное обновление статуса `available → reserved` с версией; не удалось — следующий кандидат. Потеря узла индекса — водители сами восполнят позиции за один цикл обновлений.
- **Цена решения.** Шарды по городам — горячие города и границы шардов (запрос у границы — к двум шардам).
- **Как измерить.** Задержка обновления до индекса, время поиска, конфликты захвата.
- **Ответ за минуту.** «Позиции только в памяти по ячейкам с TTL, поиск расширяющимися кольцами до K кандидатов, захват условным обновлением статуса».

#### Масштаб и рост ×50

- **Проблема.** Что меняется при 100 тыс. поисков и 10 тыс. записей в секунду?
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Больше реплик индекса | линейно для чтения | каждая реплика получает все записи |
| Шардирование индекса по регионам/ячейкам + реплики шардов | масштабирует и чтение, и запись | запросы у границ шардов — в несколько шардов |
| CDN/кэш для популярных запросов | снимает пики | персональные фильтры кэшируются хуже |

- **Выбор и почему.** Шардирование индекса по крупным ячейкам (регионам), реплики каждого шарда; маршрутизатор отправляет запрос в шарды, пересекающиеся с кругом, и сливает результаты (top-K кучей). Горячие ячейки (центр города) — делятся на более мелкие и получают больше реплик. Запись в 10 тыс./с — поток изменений партиционирован по ячейке.
- **Цена решения.** Слияние результатов из нескольких шардов.
- **Как измерить.** Нагрузка по шардам, доля запросов в несколько шардов.
- **Ответ за минуту.** «Шардирую индекс по крупным ячейкам с репликами, запрос у границы — в несколько шардов со слиянием top-K, горячие ячейки дроблю».

```mermaid
flowchart TB
  Q[Rider at cell C] --> R0[ring 0: cell C]
  R0 --> R1[ring 1: 8 neighbours]
  R1 --> CHK{found K available and next ring farther than K-th?}
  CHK -->|no| R2[ring 2: 16 cells]
  R2 --> CHK
  CHK -->|yes| SORT[exact distance or road ETA, pick best]
  SORT --> CLAIM[conditional update: available -> reserved]
  CLAIM -->|conflict| SORT
```

### Если интервьюер уходит в бэкенд

Карточка и есть бэкенд; фронтенд-часть:

1. **Карта результатов:** маркеры с кластеризацией, перезапрос при движении карты (w08-d2), «искать в этой области».
2. **Позиция водителя в приложении пассажира:** интерполяция между обновлениями раз в 4 с, без прыжков.
3. **Геолокация:** запрос разрешения по действию, деградация до поиска по адресу.

### Эксплуатация

**Метрики и логирование**

- p95 поиска по плотности района, кандидатов на результат, попадания в кэш.
- Отставание индекса от БД; расхождения рейтингов при сверке.
- Обновлений позиций в секунду, доля устаревших, время поиска водителя, конфликты захвата.

**Тестирование**

- Сверка поиска по ячейкам с перебором на случайных точках (в том числе у границ ячеек и у антимеридиана).
- Нагрузочные тесты обновлений позиций; отказ узла индекса водителей.

**Безопасность и приватность**

- Точные позиции водителей видны только назначенному пассажиру; хранить историю позиций минимально.
- Отзывы — антиспам: лимиты, проверка аккаунтов, модерация (follow-up).

### Где попросят написать код

**1. Поиск мест в радиусе по сетке ячеек**

```js
const EARTH_KM = 6371;
export function haversineKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

// Uniform grid in degrees (no antimeridian crossing here). Covers the radius with cells, then filters exactly.
export function createGridIndex(cellDeg) {
  const cells = new Map();
  const cellOf = (p) => [Math.floor(p.lat / cellDeg), Math.floor(p.lng / cellDeg)];
  return {
    add(item) {
      const k = cellOf(item).join(':');
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(item);
    },
    nearby(center, radiusKm, filter = () => true) {
      const dLat = radiusKm / 111.32;
      const dLng = radiusKm / (111.32 * Math.max(0.01, Math.cos((center.lat * Math.PI) / 180)));
      const [i0, j0] = cellOf({ lat: center.lat - dLat, lng: center.lng - dLng });
      const [i1, j1] = cellOf({ lat: center.lat + dLat, lng: center.lng + dLng });
      const out = [];
      for (let i = i0; i <= i1; i++) {
        for (let j = j0; j <= j1; j++) {
          for (const it of cells.get(`${i}:${j}`) ?? []) {
            if (!filter(it)) continue;
            const d = haversineKm(center, it);
            if (d <= radiusKm) out.push({ ...it, distanceKm: d });
          }
        }
      }
      return out.sort((a, b) => a.distanceKm - b.distanceKm || (a.id < b.id ? -1 : 1));
    },
  };
}
```

**2. K ближайших свободных водителей расширяющимися кольцами**

```js
// grid: Map<'i:j', driver[]> with cells of size cellKm x cellKm on a local flat projection (x, y in km).
// Stops when k drivers are found and the next ring cannot contain anyone closer than the k-th.
export function nearestAvailable(grid, cellKm, rider, k, maxRings = 20) {
  const ci = Math.floor(rider.x / cellKm);
  const cj = Math.floor(rider.y / cellKm);
  const found = [];
  for (let ring = 0; ring <= maxRings; ring++) {
    for (let i = ci - ring; i <= ci + ring; i++) {
      for (let j = cj - ring; j <= cj + ring; j++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== ring) continue;      // only the ring's border
        for (const d of grid.get(`${i}:${j}`) ?? []) {
          if (d.status === 'available') found.push({ id: d.id, dist: Math.hypot(d.x - rider.x, d.y - rider.y) });
        }
      }
    }
    found.sort((a, b) => a.dist - b.dist || (a.id < b.id ? -1 : 1));
    const nextRingMin = ring * cellKm;              // any cell in ring + 1 is at least this far away
    if (found.length >= k && found[k - 1].dist <= nextRingMin) break;
  }
  return found.slice(0, k);
}
```

**3. Агрегат рейтинга, идемпотентный по отзыву**

```js
// agg: { sum, count, byReview: Map<reviewId, rating> }. event: { reviewId, rating } (upsert) or { reviewId, deleted: true }.
export function applyReview(agg, event) {
  const byReview = new Map(agg.byReview);
  const old = byReview.get(event.reviewId);
  let { sum, count } = agg;
  if (event.deleted) {
    if (old === undefined) return agg;              // unknown or already deleted
    sum -= old;
    count -= 1;
    byReview.delete(event.reviewId);
  } else {
    if (old === event.rating) return agg;           // duplicate delivery
    if (old === undefined) { sum += event.rating; count += 1; }
    else sum += event.rating - old;                 // edited review
    byReview.set(event.reviewId, event.rating);
  }
  return { sum, count, byReview, average: count ? Math.round((sum / count) * 10) / 10 : null };
}
```

### Follow-up вопросы

1. **Средний рейтинг популярного места при частых отзывах.**
   Ориентир: сумма и количество, инкременты, идемпотентность, шарды счётчиков для горячих.
2. **Место переехало или закрылось — как быстро это увидят в поиске?**
   Ориентир: поток изменений → индекс и инвалидация кэшей ячеек; устаревание — секунды-минуты.
3. **100 тыс. поисков и 10 тыс. записей в секунду.**
   Ориентир: шардирование индекса по ячейкам с репликами, слияние top-K, дробление горячих ячеек.
4. **Фальшивые отзывы и спам-места.**
   Ориентир: лимиты, репутация аккаунтов, проверка аномалий, модерация до индексации.
5. **Водитель у границы двух шардов.**
   Ориентир: запрос к обоим шардам или перекрывающиеся буферные зоны.
6. **Ближайший по прямой, но за рекой.**
   Ориентир: кандидаты по прямой, финальный выбор по ETA на дорожном графе (ex-21).
7. **Узел индекса водителей упал.**
   Ориентир: позиции восстанавливаются следующим циклом обновлений за 4 с; реплика для чтения.
8. **Поиск у полюсов или через антимеридиан.**
   Ориентир: ячейки на сфере (S2/H3) вместо сетки в градусах.

### Частые ошибки

- Диапазонный запрос по широте и долготе в БД.
- Только одна ячейка — теряются точки у границы.
- Одинаковый размер ячеек для центра и деревни.
- Писать каждую позицию водителя в БД.
- Среднее рейтинга пересчитывать при каждом чтении.
- Захват водителя без условного обновления.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Индекс | «geohash» | покрытие ячейками с соседями, точная фильтрация, плотность | плюс S2/H3 и шардирование по ячейкам |
| Места | одна БД | правда в БД, индекс из потока, кэш, устаревание | плюс рост ×50 и горячие ячейки |
| Рейтинги | AVG при чтении | сумма и количество, идемпотентно, правки | плюс шарды счётчиков и сверка |
| Водители | БД | память, TTL, кольца, условный захват | плюс границы шардов и ETA по дорогам |

### Чек-лист самопроверки

- [ ] Оценки чтений, записей и обновлений позиций.
- [ ] Геоиндекс и границы ячеек.
- [ ] Пути чтения и записи мест.
- [ ] Рейтинг без пересчёта.
- [ ] Водители в памяти, кольца, захват.
- [ ] Масштабирование.
- [ ] Метрики.
- [ ] Приватность позиций.

### Источники

- [PracHub · Design nearest available taxi lookup with updates](https://prachub.com/interview-questions/design-nearest-available-taxi-lookup-with-updates)
- [PracHub · Design a Yelp-style proximity service](https://prachub.com/interview-questions/design-a-yelp-style-proximity-service-with-nearby-search-and-reviews) — требования пересказаны своими словами.
- [S2 Geometry](https://s2geometry.io/)
- [H3 · Hexagonal hierarchical geospatial indexing](https://h3geo.org/)
