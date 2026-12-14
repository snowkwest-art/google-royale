---
id: sd-rendering
status: draft
checked: 2026-12-14
---

# Рендеринг

## Зачем на интервью

Вопрос «где рендерится страница» звучит на шаге архитектуры почти в каждой задаче-приложении. По ответу видно, выводите ли вы способ рендеринга из SEO, персонализации и метрик или просто называете фреймворк.

## Ключевые идеи

- **Способ рендеринга выбирают для каждого типа страниц.** У каталога, оформления заказа и личного кабинета разные требования к SEO, свежести и персонализации. [web.dev · Rendering on the Web](https://web.dev/articles/rendering-on-the-web)
  - **Don't:** "We'll use SSR for everything": личные страницы грузят сервер, а поиску не нужны.
  - **Do:** "Product pages: SSR cached on the CDN. Checkout: a client-rendered app, never cached."
- **SSR ускоряет первый экран, но за это платят TTFB и гидратацией.** HTML собирается до первого байта, а кнопки оживают только после загрузки JS. [web.dev · Time to First Byte](https://web.dev/articles/ttfb)
  - **Don't:** SSR и бандл на мегабайт: страница уже видна, а клики до конца гидратации ждут или теряются, и INP плохой.
  - **Do:** SSR плюс разбиение кода по маршрутам; виджеты ниже первого экрана гидратировать позже.
- **Медленные данные не должны задерживать первый байт.** Streaming SSR сразу отдаёт оболочку страницы, а медленные блоки дописывает в тот же ответ, когда их данные готовы. [React · renderToPipeableStream](https://react.dev/reference/react-dom/server/renderToPipeableStream)
  - **Don't:** `await Promise.all([product(), reviews(), recs()])` перед рендером: TTFB равен времени самого медленного сервиса.
  - **Do:**
    ```tsx
    <Product data={product} />
    <Suspense fallback={<ReviewsSkeleton />}>
      <Reviews productId={id} />
    </Suspense>
    ```
- **Персональные данные в общий HTML не попадают.** HTML из кеша CDN получают все пользователи, поэтому корзину и имя загружают на клиенте отдельным запросом. [MDN · Cache-Control](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cache-Control)
  - **Don't:** отрендерить имя и корзину в HTML с `Cache-Control: public, s-maxage=300`: CDN отдаст чужую корзину.
  - **Do:** общий HTML с `public, s-maxage`; личное — запросом с клиента, `private` или `no-store`.
- **Гидратация — плата за интерактивность, и платить стоит только за интерактивные части.** Острова гидратируют отдельные виджеты, а код серверных компонентов в браузер не попадает. [Astro · Islands architecture](https://docs.astro.build/en/concepts/islands/)
  - **Don't:** гидратировать всю статью ради кнопки «лайк»: JS тратится на статичный текст.
  - **Do:** статья — HTML без JS, «лайк» — остров. В React: [Server Components](https://react.dev/reference/rsc/server-components), а клиентский только `<LikeButton>` с `'use client'`.
- **То, что должно индексироваться, должно быть в HTML.** Google выполняет JS отдельным этапом после сканирования, и до этого этапа страница ждёт в очереди. [Google Search Central · JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)
  - **Don't:** "Google runs JavaScript, so CSR is fine for the catalog": индексация откладывается, а превью ссылок в мессенджерах JS обычно не выполняют.
  - **Do:** SSR или SSG для страниц, на которые приходят из поиска; `<title>`, meta и канонический URL — в HTML ответа.

## Варианты и компромиссы

| Подход | Когда брать | Цена | Пример задачи |
|---|---|---|---|
| CSR: пустой HTML и приложение на JS | всё за логином, SEO не нужен, длинные сессии | LCP ждёт бандл и API | [Email Client](../cards/w07-d2-email-client/design.md) |
| SSG и пересборка по событию | HTML одинаков для всех, страниц немного, меняются редко | свежесть равна времени пересборки; нужен планировщик и сброс кеша | [Restaurant Chain Website](../cards/ex-01-restaurant-website/design.md) |
| SSR или ISR с кешем на CDN + клиентские острова | много индексируемых страниц, общий HTML и личные вставки | два источника данных: цена в HTML и на клиенте может разойтись | [E-commerce Marketplace](../cards/w06-d2-e-commerce/design.md) |
| Streaming SSR | SEO плюс зависимости разной скорости | статус ответа уходит вместе с оболочкой, поздняя ошибка его не изменит | [Travel Booking Search](../cards/w08-d2-travel-booking-search/design.md) |
| SSR первого экрана, дальше CSR | личная лента, важен LCP, дальше живая подгрузка | гидратация; данные первого экрана идут дважды | [News Feed](../cards/w05-d1-news-feed/design.md) |

**По умолчанию:** страницы из поиска — SSR или SSG с кешем на CDN, личное — с клиента; за логином — CSR с лёгкой оболочкой. Streaming — если у страницы есть медленные зависимости.

## Ответ уровня L5

Фразы, которые можно сказать вслух:

1. "Rendering is a per-page decision: let me list the page types and what each needs — SEO, freshness, personalization."
2. "Product pages are the same for everyone, so I'd render them on the server and cache them on the CDN; the cart and the user's name load on the client."
3. "SSR helps LCP but costs TTFB and hydration, so I'd stream the shell and hydrate below-the-fold widgets later."
4. "Behind login there's no SEO, so a client-rendered app with a small shell is enough."
5. "I'd watch TTFB, LCP and INP at the 75th percentile from real users, split by page type."

| Слабо (L4) | L5 |
|---|---|
| «SSR для SEO» | тип страницы → SEO, свежесть, персонализация → способ рендеринга |
| SSR считается бесплатным | называет цену: TTFB, CPU сервера, гидратация |
| личные данные в общем HTML | общий HTML на CDN, личное — с клиента |
| «страница быстрая» | LCP ≤ 2,5 с и INP ≤ 200 мс на p75, TTFB отдельно ([web.dev · Web Vitals](https://web.dev/articles/vitals)) |

## Частые ошибки

| Don't | Do | Почему |
|---|---|---|
| `Date.now()`, `Math.random()`, `window` в рендере | значение приходит с сервера в данных или вычисляется в эффекте | разметка сервера и клиента расходится, React перерисует часть страницы |
| Вложить в HTML весь ответ API для гидратации | передать только то, что нужно первому экрану | данные идут дважды, HTML растёт |
| SSR на каждый запрос для одинаковых страниц | кеш на CDN с `s-maxage` и `stale-while-revalidate` или ISR | CPU на каждый просмотр, TTFB растёт под нагрузкой |
| Индексировать каждую комбинацию фильтров | канонический URL, `noindex` для узких комбинаций | тысячи дублей, поисковик тратит обход не на те страницы |
| Мерить только в Lighthouse | полевые данные: RUM и CrUX, p75 по типам страниц | лаборатория не видит медленных телефонов и сетей |

## Проверь себя

1. **Почему SSR может ухудшить TTFB и при этом улучшить LCP?**
   Ориентир: сервер собирает HTML до первого байта, зато браузер рисует контент сразу, не дожидаясь JS и запросов к API.
2. **Страница товара: описание, фото, цена, наличие, корзина. Что идёт в HTML на CDN, что — с клиента?**
   Ориентир: описание, фото, «цена от» — в общем HTML; актуальная цена, наличие, корзина — острова на клиенте с коротким TTL.
3. **Когда SSG лучше SSR?**
   Ориентир: HTML одинаков для всех, страниц немного, изменения редкие и по событиям; пересборка дешевле постоянно работающего сервера.
4. **В streaming SSR сервис отзывов упал после отправки оболочки. Что увидит пользователь и какой будет статус?**
   Ориентир: статус 200 уже отправлен; граница Suspense покажет запасной блок или клиент попробует отрендерить его сам.

## Источники

**Прочитать (20 минут)**

- [web.dev · Rendering on the Web](https://web.dev/articles/rendering-on-the-web) — CSR, SSR, SSG, гидратация и их цена в метриках.

**Справка**

- [React · renderToPipeableStream](https://react.dev/reference/react-dom/server/renderToPipeableStream) — streaming SSR, Suspense, статус ответа.
- [Astro · Islands architecture](https://docs.astro.build/en/concepts/islands/)
- [Google Search Central · JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) — как Google сканирует, рендерит и индексирует JS.
- [web.dev · Time to First Byte](https://web.dev/articles/ttfb) — пороги TTFB и что в него входит.
