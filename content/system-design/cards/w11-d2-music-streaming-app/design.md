---
id: w11-d2
slug: music-streaming-app
title: Music Streaming App
week: W11
tier: mandatory
level: L1
timer: 45
evidence: D
evidence_note: тема GreatFrontEnd (Spotify); прямых отчётов Google нет, у Google есть музыкальные и видеопродукты
theory: [sd-radio, sd-video, sd-state, sd-offline, sd-a11y-i18n, sd-perf]
related:
  algorithms: [W3 очередь, W1 хэш-таблица]
sources:
  - title: GreatFrontEnd · Music Streaming (e.g. Spotify) (разбор по подписке)
    url: https://www.greatfrontend.com/questions/system-design/music-streaming-spotify
    used: сверка скоупа; постановка и решение свои
---

# Music Streaming App

## Задача

### Prompt

> Design the web app of a music streaming service. Users search the catalog, browse albums, artists and playlists, build a queue, and listen while they keep navigating the app — playback must never stop when the page changes. They shuffle and repeat, skip, seek, see lock-screen and keyboard media controls, and pick up where they left off on another device. Paid users can download playlists to listen offline. Explain the app architecture, how playback and the queue work, how transitions between tracks stay seamless, and how offline listening works.

### Requirements given

- Catalog browsing and search; playlists and library.
- Uninterrupted playback across navigation; queue with "play next", shuffle and repeat.
- Smooth track transitions; fast start; seeking.
- OS media controls (lock screen, hardware keys); resume on another device.
- Offline downloads for premium users.

### Out of scope

- Recommendation algorithms.
- Royalty and licensing logic on the server.

### Как это может звучать в Google

Формулировки наши (доверие D).

- *Design a web music player like YouTube Music.*
- *The user clicks a link while a song plays. What keeps the music going?*

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | офлайн, устройства, несколько вкладок, переходы между треками; темы: оболочка, очередь, бесшовность, офлайн | требования |
| 5–12 | Архитектура | SPA-оболочка с постоянным плеером, аудио-движок, стор очереди, синхронизация с сервером, Service Worker | схема |
| 12–17 | Модель данных | трек, контекст, очередь, состояние воспроизведения | типы |
| 17–24 | Интерфейсы | каталог, поток трека, состояние воспроизведения для других устройств | API |
| 24–42 | Глубина | постоянный плеер и вкладки, очередь и shuffle, бесшовные переходы, системные контролы, офлайн | очередь и переход |
| 42–45 | Итог | метрики и follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Веб или ещё десктоп? | платформа | веб (PWA), десктоп — та же основа |
| Офлайн — что значит? | хранилище и лицензии | скачанные плейлисты премиум-пользователей, лицензия продлевается раз в 30 дней |
| Переходы без пауз и кроссфейд? | аудио-движок | без пауз — да, кроссфейд — настройка |
| Несколько вкладок? | конфликт воспроизведения | играет одна, остальные — пульт |
| Продолжение на другом устройстве? | синхронизация | да: трек, позиция, очередь |
| Качество звука? | битрейт | 96–320 кбит/с по настройке и сети |

### Требования и оценки

**Функциональные**

1. Поиск, страницы альбомов, исполнителей, плейлистов; библиотека.
2. Плеер: play/pause, следующий/предыдущий, перемотка, громкость, shuffle, repeat (off/all/one), «играть следующим».
3. Системные медиаконтролы и обложка на экране блокировки.
4. Продолжение на другом устройстве; офлайн для скачанного.

**Нефункциональные**

1. Воспроизведение не прерывается при навигации и обновлении данных.
2. Старт трека ≤ 300 мс после клика при хорошей сети; переход к следующему — без тишины.
3. Работа в фоновой вкладке и на заблокированном телефоне.
4. Доступность контролов; клавиатура.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Трек | 3,5 мин × 160 кбит/с ≈ 4 МБ | предзагрузка первых ~10 с следующего трека ≈ 200 КБ |
| Скачанный плейлист | 100 треков × 4 МБ = 400 МБ | квоты браузера, `persist()`, понятный индикатор места |
| Очередь | до тысяч треков (большой плейлист) | очередь хранит id, метаданные — лениво |
| Состояние для других устройств | раз в 10–30 с и на события | лёгкий трафик |

**Вне скоупа:** рекомендации, лицензирование на сервере.

### Архитектура

```mermaid
flowchart LR
  subgraph Shell[App shell: never unmounted]
    PLAYER[Player bar + audio engine]
    QUEUE[Queue store: context, user queue, shuffle order, history]
  end
  ROUTES[Routes: search, album, artist, playlist, library] -->|play context| QUEUE
  QUEUE --> PLAYER
  PLAYER -->|preload next| NET[Stream URLs + CDN]
  PLAYER --> MS[Media Session API: metadata, handlers]
  PLAYER --> TABS[BroadcastChannel: one tab plays, others are remotes]
  PLAYER -->|playback state| SYNC[Connect API: device state, resume]
  SW[Service Worker: shell cache, offline tracks from storage] --> PLAYER
  STORE[(Cache Storage / IndexedDB: encrypted offline tracks, licenses)] --> SW
```

| Часть | Ответственность |
|---|---|
| App shell | плеер и очередь живут вне дерева маршрутов — навигация их не размонтирует |
| Audio engine | два аудио-элемента (или Web Audio) для бесшовного перехода, предзагрузка, кроссфейд |
| Queue store | контекст (альбом, плейлист), пользовательская очередь, порядок shuffle, история для «назад» |
| Media Session | метаданные и обработчики системных контролов |
| BroadcastChannel | играет одна вкладка; остальные отправляют команды |
| Service Worker + хранилище | оболочка офлайн, отдача скачанных треков |

### Модель данных

```ts
type Track = { id: string; title: string; artists: { id: string; name: string }[]; albumId: string; durationMs: number; artwork: Media };

type PlayContext = { type: 'album' | 'playlist' | 'artist' | 'search'; id: string; trackIds: string[] };

type QueueState = {
  context: PlayContext | null;
  order: number[];             // indexes into context.trackIds: natural or shuffled
  position: number;            // index into order
  userQueue: string[];         // "play next" items, played before the context continues
  history: string[];           // for "previous"
  shuffle: boolean;
  repeat: 'off' | 'all' | 'one';
};

type PlaybackState = { trackId: string | null; positionMs: number; playing: boolean; deviceId: string; updatedAt: number };
```

### Интерфейсы

```
GET  /v1/search?q&types=track,album,artist,playlist&limit
GET  /v1/albums/:id, /v1/playlists/:id/tracks?cursor
GET  /v1/tracks/:id/stream?quality=high      → { url (signed, short TTL), codec, bitrateKbps } (or HLS manifest)
PUT  /v1/me/player/state   { trackId, positionMs, playing, queueSnapshot, deviceId }   (throttled)
GET  /v1/me/player/state   → last state for "continue on this device"
POST /v1/me/offline/licenses { trackIds } → { licenses, expiresAt }
```

### Глубина

#### Постоянный плеер и несколько вкладок

- **Проблема.** Переход между страницами не должен останавливать музыку; в двух вкладках не должны играть два трека.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Многостраничный сайт | просто | каждая навигация останавливает звук |
| SPA, плеер — компонент страницы | — | размонтируется при смене маршрута |
| SPA с плеером в оболочке вне маршрутов | звук не прерывается | вся навигация — клиентская |
| Плеер во всплывающем окне | независим от вкладки | неудобно, блокируется браузерами |

- **Выбор и почему.** SPA: оболочка содержит плеер и стор очереди, маршруты меняют только область контента. Ссылки — клиентская навигация; полная перезагрузка (обновление страницы) восстанавливает трек и позицию из сохранённого состояния, но звук прервётся — это честное ограничение. Вкладки: при старте воспроизведения вкладка шлёт `BroadcastChannel`-сообщение «я играю», остальные ставят на паузу и становятся пультами.
- **Цена решения.** Вся навигация через роутер; осторожность с утечками памяти в долгоживущей вкладке.
- **Как измерить.** Прерывания воспроизведения на навигацию (ноль), память вкладки за часы работы.
- **Ответ за минуту.** «SPA, плеер и очередь в оболочке вне маршрутов; одна играющая вкладка через BroadcastChannel».

#### Очередь, shuffle и repeat

- **Проблема.** «Играть следующим» должен вставать перед продолжением альбома; shuffle должен начинаться с текущего трека и не повторять треки до конца круга; «назад» — возвращать к реально игравшему.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Один массив треков, перемешивание массива | просто | теряется исходный порядок, «играть следующим» смешивается с контекстом |
| Контекст + порядок индексов + пользовательская очередь + история | все сценарии явны | больше состояния |

- **Выбор и почему.** Контекст хранит треки как есть; `order` — естественный или перемешанный (Фишер — Йейтс, текущий трек первым); выключение shuffle — вернуться к естественному порядку с позиции текущего трека. Пользовательская очередь проигрывается перед следующим треком контекста. Repeat one — тот же трек; repeat all — в начало порядка (с новым перемешиванием); off — стоп в конце. «Назад» в первые 3 секунды — к предыдущему из истории, позже — в начало текущего.
- **Цена решения.** Тесты переходов между режимами.
- **Как измерить.** Модульные тесты; жалобы «shuffle повторяет треки».
- **Ответ за минуту.** «Контекст + порядок индексов (shuffle Фишером — Йейтсом с текущим первым) + пользовательская очередь впереди + история для назад; repeat по режимам».

#### Бесшовные переходы и быстрый старт

- **Проблема.** Между треками живого альбома не должно быть тишины; клик по треку — звук почти сразу; кроссфейд — по настройке.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Один `<audio>`, менять `src` | просто | пауза на загрузку и декодирование |
| Два `<audio>`: следующий заранее загружен, переключение по `ended` | почти без пауз | небольшая щель из-за событий |
| Web Audio: декодированные буферы и запланированный старт по часам аудио-контекста | точная склейка, кроссфейд | память на буферы, сложнее |
| MSE с последовательной подачей сегментов разных треков | без щелей, потоково | сложнее, кодеки |

- **Выбор и почему.** Два аудио-элемента, подключённых к Web Audio через `MediaElementAudioSourceNode` и `GainNode`: следующий трек начинает загружаться за 15–20 с до конца текущего (первые сегменты), старт планируется заранее; кроссфейд — две кривые громкости равной мощности. Для идеально бесшовных альбомов — MSE-путь. Быстрый старт: предзагрузка при наведении на трек (подписанный URL и первые килобайты), низкое качество на старте при плохой сети.
- **Цена решения.** Логика двух дорожек; на мобильных — ограничения автозапуска и фоновой работы.
- **Как измерить.** Время от клика до звука, щели между треками (запись на тестовом альбоме), остановки на буферизацию.
- **Ответ за минуту.** «Два аудио-элемента через Web Audio: следующий трек предзагружен, старт запланирован, кроссфейд равной мощности; для живых альбомов — MSE».

#### Системные медиаконтролы и фон

- **Проблема.** Пользователь управляет музыкой с экрана блокировки, клавиш клавиатуры и наушников; во фоновой вкладке таймеры замедлены.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Только кнопки в интерфейсе | просто | нет управления с экрана блокировки и клавиш |
| Media Session API: метаданные, обложка, обработчики действий, позиция | системная интеграция | разная поддержка платформ |

- **Выбор и почему.** `navigator.mediaSession.metadata` с названием, исполнителем, обложками нескольких размеров; обработчики `play`, `pause`, `previoustrack`, `nexttrack`, `seekto`; `setPositionState` для ползунка на экране блокировки. Логика следующего трека — по событиям аудио (`ended`, `timeupdate`), а не по `setTimeout` (во фоне замедляется). Отчёт о прослушивании — по событиям и `sendBeacon`.
- **Цена решения.** Различия платформ.
- **Как измерить.** Использование системных контролов; ошибки «трек не переключился в фоне».
- **Ответ за минуту.** «Media Session: метаданные, обложки, обработчики и позиция; переключение по событиям аудио, а не по таймерам».

#### Офлайн-прослушивание

- **Проблема.** 400 МБ плейлиста на устройстве, лицензии ограничивают офлайн-доступ, браузер может вытеснить данные.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Кэш браузера | ноль кода | вытесняется, без контроля |
| Скачанные файлы в Cache Storage/IndexedDB, отдача через Service Worker, лицензия с истечением | контроль и офлайн | квоты, шифрование, продление лицензий |

- **Выбор и почему.** Скачивание — фоновая очередь с возобновлением; файлы хранятся зашифрованными (ключ привязан к лицензии и устройству); Service Worker отдаёт трек из хранилища по тому же URL, который использует плеер. Лицензия продлевается при выходе в сеть; истекла — трек недоступен до продления. `navigator.storage.persist()` и `estimate()` — показываем место, даём удалить. Обычное воспроизведение кэширует несколько последних треков для быстрых повторов.
- **Цена решения.** Шифрование — защита от простого копирования, не настоящий DRM (для него — EME).
- **Как измерить.** Успешные скачивания, отказы из-за квоты, офлайн-прослушивания.
- **Ответ за минуту.** «Фоновые скачивания в хранилище, отдача через Service Worker, лицензии с продлением, persist и понятная квота».

```mermaid
sequenceDiagram
  participant Q as Queue store
  participant A as Audio A (current)
  participant B as Audio B (next)
  participant M as Media Session
  Q->>A: play track 7 (from album context)
  Note over A: 20 s before the end
  Q->>Q: next = userQueue[0] ?? order[position + 1]
  Q->>B: set src, preload first segments
  A-->>Q: near end (scheduled)
  Q->>B: start at planned time, crossfade gains
  B-->>M: metadata + position for the lock screen
  Q->>Q: history.push(track 7), position++
  A->>A: becomes the spare element
```

### Если интервьюер уходит в бэкенд

1. **Стриминг:** подписанные URL с коротким сроком, сегменты в CDN, несколько битрейтов.
2. **Отчёты о прослушиваниях:** пачки событий для статистики и роялти (ex-14).
3. **Состояние воспроизведения:** последнее состояние на пользователя, push другим устройствам («продолжить здесь»).
4. **Лицензии офлайна:** сервис выдачи с лимитами устройств.

### Эксплуатация

**Метрики и логирование**

- Время до звука, остановки на буферизацию, щели между треками, ошибки воспроизведения.
- Прерывания при навигации (ноль), использование системных контролов.
- Скачивания, отказы по квоте, офлайн-прослушивания.

**Тестирование**

- Модульные тесты очереди: shuffle, repeat, «играть следующим», «назад».
- Ручные тесты на мобильных: экран блокировки, фон, наушники.
- Долгие сессии: утечки памяти за часы воспроизведения.

**Безопасность и приватность**

- Подписанные URL потоков; офлайн-файлы зашифрованы.
- История прослушиваний — данные пользователя: приватность и удаление.

### Где попросят написать код

**1. Перемешивание с текущим треком первым**

```js
// Fisher-Yates over indexes 0..n-1, then move the current index to the front. rand is injectable for tests.
export function shuffledOrder(n, currentIndex, rand = Math.random) {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (currentIndex != null && currentIndex >= 0 && currentIndex < n) {
    const k = order.indexOf(currentIndex);
    [order[0], order[k]] = [order[k], order[0]];
  }
  return order;
}
```

**2. Следующий трек с учётом пользовательской очереди и repeat**

```js
// state: QueueState-like { context: { trackIds }, order, position, userQueue, repeat }.
// Returns { trackId, state } for the next track, or { trackId: null, state } when playback should stop.
export function nextTrack(state, { reshuffle } = {}) {
  if (state.repeat === 'one' && state.current) return { trackId: state.current, state };
  if (state.userQueue.length) {
    const [trackId, ...rest] = state.userQueue;
    return { trackId, state: { ...state, userQueue: rest, current: trackId } };
  }
  const ids = state.context?.trackIds ?? [];
  let { order, position } = state;
  if (position + 1 < order.length) {
    position += 1;
  } else if (state.repeat === 'all' && order.length) {
    order = reshuffle ? reshuffle(order.length) : order;
    position = 0;
  } else {
    return { trackId: null, state: { ...state, current: null } };
  }
  const trackId = ids[order[position]];
  return { trackId, state: { ...state, order, position, current: trackId } };
}
```

**3. Кроссфейд равной мощности**

```js
// Gains for the outgoing and incoming tracks at time t during a crossfade [start, start + duration].
// Equal-power curves keep perceived loudness steady: out^2 + in^2 = 1.
export function crossfadeGains(t, start, duration) {
  if (duration <= 0 || t >= start + duration) return { out: 0, in: 1 };
  if (t <= start) return { out: 1, in: 0 };
  const x = (t - start) / duration;
  return { out: Math.cos((x * Math.PI) / 2), in: Math.sin((x * Math.PI) / 2) };
}
```

### Follow-up вопросы

1. **Пользователь обновил страницу посреди трека.**
   Ориентир: звук прервётся; восстановить трек, позицию и очередь из сохранённого состояния, продолжить по клику (политика автозапуска).
2. **Музыка играет в двух вкладках.**
   Ориентир: BroadcastChannel «я играю», остальные — пауза и режим пульта.
3. **Shuffle включили посреди альбома, потом выключили.**
   Ориентир: перемешать с текущим первым; выключение — естественный порядок с позиции текущего трека.
4. **На телефоне музыка останавливается при блокировке экрана.**
   Ориентир: Media Session, отсутствие таймеров для логики переходов, ограничения платформы.
5. **Как показать синхронизированный текст песни?**
   Ориентир: строки с временными метками, индекс как у субтитров (w11-d1), подсветка по `currentTime`.
6. **Как продолжить на другом устройстве?**
   Ориентир: состояние воспроизведения на сервере, push на устройства, команда «передать сюда».
7. **Плейлист на 10 тыс. треков тормозит.**
   Ориентир: виртуализация списка, очередь хранит id, метаданные порциями.
8. **Как сделать плеер доступным?**
   Ориентир: кнопки с метками и состояниями, ползунок с valuetext, клавиши, объявление смены трека.

### Частые ошибки

- Плеер внутри страницы маршрута.
- Один `<audio>` и смена `src` — паузы между треками.
- Shuffle перемешивает исходный список и теряет порядок.
- «Играть следующим» в конец очереди.
- Логика переходов на `setTimeout` во фоне.
- Скачанные треки в обычном кэше без контроля места и лицензий.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Оболочка | плеер на странице | SPA с плеером в оболочке, одна играющая вкладка | плюс восстановление после перезагрузки и пульт других устройств |
| Очередь | массив | контекст, порядок, пользовательская очередь, история, режимы | плюс совместные очереди |
| Переходы | смена src | два элемента/Web Audio, предзагрузка, кроссфейд | плюс MSE для бесшовных альбомов |
| Офлайн | кэш | хранилище, Service Worker, лицензии, квота | плюс DRM и лимиты устройств |

### Чек-лист самопроверки

- [ ] Плеер в оболочке вне маршрутов.
- [ ] Одна играющая вкладка.
- [ ] Модель очереди со shuffle, repeat, «играть следующим», историей.
- [ ] Предзагрузка и бесшовный переход.
- [ ] Media Session и фон.
- [ ] Офлайн с лицензиями и квотой.
- [ ] Продолжение на другом устройстве.
- [ ] Метрики.

### Источники

- [GreatFrontEnd · Music Streaming](https://www.greatfrontend.com/questions/system-design/music-streaming-spotify) — разбор для чтения по своей подписке; текст карточки свой.
- [MDN · Media Session API](https://developer.mozilla.org/en-US/docs/Web/API/Media_Session_API)
- [MDN · Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
- [MDN · BroadcastChannel](https://developer.mozilla.org/en-US/docs/Web/API/BroadcastChannel)
