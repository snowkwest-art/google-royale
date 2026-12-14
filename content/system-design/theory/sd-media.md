---
id: sd-media
status: draft
checked: 2026-12-14
---

# Изображения и медиа

## Зачем на интервью

В лентах, галереях и каталогах картинки — основная часть байтов и обычно LCP-элемент, поэтому вопросы «как быстро на телефоне» и «как загрузить фото по плохой сети» почти неизбежны. По ответу видно, знаете ли вы, что браузер умеет сам, и думаете ли о сети пользователя, а не о своём ноутбуке.

## Ключевые идеи

- **Файл выбирает браузер, если дать ему `srcset` с ширинами и `sizes` по слоту.** Без `sizes` браузер считает слот шириной во весь экран и качает слишком большой вариант. [web.dev · Serve responsive images](https://web.dev/articles/serve-responsive-images)
  - **Don't:** `<img src="photo-2048.jpg">` в ячейке сетки шириной 300 px — телефон качает в разы больше пикселей, чем показывает.
  - **Do:**
    ```html
    <img src="p-640.jpg"
         srcset="p-320.jpg 320w, p-640.jpg 640w, p-1280.jpg 1280w"
         sizes="(min-width: 1024px) 33vw, 100vw"
         width="1280" height="960" alt="…">
    ```
- **Формат и ширину отдаёт CDN по фиксированному ряду.** AVIF и WebP при том же качестве легче JPEG; ограниченный ряд ширин держит кэш CDN горячим. [web.dev · Image CDNs](https://web.dev/articles/image-cdns)
  - **Don't:** `?w=373` под точную ширину слота — каждая уникальная ширина даёт промах кэша и новую трансформацию.
  - **Do:** ширины 320/640/960/1280/2048; формат по `Accept` с `Vary: Accept` или `<picture><source type="image/avif" srcset="…">`.
- **Место под картинку резервируется до загрузки.** Размеры из API дают `aspect-ratio`, и вёрстка не прыгает, когда приходят байты. [web.dev · Optimize CLS](https://web.dev/articles/optimize-cls)
  - **Don't:** `<img>` без размеров в масонри-сетке — каждая загрузка двигает соседей, клики промахиваются.
  - **Do:** API отдаёт `{ width, height, color }`; контейнер `aspect-ratio: 4 / 3; background: #c9b8a7` — плейсхолдер того же размера.
- **LCP-картинку грузят первой, остальные — лениво.** `loading="lazy"` ждёт раскладки и близости к вьюпорту, а по умолчанию браузер не знает, какая картинка главная. [web.dev · Fetch Priority](https://web.dev/articles/fetch-priority)
  - **Don't:** `loading="lazy"` на всех `<img>` или герой как `background-image` в CSS — главное фото стартует последним.
  - **Do:** первые 1–2 изображения в HTML без `lazy` и с `fetchpriority="high"`; ниже первого экрана — `loading="lazy" decoding="async"`.
- **Фото уменьшают на клиенте до отправки.** Снимок с телефона весит мегабайты, а для ленты хватает 2048 px; перекодирование через canvas к тому же не переносит EXIF с геопозицией. [MDN · createImageBitmap](https://developer.mozilla.org/en-US/docs/Web/API/Window/createImageBitmap)
  - **Don't:** слать оригинал по мобильной сети и ресайзить только на сервере — минуты ожидания.
  - **Do:** `createImageBitmap(file, { imageOrientation: 'from-image' })` → canvas до 2048 px → `toBlob(cb, 'image/jpeg', 0.85)`; сервер всё равно проверяет и перекодирует.
- **Большой файл уходит частями и возобновляется с места обрыва.** Части идут прямо в объектное хранилище по подписанным URL; после обрыва клиент спрашивает, что дошло, и шлёт остаток. [tus · resumable upload protocol](https://tus.io/)
  - **Don't:** один `POST` с файлом на 500 МБ через свой API — обрыв на 90 % начинает всё сначала, байты гоняют app-серверы.
  - **Do:**
    ```http
    POST /uploads      → { uploadId, partSize, partUrls[] }
    PUT  partUrls[n]   2–3 части параллельно, повтор упавшей
    GET  /uploads/:id  → { partsDone }   // resume
    ```

## Варианты и компромиссы

| Подход | Когда брать | Цена | Пример задачи |
|---|---|---|---|
| Заранее нарезанные 3–4 размера при загрузке | слоты известны и редко меняются | хранение × N; новый размер — пересчёт всего архива | [Photo Gallery](../cards/w08-d1-photo-gallery/design.md) |
| CDN-трансформации по URL: ширина из ряда, формат по `Accept` | много слотов и экранов, форматы меняются | первая трансформация медленнее; счёт за CDN | [Masonry Image Feed](../cards/w06-d1-masonry-feed/design.md) |
| Плейсхолдер: цвет из API или размытое превью (blurhash, LQIP) | списки результатов, ленты из сотен карточек | превью — байты в ответе API и декодирование | [Travel Booking Search](../cards/w08-d2-travel-booking-search/design.md) |
| Загрузка частями по подписанным URL | большие файлы, плохая сеть | сессии загрузки, сборка частей, уборка брошенных | [Video Upload Platform](../cards/ex-16-video-platform/design.md) |

**По умолчанию:** CDN-трансформации с рядом ширин и `srcset`/`sizes`, размеры и цвет из API, LCP-картинка без `lazy` с `fetchpriority="high"`; загрузка — ресайз на клиенте, большие файлы частями.

## Ответ уровня L5

Фразы, которые можно сказать вслух:

1. "The API returns width, height and a dominant color for every image, so the layout reserves space and CLS stays near zero."
2. "I'd serve a fixed ladder of widths through an image CDN, pick the format from the Accept header, and let srcset and sizes choose."
3. "The LCP image is in the HTML, not lazy, with fetchpriority high; everything below the fold is lazy-loaded."
4. "On upload I resize on the client, then send parts straight to object storage with signed URLs, so a dropped connection resumes instead of restarting."
5. "I'd watch LCP, CLS and image bytes per page view from real users, not only in Lighthouse."

| Слабо (L4) | L5 |
|---|---|
| один размер картинки на все экраны | `srcset`/`sizes`, ряд ширин, формат по `Accept` |
| `lazy` на всём | LCP-картинка с высоким приоритетом, остальное лениво |
| спиннер, пока грузится | размеры из API, плейсхолдер того же размера |
| загрузка одним запросом | ресайз на клиенте, части, повтор части, прогресс по байтам |

## Частые ошибки

| Don't | Do | Почему |
|---|---|---|
| `w`-дескрипторы без `sizes` | `sizes` по реальной ширине слота | браузер берёт `100vw` и качает вариант для всего экрана |
| Плейсхолдер другого размера, чем фото | плейсхолдер в том же контейнере с `aspect-ratio` | замена превью на фото всё равно сдвигает вёрстку |
| Тип файла по расширению | сервер проверяет содержимое и перекодирует | `.jpg` с SVG или HTML внутри — XSS, см. [Безопасность](./sd-security.md) |
| Прогресс по числу файлов | прогресс по байтам отправленных частей | один большой файл минутами висит на «0 из 1» |
| Повтор упавшей части сразу и без лимита | backoff с jitter, лимит, затем «Повторить» | шквал повторов на плохой сети, см. [Доставку](./sd-delivery.md) |

## Проверь себя

1. **Сетка в 3 колонки на десктопе и 1 на телефоне. Какой `sizes`?**
   Ориентир: `(min-width: 1024px) 33vw, 100vw` с поправкой на отступы; плотность экрана браузер учтёт сам.
2. **Почему ряд ширин, а не точная ширина слота?**
   Ориентир: кэш CDN — каждая новая ширина это промах и трансформация; `srcset` всё равно возьмёт ближайшую.
3. **LCP на телефоне — первое фото ленты, 4 с. Что проверить?**
   Ориентир: не `lazy` ли оно, есть ли `fetchpriority="high"`, есть ли `<img>` в HTML до JS, вес и формат варианта.
4. **Связь оборвалась на 80 % видео. Что делает клиент?**
   Ориентир: спрашивает список дошедших частей и шлёт остальные; повтор — по одной части; сессия загрузки живёт ограниченное время.
5. **Зачем ресайз на клиенте, если сервер всё равно перекодирует?**
   Ориентир: меньше байт по мобильной сети и быстрее загрузка; геопозиция не уходит; сервер клиенту не доверяет и проверяет сам.

## Источники

**Прочитать (20 минут)**

- [web.dev · Optimize Largest Contentful Paint](https://web.dev/articles/optimize-lcp) — из чего складывается задержка LCP-картинки.
- [web.dev · Serve responsive images](https://web.dev/articles/serve-responsive-images)

**Справка**

- [MDN · The Image Embed element](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/img) — все атрибуты `<img>`.
- [web.dev · Browser-level image lazy loading](https://web.dev/articles/browser-level-image-lazy-loading)
- [web.dev · Image CDNs](https://web.dev/articles/image-cdns)
- [tus · Resumable upload protocol](https://tus.io/) — открытый протокол возобновляемой загрузки.
