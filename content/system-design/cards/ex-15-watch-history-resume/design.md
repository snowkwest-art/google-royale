---
id: ex-15
slug: watch-history-resume
title: Watch History and Resume
week: extra
tier: extra
level: L2
timer: 45
evidence: B
evidence_note: отчёт SWE в Google на PracHub (технический скрининг, hard; обновлён в марте 2026); чисел в постановке нет — оценки наши
theory: [sd-backend-3, sd-backend-2, sd-delivery, sd-realtime, sd-security]
related:
  algorithms: [W1 хэш-таблица, W7 куча]
sources:
  - title: PracHub · Design viewing history and resume service
    url: https://prachub.com/interview-questions/design-viewing-history-and-resume-service
    used: требования и темы пересказаны своими словами
---

# Watch History and Resume

## Задача

### Prompt

> Design the backend service of a large video platform that remembers what each user watched and where they stopped, so they can continue a title from the same moment on any device — phone, laptop or TV. It keeps a per-user history with the last position and whether the title is in progress or finished, offers read and write APIs including batch calls, and lets users hide items, delete history and export it. Players report progress over unreliable networks, so updates repeat and arrive out of order, sometimes from two devices at once. Cover the architecture, APIs with idempotency, the data model and storage, conflict resolution across devices, near-real-time sync, privacy, and capacity.

### Requirements given

- Per-user history: last position, status (playing, paused, completed), last watched time.
- Resume on any device; near-real-time sync when switching devices.
- Read and write APIs, single and batch; idempotent progress updates.
- Retries and out-of-order events from several devices and sessions.
- Hide from history, delete, export; data minimization, encryption, access control.
- Millions of users on mobile, web and TV; capacity estimates are part of the answer.

### Out of scope

- Recommendations that use history (a consumer of the data).
- Playback itself (w11-d1).

### Как это может звучать в Google

Постановка из отчёта кандидата (доверие B); пересказана своими словами.

- *Design a service that stores the watched list and lets users resume from the last timestamp on any device.* (PracHub, технический скрининг)
- *A phone sends progress after the TV already moved on. Which position wins?*

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | частота отчётов, что считается «досмотрел», сколько хранить, профили | требования |
| 5–10 | Оценки | записи прогресса в секунду, чтения, объём | расчёт |
| 10–17 | Архитектура | приём прогресса → буфер с объединением → хранилище; API чтения; канал синхронизации | схема |
| 17–24 | Модель данных и API | ключи, сессии воспроизведения, идемпотентность | таблицы и эндпоинты |
| 24–42 | Глубина | запись с объединением, порядок и конфликты, хранилище и список «продолжить», синхронизация устройств, приватность | правило порядка |
| 42–45 | Итог | метрики, follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Как часто плеер сообщает позицию? | нагрузка | раз в 30 с и на паузу, перемотку, выход |
| Насколько точной должна быть позиция? | объединение записей | ±30 с достаточно, на паузе — точно |
| Когда «досмотрено»? | статус | ≥ 95 % длительности или начались титры |
| Профили внутри аккаунта? | ключ | да, история по профилю |
| Сколько хранить? | хранилище и приватность | история — пока пользователь не удалит; сырые отчёты — 30 дней |
| Масштаб? | оценки | 200 млн активных в день, ~1,5 ч просмотра |

### Требования и оценки

**Функциональные**

1. `PUT progress` (одиночно и пачкой) — идемпотентно.
2. `GET resume` для тайтла и список «продолжить просмотр»; полная история с пагинацией.
3. Синхронизация: пауза на одном устройстве → другое предлагает продолжить.
4. Скрыть, удалить (тайтл или всё), экспорт.

**Нефункциональные**

1. Чтение позиции p99 ≤ 50 мс; синхронизация между устройствами ≤ 5 с.
2. Повторы и перестановки не откатывают позицию назад.
3. Удаление необратимо и распространяется на производные данные.
4. Доступность 99,9 %; потеря нескольких секунд прогресса при сбое допустима.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Отчёты | 200 млн × 90 мин ÷ 0,5 мин ≈ 36 млрд/день ≈ 420 тыс./с, пик ×3 ≈ 1,2 млн/с | писать каждый отчёт в БД дорого — объединять |
| После объединения | запись раз в 2 мин и на паузу/выход ≈ 10 млрд/день ≈ 120 тыс./с | по силам шардированному хранилищу |
| Записи истории | 200 млн × ~1000 тайтлов × 100 Б ≈ 20 ТБ | широко-колоночное хранилище по пользователю |
| Чтения | открытие приложения и каждой карточки ≈ сотни тысяч/с | кэш «продолжить просмотр» на пользователя |
| Синхронизация | только при паузе и выходе, не при каждом отчёте | push активным устройствам пользователя |

**Вне скоупа:** рекомендации, воспроизведение.

### Архитектура

```mermaid
flowchart LR
  P[Players: phone, web, TV] -->|progress, batched, idempotent| ING[Progress ingest]
  ING --> BUF[Coalescing buffer: latest per user x title, in memory, partitioned by userId]
  BUF -->|flush every 2 min or on pause, stop, complete| STORE[(History store: userId -> titleId rows)]
  BUF --> LOG[(Raw progress log, 30 days)]
  ING -->|pause, stop, complete| SYNC[Sync fan-out]
  SYNC -->|push| DEV[User's other active devices]
  API[History API: resume, continue watching, history, hide, delete, export] --> CACHE[(Cache: continue watching per profile)]
  CACHE --> STORE
  DEL[Deletion and export jobs] --> STORE
  DEL --> LOG
  DEL -->|delete events| CONSUMERS[Recommendations, analytics]
```

| Часть | Ответственность |
|---|---|
| Progress ingest | авторизация, проверка, идемпотентность, маршрутизация по `userId` |
| Coalescing buffer | держит последнее состояние на (пользователь, тайтл), применяет правило порядка, сбрасывает в хранилище |
| History store | строка на (профиль, тайтл): позиция, статус, время, версия |
| Sync fan-out | события паузы и выхода — другим активным устройствам пользователя |
| History API + cache | позиция для тайтла, «продолжить просмотр», история, приватные операции |
| Deletion/export jobs | надгробия, распространение удаления, экспорт архивом |

### Модель данных

```
playback_sessions  PK session_id -> profile_id, title_id, device_id, started_at (server time)     -- created when play starts
history            PK profile_id CK title_id -> position_sec, duration_sec, status (playing|paused|completed),
                                                session_started_at, session_id, seq, updated_at, hidden
continue_index     PK profile_id CK updated_at desc, title_id      -- in-progress, not hidden; capped at 100
raw_progress       PK (profile_id, day) CK ts -> session_id, title_id, position_sec, event     -- TTL 30 days
deletions          PK profile_id CK requested_at -> scope (title | all), state                    -- for propagation and audit
```

- Порядок обновлений задаёт тройка `(session_started_at, session_id, seq)`: время старта сессии ставит сервер, `seq` растёт внутри сессии на клиенте. Часы устройств не участвуют.

### Интерфейсы

```
POST /v1/sessions                       { titleId, deviceId }   → { sessionId, startedAt }
PUT  /v1/progress                       { sessionId, seq, titleId, positionSec, durationSec, event: 'tick' | 'pause' | 'seek' | 'stop' | 'complete' }
     → 200 { applied: true | false }     (idempotent: the same (sessionId, seq) twice changes nothing)
POST /v1/progress:batch                 { updates: [...] } → per-item results   (offline TV catching up)
GET  /v1/resume?titleIds=a,b,c          → { [titleId]: { positionSec, status, updatedAt } }
GET  /v1/continue-watching?limit=20     → items
GET  /v1/history?cursor                 → items (includes completed, not hidden)
POST /v1/history/hide { titleId } | DELETE /v1/history/{titleId} | DELETE /v1/history
POST /v1/history/export                 → { jobId } ; GET /v1/history/export/{jobId} → signed download URL
SSE/push  resume_available              { titleId, positionSec, fromDevice }
```

### Глубина

#### Запись прогресса без перегрузки хранилища

- **Проблема.** Сотни тысяч отчётов в секунду, почти все — «ещё 30 секунд посмотрел». Писать каждый в БД бессмысленно, но паузу и выход терять нельзя.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Писать каждый отчёт | просто, точно | ×4 записей, дорогое хранилище |
| Реже отчитываться с клиента | дешевле | теряется позиция при падении приложения |
| Буфер с объединением по (профиль, тайтл), сброс раз в 2 минуты и сразу на паузу/выход/конец | на порядок меньше записей, важные события — сразу | при сбое узла буфера теряются последние ≤ 2 минуты «тиков» |

- **Выбор и почему.** Приём направляет отчёты по `profile_id` на узел буфера; буфер хранит последнее состояние на ключ (по правилу порядка) и сбрасывает пачками. События `pause`, `stop`, `complete` сбрасываются сразу — это моменты, когда пользователь переходит на другое устройство. Сырые отчёты пишутся в дешёвый журнал на 30 дней (для отладки и аналитики). При потере узла буфера — потеря до 2 минут позиции, что в требованиях допустимо.
- **Цена решения.** Узлы буфера с состоянием; ребалансировка партиций со сбросом.
- **Как измерить.** Отчётов на запись (коэффициент объединения), задержка сброса, потерянные позиции при сбоях.
- **Ответ за минуту.** «Объединяю тики в буфере по профилю и тайтлу, пишу раз в 2 минуты, паузу и выход — сразу; сырые отчёты — в журнал на 30 дней».

#### Порядок и конфликты между устройствами

- **Проблема.** Телефон без сети отправил старый отчёт через минуту после того, как пользователь продолжил на телевизоре; повтор запроса приходит дважды; два устройства играют одновременно.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Последний пришедший побеждает | просто | поздний отчёт телефона откатывает позицию телевизора |
| По времени устройства | — | часы устройств врут |
| Наибольшая позиция побеждает | не откатывается назад | перемотка назад (пересмотр сцены) игнорируется |
| Порядок по `(started_at сессии от сервера, session_id, seq)` | новая сессия всегда главнее старой, внутри сессии — по seq, повтор не меняет ничего | нужна регистрация сессии |

- **Выбор и почему.** При старте воспроизведения клиент создаёт сессию — сервер ставит `started_at`. Каждый отчёт несёт `session_id` и растущий `seq`. Обновление применяется, только если его тройка больше сохранённой: поздние отчёты старой сессии отбрасываются, повторы (тот же `seq`) не меняют ничего — это и есть идемпотентность. Два устройства одновременно: побеждает начатая позже сессия — так и ожидает пользователь («последнее, что я включил»). «Досмотрено» — от `complete` или ≥ 95 %; новая сессия того же тайтла снова делает его «в процессе».
- **Цена решения.** Лишний запрос на старт сессии (можно совместить с получением ссылки на поток).
- **Как измерить.** Доля отброшенных устаревших отчётов, жалобы «позиция откатилась».
- **Ответ за минуту.** «Сервер ставит время старта сессии, клиент — seq; применяю только большую тройку (start, session, seq): поздние отчёты старой сессии и повторы ничего не меняют».

#### Хранилище и список «продолжить просмотр»

- **Проблема.** Нужны точечные чтения «позиция для этих 20 тайтлов на экране» и список последних незавершённых — быстро, для сотен миллионов профилей.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Реляционная БД с индексом по (profile, updated_at) | гибкие запросы | дорогое горизонтальное масштабирование записи |
| Широко-колоночное хранилище: партиция = профиль, строка = тайтл; отдельный индекс «продолжить» | дешёвая запись и чтение по профилю | индекс поддерживать самим |
| Ключ-значение «весь список в одном значении» | одно чтение | перезапись большого значения на каждое обновление |

- **Выбор и почему.** Партиция по `profile_id`: история и индекс «продолжить» лежат рядом. Индекс — ключи `(updated_at desc, title_id)`, при обновлении удаляется старый ключ тайтла и пишется новый (в той же партиции); ограничен 100 элементами. Кэш «продолжить просмотр» на профиль инвалидируется при сбросе буфера. Пакетное чтение позиций — один запрос к партиции по списку тайтлов.
- **Цена решения.** Двойная запись (строка и индекс) — делать в одной операции над партицией.
- **Как измерить.** p99 чтений, попадания в кэш, размер партиций (активные зрители — тысячи строк).
- **Ответ за минуту.** «Партиция по профилю: строка на тайтл и индекс “продолжить” по времени в той же партиции, кэш списка, пакетные чтения позиций».

#### Синхронизация между устройствами

- **Проблема.** Пользователь поставил паузу на телефоне и включил телевизор — телевизор должен предложить «Продолжить с 41:12», а не начать с вчерашней позиции.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Только запрос при открытии карточки | просто | гонка: сброс буфера мог не успеть |
| Push каждого отчёта всем устройствам | мгновенно | шумно и дорого |
| Сброс сразу на паузу/выход + push событий `resume_available` активным устройствам + чтение при открытии | быстро и экономно | канал доставки к устройствам |

- **Выбор и почему.** Пауза и выход сбрасываются в хранилище сразу (до ответа клиенту) — значит, любое чтение после этого видит новую позицию. Дополнительно событие уходит активным устройствам пользователя (SSE/WebSocket для веба и ТВ, push для телефона), и открытое приложение показывает «Продолжить с …». Если на другом устройстве этот тайтл уже играет — предложение «Перейти к 41:12?», а не автоматический прыжок.
- **Цена решения.** Реестр активных устройств и канал доставки.
- **Как измерить.** Время от паузы до появления предложения на другом устройстве; доля переходов между устройствами с правильной позицией.
- **Ответ за минуту.** «Пауза и выход пишутся сразу, плюс событие активным устройствам; играющее устройство не прыгает само, а предлагает».

#### Приватность: скрыть, удалить, экспортировать

- **Проблема.** История просмотров — чувствительные данные. Удаление должно дойти до журналов, кэшей и производных систем; экспорт — полный и безопасный.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Флаг `deleted` в строке | просто | данные остаются, производные системы не знают |
| Удаление строк + событие удаления потребителям + TTL сырых данных + аудит выполнения | действительно удаляет | процессы и сроки |

- **Выбор и почему.** «Скрыть» — флаг: тайтл не показывается в истории и рекомендациях, позиция остаётся для продолжения. «Удалить» — удаление строк и индекса сразу, надгробие на время распространения: событие удаления уходит рекомендациям и аналитике, кэши инвалидируются, сырые отчёты удаляются заданием (и истекают по TTL 30 дней). Экспорт — асинхронное задание, архив в хранилище с подписанной ссылкой на 24 часа. Минимизация: в истории нет IP и местоположения; шифрование при хранении; доступ сотрудников — по запросу с аудитом.
- **Цена решения.** Сроки распространения удаления надо обещать и выполнять.
- **Как измерить.** Время до полного удаления во всех системах, просроченные задания удаления (ноль).
- **Ответ за минуту.** «Скрыть — флаг; удалить — строки сразу и событие удаления всем потребителям, сырые данные по заданию и TTL; экспорт — асинхронный архив по подписанной ссылке».

```mermaid
sequenceDiagram
  participant Ph as Phone (session s1, started 20:00)
  participant TV as TV (session s2, started 20:30)
  participant B as Buffer
  participant S as History store
  Ph->>B: tick s1 seq 40 pos 39:50 (delayed by bad network)
  TV->>B: tick s2 seq 3 pos 40:10
  B->>B: (20:30, s2, 3) > (20:00, s1, ...) -> keep TV
  Ph->>B: tick s1 seq 41 pos 40:20 arrives late
  B->>B: older session -> ignored
  TV->>B: pause s2 seq 9 pos 41:12
  B->>S: flush now
  B-->>Ph: resume_available 41:12 (push)
```

### Если интервьюер уходит в бэкенд

Карточка и есть бэкенд; про клиент спросят:

1. **Плеер:** отчёты раз в 30 с, на паузу/перемотку/выход; `sendBeacon` или `fetch` с `keepalive` при закрытии; офлайн — очередь и пакетная отправка.
2. **Интерфейс:** полоска прогресса на карточках из пакетного запроса позиций; предложение «продолжить с …» вместо автопрыжка.
3. **ТВ и слабые устройства:** редкие запросы, кэш, пакетные операции.

### Эксплуатация

**Метрики и логирование**

- Отчётов в секунду, коэффициент объединения, задержка сброса буфера.
- Отброшенные устаревшие и повторные обновления.
- Время синхронизации между устройствами; p99 чтений; попадания в кэш.
- Выполнение удалений и экспортов в срок.

**Тестирование**

- Модульные тесты правила порядка: повторы, поздние отчёты, две сессии одновременно.
- Нагрузочные тесты приёма с объединением; отказ узла буфера.
- Сквозной тест удаления: данные исчезают из всех систем.

**Безопасность и приватность**

- Доступ только к своим профилям; родительский контроль для детских профилей.
- Шифрование, минимизация полей, сроки хранения сырых данных, аудит доступа.

### Где попросят написать код

**1. Правило порядка обновлений (идемпотентность и конфликты)**

```js
// record and update carry the order key: sessionStartedAt (server time), sessionId, seq.
// The update wins only if its key is strictly greater; repeats and late reports of older sessions change nothing.
function compareKeys(a, b) {
  if (a.sessionStartedAt !== b.sessionStartedAt) return a.sessionStartedAt < b.sessionStartedAt ? -1 : 1;
  if (a.sessionId !== b.sessionId) return a.sessionId < b.sessionId ? -1 : 1;
  return a.seq - b.seq;
}

export function applyProgress(record, u, { completeAt = 0.95 } = {}) {
  if (record && compareKeys(u, record) <= 0) return { record, changed: false };
  const completed = u.event === 'complete' || (u.durationSec > 0 && u.positionSec >= u.durationSec * completeAt);
  const status = completed ? 'completed' : u.event === 'pause' || u.event === 'stop' ? 'paused' : 'playing';
  return {
    record: {
      positionSec: u.positionSec, durationSec: u.durationSec, status,
      sessionStartedAt: u.sessionStartedAt, sessionId: u.sessionId, seq: u.seq, updatedAt: u.receivedAt,
      hidden: record?.hidden ?? false,
    },
    changed: true,
  };
}
```

**2. Буфер с объединением и немедленным сбросом важных событий**

```js
// Keeps the latest state per key using apply(record, update) -> { record, changed }.
// takeDue() returns entries to write: urgent ones at once, the rest after flushMs since their first change.
export function createCoalescingBuffer(apply, { flushMs = 120_000, now = Date.now } = {}) {
  const entries = new Map();                       // key -> { record, dirtySince, urgent }
  return {
    put(key, update, { urgent = false } = {}) {
      const e = entries.get(key) ?? { record: null, dirtySince: null, urgent: false };
      const { record, changed } = apply(e.record, update);
      if (!changed) return false;
      entries.set(key, { record, dirtySince: e.dirtySince ?? now(), urgent: e.urgent || urgent });
      return true;
    },
    takeDue() {
      const t = now();
      const due = [];
      for (const [key, e] of entries) {
        if (e.dirtySince !== null && (e.urgent || t - e.dirtySince >= flushMs)) {
          due.push({ key, record: e.record });
          entries.set(key, { record: e.record, dirtySince: null, urgent: false });   // keep state for ordering
        }
      }
      return due;
    },
    get size() { return entries.size; },
  };
}
```

**3. Список «продолжить просмотр»**

```js
// records: [{ titleId, positionSec, durationSec, status, updatedAt, hidden }]. In progress between 1% and 95%.
export function continueWatching(records, limit = 20) {
  return records
    .filter((r) => !r.hidden && r.status !== 'completed' && r.durationSec > 0
      && r.positionSec >= r.durationSec * 0.01 && r.positionSec < r.durationSec * 0.95)
    .sort((a, b) => b.updatedAt - a.updatedAt || (a.titleId < b.titleId ? -1 : 1))
    .slice(0, limit)
    .map((r) => ({ titleId: r.titleId, positionSec: r.positionSec, progress: Math.round((r.positionSec / r.durationSec) * 100) / 100 }));
}
```

### Follow-up вопросы

1. **Телефон прислал отчёт после того, как пользователь продолжил на ТВ.**
   Ориентир: тройка (старт сессии от сервера, сессия, seq); старая сессия проигрывает.
2. **Пользователь перемотал назад, чтобы пересмотреть сцену.**
   Ориентир: внутри сессии побеждает больший seq, а не большая позиция — перемотка назад сохраняется.
3. **Узел буфера упал.**
   Ориентир: потеря до 2 минут тиков; паузы и выходы уже записаны; клиент при следующем отчёте восстановит позицию.
4. **ТВ был офлайн и прислал 300 отчётов пачкой.**
   Ориентир: пакетный API, применение по правилу порядка, ответ по каждому элементу.
5. **Сколько стоит хранить историю 10 лет?**
   Ориентир: 100 Б × тайтлы × профили; сырые отчёты — только 30 дней.
6. **Пользователь удалил историю, а рекомендации всё ещё её учитывают.**
   Ориентир: событие удаления потребителям, сроки, аудит выполнения.
7. **Как отличить «досмотрел» от «закрыл на титрах»?**
   Ориентир: порог 95 % или метка начала титров в метаданных тайтла.
8. **Как поддержать профили и детский режим?**
   Ориентир: ключ по профилю, права на чтение, родительский просмотр истории.

### Частые ошибки

- Писать каждый тик в БД.
- Последний пришедший побеждает.
- Порядок по часам устройства.
- «Большая позиция побеждает» — ломает перемотку назад.
- Push на каждый тик всем устройствам.
- Удаление как флаг без распространения.
- Нет оценок нагрузки.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Запись | в БД на каждый отчёт | объединение в буфере, срочный сброс важных событий | плюс ребалансировка буфера и потери при сбоях в цифрах |
| Порядок | timestamp | сессии от сервера + seq, идемпотентность, две сессии | плюс офлайн-пачки и редкие гонки |
| Хранилище | таблица | партиция по профилю, индекс «продолжить», кэш | плюс стоимость и сроки хранения |
| Приватность | флаг удаления | скрыть/удалить/экспорт, распространение, минимизация | плюс соответствие законам и аудит |

### Чек-лист самопроверки

- [ ] Оценки нагрузки и вывод про объединение записей.
- [ ] Сессии и правило порядка.
- [ ] Идемпотентность и пакетный API.
- [ ] Хранилище и список «продолжить».
- [ ] Синхронизация устройств.
- [ ] Скрыть, удалить, экспорт.
- [ ] Метрики.
- [ ] Ответы про перемотку назад и сбой буфера.

### Источники

- [PracHub · Design viewing history and resume service](https://prachub.com/interview-questions/design-viewing-history-and-resume-service) — постановка пересказана своими словами.
- [MDN · Navigator.sendBeacon()](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/sendBeacon)
