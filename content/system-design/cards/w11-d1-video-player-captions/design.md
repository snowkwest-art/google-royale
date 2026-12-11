---
id: w11-d1
slug: video-player-captions
title: Video Player with Captions
week: W11
tier: mandatory
level: L1
timer: 45
evidence: A
evidence_note: раунд о видеоплеере в отчёте Google L5 Frontend (LeetCode Discuss, апрель 2026); тема есть в списке GreatFrontEnd для Google
theory: [sd-radio, sd-video, sd-component-api, sd-a11y-i18n, sd-perf]
related:
  algorithms: [W4 бинарный поиск, W0 строки]
sources:
  - title: LeetCode Discuss · Google L5 Frontend interview experience (April 2026)
    url: https://leetcode.com/discuss/post/7858030/google-l5-frontend-interview-experience-53w4r/
    used: подтверждение темы для фронтенд-цикла Google; детали раунда не пересказываем
  - title: GreatFrontEnd · Video Streaming (e.g. Netflix) (разбор по подписке)
    url: https://www.greatfrontend.com/questions/system-design/video-streaming-netflix
    used: сверка скоупа; постановка и решение свои
---

# Video Player with Captions

## Задача

### Prompt

> Design a reusable web video player that product teams embed on their pages — for lectures, product videos and long films. It streams video in the best quality the network allows, starts fast, lets users seek with preview thumbnails, and shows captions and subtitles in several languages with user-adjustable styling. It must be fully usable with a keyboard and a screen reader, and it should report playback quality. Explain the component's architecture and API, how streaming and quality switching work, how captions are loaded, synchronized and rendered, and how you make the player accessible and measurable.

### Requirements given

- Embeddable component with a public API and events; custom controls.
- Adaptive streaming (HLS/DASH), fast start, seeking with thumbnails.
- Captions and subtitles: several languages, switching on the fly, user styling, positioned so controls don't hide them.
- Keyboard and screen reader support; fullscreen and picture-in-picture.
- Quality-of-experience metrics.

### Out of scope

- Transcoding and the video pipeline on the server (ex-16).
- DRM details (mention only), live streaming (follow-up).

### Как это может звучать в Google

Тема из отчёта кандидата на фронтенд-позицию (доверие A); формулировки наши.

- *Design a video player component with captions.*
- *Captions are out of sync by two seconds after seeking. Where do you look?*

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | где встраивают, какие видео, живое или запись, языки субтитров, доступность | требования |
| 5–12 | Архитектура | оболочка компонента, движок воспроизведения (MSE + ABR), менеджер дорожек субтитров, контролы, телеметрия | схема |
| 12–17 | Модель данных | состояние плеера, дорожки, реплики, настройки | типы |
| 17–24 | Интерфейсы | API компонента и события; формат манифеста и субтитров | API |
| 24–42 | Глубина | API и машина состояний, стриминг и ABR, субтитры, доступность, метрики и загрузка | путь реплики |
| 42–45 | Итог | follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Где встраивают плеер? | API и изоляция | на наших страницах и у партнёров (iframe) |
| Какие видео и длительность? | стриминг | от минуты до двух часов, запись |
| Субтитры: откуда и сколько языков? | загрузка и рендер | WebVTT, до 20 языков, часть — автоматические |
| Свои контролы или нативные? | доступность | свои, по дизайн-системе |
| Устройства? | MSE и жесты | десктоп и мобильные браузеры, включая iOS |
| DRM? | EME | для части фильмов — да, детали вне скоупа |

### Требования и оценки

**Функциональные**

1. Воспроизведение, пауза, перемотка с превью, громкость, скорость, качество (авто/ручное), полный экран, картинка в картинке.
2. Субтитры: выбор языка, выключение, стиль (размер, цвет, фон), позиция над контролами.
3. API: `play`, `pause`, `seek`, `setTrack`, события (`timeupdate`, `ended`, `error`, `qualitychange`).
4. Телеметрия воспроизведения.

**Нефункциональные**

1. Время до первого кадра ≤ 1–2 с на хорошей сети; минимум остановок на буферизацию.
2. Субтитры синхронны с точностью до кадра, переключаются без перезагрузки видео.
3. Полная работа с клавиатуры и читалкой; WCAG 2.2 AA.
4. Плеер не тормозит страницу: ленивая загрузка, бандл движка — по требованию.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Сегмент | 4 с × 3 Мбит/с ≈ 1,5 МБ | буфер 30 с ≈ 11 МБ — разумно |
| Старт | 1 сегмент низкого качества ~200 КБ | быстрый первый кадр, затем повышение |
| Субтитры | 2 часа ≈ 1500 реплик × 60 Б ≈ 90 КБ | файл целиком или сегментами в манифесте |
| Спрайты превью | кадр раз в 10 с, 160 × 90, листы по 100 кадров | ~10 листов на фильм, грузить при наведении |
| Обновление субтитров | `timeupdate` 4 раза в секунду мало | синхронизация по `requestVideoFrameCallback` или rAF |

**Вне скоупа:** транскодирование, DRM, трансляции.

### Архитектура

```mermaid
flowchart LR
  HOST[Host page] -->|props, API calls| SHELL[Player shell: state machine, public API, events]
  SHELL --> ENG[Playback engine: manifest parser, ABR, segment loader, MSE SourceBuffer]
  ENG --> VID[video element]
  SHELL --> CAP[Caption manager: tracks, lazy load, cue index, custom renderer]
  CAP --> OVL[Caption overlay: aria-hidden visual layer]
  SHELL --> CTRL[Controls: buttons, seek bar with thumbnails, menus, keyboard]
  SHELL --> TEL[Telemetry: startup, rebuffering, bitrate, errors]
  ENG --> CDN[CDN: manifests, segments, captions, thumbnail sprites]
  CAP --> CDN
```

| Часть | Ответственность |
|---|---|
| Player shell | машина состояний, публичный API, события, настройки пользователя |
| Playback engine | манифест, выбор качества, загрузка сегментов, буфер через MSE (или нативный HLS в Safari) |
| Caption manager | список дорожек, ленивая загрузка выбранной, индекс реплик, синхронизация с видео |
| Caption overlay | свой рендер с пользовательским стилем и позицией над контролами |
| Controls | доступные контролы, ползунок с превью, горячие клавиши |
| Telemetry | метрики качества просмотра с контекстом (CDN, устройство) |

### Модель данных

```ts
type PlayerState = 'idle' | 'loading' | 'ready' | 'playing' | 'paused' | 'buffering' | 'seeking' | 'ended' | 'error';

type Rendition = { id: string; height: number; bitrateKbps: number; codecs: string };
type TextTrackInfo = { id: string; lang: string; label: string; kind: 'subtitles' | 'captions'; url: string; auto: boolean };
type Cue = { id: string | null; start: number; end: number; text: string };   // milliseconds; text may contain <v Speaker>

type CaptionStyle = { size: 'S' | 'M' | 'L' | 'XL'; color: string; background: string; opacity: number };
type PlayerSettings = { volume: number; muted: boolean; rate: number; captionLang: string | null; captionStyle: CaptionStyle; quality: 'auto' | string };
```

- Настройки субтитров и громкости сохраняются для пользователя (localStorage на домене плеера, с try/catch).
- Реплики хранятся отсортированными по началу — поиск активных бинарным поиском.

### Интерфейсы

```ts
const player = createPlayer(container, {
  src: 'https://cdn.example/v/123/master.m3u8',
  poster: 'https://cdn.example/v/123/poster.jpg',
  textTracks: TextTrackInfo[],
  thumbnails?: { spriteUrlTemplate: string; intervalSec: number; width: number; height: number; perSprite: number },
  autoplay?: 'muted' | false,
  startAt?: number,
});
player.play(); player.pause(); player.seek(seconds); player.setTextTrack(lang | null); player.setQuality('auto' | id);
player.on('statechange' | 'timeupdate' | 'qualitychange' | 'texttrackchange' | 'error' | 'ended', handler);
player.destroy();
// in an iframe embed the same API goes over postMessage with origin checks
```

### Глубина

#### API компонента и машина состояний

- **Проблема.** У `<video>` десятки событий, приходящих в разном порядке в разных браузерах; хосту нужен простой и предсказуемый API; контролы должны отражать реальное состояние (буферизация ≠ пауза).
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Пробросить нативные события как есть | ноль кода | хост повторяет одну и ту же логику, браузерные различия наружу |
| Флаги `isPlaying`, `isLoading` | просто | невозможные комбинации |
| Явная машина состояний поверх событий `<video>` и движка | предсказуемо, тестируемо | надо описать переходы |

- **Выбор и почему.** Состояния: `idle → loading → ready → playing ⇄ paused`, `playing → buffering → playing`, `seeking`, `ended`, `error`. Переходы из событий `<video>` (`playing`, `waiting`, `seeking`, `seeked`, `ended`, `error`) и движка (ошибка сегмента). `play()` возвращает Promise и учитывает политику автозапуска (без звука — можно, со звуком — после жеста). Публичный API — методы и типизированные события; во встраивании через iframe — тот же API поверх postMessage с проверкой origin.
- **Цена решения.** Тесты переходов на разных браузерах.
- **Как измерить.** Ошибки «контролы показывают не то состояние» (баг-репорты), покрытие переходов тестами.
- **Ответ за минуту.** «Машина состояний поверх событий video и движка, буферизация отдельно от паузы, play — Promise с учётом автозапуска, API — методы и события».

#### Адаптивный стриминг и быстрый старт

- **Проблема.** Двухчасовой фильм на сети, скорость которой меняется каждую минуту; первый кадр нужен быстро; перемотка не должна ждать.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| MP4 с прогрессивной загрузкой | ноль кода | одно качество, перемотка медленная, трафик |
| HLS/DASH через MSE с ABR по пропускной способности | адаптация | осцилляции и остановки при резких падениях |
| ABR по пропускной способности + буферу, старт с низкого качества, кап по размеру плеера | плавно и экономно | настройка порогов |

- **Выбор и почему.** Плеер-движок на MSE (нативный HLS в Safari). Старт: манифест + первый сегмент низкого качества, постер до первого кадра, `preconnect` к CDN. ABR: оценка пропускной способности скользящим средним с запасом 0,8; буфер < 5 с — минимальное качество; буфер > 20 с — разрешён шаг вверх; не выше высоты плеера × DPR. Перемотка: сброс буфера впереди, загрузка сегмента нужной позиции, превью — спрайты, загружаемые при наведении на ползунок.
- **Цена решения.** Настройка порогов ABR; поведение на iOS (ограниченный MSE).
- **Как измерить.** Время старта, доля и длительность остановок, средний битрейт, число переключений.
- **Ответ за минуту.** «MSE с ABR по пропускной способности и буферу, старт с низкого качества, кап по размеру плеера; перемотка со сбросом буфера и превью-спрайтами».

#### Субтитры: загрузка, синхронизация, рендер

- **Проблема.** 20 языков, переключение на лету, пользовательский стиль, реплики не должны прятаться под контролами, синхронизация после перемотки и смены скорости.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Нативные `<track>` и рендер браузера | синхронизация и доступность бесплатно | стиль ограничен (`::cue`), позиция над своими контролами — сложно, разное поведение браузеров |
| Нативный `TextTrack` для данных + свой рендер | синхронизация от браузера, полный контроль вида | рендер и позиционирование свои |
| Полностью свой парсер и таймер | всё под контролем | синхронизацию надо делать самим |

- **Выбор и почему.** Загружается только выбранная дорожка (лениво, с кэшем), парсится в отсортированный список реплик. Активные реплики — по `currentTime` при каждом кадре (`requestVideoFrameCallback`, иначе rAF), поиск бинарным поиском с учётом пересекающихся реплик. Рендер — свой оверлей с пользовательским стилем; когда контролы видны, оверлей поднимается. Тег `<v Speaker>` — имя говорящего для субтитров-«captions». Смена языка не трогает видео. Для читалок оверлей скрыт (`aria-hidden`), а реплики доступны через транскрипт рядом с плеером.
- **Цена решения.** Свой рендер — свои тесты; согласование с полноэкранным режимом (оверлей внутри полноэкранного контейнера).
- **Как измерить.** Расхождение времени показа реплики с её началом (тест на эталонном видео), ошибки загрузки дорожек, использование субтитров по языкам.
- **Ответ за минуту.** «Лениво грузим выбранную дорожку, реплики отсортированы, активные — бинарным поиском на каждом кадре видео, свой оверлей со стилем пользователя над контролами, транскрипт для читалок».

#### Доступность и управление

- **Проблема.** Свои контролы теряют всё, что давали нативные: роли, клавиатуру, объявления; в полноэкранном режиме фокус легко потерять.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Нативные контролы | доступно | не по дизайну, не расширяются |
| Свои контролы на `button`, ползунок по шаблону `slider`, меню по шаблону `menu` | доступно и по дизайну | надо сделать правильно |

- **Выбор и почему.** Кнопки — `button` с `aria-label` и состоянием (`aria-pressed` для субтитров), ползунок перемотки — `role="slider"` с `aria-valuetext="12 минут 30 секунд из 1 часа 45 минут"`, меню настроек — шаблон меню. Горячие клавиши (пробел/K, ←/→ ±5 с, J/L ±10 с, F, M, C) — только когда фокус в плеере, не перехватывают ввод в полях страницы. Полный экран — фокус остаётся внутри, Esc выходит. Объявления в `aria-live` — для смены качества или ошибок, а не для каждой секунды. Скорость, субтитры, аудиоописание — настраиваемы. Без автозапуска со звуком.
- **Цена решения.** Тщательное тестирование с читалками.
- **Как измерить.** Ручные проверки с VoiceOver/NVDA, axe в CI, использование клавиш.
- **Ответ за минуту.** «Свои контролы на нативных кнопках и шаблонах ARIA, ползунок с valuetext, горячие клавиши только при фокусе в плеере, фокус в полноэкранном режиме, редкие объявления».

#### Загрузка плеера и метрики

- **Проблема.** Плеер на странице статьи не должен ухудшать её LCP, а команды хотят видеть, как смотрят видео.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Весь движок сразу | просто | +200 КБ JS на каждой странице |
| Фасад: постер и кнопка, движок по клику или при приближении к видимой области | лёгкая страница | задержка первого запуска |
| Метрики только ошибок | дёшево | не видно остановок и качества |

- **Выбор и почему.** Фасад: постер нужного размера и кнопка «Play»; движок грузится при наведении/видимости (предзагрузка) или по клику. Телеметрия: время старта, остановки (число, длительность), средний битрейт, переключения, ошибки — пачками с `sendBeacon` при уходе; с контекстом CDN, страны, устройства. Сэмплирование для массовых видео.
- **Цена решения.** Небольшая задержка первого запуска (компенсируется предзагрузкой).
- **Как измерить.** LCP страниц с плеером, время до первого кадра, остановки на 1000 минут просмотра.
- **Ответ за минуту.** «Фасад с постером, движок лениво; телеметрия старта, остановок, битрейта и ошибок пачками через sendBeacon».

```mermaid
sequenceDiagram
  participant U as User
  participant S as Player shell
  participant C as Caption manager
  participant N as CDN
  participant V as video element
  U->>S: choose subtitles "Polski"
  S->>C: setTextTrack(pl)
  C->>N: GET /v/123/subs/pl.vtt (cached after first load)
  N-->>C: WebVTT
  C->>C: parse, sort by start, build index
  loop every video frame
    V-->>C: mediaTime
    C->>C: binary search active cues
    C->>C: render overlay above visible controls
  end
  U->>S: seek to 1:02:00
  S->>V: currentTime = 3720
  C->>C: next frame: cues for the new time (no reload)
```

### Если интервьюер уходит в бэкенд

1. **Пайплайн:** загрузка → транскодирование в лестницу качеств → сегменты и манифест → CDN (ex-16).
2. **Субтитры:** загруженные авторами и автоматические (распознавание речи) — хранятся как WebVTT по языкам; правки автора — новая версия файла.
3. **Превью-спрайты:** генерируются при транскодировании.
4. **CDN:** сегменты неизменяемые и кэшируются надолго, манифесты — коротко.

### Эксплуатация

**Метрики и логирование**

- Время до первого кадра, остановки на 1000 минут, средний битрейт, переключения качества, ошибки по типам.
- Использование субтитров по языкам, ошибки загрузки дорожек.
- LCP страниц с плеером.

**Тестирование**

- Модульные тесты парсера WebVTT, индекса реплик, выбора качества, машины состояний.
- Эмуляция сети (падение скорости, обрывы) для ABR.
- Ручные тесты на iOS Safari, Android Chrome, с читалками и клавиатурой.

**Безопасность и приватность**

- Текст реплик рендерится как текст (теги WebVTT разбираются, а не вставляются как HTML).
- Встраивание через iframe — проверка origin в postMessage.

### Где попросят написать код

**1. Упрощённый парсер WebVTT**

```js
// Returns cues { id, start, end, text } in milliseconds. Skips NOTE/STYLE/REGION blocks and broken cues.
export function parseVtt(text) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  if (!/^﻿?WEBVTT(\s|$)/.test(lines[0])) throw new Error('NOT_WEBVTT');
  const toMs = (s) => {
    const m = /^(?:(\d+):)?(\d{2}):(\d{2})\.(\d{3})$/.exec(s);
    if (!m) return NaN;
    return ((Number(m[1] ?? 0) * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000 + Number(m[4]);
  };
  const cues = [];
  let i = 1;
  while (i < lines.length) {
    while (i < lines.length && lines[i].trim() === '') i++;
    if (i >= lines.length) break;
    const block = [];
    while (i < lines.length && lines[i].trim() !== '') block.push(lines[i++]);
    if (/^(NOTE|STYLE|REGION)(\s|$)/.test(block[0])) continue;
    const t = block.findIndex((l) => l.includes('-->'));
    if (t === -1 || t > 1) continue;                       // timing is the first or second line
    const [left, right] = block[t].split('-->');
    const start = toMs(left.trim());
    const end = toMs(right.trim().split(/\s+/)[0]);         // cue settings after the end time are ignored here
    if (!(start < end)) continue;
    cues.push({ id: t === 1 ? block[0] : null, start, end, text: block.slice(t + 1).join('\n') });
  }
  return cues;
}
```

**2. Активные реплики в момент времени (реплики могут пересекаться)**

```js
// Builds an index once; activeAt(t) returns cues with start <= t < end in O(log n + k + skipped).
export function createCueIndex(cues) {
  const sorted = [...cues].sort((a, b) => a.start - b.start || a.end - b.end);
  const maxEnd = [];                                       // maxEnd[i] = max end among sorted[0..i]
  sorted.forEach((c, i) => { maxEnd[i] = Math.max(c.end, i ? maxEnd[i - 1] : -Infinity); });
  return {
    activeAt(t) {
      let lo = 0;
      let hi = sorted.length;                              // count of cues with start <= t
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (sorted[mid].start <= t) lo = mid + 1;
        else hi = mid;
      }
      const out = [];
      for (let j = lo - 1; j >= 0 && maxEnd[j] > t; j--) if (sorted[j].end > t) out.push(sorted[j]);
      return out.reverse();
    },
  };
}
```

**3. Выбор качества по пропускной способности и буферу**

```js
// renditions sorted by bitrate ascending: [{ id, height, bitrateKbps }].
export function chooseRendition(renditions, { throughputKbps, bufferSec, currentId, playerHeightPx, dpr = 1 }) {
  const capIdx = renditions.findIndex((r) => r.height >= playerHeightPx * dpr);  // first size that fills the player
  const fits = capIdx === -1 ? renditions : renditions.slice(0, capIdx + 1);
  if (bufferSec < 5) return fits[0].id;                                  // about to stall: lowest
  const budget = throughputKbps * 0.8;                                   // safety margin
  const affordable = fits.filter((r) => r.bitrateKbps <= budget);
  const best = affordable.length ? affordable[affordable.length - 1] : fits[0];
  const cur = fits.findIndex((r) => r.id === currentId);
  const target = fits.indexOf(best);
  if (cur !== -1 && target > cur && bufferSec < 20) return fits[cur].id; // go up only with a healthy buffer
  if (cur !== -1 && target > cur + 1) return fits[cur + 1].id;          // one step at a time
  return best.id;
}
```

### Follow-up вопросы

1. **Субтитры отстают на две секунды после перемотки.**
   Ориентир: синхронизация по `currentTime` на кадр, а не таймер с момента старта; проверить смещение в файле и `timestampOffset` движка.
2. **Как поддержать живую трансляцию с субтитрами?**
   Ориентир: low-latency HLS/DASH, сегментированные субтитры в манифесте, окно DVR.
3. **Как сделать превью кадров при наведении на ползунок?**
   Ориентир: спрайты кадров каждые N секунд, координаты кадра из времени, загрузка при первом наведении.
4. **Почему качество «скачет» каждые 10 секунд?**
   Ориентир: ABR только по пропускной способности; добавить буфер, гистерезис, шаг по одному.
5. **Как встроить плеер на чужой сайт безопасно?**
   Ориентир: iframe, postMessage с проверкой origin, CSP `frame-ancestors` со списком разрешённых.
6. **Автоматические субтитры на 20 языков — что меняется?**
   Ориентир: пометка «автоматические», правки авторами, загрузка только выбранной дорожки.
7. **Как сделать плеер доступным для незрячих?**
   Ориентир: доступные контролы, аудиоописание как отдельная дорожка, транскрипт.
8. **Плеер на iOS не использует ваш MSE-движок.**
   Ориентир: нативный HLS на iOS, ограничения на свой ABR, собственный рендер субтитров поверх нативного видео.

### Частые ошибки

- Один MP4 для длинного видео.
- Субтитры по `timeupdate` (4 раза в секунду) — видимое отставание.
- Перебор всех реплик на каждый кадр.
- Свои контролы на `div` без клавиатуры и ролей.
- Горячие клавиши, перехватывающие ввод в полях страницы.
- Грузить все дорожки субтитров сразу.
- Движок на 200 КБ на каждой странице с видео.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Стриминг | `<video src>` | MSE, ABR по пропускной способности и буферу, быстрый старт, перемотка | плюс трансляции, DRM, кодеки по возможностям устройства |
| Субтитры | `<track>` | ленивые дорожки, индекс реплик, свой рендер, синхронизация по кадру | плюс живые и автоматические субтитры |
| API | пропсы | машина состояний, методы и события, iframe-мост | плюс плагины и версионирование |
| Доступность | aria-label | шаблоны ARIA, клавиши, фокус в полноэкранном режиме, транскрипт | плюс аудиоописание и тесты с пользователями |
| Метрики | ошибки | старт, остановки, битрейт, переключения | плюс A/B ABR и связь с удержанием |

### Чек-лист самопроверки

- [ ] Машина состояний и API.
- [ ] MSE и ABR с учётом буфера.
- [ ] Быстрый старт и перемотка с превью.
- [ ] Субтитры: загрузка, индекс, синхронизация, свой рендер.
- [ ] Доступность контролов и клавиатура.
- [ ] Ленивая загрузка плеера.
- [ ] Метрики качества просмотра.
- [ ] iOS и встраивание.

### Источники

- [LeetCode Discuss · Google L5 Frontend interview experience](https://leetcode.com/discuss/post/7858030/google-l5-frontend-interview-experience-53w4r/)
- [GreatFrontEnd · Video Streaming](https://www.greatfrontend.com/questions/system-design/video-streaming-netflix) — разбор для чтения по своей подписке; текст карточки свой.
- [W3C · WebVTT: The Web Video Text Tracks Format](https://www.w3.org/TR/webvtt1/)
- [MDN · HTMLVideoElement.requestVideoFrameCallback()](https://developer.mozilla.org/en-US/docs/Web/API/HTMLVideoElement/requestVideoFrameCallback)
- [W3C · Media player accessibility (WAI)](https://www.w3.org/WAI/media/av/player/)
