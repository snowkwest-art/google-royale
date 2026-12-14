---
id: sd-lists
status: draft
checked: 2026-12-14
---

# Списки и виртуализация

## Зачем на интервью

Длинный список есть почти в каждой задаче: лента, чат, почта, каталог, таблица. На глубине спрашивают, как держать тысячи элементов без тормозов и не терять позицию; по ответу видно, считаете ли вы узлы DOM и помните ли о клавиатуре и читалке.

## Ключевые идеи

- **Способ показа выбирают по масштабу.** Пагинация даёт адрес страницы и SEO, бесконечная прокрутка — поток без кликов, виртуализация ограничивает DOM при сотнях элементов. [web.dev · Virtualize large lists](https://web.dev/articles/virtualize-long-lists-react-window)
  - **Don't:** «сделаю виртуализацию» для 50 строк настроек — сложность и проблемы доступности без выигрыша.
  - **Do:** спросить «сколько элементов за сессию?»: десятки — обычный DOM, сотни и тысячи — окно, каталог — страницы в URL.
- **Подгрузку запускает наблюдатель, а не `scroll`.** Браузер сам асинхронно считает пересечения и зовёт колбэк, когда часовой вошёл в зону с запасом `rootMargin`. [MDN · Intersection Observer API](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API)
  - **Don't:** `onscroll` + `getBoundingClientRect()` на каждое событие — принудительная раскладка, рывки.
  - **Do:**
    ```ts
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !loading) loadNext(cursor);
    }, { rootMargin: '800px 0px' }).observe(sentinel);
    ```
- **Окно при разных высотах — оценка, измерение, префиксные суммы.** До рендера высота из оценки, после — из измерения; первый видимый элемент — бинарный поиск по префиксным суммам высот. [TanStack Virtual](https://tanstack.com/virtual/latest)
  - **Don't:** фиксированная высота строки для постов с картинками — элементы налезают, ползунок прыгает.
  - **Do:** `useVirtualizer({ count, estimateSize: () => 400, overscan: 3 })` и `measureElement` на строке.
- **`content-visibility: auto` — дешёвая половина виртуализации.** Браузер пропускает стиль, раскладку и отрисовку вне экрана, а DOM, Ctrl+F и читалка остаются. [web.dev · content-visibility](https://web.dev/articles/content-visibility)
  - **Don't:** `content-visibility: auto` без размера — элементы вне экрана схлопываются в 0, ползунок скачет.
  - **Do:** `contain-intrinsic-size: auto 400px` — `auto` запоминает последний измеренный размер.
- **Ключ — id сущности, не индекс.** При вставке в начало индексный ключ привязывает состояние строки (фокус, ввод, раскрытие) к чужому элементу. [React · Rendering lists](https://react.dev/learn/rendering-lists#keeping-list-items-in-order-with-key)
  - **Don't:** `key={i}` в чате — подгрузка старых сообщений сверху перемешивает черновики и раскрытые ответы.
  - **Do:** `key={m.id}`; у оптимистичного элемента — клиентский id, который сервер вернёт в ответе.
- **Позицию восстанавливают по якорю, не по пикселям.** После «назад» высоты и данные другие, `scrollTop` бесполезен. [MDN · History.scrollRestoration](https://developer.mozilla.org/en-US/docs/Web/API/History/scrollRestoration)
  - **Don't:** сохранить `scrollY` и перезагрузить ленту с первой страницы — пользователь оказывается не там.
  - **Do:** `scrollRestoration = 'manual'`, в `history.state` — `{ anchorId, offset }`, страницы в сторе, окно вокруг якоря.
- **Бесконечная лента — это `role="feed"`.** Паттерн APG: `article` с `aria-posinset`/`aria-setsize`, `aria-busy` на время подгрузки, Page Down / Page Up между статьями. [APG · Feed pattern](https://www.w3.org/WAI/ARIA/apg/patterns/feed/)
  - **Don't:** подвал под бесконечной лентой — до него не добраться ни мышью, ни клавиатурой.
  - **Do:** подвал — в меню или кнопка «Показать ещё» после N страниц; размер неизвестен — `aria-setsize="-1"`.

## Варианты и компромиссы

| Подход | Когда брать | Цена | Пример задачи |
|---|---|---|---|
| Пагинация, страница или курсор в URL | каталог, поиск, SEO, возврат к странице | клик на каждую страницу | [E-commerce Marketplace](../cards/w06-d2-e-commerce/design.md) |
| Бесконечная прокрутка + `content-visibility` | лента до ~100 элементов за сессию | DOM растёт, подвал недоступен | [News Feed](../cards/w05-d1-news-feed/design.md) |
| Виртуализация с измерением высот | сотни и тысячи элементов, длинные сессии | измерения, якорь, читалка и Ctrl+F видят только окно | [Masonry Image Feed](../cards/w06-d1-masonry-feed/design.md) |
| Обратный список (новое снизу) | чат, лог событий | подгрузка вверх без прыжков, «прилипание» к низу | [Chat Application](../cards/w07-d1-chat-app/design.md) |
| Окно по двум осям | тысячи строк и десятки колонок | `aria-rowcount`/`aria-rowindex`, фокус вне окна | [Data Table](../cards/w13-d2-data-table/design.md) |

**По умолчанию:** курсорная пагинация на сервере; на клиенте наблюдатель с запасом, `content-visibility` до сотни элементов, дальше окно с измерением высот и якорем для «назад».

## Ответ уровня L5

Фразы, которые можно сказать вслух:

1. "How many items does a user see in one session? Tens means plain DOM, thousands means virtualization."
2. "I'll trigger loading with an IntersectionObserver on a sentinel about one viewport ahead."
3. "Heights vary, so I estimate, measure after render, and binary-search prefix sums for the first visible item."
4. "For back navigation I store the first visible item's id and offset, not the scroll position."
5. "The feed follows the APG feed pattern, and the footer moves out of the infinite area."

| Слабо (L4) | L5 |
|---|---|
| «добавлю react-window» без расчёта | считает узлы DOM и память, выбирает порог |
| фиксированная высота строки | оценка, измерение, префиксные суммы |
| `scroll`-обработчик для подгрузки | наблюдатель с запасом, защита от двойной загрузки |
| про «назад» и читалку молчит | якорь в `history.state`, `role="feed"` |

## Частые ошибки

| Don't | Do | Почему |
|---|---|---|
| `offset` для живой ленты | курсор от последнего элемента | новые посты сдвигают смещения: дубли и пропуски |
| Вставить новые посты сверху, пока человек читает | буфер и плашка «N новых» | текст уезжает из-под глаз |
| Выбросить из окна строку с фокусом | держать её отрисованной | фокус падает на `body`, клавиатура теряет место |
| Грузить снова, пока часовой виден после ответа | флаг загрузки; `nextCursor: null` — конец | гонка, дубли, пустые запросы без конца |

## Проверь себя

1. **Когда пагинация лучше бесконечной прокрутки?**
   Ориентир: каталог и поиск: адрес страницы, SEO, возврат к месту, доступный подвал.
2. **Как найти первый видимый элемент при разных высотах?**
   Ориентир: префиксные суммы высот (оценка, потом измерение) и бинарный поиск по `scrollTop`, плюс запас.
3. **Что даёт `content-visibility: auto` и чего не даёт?**
   Ориентир: экономит стиль, раскладку и отрисовку вне экрана; число узлов и память DOM не уменьшает.
4. **Как вернуть пользователя на место после «назад»?**
   Ориентир: `scrollRestoration = 'manual'`, якорь `{ id, offset }` в `history.state`, страницы в сторе.
5. **Что видит читалка в виртуализированной ленте?**
   Ориентир: только окно; поэтому `aria-posinset`/`aria-setsize`, `aria-busy` и строка с фокусом в DOM.

## Источники

**Прочитать (20 минут)**

- [web.dev · Virtualize large lists with react-window](https://web.dev/articles/virtualize-long-lists-react-window) — окно, запас, когда нужно.
- [WAI-ARIA APG · Feed pattern](https://www.w3.org/WAI/ARIA/apg/patterns/feed/) — роли и клавиатура ленты.

**Справка**

- [MDN · Intersection Observer API](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API)
- [web.dev · content-visibility](https://web.dev/articles/content-visibility) — и `contain-intrinsic-size`.
- [TanStack Virtual](https://tanstack.com/virtual/latest) — headless-виртуализатор с измерением высот.
- [MDN · History.scrollRestoration](https://developer.mozilla.org/en-US/docs/Web/API/History/scrollRestoration)
