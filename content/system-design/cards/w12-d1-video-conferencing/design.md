---
id: w12-d1
slug: video-conferencing
title: Video Conferencing in the Browser
week: W12
tier: mandatory
level: L1
timer: 45
evidence: D
evidence_note: тема GreatFrontEnd (Zoom); у Google есть продукт видеовстреч, но прямых отчётов о такой задаче в источниках нет
theory: [sd-radio, sd-video, sd-realtime, sd-perf, sd-a11y-i18n, sd-security]
related:
  algorithms: [W7 куча, W1 хэш-таблица]
sources:
  - title: GreatFrontEnd · Video Conferencing (e.g. Zoom) (разбор по подписке)
    url: https://www.greatfrontend.com/questions/system-design/video-conferencing-zoom
    used: сверка скоупа; постановка и решение свои
---

# Video Conferencing in the Browser

## Задача

### Prompt

> Design the web client of a video meeting product. Users join a meeting from a link, preview their camera and microphone, and talk with up to 50 participants. They see a grid of participants or focus on the active speaker, share their screen, chat, raise a hand, and mute themselves; hosts can mute others and remove people. Calls must survive network changes and adapt to poor connections. Explain the media architecture, how the call is set up, how the client chooses which video to receive and in what quality, how the grid is rendered, and how you handle devices, permissions and failures.

### Requirements given

- Join by link; device preview; mute/unmute camera and microphone; switch devices.
- Up to 50 participants; grid and speaker views; screen sharing; chat and reactions.
- Host controls: mute others, remove, lock meeting.
- Adaptation to bandwidth and CPU; reconnection on network changes.
- Accessibility: keyboard, screen readers, live captions as a follow-up.

### Out of scope

- Recording and transcription pipelines.
- Telephone dial-in.

### Как это может звучать в Google

Формулировки наши (доверие D).

- *Design the web client of a video meeting app like Google Meet.*
- *Forty people are in the call and the laptop fan is screaming. What does your client change?*

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | число участников, устройства, качество, безопасность; темы: топология, установка, адаптация, сетка, устройства | требования и числа |
| 5–12 | Архитектура | клиент ↔ сигнальный сервер (WebSocket) и SFU (WebRTC); TURN; состояние встречи | схема |
| 12–17 | Модель данных | участник, публикуемые дорожки, подписки, состояние встречи | типы |
| 17–24 | Интерфейсы | сигнальный протокол, команды хоста | сообщения |
| 24–42 | Глубина | топология, установка соединения, выбор слоёв, сетка и рендер, устройства и сбои | распределение слоёв |
| 42–45 | Итог | метрики и follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Сколько участников? | топология | до 50, вебинары — follow-up |
| Устройства? | CPU и батарея | ноутбуки и телефоны в браузере |
| Какое качество важнее? | приоритеты | звук важнее видео, говорящий важнее остальных |
| Шифрование? | архитектура SFU | шифрование транспорта; сквозное — follow-up |
| Нужна ли запись? | скоуп | нет |
| Сколько видео одновременно на экране? | подписки | до 16 плиток на страницу сетки |

### Требования и оценки

**Функциональные**

1. Подготовка: проверка камеры и микрофона, выбор устройств, вход.
2. Сетка и режим говорящего; закрепление; демонстрация экрана.
3. Чат, реакции, поднятая рука; команды хоста.
4. Индикатор качества сети; переподключение.

**Нефункциональные**

1. Задержка звука «рот → ухо» ≤ 300 мс; звук не прерывается при деградации видео.
2. CPU ноутбука ≤ ~50 % при 16 видео; не перегреваем телефон.
3. Переподключение при смене сети за секунды без повторного входа.
4. Доступность управления и объявления событий (кто вошёл, кто говорит).

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Видео | 720p ≈ 1,5 Мбит/с, 360p ≈ 500 кбит/с, 180p ≈ 150 кбит/с | 49 × 720p = 73 Мбит/с — нереально; слои под размер плиток |
| Mesh | каждый отправляет n − 1 копий | при 50 — 49 × 1,5 Мбит/с отдачи; mesh только до ~4 человек |
| Сетка | 16 плиток по ~320 × 180 | подписка на 180p/360p, а не на 720p |
| Декодирование | 16 потоков — заметный CPU | лимит одновременно декодируемых видео |
| Звук | ~40 кбит/с × 3 громких говорящих | сервер пересылает только активных говорящих |

**Вне скоупа:** запись, телефонный вход.

### Архитектура

```mermaid
flowchart LR
  subgraph Client[Browser client]
    UI[UI: pre-join, grid, speaker view, chat, controls] --> STATE[Meeting state store]
    MEDIA[Media manager: getUserMedia, devices, processing] --> PC[RTCPeerConnection to SFU]
    SUB[Subscription manager: visible tiles, layer choice] --> SIG
    STATE --> SUB
  end
  SIG[Signaling WebSocket] <--> SS[Signaling + meeting service: roster, permissions, host actions]
  PC <-->|SRTP over UDP, TCP or TURN| SFU[SFU media server: forwards selected layers]
  SS --> SFU
  PC -.->|blocked UDP| TURN[TURN relay]
```

| Часть | Ответственность |
|---|---|
| Signaling + meeting service | вход, список участников, права, команды хоста, обмен SDP и ICE-кандидатами |
| SFU | принимает от каждого несколько слоёв видео (simulcast) и пересылает каждому подписчику нужный слой |
| Media manager | камеры и микрофоны, переключение устройств, шумоподавление, размытие фона |
| Subscription manager | на какие видео подписаться и в каком качестве, по видимым плиткам и пропускной способности |
| Meeting state store | участники, их дорожки и состояния (mute, рука), чат |

### Модель данных

```ts
type Participant = {
  id: string; name: string; role: 'host' | 'guest';
  audio: { published: boolean; muted: boolean; mutedBy?: 'self' | 'host' };
  video: { published: boolean; layers: { rid: 'q' | 'h' | 'f'; height: number; kbps: number }[] };
  screen?: { published: boolean };
  handRaised: boolean; joinedAt: number;
};

type Subscription = { participantId: string; kind: 'video' | 'screen'; layer: number | -1 };   // -1 = paused
type MeetingState = { id: string; locked: boolean; participants: Map<string, Participant>; activeSpeakerId?: string; pinnedId?: string };
```

- Живые объекты (`MediaStream`, `RTCPeerConnection`) хранятся вне сериализуемого стора — в сторе только их идентификаторы и состояния.

### Интерфейсы

```
WS client -> server  join { meetingId, token, name }                 → roster, iceServers, sfuUrl
                     offer { sdp } / answer { sdp } / ice { candidate }
                     subscribe { items: [{ participantId, kind, layer }] }
                     mute { kind, muted } / hand { raised } / chat { text, clientId }
WS server -> client  participant_joined | participant_left | track_published | mute_changed { by }
                     active_speaker { id } / host_action { type: 'mute' | 'remove' | 'lock' }
HTTP                 GET /meetings/:id (title, settings), POST /meetings/:id/join-token
```

### Глубина

#### Топология: mesh, SFU или MCU

- **Проблема.** 50 участников: каждому нужно видеть до 16 видео и слышать говорящих, при этом отдача у домашнего интернета ограничена.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Mesh (каждый с каждым) | нет медиасерверов, минимальная задержка | n − 1 исходящих копий: только до ~4 участников |
| SFU (пересылающий сервер) | одна отправка от клиента, сервер выбирает слой для каждого подписчика | сервер пересылает много потоков |
| MCU (сервер микширует в одну картинку) | клиент получает один поток | дорого по CPU сервера, задержка, нет гибкости раскладки |

- **Выбор и почему.** SFU с simulcast: клиент кодирует 3 слоя (например, 180p/360p/720p) и отправляет их один раз; SFU каждому подписчику пересылает слой под размер его плитки и его сеть. Звук — Opus, SFU пересылает только 2–3 самых громких говорящих. Звонок 1:1 можно вести напрямую (P2P) и переключать на SFU при третьем участнике.
- **Цена решения.** Кодирование трёх слоёв — CPU отправителя; инфраструктура SFU.
- **Как измерить.** Исходящий трафик и CPU кодирования, задержка звука.
- **Ответ за минуту.** «SFU с simulcast: отправляю три слоя один раз, сервер каждому пересылает подходящий; звук — только активные говорящие; mesh только для 1:1».

#### Установка соединения и переподключение

- **Проблема.** Корпоративные сети блокируют UDP, NAT мешает прямому соединению, пользователь переходит с Wi‑Fi на мобильную сеть посреди звонка.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Только прямое UDP | минимальная задержка | не работает за строгими NAT и файрволами |
| ICE: UDP, затем TCP, затем TURN по TLS (443) | проходит почти везде | TURN — трафик через сервер и задержка |
| Переподключение = новый вход | просто | обрыв для всех, мерцание |
| ICE restart в той же сессии | без повторного входа | логика восстановления |

- **Выбор и почему.** При входе сигнальный сервер выдаёт адрес SFU и ICE-серверы (STUN, TURN с короткими учётными данными). Обмен SDP offer/answer по WebSocket, ICE-кандидаты по мере сбора. Смена сети: `connectionstatechange` → `disconnected` даёт 2–3 с на самовосстановление, потом ICE restart; сигнальный WebSocket переподключается с паузой и джиттером и восстанавливает подписки. Пользователю — баннер «Переподключение…», звук возвращается первым.
- **Цена решения.** TURN-инфраструктура; сложная логика состояний соединения.
- **Как измерить.** Доля соединений через TURN, время установки, время восстановления после смены сети.
- **Ответ за минуту.** «Сигналинг по WebSocket, ICE с UDP → TCP → TURN на 443; при смене сети — ICE restart без повторного входа, звук восстанавливается первым».

#### Какие видео получать и в каком качестве

- **Проблема.** 49 видео при 3 Мбит/с входящей сети и слабом ноутбуке; говорящий должен быть чётким.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Подписка на всех в лучшем качестве | просто | сеть и CPU не выдерживают |
| Подписка только на видимые плитки; слой — по размеру плитки × DPR | экономно | надо пересчитывать при смене раскладки |
| Плюс бюджет по пропускной способности и приоритеты (закреплённый, говорящий, остальные) | предсказуемо при плохой сети | логика распределения |

- **Выбор и почему.** Подписка только на плитки текущей страницы сетки; невидимые — без видео (аватар). Для каждой плитки — наименьший слой, покрывающий её высоту × DPR. Бюджет — оценка входящей пропускной способности от WebRTC (`availableIncomingBitrate`) с запасом; сначала всем базовый слой, затем повышения по приоритету: закреплённый, говорящий, демонстрация экрана, остальные. Не хватает даже на базовый — видео ставится на паузу, звук сохраняется. Повышение — с гистерезисом, чтобы не мигать.
- **Цена решения.** Частые пересчёты подписок при прокрутке и смене говорящего — дебаунс.
- **Как измерить.** Входящий битрейт против бюджета, заморозки видео, переключения слоёв в минуту.
- **Ответ за минуту.** «Только видимые плитки, слой по размеру плитки, бюджет по пропускной способности: сначала всем базовый, потом повышения по приоритету; звук не трогаем».

#### Сетка и рендер

- **Проблема.** Раскладка должна максимально использовать экран при любом числе участников, говорящий подсвечиваться без прыжков, а 16 видео — не съедать CPU.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Фиксированная сетка 4 × 4 | просто | пустое место при 3 участниках, мелко на телефоне |
| Расчёт колонок под число участников и пропорции экрана | плитки максимального размера | пересчёт при ресайзе |
| Перестановка говорящего в начало сетки | видно говорящего | плитки прыгают — раздражает |

- **Выбор и почему.** Раскладка подбирает число колонок, при котором плитка 16:9 максимальна; страницы по 16; говорящий подсвечивается рамкой, а не перемещается (перемещение — только если он вне текущей страницы, на первую позицию со стабилизацией 2–3 с). `<video>` элементы переиспользуются при смене подписок; невидимые на экране плитки (`IntersectionObserver`) отписываются. Режим «экономия»: при перегреве (`compute pressure`, падение FPS) уменьшаем число видео и слои.
- **Цена решения.** Логика страниц и стабилизации говорящего.
- **Как измерить.** CPU, пропущенные кадры при рендере, использование режимов.
- **Ответ за минуту.** «Колонки под максимальную плитку, страницы по 16, говорящий — рамкой без прыжков, невидимые плитки отписаны, при перегреве — меньше видео».

#### Устройства, разрешения и состояние mute

- **Проблема.** Нет разрешения на камеру, наушники подключили посреди звонка, хост выключил микрофон, а пользователь думает, что говорит.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Спрашивать разрешения при загрузке страницы | просто | пугает, часто отказ |
| Экран подготовки с объяснением и предпросмотром, запрос по действию | понятнее, выше доля разрешений | лишний шаг |
| Mute только локально | просто | рассинхрон с тем, что видят другие |

- **Выбор и почему.** Экран подготовки: объяснение → `getUserMedia` по нажатию → предпросмотр, индикатор уровня микрофона, выбор устройств; отказ — понятная инструкция и вход без камеры. `devicechange` → обновить список, предложить переключиться; переключение — `replaceTrack` без пересогласования. Mute — состояние на сервере и локально: выключение своего микрофона останавливает отправку (`track.enabled = false`), хост может выключить чужой, но включить — только сам пользователь. Индикатор «вы выключены» и подсказка «Вы говорите, но микрофон выключен».
- **Цена решения.** Обработка разных отказов (`NotAllowedError`, `NotFoundError`, занятое устройство).
- **Как измерить.** Доля входов с камерой и микрофоном, ошибки устройств, жалобы «меня не слышно».
- **Ответ за минуту.** «Экран подготовки с запросом по действию, replaceTrack при смене устройства, mute согласован с сервером: хост может выключить, включает только сам пользователь».

```mermaid
sequenceDiagram
  participant C as Client
  participant S as Signaling
  participant F as SFU
  C->>C: pre-join: getUserMedia, preview, device choice
  C->>S: join { meetingId, token }
  S-->>C: roster, iceServers, sfuUrl
  C->>F: offer with 3 simulcast layers (via signaling)
  F-->>C: answer, ICE connected (UDP or TURN on 443)
  C->>S: subscribe visible tiles: speaker 720p, others 180p
  Note over C: network switches Wi-Fi to LTE
  C->>F: ICE restart (audio comes back first)
  C->>S: resubscribe with the new bandwidth budget
```

### Если интервьюер уходит в бэкенд

1. **Сигнальный сервис:** состояние встречи на одном узле (по `meetingId`), события участникам, права хоста.
2. **SFU:** встреча на одном SFU или каскад SFU между регионами для больших встреч; выбор SFU ближе к участникам.
3. **TURN:** географически распределённые серверы, временные учётные данные.
4. **Масштаб вебинаров:** зрители получают поток через CDN (HLS) с задержкой секунды, а не через SFU.

### Эксплуатация

**Метрики и логирование**

- Из `getStats`: RTT, потери пакетов, джиттер, заморозки видео, входящий и исходящий битрейт, доля TURN.
- Время входа, время установки медиа, переподключения, падения звонков.
- CPU и FPS на клиенте; использование режима экономии.

**Тестирование**

- Сеть с потерями, задержкой и ограничением полосы (эмуляция).
- Смена сети и устройств посреди звонка; отказ в разрешениях.
- Нагрузочные звонки с ботами на 50 участников; браузеры и мобильные.

**Безопасность и приватность**

- Шифрование транспорта (DTLS-SRTP); сквозное — через insertable streams как follow-up.
- Токены входа, лобби и блокировка встречи; хост может удалить участника.
- Индикаторы камеры и микрофона, которые нельзя подделать в интерфейсе.

### Где попросят написать код

**1. Сетка: число колонок для самых больших плиток**

```js
// n tiles with a fixed aspect ratio in a width x height area. Returns the layout with the largest tile.
export function bestGrid(n, width, height, aspect = 16 / 9, gap = 0) {
  if (n <= 0) return { cols: 0, rows: 0, tileW: 0, tileH: 0 };
  let best = null;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const cellW = (width - gap * (cols - 1)) / cols;
    const cellH = (height - gap * (rows - 1)) / rows;
    if (cellW <= 0 || cellH <= 0) continue;
    const tileW = Math.min(cellW, cellH * aspect);
    if (!best || tileW > best.tileW) best = { cols, rows, tileW: Math.floor(tileW), tileH: Math.floor(tileW / aspect) };
  }
  return best;
}
```

**2. Распределение слоёв simulcast в пределах бюджета**

```js
// subs: [{ id, priority (lower = more important), targetHeight }]; layers ascending: [{ height, kbps }].
// Everyone gets the base layer in priority order while the budget lasts (-1 = video paused, audio stays);
// then upgrades in priority order, each to the smallest layer that covers its tile, or the best that still fits.
export function allocateLayers(subs, layers, budgetKbps) {
  const chosen = new Map();
  let left = budgetKbps;
  const ordered = [...subs].sort((a, b) => a.priority - b.priority);
  for (const s of ordered) {
    if (left >= layers[0].kbps) { chosen.set(s.id, 0); left -= layers[0].kbps; }
    else chosen.set(s.id, -1);
  }
  for (const s of ordered) {
    const cur = chosen.get(s.id);
    if (cur < 0) continue;
    let want = layers.findIndex((l) => l.height >= s.targetHeight);
    if (want === -1) want = layers.length - 1;
    for (let k = want; k > cur; k--) {
      const extra = layers[k].kbps - layers[cur].kbps;
      if (extra <= left) { chosen.set(s.id, k); left -= extra; break; }
    }
  }
  return { chosen, leftKbps: left };
}
```

### Follow-up вопросы

1. **Почему не mesh?**
   Ориентир: n − 1 исходящих копий; при 50 участниках отдача и CPU невозможны.
2. **Как сделать вебинар на 10 тыс. зрителей?**
   Ориентир: выступающие в SFU, зрители — поток через CDN (HLS/LL-HLS) или каскад SFU.
3. **Звонок разваливается в корпоративной сети.**
   Ориентир: UDP заблокирован — TURN по TLS на 443.
4. **Как работает размытие фона?**
   Ориентир: обработка кадров в воркере (insertable streams / `MediaStreamTrackProcessor`), сегментация моделью, WebGL; отключать при перегреве.
5. **Как сделать сквозное шифрование при SFU?**
   Ориентир: шифрование кадров на клиенте (insertable streams), SFU пересылает не расшифровывая; ключи через сигналинг с ротацией.
6. **Как определить активного говорящего?**
   Ориентир: уровни звука (`audioLevel` в RTP-расширении), сглаживание и задержка переключения 1–2 с.
7. **Как сделать звонок доступным?**
   Ориентир: кнопки с состояниями, горячие клавиши, объявления «X вошёл», «X поднял руку», живые субтитры.
8. **Демонстрация экрана с текстом мелким шрифтом.**
   Ориентир: `contentHint = 'detail'`, приоритет резкости над частотой кадров, высокий приоритет в бюджете.

### Частые ошибки

- Mesh для групповых звонков.
- Подписка на все видео в максимальном качестве.
- Видео важнее звука при деградации.
- Говорящий прыгает по сетке.
- Запрос разрешений при загрузке страницы.
- Переподключение через повторный вход.
- Живые объекты WebRTC в сериализуемом сторе.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Топология | «WebRTC» | SFU с simulcast, активные говорящие, mesh только 1:1 | плюс каскад SFU и вебинары через CDN |
| Соединение | «подключаемся» | сигналинг, ICE, TURN на 443, ICE restart | плюс выбор SFU по региону и миграция |
| Качество | одно разрешение | видимые плитки, слой по размеру, бюджет и приоритеты | плюс SVC, перегрев CPU, гистерезис |
| Устройства | getUserMedia | экран подготовки, replaceTrack, согласованный mute | плюс обработка кадров в воркере |

### Чек-лист самопроверки

- [ ] Топология с числами.
- [ ] Сигналинг, ICE, TURN, переподключение.
- [ ] Подписки только на видимое и выбор слоёв.
- [ ] Бюджет и приоритеты, звук первым.
- [ ] Сетка без прыжков.
- [ ] Устройства, разрешения, mute.
- [ ] Метрики из getStats.
- [ ] Доступность.

### Источники

- [GreatFrontEnd · Video Conferencing](https://www.greatfrontend.com/questions/system-design/video-conferencing-zoom) — разбор для чтения по своей подписке; текст карточки свой.
- [MDN · WebRTC API](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)
- [webrtcHacks · Simulcast](https://webrtchacks.com/sfu-simulcast/)
- [W3C · WebRTC Statistics](https://www.w3.org/TR/webrtc-stats/)
