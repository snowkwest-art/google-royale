---
id: ex-16
slug: video-platform
title: Video Upload and Streaming Platform
week: extra
tier: extra
level: L2
timer: 45
evidence: C
evidence_note: вопрос из раздела Google на PracHub, но помечен General (встречается у нескольких компаний, ноябрь 2026); числа не даны — оценки наши
theory: [sd-video, sd-backend-3, sd-backend-2, sd-delivery, sd-media]
related:
  algorithms: [W8 топологическая сортировка, W3 очередь]
sources:
  - title: PracHub · Design a video streaming and sharing platform like YouTube or Vimeo
    url: https://prachub.com/interview-questions/design-a-video-streaming-and-sharing-platform-like-youtube-or-vimeo
    used: требования, подсказки и follow-up пересказаны своими словами
---

# Video Upload and Streaming Platform

## Задача

### Prompt

> Design a platform where creators upload videos and viewers watch them. Uploads can be large and must survive flaky connections, with visible progress. Each video is automatically converted into several formats and resolutions, and playback adapts to the viewer's connection. Creators get a real-time notification when their video is ready. Walk through the path from the uploader's device to a viewer's screen: uploading, processing, storage, delivery and notifications — and make sure a video that fails checks never becomes visible. Ask for the scale you need.

### Requirements given

- Large, resumable uploads with progress; bytes should not pass through app servers.
- Asynchronous transcoding into several formats and resolutions: queuing, ordering, state tracking, retries, duplicate messages.
- Adaptive bitrate playback, packaging, CDN caching and origin design.
- Real-time "ready" notifications, including for offline users.
- Availability over consistency; fast page loads; 99.9 % uptime.

### Out of scope

- Recommendations and ranking, comments.
- Live streaming (follow-up).

### Как это может звучать в Google

Постановка из раздела Google на PracHub, помечена General (доверие C); пересказана своими словами.

- *Design a video sharing platform: upload, transcoding, adaptive streaming, notifications.* (PracHub)
- *A three-hour upload takes too long to become watchable because one worker is slow. What do you change?* (follow-up там же)
- *How do you guarantee that a video failing content checks is never visible, with duplicate messages and retries?* (follow-up там же)

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | загрузки в день, размер файлов, просмотры, приватные видео, трансляции | требования |
| 5–10 | Оценки | объём загрузок, хранение, исходящий трафик | расчёт |
| 10–17 | Архитектура | загрузка напрямую в хранилище → конвейер → упаковка → origin + CDN; метаданные, поиск, уведомления | схема |
| 17–24 | Модель данных и API | видео и его состояние, сессия загрузки, задания | таблицы и эндпоинты |
| 24–42 | Глубина | загрузка, конвейер, видимость, хранение и раздача, уведомления и метаданные | состояния видео |
| 42–45 | Итог | метрики, follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Сколько загрузок и какого размера? | конвейер и хранение | 100 тыс. в день, в среднем 10 мин, до 50 ГБ |
| Сколько просмотров? | CDN и трафик | 100 млн в день |
| Приватные и «по ссылке»? | доступ к сегментам | да |
| Трансляции? | скоуп | follow-up |
| Поиск? | метаданные и индекс | да, задержка индексации допустима |
| Какие проверки контента? | состояние видимости | автоматические проверки до публикации |

### Требования и оценки

**Функциональные**

1. Возобновляемая загрузка с прогрессом; метаданные (название, описание, видимость).
2. Обработка: проверка, транскодирование в лестницу качеств, упаковка HLS/DASH, превью и спрайты.
3. Публикация только после проверок; уведомление автору.
4. Просмотр с адаптивным качеством; страница видео быстрая.

**Нефункциональные**

1. Загрузка переживает обрывы и перезапуск браузера.
2. Видео, не прошедшее проверки, никогда не видно, несмотря на повторы и дубли сообщений.
3. Страница видео ≤ 300 мс на сервере; старт воспроизведения ≤ 2 с.
4. Доступность важнее согласованности: метаданные и поиск могут расходиться на секунды.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Загрузки | 100 тыс. × 10 мин × ~1 ГБ на 10 мин 1080p ≈ 100 ТБ/день исходников | объектное хранилище, исходники — в холодный класс после обработки |
| Выходы | лестница из 5 качеств ≈ 0,5× исходника ≈ 50 ТБ/день | за год ~18 ПБ — нужны классы хранения |
| Транскодирование | 1 млн минут видео в день × ~1 мин CPU на минуту на качество × 5 | ~5 млн CPU-минут в день ≈ 3,5 тыс. ядер постоянно |
| Просмотры | 100 млн × 5 мин × 3 Мбит/с ≈ 11 ПБ/день исходящего | только CDN; origin видит доли процента |
| Метаданные | 100 тыс. записей в день | обычная БД, шардирование по videoId |

**Вне скоупа:** рекомендации, комментарии, трансляции.

### Архитектура

```mermaid
flowchart LR
  U[Uploader browser] -->|1 create upload| API[Upload API]
  API -->|presigned multipart URLs| U
  U -->|2 parts, resumable| RAW[(Object storage: sources)]
  RAW -->|object complete event| ORCH[Pipeline orchestrator: DAG, state, retries]
  ORCH --> Q[Job queue]
  Q --> W[Workers: validate, split, transcode chunk x rendition, package, thumbnails]
  W --> OUT[(Object storage: segments, manifests, sprites)]
  ORCH --> META[(Metadata DB: video state, version)]
  META -->|CDC| SEARCH[(Search index)]
  ORCH -->|ready or failed| NOTIF[Notification service]
  NOTIF --> U
  V[Viewer] --> PAGE[Watch page: SSR + player]
  V -->|segments| CDN[CDN edge] --> SHIELD[Origin shield] --> OUT
```

| Часть | Ответственность |
|---|---|
| Upload API | создаёт видео и сессию загрузки, выдаёт подписанные URL частей, завершает загрузку |
| Orchestrator | граф шагов обработки, состояния, повторы, идемпотентность, публикация |
| Workers | проверка, нарезка, транскодирование кусков, упаковка, превью |
| Metadata DB | источник правды о видео и его видимости |
| Search index | обновляется из изменений БД, допускает отставание |
| CDN + origin shield | раздача сегментов; shield собирает промахи с краёв |
| Notification service | «видео готово» онлайн и офлайн (ex-07) |

### Модель данных

```
videos        PK video_id -> owner_id, title, description, visibility (public|unlisted|private),
                             state (uploading|processing|ready|rejected|failed), state_version, duration, created_at
uploads       PK upload_id -> video_id, size, part_size, parts_done (bitset), checksum, expires_at
pipeline      PK (video_id, step_key) -> status (pending|running|done|failed), attempt, output_ref, updated_at
renditions    PK (video_id, rendition) -> manifest_path, bitrate, width, height, ready_at
```

- Шаг конвейера идентифицируется `step_key` (например, `transcode:720p:chunk-17`) — повторное сообщение о том же шаге ничего не дублирует.
- `state_version` растёт на каждом переходе: условные обновления отсекают устаревшие сообщения.

### Интерфейсы

```
POST /v1/videos                  { title, visibility, size, contentType, checksum } → { videoId, uploadId, partSize, partUrls[] (signed) }
GET  /v1/uploads/:id             → { partsDone: [...] }            // resume after a crash
POST /v1/uploads/:id/complete    { parts: [{ n, etag }] }          → { state: 'processing' }
GET  /v1/videos/:id              → metadata, state, renditions (for the owner also processing progress)
GET  /v1/watch/:id               → SSR page; player loads /v/:id/master.m3u8 from the CDN
Event video.ready | video.rejected { videoId, reason? } → notification to the owner (WebSocket/SSE online, push/email offline)
```

### Глубина

#### Загрузка больших файлов

- **Проблема.** Файл на 20 ГБ с ноутбука в кафе; сеть рвётся, вкладку закрывают; серверы приложений не должны пропускать через себя терабайты.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Один POST через сервер приложения | просто | обрыв — всё заново, серверы забиты байтами |
| Прямая загрузка частями в объектное хранилище по подписанным URL | возобновляемо, параллельно, серверы не видят байтов | клиентская логика частей |
| Протокол возобновляемой загрузки (tus-подобный) через свой шлюз | единый протокол | свой шлюз для байтов |

- **Выбор и почему.** Создание видео возвращает `uploadId` и подписанные URL частей (по 16–64 МБ). Браузер читает файл кусками (`Blob.slice`), отправляет 3–4 части параллельно, считает прогресс по подтверждённым частям; контрольные суммы частей. Обрыв — повтор части; перезапуск браузера — `GET /uploads/:id` возвращает загруженные части, файл выбирается заново (браузер не может открыть его без пользователя) и проверяется по размеру и хэшу первых МБ. Сессия загрузки живёт 7 дней.
- **Цена решения.** Клиентская логика и уборка брошенных загрузок.
- **Как измерить.** Доля завершённых загрузок, повторы частей, скорость загрузки.
- **Ответ за минуту.** «Прямая загрузка частями по подписанным URL, параллельно и с повтором частей; возобновление по списку готовых частей; серверы байтов не видят».

#### Конвейер обработки

- **Проблема.** Трёхчасовое видео на одном воркере транскодируется часами; воркеры падают; очередь доставляет сообщения повторно; шаги зависят друг от друга.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Один воркер на видео делает всё по порядку | просто | долго, сбой — всё заново |
| Цепочка сообщений «шаг закончился → следующий» | распределено | нет общей картины, дубли сообщений запускают шаги дважды |
| Оркестратор с графом шагов (DAG) и состоянием в БД; шаги идемпотентны по `step_key` | параллельно, наблюдаемо, безопасно к повторам | сервис оркестрации |

- **Выбор и почему.** Граф: `validate` → `split` (по ключевым кадрам на куски ~10 с… 1 мин) → `transcode(chunk × rendition)` параллельно → `package(rendition)` → `publish`; `thumbnails` параллельно. Оркестратор запускает шаги, у которых готовы зависимости, отмечает результат условным обновлением по `(video_id, step_key)`; повтор сообщения о готовом шаге — no-op. Воркер с истёкшей арендой — шаг перезапускается. Ускорение: сначала собрать и опубликовать 360p/720p (видео смотрибельно), остальные качества — следом.
- **Цена решения.** Нарезка и склейка кусков (выравнивание по ключевым кадрам).
- **Как измерить.** Время до «смотрибельно» и до всех качеств; повторы шагов; очередь заданий.
- **Ответ за минуту.** «Оркестратор с DAG и состоянием в БД, транскодирование кусками параллельно, идемпотентные шаги по step_key; сначала публикую низкие качества».

#### Видимость только после проверок

- **Проблема.** Проверка контента не пройдена, но из-за дубля сообщения «транскодирование готово» видео публикуется. Нельзя.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Публиковать по событию «последний шаг готов» | просто | дубли и гонки публикуют отклонённое |
| Явная машина состояний с условными переходами и версией; публикация проверяет все требования | инвариант соблюдается при любых повторах | дисциплина переходов |

- **Выбор и почему.** Состояния: `uploading → processing → ready`, из `processing` — `rejected` (проверка не пройдена, конечное) или `failed` (технический сбой, можно перезапустить). Публикация — условное обновление «если state = processing и validate = passed и минимальные качества готовы → ready». `rejected` никогда не переходит в `ready`. Раздача сегментов для неопубликованного видео закрыта: манифест генерируется только для `ready` и для владельца (подписанные URL), CDN не кэширует неопубликованное.
- **Цена решения.** Все переходы через один сервис с условными записями.
- **Как измерить.** Инвариант в аудите: число видео в `ready` без пройденной проверки — ноль; тесты с повторами сообщений.
- **Ответ за минуту.** «Машина состояний с условными переходами; ready только из processing и только при пройденной проверке; rejected — конечное; сегменты неопубликованного недоступны».

#### Хранение и раздача

- **Проблема.** Вирусное видео — миллионы просмотров в первый час; старое видео — один просмотр в месяц, но хранится годами во всех качествах.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Все качества в горячем хранилище навсегда | просто | дорого |
| Классы хранения по популярности + CDN + origin shield | дёшево и быстро | правила перемещения |
| Транскодирование редких качеств по запросу | экономия хранения | первая загрузка медленная |

- **Выбор и почему.** Сегменты неизменяемые с долгим кэшем; манифесты — коротко. CDN-края → origin shield (один уровень, собирающий промахи) → объектное хранилище. Популярное: предварительный прогрев CDN при всплеске, больше копий. Длинный хвост: исходник — в архивный класс, редкие качества (1440p, 4K) удаляются у непросматриваемых видео и восстанавливаются по запросу; кодек AV1 — только для популярных (дорого кодировать, дёшево раздавать).
- **Цена решения.** Правила жизненного цикла и редкие медленные старты.
- **Как измерить.** Попадания в CDN, нагрузка на origin, стоимость хранения ГБ/мес по классам.
- **Ответ за минуту.** «Неизменяемые сегменты в CDN с origin shield; популярное прогреваем, хвост переводим в дешёвые классы и удаляем редкие качества с восстановлением по запросу».

#### Уведомления, метаданные и поиск

- **Проблема.** Автор хочет узнать о готовности сразу, даже если закрыл вкладку; страница «мои видео» должна показывать новое видео сразу, а поиск может отставать.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Опрос статуса со страницы | просто | только пока страница открыта |
| Событие из оркестратора в сервис уведомлений: онлайн — SSE/WebSocket, офлайн — push/email | работает всегда | инфраструктура уведомлений |
| Поиск синхронно с записью | всегда согласовано | запись зависит от индекса |
| Поиск из потока изменений БД | доступность, независимость | отставание индекса |

- **Выбор и почему.** Переход в `ready`/`rejected` публикует событие (outbox) → сервис уведомлений (ex-07) доставляет в открытую студию по SSE, иначе push/email, с ключом дедупликации по `(videoId, state)`. «Мои видео» читают метаданные из БД (согласованно для автора), поиск обновляется из потока изменений за секунды — допустимо по требованию «доступность важнее согласованности».
- **Цена решения.** Расхождение поиска и БД на секунды — объясняем в интерфейсе («появится в поиске скоро»).
- **Как измерить.** Время от готовности до уведомления; отставание индекса.
- **Ответ за минуту.** «Событие ready через outbox в сервис уведомлений — SSE онлайн, push или email офлайн; автор видит видео из БД, поиск догоняет из потока изменений».

```mermaid
stateDiagram-v2
  [*] --> uploading
  uploading --> processing: upload complete
  processing --> ready: validate passed AND base renditions packaged (conditional update)
  processing --> rejected: validate failed (final)
  processing --> failed: technical error after retries
  failed --> processing: operator or auto retry
  ready --> ready: more renditions added
```

### Если интервьюер уходит в бэкенд

Карточка и есть бэкенд; фронтенд-часть:

1. **Загрузчик в браузере:** части, параллельность, прогресс, возобновление, предупреждение при закрытии вкладки, Web Worker для хэша.
2. **Студия автора:** статус обработки в реальном времени, предпросмотр, когда готово низкое качество.
3. **Страница просмотра:** SSR метаданных, ленивый плеер (w11-d1), предзагрузка манифеста.

### Эксплуатация

**Метрики и логирование**

- Доля завершённых загрузок, время загрузки; время до «смотрибельно» и до всех качеств.
- Очередь заданий, повторы шагов, сбои воркеров.
- Попадания в CDN, нагрузка на origin, стоимость хранения.
- Аудит инварианта видимости.

**Тестирование**

- Тесты конвейера с дублями и перестановкой сообщений, падением воркеров.
- Загрузки на эмулированной плохой сети с перезапуском браузера.
- Нагрузочный тест «вирусного» видео на CDN.

**Безопасность и приватность**

- Подписанные URL для загрузки и для приватных видео; короткий срок.
- Проверка типа по содержимому; изоляция воркеров (обработка недоверенных файлов).
- Удаление видео — из хранилища, CDN (инвалидация) и индекса.

### Где попросят написать код

**1. Части загрузки и что осталось после перезапуска**

```js
// Splits a file of `size` bytes into parts of `partSize` (the last one may be shorter). Part numbers start at 1.
export function planParts(size, partSize) {
  const parts = [];
  for (let start = 0, n = 1; start < size; start += partSize, n++) {
    parts.push({ n, start, end: Math.min(size, start + partSize) });   // end is exclusive
  }
  return parts;
}

// Parts still to send, and progress by confirmed bytes.
export function remainingParts(parts, doneNumbers) {
  const done = new Set(doneNumbers);
  const total = parts.reduce((s, p) => s + (p.end - p.start), 0);
  const sent = parts.filter((p) => done.has(p.n)).reduce((s, p) => s + (p.end - p.start), 0);
  return { todo: parts.filter((p) => !done.has(p.n)), progress: total ? sent / total : 1 };
}
```

**2. Шаги графа, готовые к запуску**

```js
// dag: { step: [dependencies] }; status: { step: 'done' | 'running' | 'failed' } (missing = pending).
// Returns pending steps whose dependencies are all done, in a stable order.
export function readySteps(dag, status) {
  return Object.keys(dag)
    .filter((step) => !status[step] && dag[step].every((d) => status[d] === 'done'))
    .sort();
}
```

**3. Переходы состояния видео, безопасные к повторам**

```js
// video: { state, version, checks: { validate?: 'passed' | 'failed' }, baseReady: boolean }.
// msg: { type: 'validated', ok } | { type: 'base_ready' } | { type: 'error' }. Returns the next video (never mutates).
export function onPipelineMessage(video, msg) {
  if (video.state !== 'processing') return video;                       // final or not started: ignore duplicates
  const next = { ...video, checks: { ...video.checks } };
  if (msg.type === 'validated') {
    if (next.checks.validate) return video;                             // duplicate result
    next.checks.validate = msg.ok ? 'passed' : 'failed';
  } else if (msg.type === 'base_ready') {
    if (next.baseReady) return video;
    next.baseReady = true;
  } else if (msg.type === 'error') {
    return { ...next, state: 'failed', version: video.version + 1 };
  }
  if (next.checks.validate === 'failed') return { ...next, state: 'rejected', version: video.version + 1 };
  if (next.checks.validate === 'passed' && next.baseReady) return { ...next, state: 'ready', version: video.version + 1 };
  return { ...next, version: video.version + 1 };
}
```

### Follow-up вопросы

1. **Трёхчасовое видео долго становится смотрибельным.**
   Ориентир: нарезка на куски и параллельное транскодирование; сначала низкие качества; медленный воркер — повтор куска на другом (спекулятивное выполнение).
2. **Как гарантировать, что отклонённое видео не станет видимым?**
   Ориентир: условные переходы, `rejected` конечное, публикация проверяет все условия, сегменты закрыты до `ready`.
3. **Чем отличается раздача вирусного и редкого видео?**
   Ориентир: прогрев CDN и shield против дешёвых классов хранения и восстановления качеств по запросу.
4. **Как сделать трансляции с задержкой в несколько секунд?**
   Ориентир: приём RTMP/WebRTC, транскодирование на лету, LL-HLS/DASH с частями сегментов, без DAG-пакетной обработки.
5. **Пользователь закрыл браузер на 60 % загрузки.**
   Ориентир: сессия загрузки, список готовых частей, повторный выбор файла и проверка, что это тот же файл.
6. **Как защитить приватные видео?**
   Ориентир: подписанные URL с коротким сроком на манифест и сегменты, без публичного кэша; DRM для премиума.
7. **Поиск не находит видео сразу после публикации.**
   Ориентир: индекс из потока изменений, отставание по требованиям; автор видит видео из БД.
8. **Сколько стоит хранить всё это 5 лет?**
   Ориентир: объём × классы хранения; удаление редких качеств; архив исходников.

### Частые ошибки

- Загрузка через серверы приложений.
- Один воркер на всё видео.
- Шаги, не устойчивые к повторным сообщениям.
- Публикация по событию «последний шаг» без проверки условий.
- CDN без origin shield и неизменяемых имён сегментов.
- Синхронная запись в поиск.
- Нет оценок хранения и трафика.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Загрузка | POST файла | части по подписанным URL, возобновление | плюс проверка целостности и уборка |
| Конвейер | очередь задач | DAG с состоянием, параллельные куски, идемпотентные шаги | плюс спекулятивное выполнение и приоритеты |
| Видимость | флаг | машина состояний с условными переходами | плюс аудит инварианта |
| Раздача | CDN | неизменяемые сегменты, shield, классы хранения | плюс стоимость и кодеки по популярности |

### Чек-лист самопроверки

- [ ] Оценки загрузок, хранения и трафика.
- [ ] Прямая возобновляемая загрузка.
- [ ] DAG, параллельные куски, идемпотентность.
- [ ] Инвариант видимости.
- [ ] CDN, shield, классы хранения.
- [ ] Уведомления онлайн и офлайн.
- [ ] Метаданные против поиска.
- [ ] Ответ про трансляции.

### Источники

- [PracHub · Design a video streaming and sharing platform like YouTube or Vimeo](https://prachub.com/interview-questions/design-a-video-streaming-and-sharing-platform-like-youtube-or-vimeo) — постановка пересказана своими словами.
- [Apple · HTTP Live Streaming](https://developer.apple.com/streaming/)
- [tus · Resumable upload protocol](https://tus.io/protocols/resumable-upload)
