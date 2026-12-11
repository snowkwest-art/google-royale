---
id: ex-26
slug: metrics-alerting
title: Metrics Monitoring and Alerting
week: extra
tier: extra
level: L2
timer: 45
evidence: C
evidence_note: вопрос из раздела Google на PracHub, помечен General (ноябрь 2026, hard); число 10 млн точек/с — из постановки
theory: [sd-backend-3, sd-backend-2, sd-delivery, sd-big-ui]
related:
  algorithms: [W7 куча, W4 бинарный поиск, W5 скользящее окно]
sources:
  - title: PracHub · Design a metrics monitoring and alerting system like Datadog or Prometheus
    url: https://prachub.com/interview-questions/design-a-metrics-monitoring-and-alerting-system-like-datadog-or-prometheus
    used: требования, уточняющие вопросы и follow-up пересказаны своими словами; помечено General
---

# Metrics Monitoring and Alerting

## Задача

### Prompt

> Design a multi-tenant monitoring service. Customers send infrastructure and application metrics with labels such as `env:prod` and `host:web-12`; they build dashboards that query and aggregate metrics over any time range, and configure alerts like "CPU above 90 % for 5 minutes" that notify PagerDuty, Slack or email. The platform ingests at least 10 million data points per second across all customers. Define the non-functional requirements first, then cover ingestion, time-series storage and compression, retention and downsampling, alert evaluation, cardinality control and sharding.

### Requirements given

- Ingest labeled metrics; dashboards over arbitrary ranges; threshold alerts with notifications.
- ≥ 10M data points per second; multi-tenant.
- State availability, alert latency, dashboard latency, retention and cost targets before the architecture.
- Availability over consistency on the ingestion path.
- Topics: time-series storage and compression, real-time rule evaluation (rule changes, late data, duplicate notifications), downsampling and fast multi-month queries, cardinality control, sharding.

### Out of scope

- Logs and traces (follow-up).
- Anomaly detection with machine learning.

### Как это может звучать в Google

Постановка из раздела Google на PracHub, помечена General (доверие C); пересказана своими словами.

- *Design a metrics monitoring and alerting system like Datadog or Prometheus.* (PracHub)
- *How do you alert when a host stops sending metrics entirely?* (follow-up там же)
- *How do you show a correct p99 latency across 500 hosts on one chart?* (follow-up там же)

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | push или pull, хранение, смысл «5 минут», опоздания, задержка алертов | требования и цели |
| 5–10 | Оценки | серии, байты в день, запросы | расчёт |
| 10–17 | Архитектура | агенты → приём → журнал → хранилище рядов по шардам; запросы; оценка правил; уведомления | схема |
| 17–22 | Модель данных и API | серия, точки, правило, алерт | структуры |
| 22–42 | Глубина | приём, хранение и сжатие, кардинальность, алерты, запросы и перцентили | жизненный цикл алерта |
| 42–45 | Итог | метрики самой системы, follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Push от агентов или сбор (scrape)? | приём | push от агентов, scrape — опционально |
| Хранение и разрешение старых данных? | уровни | 15 дней сырые (10 с), 13 месяцев — 1 мин и 1 ч |
| «90 % в течение 5 минут» — каждое значение или среднее? | семантика правила | каждое значение за окно выше порога; среднее — отдельный тип |
| Насколько поздно приходят данные? | оценка правил | до 2 минут |
| Допустимая задержка алерта? | SLO | ≤ 1 минуты от события |

### Требования и оценки

**Функциональные**

1. Приём точек с метками; запросы с фильтрами по меткам, агрегациями и группировками.
2. Дашборды за любой период; правила алертов; уведомления в каналы.
3. Алерт на отсутствие данных; подавление и обслуживание (maintenance windows).

**Нефункциональные**

1. Приём доступен всегда (лучше принять с задержкой обработки, чем отказать).
2. Алерт — не позже 1 минуты; дашборд за 1 час — < 1 с, за 3 месяца — < 3 с.
3. Изоляция тенантов; контролируемая стоимость хранения.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Точки | 10 млн/с; при шаге 10 с — ~100 млн активных серий | индекс меток на 100 млн серий — шардирование |
| Сжатие | ~1,5 Б на точку после сжатия (вместо 16) | 15 МБ/с ≈ 1,3 ТБ в день сырых данных |
| Сырые 15 дней | ~20 ТБ × 3 реплики | горячие узлы с SSD |
| Свёртки | 1 мин и 1 ч на 13 месяцев | в десятки раз меньше, объектное хранилище |
| Правила | ~1 млн правил, оценка раз в 30 с ≈ 33 тыс. оценок/с | оценщики по шардам тенантов |

**Вне скоупа:** логи, трассы, ML-аномалии.

### Архитектура

```mermaid
flowchart LR
  AG[Agents: batch, retry, local buffer] --> GW[Ingest gateways: auth, tenant quotas, cardinality checks]
  GW --> LOG[Durable log partitioned by series hash]
  LOG --> TS[TSDB shards: in-memory head, compressed chunks, label index]
  TS --> OBJ[(Object storage: old chunks and rollups)]
  LOG --> RU[Rollup jobs: 1m and 1h]
  RU --> OBJ
  Q[Query service: plan, fan-out to shards, merge, cache] --> TS
  Q --> OBJ
  DASH[Dashboards] --> Q
  RE[Rule evaluators: per tenant shard, every 15-60 s] --> Q
  RE --> AM[Alert manager: state, dedup, grouping, silences]
  AM --> CH[Channels: PagerDuty, Slack, email]
```

| Часть | Ответственность |
|---|---|
| Agents | сбор и пачки, локальный буфер при сбоях приёма |
| Ingest gateways | аутентификация, квоты, контроль кардинальности, запись в журнал |
| Durable log | буфер и источник для хранилища и свёрток |
| TSDB shards | свежие данные в памяти, сжатые блоки, инвертированный индекс меток |
| Query service | разбор запроса, выбор разрешения, параллельный запрос по шардам, слияние |
| Rule evaluators + alert manager | оценка правил, состояния алертов, дедупликация уведомлений |

### Модель данных

```
series      id = hash(tenant, metric, sorted labels) -> { metric, labels }
index       per shard: (tenant, label=value) -> posting list of series ids
chunks      per series: 2-hour blocks of (timestamp delta-of-delta, value XOR) compressed points
rollups     (series, resolution 1m | 1h, bucket) -> { min, max, sum, count } (+ histogram buckets for distributions)
rules       rule_id -> tenant, query, condition (> 90), for: 5m, clear_below?, labels, routes
alerts      (rule_id, label set) -> state (inactive | pending | firing), since, last_notified_at
```

### Интерфейсы

```
POST /v1/series   { points: [{ metric: "cpu.usage", labels: { host: "web-12", env: "prod" }, t, v }] }   → 202 (batched, retry-safe)
GET  /v1/query?q=avg by (env) (cpu.usage{service="api"})&from&to&step   → series of points
POST /v1/rules    { query, op: ">", threshold: 90, for: "5m", clearBelow: 85, absentFor?: "10m", notify: ["pagerduty:team-a"] }
Webhook to channels: { alertKey, status: firing | resolved, labels, value, startsAt }   (dedup by alertKey + status)
```

### Глубина

#### Приём: доступность прежде всего

- **Проблема.** 10 млн точек в секунду от миллионов агентов; любой сбой приёма — дыры в графиках и ложные алерты «нет данных».
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Запись прямо в хранилище рядов | меньше компонентов | сбой хранилища = отказ приёма |
| Шлюзы → надёжный журнал → хранилище | приём не зависит от хранилища, повтор обработки | задержка и журнал |
| Scrape (сервер опрашивает агентов) | контроль нагрузки, видно «цель недоступна» | сеть до каждой цели, сложно в SaaS |

- **Выбор и почему.** Агенты шлют пачки раз в 10 с с повтором и локальным буфером. Шлюзы проверяют квоты тенанта и кардинальность и пишут в журнал, партиционированный по хэшу серии (все точки серии — в одном шарде). Хранилище читает журнал; при его сбое данные копятся в журнале. Повторы пачек — дубликаты точек с тем же `(series, t)` схлопываются при записи.
- **Цена решения.** Задержка от приёма до видимости — секунды.
- **Как измерить.** Принятые/отклонённые точки, отставание потребителей журнала, задержка до видимости.
- **Ответ за минуту.** «Агенты с пачками и буфером, шлюзы с квотами, журнал по хэшу серии; хранилище читает журнал — сбой хранилища не останавливает приём».

#### Хранение, сжатие и свёртки

- **Проблема.** 16 байт на точку — 14 ТБ в день; запрос «за 3 месяца» не должен читать миллиарды точек.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Строка на точку в общей БД | просто | огромный объём и медленные диапазоны |
| Блоки по серии с сжатием (дельта дельт для времени, XOR для значений) | ~1,5 Б на точку, последовательное чтение | спец-хранилище |
| Плюс свёртки 1 мин и 1 ч (min, max, sum, count) | быстрые длинные периоды | теряется детализация |

- **Выбор и почему.** Свежие 2 часа — в памяти шарда (голова) с журналом предзаписи; затем сжатые блоки на SSD; старше 15 дней — только свёртки в объектном хранилище. Свёртка хранит min/max/sum/count, чтобы считать среднее и экстремумы правильно (среднее средних — ошибка). Распределения (латентность) — гистограммы с фиксированными корзинами, суммируются при свёртке.
- **Цена решения.** Через 15 дней нет сырых данных — оговорено.
- **Как измерить.** Байт на точку, объём по уровням, время запросов по длине периода.
- **Ответ за минуту.** «Блоки по серии со сжатием дельты дельт и XOR, голова в памяти; старое — свёртки min/max/sum/count и гистограммы; запрос выбирает разрешение по периоду».

#### Кардинальность

- **Проблема.** Тенант добавил метку `user_id` — 10 млн новых серий за час; индекс и память шардов взрываются у всех.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Принимать всё | гибко | один тенант роняет общий кластер |
| Лимит активных серий на тенанта и на метрику, отказ новым сериям сверх лимита, отчёт о самых «взрывных» метках | изоляция | часть данных клиента теряется (с уведомлением) |
| Агрегация на агенте (выбросить метку до отправки) | экономно | надо настроить |

- **Выбор и почему.** Шлюз считает новые серии на тенант и метрику (скетч количества уникальных, HyperLogLog); сверх лимита новые серии отклоняются, существующие продолжают писаться; тенант получает уведомление и отчёт «метки с наибольшим числом значений». Правила агрегации на агенте или шлюзе позволяют удалить метку и суммировать.
- **Цена решения.** Политика лимитов — часть тарифа.
- **Как измерить.** Активные серии по тенантам, отклонённые новые серии, рост индекса.
- **Ответ за минуту.** «Лимиты активных серий на тенанта и метрику, новые сверх лимита отклоняются, отчёт о взрывных метках и правила агрегации».

#### Алерты: оценка, «5 минут», мигание, отсутствие данных

- **Проблема.** «CPU > 90 % в течение 5 минут» не должно срабатывать от одного всплеска; значение около порога не должно слать уведомления каждые 30 секунд; пропавший хост — тоже проблема; правило изменили на ходу; данные опаздывают.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Проверять каждую точку при приёме | мгновенно | нет окон, сложно с опозданиями |
| Периодическая оценка запроса с состояниями `pending → firing → resolved`, гистерезис, задержка оценки на допустимое опоздание | предсказуемо | задержка до 1 минуты |

- **Выбор и почему.** Оценщик раз в 30 с выполняет запрос правила за окно, отступив на 1 минуту назад (данные успели прийти). Условие верно → `pending`; верно непрерывно `for` → `firing` (уведомление). Сброс — только ниже `clearBelow` (гистерезис) и/или после стабильного периода — без мигания. «Нет данных» — отдельное условие `absent(…) for 10m`. Изменение правила — новая версия, состояние сбрасывается явно. Менеджер алертов дедуплицирует уведомления по ключу `(rule, labels, status)`, группирует, учитывает тишину. Мультирегион: оценщики в каждом регионе по своим данным, менеджеры обмениваются состояниями для дедупликации.
- **Цена решения.** Задержка алерта = отступ + период + `for`.
- **Как измерить.** Задержка алерта, мигания (смены состояния в час), ложные срабатывания по отзывам.
- **Ответ за минуту.** «Периодическая оценка с отступом на опоздания, pending → firing после for, сброс с гистерезисом, absent для пропавших, дедуп уведомлений по ключу».

#### Запросы и правильные перцентили

- **Проблема.** Дашборд за 3 месяца по 500 хостам; «p99 латентности по всем хостам» — средним p99 хостов не получить.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Усреднять p99 хостов | просто | математически неверно |
| Гистограммы с общими корзинами: суммировать по хостам, потом считать квантиль | правильно с точностью корзины | больше данных |
| Скетчи (DDSketch, t-digest) | точнее при меньших данных | сложнее |

- **Выбор и почему.** Латентность отправляется как гистограмма с фиксированными корзинами; запрос суммирует корзины по хостам и времени, квантиль берётся по суммарной гистограмме (с интерполяцией внутри корзины). Планировщик запросов выбирает разрешение (сырые, 1 мин, 1 ч) по длине периода и числу точек на экране, рассылает запрос по шардам и сливает. Кэш результатов по выровненным интервалам.
- **Цена решения.** Точность ограничена границами корзин.
- **Как измерить.** Время запросов по периодам, попадания в кэш, ошибка квантиля против точного на тестовых данных.
- **Ответ за минуту.** «p99 по многим хостам — из суммы гистограмм с общими корзинами, а не среднее p99; разрешение по периоду, параллельно по шардам».

```mermaid
stateDiagram-v2
  [*] --> inactive
  inactive --> pending: condition true
  pending --> inactive: condition false before "for"
  pending --> firing: true continuously for 5 min (notify)
  firing --> firing: still above clear level (no repeat until re-notify interval)
  firing --> resolved: below clearBelow (notify)
  resolved --> inactive
```

### Если интервьюер уходит в бэкенд

Карточка и есть бэкенд; фронтенд-часть:

1. **Дашборды:** много графиков на странице — запросы только видимых панелей, canvas-графики (ex-09), общая ось времени и синхронный курсор.
2. **Редактор запросов:** автодополнение имён метрик и меток (w04-d1), предпросмотр.
3. **Алерты в интерфейсе:** состояние и история, тишина, ссылки на дашборд в момент срабатывания.

### Эксплуатация

**Метрики и логирование**

- Мета-мониторинг: точки в секунду, отставание журнала, задержка алертов, время запросов.
- Активные серии по тенантам, отклонения по квотам.
- Внешний «мертвец» (dead man's switch): если сама система алертов молчит — алерт снаружи.

**Тестирование**

- Модульные тесты свёрток, состояний правил, квантилей.
- Перепроигрывание реального трафика; хаос: отказ шарда, региона, отставание журнала.

**Безопасность и приватность**

- Изоляция тенантов в индексе и запросах; лимиты запросов.
- Метки не должны содержать персональные данные — предупреждения и фильтры.

### Где попросят написать код

**1. Свёртка точек в корзины**

```js
// points: [{ t, v }] sorted by t. Returns buckets [{ start, min, max, sum, count }] of stepMs.
// Keep sum and count, not avg: averages of averages are wrong when buckets have different counts.
export function rollup(points, stepMs) {
  const out = [];
  for (const { t, v } of points) {
    const start = Math.floor(t / stepMs) * stepMs;
    let b = out[out.length - 1];
    if (!b || b.start !== start) {
      b = { start, min: v, max: v, sum: 0, count: 0 };
      out.push(b);
    }
    b.min = Math.min(b.min, v);
    b.max = Math.max(b.max, v);
    b.sum += v;
    b.count += 1;
  }
  return out;
}

export function mergeRollups(a, b) {                 // same bucket from two shards or two hosts
  return { start: a.start, min: Math.min(a.min, b.min), max: Math.max(a.max, b.max), sum: a.sum + b.sum, count: a.count + b.count };
}
```

**2. Состояния правила с «for» и гистерезисом**

```js
// Evaluated periodically with the latest value. Fires after the condition held for forMs;
// resolves only when the value drops below clearBelow (defaults to the threshold).
export function createAlertRule({ threshold, forMs, clearBelow = threshold }) {
  let state = 'inactive';
  let since = null;
  return {
    evaluate(value, t) {
      const above = value > threshold;
      let notify = null;
      if (state === 'inactive' && above) { state = 'pending'; since = t; }
      if (state === 'pending') {
        if (!above) { state = 'inactive'; since = null; }
        else if (t - since >= forMs) { state = 'firing'; notify = 'firing'; }
      } else if (state === 'firing' && value < clearBelow) {
        state = 'inactive';
        since = null;
        notify = 'resolved';
      }
      return { state, notify };
    },
  };
}
```

**3. Квантиль по сумме гистограмм**

```js
// bounds: upper bounds of buckets ascending (the last one may be Infinity); counts per bucket.
// Sum histograms across hosts first, then take the quantile with linear interpolation inside the bucket.
export function sumHistograms(list) {
  return list.reduce((acc, h) => acc.map((c, i) => c + h[i]));
}

export function quantileFromBuckets(bounds, counts, q) {
  const total = counts.reduce((s, c) => s + c, 0);
  if (total === 0) return null;
  const rank = q * total;
  let seen = 0;
  for (let i = 0; i < counts.length; i++) {
    if (seen + counts[i] >= rank && counts[i] > 0) {
      const lower = i === 0 ? 0 : bounds[i - 1];
      const upper = Number.isFinite(bounds[i]) ? bounds[i] : lower;   // open last bucket: report its lower bound
      return lower + (upper - lower) * ((rank - seen) / counts[i]);
    }
    seen += counts[i];
  }
  return bounds[bounds.length - 1];
}
```

### Follow-up вопросы

1. **Хост перестал присылать метрики совсем.**
   Ориентир: правило `absent` с окном, знание ожидаемых серий (последний раз видели), отличие от «значение 0».
2. **Метрика колеблется около порога — алерт мигает.**
   Ориентир: `for`, гистерезис `clearBelow`, минимальная длительность состояния, интервал повторных уведомлений.
3. **Правильный p99 по 500 хостам.**
   Ориентир: сумма гистограмм с общими корзинами или скетчей, а не среднее p99.
4. **Регион с хранилищем упал — алерты должны работать.**
   Ориентир: оценщики и данные в каждом регионе, менеджеры алертов обмениваются состоянием, внешний «мертвец».
5. **Тенант с меткой `user_id`.**
   Ориентир: лимиты серий, отклонение новых, отчёт, правила агрегации.
6. **Запрос за год по 10 тыс. серий тормозит.**
   Ориентир: часовые свёртки, ограничение точек на экране, предагрегированные записанные правила.
7. **Данные пришли с опозданием 5 минут.**
   Ориентир: запись в прошлые блоки разрешена в окне, правило оценивается с отступом; совсем поздние — только для дашбордов.

### Частые ошибки

- Хранить точки строками в общей БД.
- Среднее средних в свёртках.
- Среднее p99 по хостам.
- Алерт на каждое значение без `for` и гистерезиса.
- Нет алерта на отсутствие данных.
- Нет лимитов кардинальности.
- Приём зависит от доступности хранилища.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Приём | API → БД | шлюзы, квоты, журнал по хэшу серии, повторы | плюс scrape и агенты с буфером |
| Хранение | «time-series DB» | блоки, сжатие, свёртки min/max/sum/count, уровни | плюс стоимость и объектное хранилище |
| Кардинальность | — | лимиты, отказ новых серий, отчёты | плюс агрегирующие правила и тарифы |
| Алерты | порог | pending/firing, for, гистерезис, absent, дедуп, мультирегион | плюс мета-мониторинг и записанные правила |
| Запросы | SQL | разрешение по периоду, шарды, гистограммы для квантилей | плюс скетчи и кэш |

### Чек-лист самопроверки

- [ ] Нефункциональные цели до архитектуры.
- [ ] Оценки серий и объёма.
- [ ] Приём, независимый от хранилища.
- [ ] Сжатие и свёртки.
- [ ] Кардинальность.
- [ ] Алерты: for, гистерезис, absent, дедуп.
- [ ] Правильные перцентили.
- [ ] Мета-мониторинг.

### Источники

- [PracHub · Design a metrics monitoring and alerting system](https://prachub.com/interview-questions/design-a-metrics-monitoring-and-alerting-system-like-datadog-or-prometheus) — постановка пересказана своими словами.
- [Pelkonen et al. · Gorilla: A Fast, Scalable, In-Memory Time Series Database (VLDB 2015)](https://www.vldb.org/pvldb/vol8/p1816-teller.pdf)
- [Prometheus docs · Histograms and summaries](https://prometheus.io/docs/practices/histograms/)
- [Google SRE Book · Monitoring Distributed Systems](https://sre.google/sre-book/monitoring-distributed-systems/)
