---
id: ex-21
slug: maps-navigation
title: Maps and Navigation Platform
week: extra
tier: extra
level: L2
timer: 45
evidence: C
evidence_note: вопрос из раздела Google на PracHub, помечен General (ноябрь 2026, hard); числа из постановки
theory: [sd-canvas, sd-backend-3, sd-backend-2, sd-offline, sd-realtime]
related:
  algorithms: [W9 Дейкстра и A*, W7 куча, W8 графы]
sources:
  - title: PracHub · Design a mapping and navigation platform like Google Maps with live traffic and ETAs
    url: https://prachub.com/interview-questions/design-a-mapping-and-navigation-platform-like-google-maps-with-live-traffic-and-etas
    used: требования, числа и follow-up пересказаны своими словами; помечено General
---

# Maps and Navigation Platform

## Задача

### Prompt

> Design a global mapping and navigation service. Users pan and zoom a world map smoothly, ask for the fastest route between two points, and follow turn-by-turn navigation whose arrival time updates with live traffic. Phones in the background send anonymous GPS readings that feed the traffic model. Over a billion people use it monthly and tens of millions navigate at the same moment, mostly on mobile networks with patchy coverage. Cover the data model and stores, map delivery, routing on a continental road graph with live weights, the telemetry pipeline, and privacy.

### Requirements given

- Interactive global map with smooth pan and zoom.
- Fastest route between two points under 200 ms; turn-by-turn navigation with live ETA.
- Anonymous background GPS telemetry for crowdsourced traffic.
- 1B+ monthly users, tens of millions navigating concurrently; 99.99 % for routing and navigation.
- Availability over consistency; slightly stale traffic is fine; low data and battery use on phones.

### Out of scope

- Building base map data from raw sources (assume it is provided).
- Transit and walking modes (follow-up); place search (ex-20).

### Как это может звучать в Google

Постановка из раздела Google на PracHub, помечена General (доверие C); пересказана своими словами.

- *Design Google Maps: map tiles, routing with live traffic, ETAs, telemetry.* (PracHub)
- *How quickly do routes avoid a road that was just closed, and which components are involved?* (follow-up там же)
- *How do you stop someone from reconstructing individual trips from anonymous telemetry?* (follow-up там же)

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | режимы, офлайн, свежесть трафика, поиск мест — в скоупе ли | требования |
| 5–10 | Оценки | тайлы, маршруты в секунду, точки телеметрии в секунду | расчёт |
| 10–17 | Архитектура | тайлы через CDN; сервис маршрутов на графе; телеметрия → скорости → веса графа; навигация | схема |
| 17–22 | Модель данных | тайлы, граф, живые скорости, история, места | хранилища |
| 22–42 | Глубина | тайлы, маршрутизация с живыми весами, телеметрия, ETA, навигация на телефоне | путь закрытия дороги |
| 42–45 | Итог | метрики, follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Какие режимы? | граф | автомобиль; пешком и транспорт — follow-up |
| Данные карты даны? | скоуп | да, граф дорог и геометрия есть |
| Офлайн-навигация? | клиент | короткие потери связи посреди маршрута |
| Насколько свежим должен быть трафик? | телеметрия | 1–2 минуты |
| Поиск мест? | скоуп | отдельный сервис (ex-20) |

### Требования и оценки

**Функциональные**

1. Карта: векторные тайлы по уровням масштаба, стили на клиенте.
2. Маршрут A → B с альтернативами; навигация с подсказками и перестроением.
3. ETA с живым трафиком; прогноз на будущее время отправления.
4. Сбор телеметрии и расчёт скоростей по участкам дорог.

**Нефункциональные**

1. Маршрут < 200 мс; тайлы без видимой задержки.
2. 99,99 % для маршрутов и навигации; доступность важнее согласованности.
3. Низкий трафик и расход батареи на телефоне.
4. Анонимность телеметрии.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Пользователи | 1 млрд в месяц, ~100 млн в день | тайлы — почти целиком CDN |
| Навигация | 20 млн одновременно | перестроения и ETA — сотни тысяч запросов в секунду |
| Маршруты | ~100 млн/день + перестроения ≈ 5 тыс./с, пик ×5 | ~25 тыс. маршрутов/с — нужен быстрый алгоритм, не Дейкстра по континенту |
| Телеметрия | 20 млн навигирующих × 1 точка / 5 с ≈ 4 млн точек/с | потоковая обработка, партиционирование по участку дороги |
| Граф | ~1 млрд рёбер (мир) | в памяти по регионам, предобработка |
| Тайлы | ~20 уровней, векторные, ~20–50 КБ | неизменяемые с версией, CDN, офлайн-регионы |

**Вне скоупа:** построение карты из сырых данных, другие режимы, поиск мест.

### Архитектура

```mermaid
flowchart LR
  APP[Mobile and web clients] -->|z/x/y tiles| CDN[CDN] --> TILES[(Vector tiles by version)]
  APP -->|route A to B| ROUTE[Routing service: preprocessed graph per region + live weights]
  APP -->|telemetry batches, rotating ids| TEL[Telemetry ingest]
  TEL --> MM[Map matching: GPS to road segments]
  MM --> SPD[Speed aggregator: per segment, sliding windows]
  SPD --> LIVE[(Live speeds)]
  HIST[(Historical profiles: segment x time of week)] --> ETA[ETA model]
  LIVE --> CUST[Weight customization: update graph metric in seconds]
  CUST --> ROUTE
  INC[Incidents and closures] --> CUST
  ROUTE --> ETA
  NAV[Navigation sessions: route, position, reroute push] --> APP
  ROUTE --> NAV
```

| Часть | Ответственность |
|---|---|
| Tiles + CDN | векторные тайлы, версионированные, долгий кэш; офлайн-регионы |
| Routing service | предобработанный граф региона в памяти; запросы с текущими весами |
| Telemetry ingest + map matching | точки → участки дорог (скрытая марковская модель по последовательности точек) |
| Speed aggregator | скорости по участкам в окнах с минимальным числом машин |
| Weight customization | перенос живых скоростей и закрытий в веса графа за секунды |
| ETA | живые скорости для ближайших участков, исторические — для дальних и будущих |
| Navigation | сессия: маршрут, перестроение, push при изменении условий |

### Модель данных

```
tiles            key (version, z, x, y) -> vector tile (roads, labels, areas)             -- object storage + CDN
road_graph       per region: nodes (lat, lng), edges (from, to, length, road class, base speed, turn costs)
live_speeds      key segment_id -> { speed, samples, updated_at }                         -- in memory, TTL minutes
history          key (segment_id, time_of_week_bucket) -> typical speed                  -- batch-built weekly
incidents        key incident_id -> segment_ids, type (closure | slowdown), valid_until
nav_sessions     key session_id -> route edges, current position, eta, device channel     -- in memory, short-lived
```

### Интерфейсы

```
GET  https://tiles.example/v{version}/{z}/{x}/{y}.mvt              (CDN, immutable)
POST /v1/routes      { from, to, departAt?, avoid?: ['tolls'] }    → { routes: [{ polyline, steps, durationSec, distanceM, trafficSpans }] }
POST /v1/nav/sessions { routeId }                                  → { sessionId }   then position updates every few seconds
WS/push nav channel  { type: 'eta' | 'reroute_suggested' | 'incident_ahead', ... }
POST /v1/telemetry   { anonId (rotates), points: [{ t, lat, lng, speed, heading, accuracy }] }   (batched, Wi-Fi preferred)
```

### Глубина

#### Карта: векторные тайлы

- **Проблема.** Миллиард пользователей двигают карту; данные должны приходить без задержки и экономно на мобильной сети.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Растровые тайлы | просто рисовать | большой трафик, стиль и язык запечены, нерезко на HiDPI |
| Векторные тайлы, стиль на клиенте | меньше трафика, поворот и наклон, подписи на языке пользователя | рендер на GPU клиента |

- **Выбор и почему.** Векторные тайлы z/x/y (ex-09), генерируются из данных карты пакетно при новой версии; неизменяемые URL с версией, CDN. Клиент рисует на WebGL, грузит видимые и кольцо вокруг, на мелком зуме — упрощённая геометрия. Офлайн-регион — пакет тайлов для области и маршрута.
- **Цена решения.** Рендер на клиенте и обновление версий (пересобрать затронутые тайлы).
- **Как измерить.** Попадания в CDN, время появления тайлов, трафик на сессию.
- **Ответ за минуту.** «Векторные версионированные тайлы через CDN, стиль и подписи на клиенте, кольцо предзагрузки, офлайн-пакеты».

#### Маршрутизация на континентальном графе с живыми весами

- **Проблема.** Дейкстра по графу Европы обходит миллионы вершин — секунды, а нужно < 200 мс, при этом веса меняются каждую минуту из-за трафика.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Дейкстра / A* | просто, любые веса | слишком медленно на континенте |
| Contraction Hierarchies (CH) | миллисекунды | предобработка часы — живые веса не обновить быстро |
| Разбиение графа на ячейки с перекастомизацией метрики (CRP-подобный подход) | миллисекунды, обновление весов за секунды | сложнее |

- **Выбор и почему.** Граф региона разбивается на ячейки; предобработка структуры (границы ячеек) — редко, а «кастомизация» — пересчёт кратчайших путей между граничными вершинами внутри ячеек с текущими весами — за секунды и параллельно по ячейкам. Запрос: двунаправленный поиск по ячейкам верхних уровней — миллисекунды. Живые скорости и закрытия обновляют веса только затронутых ячеек. Длинные маршруты между регионами — по межрегиональному графу. Альтернативы — ограниченные «штрафы» за рёбра основного маршрута.
- **Цена решения.** Память на предобработку; сложность алгоритма.
- **Как измерить.** p99 маршрута, время кастомизации после изменения, качество (сравнение с точным A* на выборке).
- **Ответ за минуту.** «Не Дейкстра по континенту: граф разбит на ячейки, веса кастомизируются за секунды при изменении трафика, запросы — миллисекунды».

#### Телеметрия → скорости участков

- **Проблема.** 4 млн точек в секунду с шумом GPS; нужно знать скорость на каждом участке, не раскрывая чьи-то поездки.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Сохранять сырые поездки | максимум данных | приватность, объём |
| Поток: map matching → скорости по участку в окне → только агрегаты | масштабируется, приватнее | теряется деталь |

- **Выбор и почему.** Клиент шлёт пачки раз в 30–60 с (меньше батареи и трафика), идентификатор анонимный и меняется каждые несколько минут, начало и конец поездки обрезаются (дом и работа). Поток партиционирован по региону; map matching привязывает последовательность точек к рёбрам; агрегатор считает медианную скорость по участку за 2–5 минут и публикует её только при минимум K разных устройств (k-анонимность). Сырые точки хранятся коротко.
- **Цена решения.** На пустых дорогах нет живых данных — используем историю.
- **Как измерить.** Покрытие живыми скоростями, задержка от точки до скорости, доля участков ниже порога K.
- **Ответ за минуту.** «Пачки с меняющимся анонимным id и обрезанными концами, map matching, медиана по участку в окне только при K устройствах, сырые точки — коротко».

#### ETA и прогнозы

- **Проблема.** ETA должно учитывать пробку сейчас на ближайших улицах и типичную ситуацию через час на дальних; поездка через два часа — без живых данных вовсе.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Только живые скорости | точно на ближайшие минуты | плохо для дальних участков и будущего |
| Только исторические профили по времени недели | стабильно | не видит аварии |
| Смешивание: живые для ближайших участков, к дальним — плавный переход к истории; модель поверх | лучше в среднем | модель и её обучение |

- **Выбор и почему.** ETA = сумма времени по участкам с учётом времени прибытия на участок: для участков, куда доберёмся скоро, вес живой скорости высокий, дальше — затухает к историческому профилю (сегмент × 15-минутный интервал недели). Поездка через два часа — исторический профиль на время прибытия + известные события (перекрытия). Точность — сравнение прогноза с фактическим временем поездок (средняя абсолютная ошибка в процентах, по типам маршрутов).
- **Цена решения.** Хранение профилей и регулярное переобучение.
- **Как измерить.** Ошибка ETA по длине маршрута и времени суток.
- **Ответ за минуту.** «Время по участкам с учётом времени прибытия: ближайшие — живые скорости, дальние — переход к историческому профилю; точность — против фактических поездок».

#### Навигация на телефоне: связь, батарея, закрытые дороги

- **Проблема.** Связь пропадает в тоннеле; GPS сажает батарею; дорогу впереди закрыли — сколько времени до перестроения?
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Сервер ведёт навигацию полностью | всегда свежо | без связи — без подсказок |
| Клиент держит маршрут, тайлы коридора и подсказки; сервер шлёт обновления | работает без связи | данные на устройстве |

- **Выбор и почему.** При старте клиент получает маршрут, шаги и тайлы коридора вдоль маршрута; подсказки и сопоставление позиции с маршрутом — на устройстве; без связи навигация продолжается, перестроение при съезде — локально по загруженному коридору (или ждём связь). Сервер раз в минуту пересчитывает ETA сессии и шлёт `reroute_suggested`, если найден заметно лучший путь. Закрытие дороги: инцидент → веса рёбер = ∞ → кастомизация затронутых ячеек (секунды) → поиск активных сессий, чей маршрут проходит через ребро (индекс ребро → сессии) → push. Итого — десятки секунд. Частота GPS — по скорости и близости манёвра.
- **Цена решения.** Индекс активных сессий по рёбрам; данные коридора на устройстве.
- **Как измерить.** Время от закрытия до перестроения, навигация без связи, расход батареи.
- **Ответ за минуту.** «Маршрут, подсказки и тайлы коридора на устройстве; сервер пересчитывает ETA и шлёт перестроение; закрытие → веса → кастомизация → индекс сессий по рёбрам → push за десятки секунд».

```mermaid
sequenceDiagram
  participant OPS as Incident source
  participant C as Weight customization
  participant R as Routing service
  participant N as Navigation sessions
  participant P as Phones
  OPS->>C: segment s123 closed
  C->>C: set weight to infinity, recompute affected cells (seconds)
  C->>R: new metric version
  N->>N: find active sessions whose route uses s123
  N->>R: reroute those sessions
  R-->>N: new routes
  N-->>P: reroute_suggested (push)
```

### Если интервьюер уходит в бэкенд

Карточка и есть бэкенд; фронтенд-часть:

1. **Рендер карты:** WebGL, векторные тайлы, кольцо предзагрузки, подписи без наложений (ex-09).
2. **Навигационный экран:** плавное движение маркера (интерполяция и сопоставление с дорогой), крупные подсказки, голос.
3. **Офлайн:** загрузка регионов с квотой и обновлением версий.

### Эксплуатация

**Метрики и логирование**

- p99 маршрутов, время кастомизации весов, ошибка ETA.
- Попадания тайлов в CDN, трафик на сессию.
- Точек телеметрии в секунду, задержка до скоростей, покрытие живыми данными.
- Время от закрытия дороги до перестроения.

**Тестирование**

- Сверка быстрых маршрутов с точным A* на выборке пар.
- Перепроигрывание исторической телеметрии.
- Навигация с эмуляцией потери связи.

**Безопасность и приватность**

- Анонимные меняющиеся идентификаторы, обрезка концов поездок, k-анонимность агрегатов, короткое хранение сырых точек.
- Защита от подделки трафика (ферма телефонов): проверка правдоподобности, репутация устройств.

### Где попросят написать код

**1. A* с минимальной кучей**

```js
// graph: Map<node, [{ to, w }]>; h(node) must not overestimate the remaining cost (admissible).
// Returns { cost, path } or null. With h = () => 0 this is Dijkstra.
export function shortestPath(graph, from, to, h = () => 0) {
  const heap = [];
  const push = (item) => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p].f <= heap[i].f) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l].f < heap[m].f) m = l;
        if (r < heap.length && heap[r].f < heap[m].f) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  const dist = new Map([[from, 0]]);
  const prev = new Map();
  const done = new Set();
  push({ node: from, f: h(from) });
  while (heap.length) {
    const { node } = pop();
    if (done.has(node)) continue;
    done.add(node);
    if (node === to) {
      const path = [to];
      while (path[0] !== from) path.unshift(prev.get(path[0]));
      return { cost: dist.get(to), path };
    }
    for (const { to: next, w } of graph.get(node) ?? []) {
      const nd = dist.get(node) + w;
      if (nd < (dist.get(next) ?? Infinity)) {
        dist.set(next, nd);
        prev.set(next, node);
        push({ node: next, f: nd + h(next) });
      }
    }
  }
  return null;
}
```

**2. Скорости участков из привязанных точек с порогом анонимности**

```js
// samples: [{ segmentId, deviceId, speedKmh, t }] already map-matched. Uses samples newer than windowMs,
// and publishes a segment only when at least minDevices different devices contributed (k-anonymity).
export function segmentSpeeds(samples, { now, windowMs = 5 * 60_000, minDevices = 5 } = {}) {
  const bySegment = new Map();
  for (const s of samples) {
    if (now - s.t > windowMs) continue;
    if (!bySegment.has(s.segmentId)) bySegment.set(s.segmentId, { speeds: [], devices: new Set() });
    const g = bySegment.get(s.segmentId);
    g.speeds.push(s.speedKmh);
    g.devices.add(s.deviceId);
  }
  const out = new Map();
  for (const [segmentId, g] of bySegment) {
    if (g.devices.size < minDevices) continue;
    const sorted = [...g.speeds].sort((a, b) => a - b);
    const mid = sorted.length >> 1;
    const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;   // robust to GPS outliers
    out.set(segmentId, { speedKmh: median, devices: g.devices.size });
  }
  return out;
}
```

**3. Смешивание живой и исторической скорости по времени прибытия**

```js
// The farther in the future we reach a segment, the less the current live speed tells us.
export function blendedSpeed(liveKmh, historicalKmh, minutesUntilArrival, halfLifeMin = 20) {
  if (liveKmh == null) return historicalKmh;
  const wLive = 0.5 ** (minutesUntilArrival / halfLifeMin);
  return wLive * liveKmh + (1 - wLive) * historicalKmh;
}
```

### Follow-up вопросы

1. **ETA для поездки через два часа и как мерить точность.**
   Ориентир: исторические профили на время прибытия + известные события; ошибка против фактических поездок.
2. **Связь пропала посреди маршрута.**
   Ориентир: маршрут, шаги и тайлы коридора на устройстве; локальное перестроение по коридору.
3. **Как быстро маршруты обходят внезапно закрытую дорогу?**
   Ориентир: инцидент → веса → кастомизация ячеек → индекс сессий по рёбрам → push; десятки секунд.
4. **Как не дать восстановить отдельные поездки из телеметрии?**
   Ориентир: меняющиеся id, обрезка концов, k-анонимность, короткое хранение сырых данных.
5. **Почему не Дейкстра?**
   Ориентир: миллионы вершин на континенте; предобработка с быстрой перекастомизацией весов.
6. **Пешие маршруты и общественный транспорт.**
   Ориентир: другой граф и метрики; транспорт — расписания и пересадки (временно-зависимый граф).
7. **Ферма телефонов изображает пробку.**
   Ориентир: правдоподобность (скорость, траектория), репутация устройств, сравнение с историей.

### Частые ошибки

- Дейкстра по всему континенту на запрос.
- Предобработка, которую нельзя быстро обновить живыми весами.
- Хранить сырые поездки «на всякий случай».
- Растровые тайлы без версий и CDN.
- Навигация полностью на сервере.
- ETA только по живым скоростям.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Карта | «тайлы» | векторные версионированные тайлы, CDN, офлайн | плюс генерация и обновление тайлов |
| Маршруты | Дейкстра | предобработка с кастомизацией весов, двунаправленный поиск | плюс межрегиональные маршруты и альтернативы |
| Трафик | «собираем GPS» | поток, map matching, медиана, k-анонимность | плюс защита от подделок и стоимость |
| ETA | живые скорости | смешивание по времени прибытия, история, метрика точности | плюс модели и события |
| Клиент | — | коридор офлайн, перестроения, батарея | плюс сопоставление с дорогой на устройстве |

### Чек-лист самопроверки

- [ ] Оценки маршрутов и телеметрии.
- [ ] Тайлы.
- [ ] Почему не Дейкстра и что вместо.
- [ ] Живые веса и закрытия.
- [ ] Телеметрия и приватность.
- [ ] ETA и точность.
- [ ] Навигация без связи.
- [ ] Метрики.

### Источники

- [PracHub · Design a mapping and navigation platform like Google Maps](https://prachub.com/interview-questions/design-a-mapping-and-navigation-platform-like-google-maps-with-live-traffic-and-etas) — постановка пересказана своими словами.
- [Delling et al. · Customizable Route Planning (Microsoft Research)](https://www.microsoft.com/en-us/research/publication/customizable-route-planning/)
- [Wikipedia · Contraction hierarchies](https://en.wikipedia.org/wiki/Contraction_hierarchies)
