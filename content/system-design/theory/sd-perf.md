---
id: sd-perf
status: draft
checked: 2026-12-14
---

# Производительность

## Зачем на интервью

Производительность — частая тема глубины и обязательная часть итога: «что мерили бы в проде». По ответу видно, говорите ли вы метриками и порогами, а не «сделаю быстро», и знаете ли, какое решение двигает какую метрику.

## Ключевые идеи

- **Цель — Core Web Vitals на p75 в поле.** Хорошо: LCP ≤ 2,5 с, INP ≤ 200 мс, CLS ≤ 0,1; считают 75-й перцентиль визитов, телефоны отдельно от десктопа. [web.dev · Web Vitals](https://web.dev/articles/vitals)
  - **Don't:** «Lighthouse 100 на моём ноутбуке» — лабораторный балл не отражает слабые телефоны и сети.
  - **Do:** "LCP under 2.5 s, INP under 200 ms, CLS under 0.1 at p75, mobile and desktop separately."
- **LCP — короткий критический путь до главного элемента.** LCP делится на TTFB, задержку начала загрузки, загрузку ресурса и задержку отрисовки; чаще всего ресурс обнаружен поздно. [web.dev · Optimize LCP](https://web.dev/articles/optimize-lcp)
  - **Don't:** главная картинка с `loading="lazy"` или вставленная из JS после гидрации — браузер узнаёт о ней последней.
  - **Do:** `<img src="hero.avif" fetchpriority="high">` прямо в HTML, скрипты `defer`, критический CSS маленький; TTFB — кэш и CDN, см. [Базу](../../base/internet.md).
- **INP — не держать главный поток дольше 50 мс.** Отклик = задержка ввода + обработчик + отрисовка следующего кадра; длинная задача блокирует все три. [web.dev · Optimize INP](https://web.dev/articles/optimize-inp)
  - **Don't:** клик синхронно фильтрует 10 000 строк и шлёт аналитику — кадр с откликом приходит через сотни мс.
  - **Do:**
    ```ts
    button.onclick = async () => {
      showPending();            // отклик в ближайшем кадре
      await scheduler.yield();  // отдать поток; нет API — setTimeout
      applyFilter(rows);
    };
    ```
- **CLS — место резервируется до загрузки.** Сдвиг считается, когда видимый элемент меняет положение без действия пользователя. [web.dev · Optimize CLS](https://web.dev/articles/optimize-cls)
  - **Don't:** `<img>` без размеров и баннер, вставленный над контентом после ответа сервера, — текст прыгает под пальцем.
  - **Do:** `width`/`height` или `aspect-ratio` у медиа, `min-height` у слотов, анимации только `transform`; картинки и шрифты — [Изображения и медиа](./sd-media.md).
- **JS — самый дорогой байт, ему нужен бюджет.** Скрипт надо скачать, разобрать, скомпилировать и выполнить на слабом CPU; бюджет на маршрут в CI не даёт весу расти незаметно. [web.dev · Performance budgets 101](https://web.dev/articles/performance-budgets-101)
  - **Don't:** один бандл с редактором, картой и графиками на все маршруты — первый экран платит за то, что не показывает.
  - **Do:** `const MapView = lazy(() => import('./MapView'))` по маршруту и по взаимодействию; превышение KB на маршрут ломает сборку.
- **Поле решает, лаборатория объясняет.** RUM показывает реальных пользователей и хвост распределения; Lighthouse воспроизводит и ловит регрессии, но INP почти не видит — там прокси TBT. [web.dev · Lab and field data](https://web.dev/articles/lab-and-field-data-differences)
  - **Don't:** мерить только Lighthouse в CI — ни медленных телефонов, ни реальных взаимодействий.
  - **Do:** `onINP(m => send(m))` из `web-vitals/attribution` → p75 по маршрутам и устройствам; Lighthouse CI — на каждый PR.

## Варианты и компромиссы

| Подход | Когда брать | Цена | Пример задачи |
|---|---|---|---|
| SSR или пререндер первого экрана ([Рендеринг](./sd-rendering.md)) | LCP и SEO важны, контент известен на сервере | сервер, гидрация бьёт по INP | [Travel Booking Search](../cards/w08-d2-travel-booking-search/design.md) |
| Изображения: `srcset`, приоритет LCP, размеры | страница из фото, телефоны | CDN-трансформации, набор ширин | [Photo Gallery](../cards/w08-d1-photo-gallery/design.md) |
| Тяжёлое — в Web Worker или кусками с `yield` | кластеризация, раскладка, парсинг больших данных | передача данных между потоками, сложнее отладка | [Map with 100M Points](../cards/ex-09-map-100m-points/design.md) |
| Бюджеты + RUM-дашборд + алерты | зрелый продукт, много команд | инфраструктура и дисциплина | [Defend a Service You Own](../cards/ex-19-defend-your-service/design.md) |

**По умолчанию:** назвать цели CWV на p75, HTML первого экрана с сервера, разделение кода по маршрутам, `yield` в длинных обработчиках, RUM с атрибуцией.

## Ответ уровня L5

Фразы, которые можно сказать вслух:

1. "My targets are the Core Web Vitals at p75 from real users: LCP under 2.5 seconds, INP under 200 milliseconds, CLS under 0.1."
2. "The LCP element is the hero image, so it's in the server HTML with high fetch priority and never lazy-loaded."
3. "Any handler that can take more than 50 milliseconds shows feedback first and yields before the heavy part."
4. "I'd set a JavaScript budget per route and fail the build when we go over it."
5. "Field data tells us whether users are fine; lab data helps us find why they aren't."

| Слабо (L4) | L5 |
|---|---|
| «оптимизирую потом» | цели и пороги названы на шаге требований |
| «ленивая загрузка всего» | знает, что LCP-ресурс грузить лениво нельзя |
| меряет Lighthouse | RUM на p75 с атрибуцией, лаборатория для регрессий |
| общие советы | связывает решение с метрикой: SSR → LCP, `yield` → INP |

## Частые ошибки

| Don't | Do | Почему |
|---|---|---|
| Смотреть на среднее | p75 и распределение по устройствам | среднее прячет медленный хвост |
| Оптимизировать на глаз | профиль в DevTools, Long Animation Frames в RUM | чинят не ту задачу |
| В цикле читать `offsetHeight` после записи стилей | сначала все чтения, потом все записи | принудительная синхронная раскладка на каждой итерации |
| Сторонние скрипты синхронно в `<head>` | `async`, загрузка после взаимодействия, заглушка вместо виджета | чужой код блокирует разбор и главный поток |
| `font-display: block` для основного текста | `swap` или `optional`, preload основного шрифта | невидимый текст, позже — сдвиг |

## Проверь себя

1. **Какие пороги «хорошо» у LCP, INP и CLS и по какому перцентилю?**
   Ориентир: 2,5 с, 200 мс, 0,1; p75 визитов, телефоны и десктоп отдельно.
2. **LCP плохой, TTFB хороший. Где искать?**
   Ориентир: поздно обнаруженный ресурс (lazy, JS, CSS-фон), низкий приоритет, тяжёлый файл, блокирующие CSS и JS до отрисовки.
3. **Клик по фильтру даёт INP 600 мс. Что делать?**
   Ориентир: найти длинную задачу; показать отклик сразу, `yield`, тяжёлое в воркер или кусками, меньше DOM для перерисовки.
4. **Почему Lighthouse зелёный, а в поле плохо?**
   Ориентир: лаборатория — одна загрузка без взаимодействий на заданной машине; поле — слабые устройства, сети, INP за весь визит.
5. **Как не дать весу JS расти полгода незаметно?**
   Ориентир: бюджет на маршрут в CI, разделение кода, отчёт о размере бандла в PR.

## Источники

**Прочитать (20 минут)**

- [web.dev · Web Vitals](https://web.dev/articles/vitals) — метрики и пороги.
- [web.dev · Optimize INP](https://web.dev/articles/optimize-inp) — три части отклика и как их сократить.

**Справка**

- [web.dev · Optimize LCP](https://web.dev/articles/optimize-lcp) — четыре части LCP.
- [web.dev · Optimize CLS](https://web.dev/articles/optimize-cls)
- [web.dev · Optimize long tasks](https://web.dev/articles/optimize-long-tasks) — `scheduler.yield` и запасные варианты.
- [MDN · Performance API](https://developer.mozilla.org/en-US/docs/Web/API/Performance_API) — `PerformanceObserver` и типы записей.
- [GoogleChrome/web-vitals](https://github.com/GoogleChrome/web-vitals) — сбор метрик в поле.
