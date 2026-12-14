---
id: sd-a11y-i18n
status: draft
checked: 2026-12-14
---

# Доступность и i18n

## Зачем на интервью

У продукта для миллиардов людей доступность и локализация — требования по умолчанию, и интервьюер ждёт, что вы назовёте их сами на шаге требований. По ответу видно, проектируете ли вы для клавиатуры, читалки и арабского языка сразу или оставляете «на потом».

## Ключевые идеи

- **Сначала семантический HTML, ARIA — только где нет элемента.** Нативный элемент даёт роль, фокус и клавиатуру даром; неверная ARIA хуже никакой. [APG · Read Me First](https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/)
  - **Don't:** `<div onClick>` как кнопка — нет фокуса, Enter/Space и роли.
  - **Do:** `<button>`, `<a href>`, `<dialog>`, `<label>`; паттерн APG — для combobox, grid, tree.
- **Фокус переносят явно и не теряют.** После открытия, закрытия и навигации фокус должен оказаться там, где продолжается работа, и быть виден. [WCAG 2.2 · Focus Not Obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)
  - **Don't:** удалить строку с фокусом или сменить маршрут SPA без переноса — фокус на `body`, читалка молчит.
  - **Do:** `dialog.showModal()` (фокус внутрь, фон инертен), при закрытии — на кнопку-открыватель; после навигации — `h1` с `tabindex="-1"` и `focus()`.
- **Всё делается с клавиатуры, включая перетаскивание.** WCAG 2.2 требует способ без перетаскивания (2.5.7) и цель не меньше 24×24 CSS px (2.5.8). [WCAG 2.2 · Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)
  - **Don't:** карточки канбана двигаются только мышью — клавиатура и switch-устройства отрезаны.
  - **Do:** Space — взять, стрелки — двигать, Space — положить, Escape — отмена; результат объявляется.
- **Асинхронные изменения объявляет live-регион.** Регион должен быть в DOM до изменения текста; `role="status"` вежлив, `role="alert"` перебивает. [MDN · aria-live](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-live)
  - **Don't:** отрендерить `<div aria-live="polite">5 результатов</div>` вместе с текстом — многие читалки не объявят.
  - **Do:** пустой `<div role="status">` с первого рендера, после ответа — `status.textContent = '5 результатов'`; `alert` — только для ошибок.
- **Контраст и движение — проверяемые требования.** Текст — 4,5:1, крупный текст и элементы интерфейса — 3:1; анимации отключаются по системной настройке. [MDN · prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)
  - **Don't:** светло-серый текст на белом и параллакс без выключателя — нечитаемо, у части людей вызывает тошноту.
  - **Do:** токены цветов с проверенным контрастом; `@media (prefers-reduced-motion: reduce) { .carousel { scroll-behavior: auto; } }`.
- **Числа, даты и множественное число — через Intl и ICU.** В русском четыре категории плюралов (one, few, many, other), в арабском шесть; формат дат и чисел зависит от локали. [MDN · Intl.PluralRules](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/PluralRules)
  - **Don't:** `n + ' файл' + (n > 1 ? 'ов' : '')` — «2 файлов», «21 файлов».
  - **Do:**
    ```text
    {n, plural,
      one {# файл} few {# файла}
      many {# файлов} other {# файла}}
    ```
    и `new Intl.DateTimeFormat(locale, { timeZone }).format(date)`.
- **RTL и длинный текст — логические свойства и гибкая вёрстка.** `margin-inline-start` сам зеркалится при `dir="rtl"`; перевод бывает заметно длиннее оригинала. [MDN · CSS logical properties](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values)
  - **Don't:** `margin-left`, `text-align: left`, кнопка шириной 120px — в арабском вёрстка не зеркалится, в немецком текст обрезан.
  - **Do:** `<html lang="ar" dir="rtl">`, `padding-inline`, `text-align: start`, `dir="auto"` для текста пользователей, ширина по содержимому.

## Варианты и компромиссы

| Подход | Когда брать | Цена | Пример задачи |
|---|---|---|---|
| Нативные элементы + подписи | кнопки, формы, диалоги, контролы плеера | стилизация части элементов ограничена | [Video Player with Captions](../cards/w11-d1-video-player-captions/design.md) |
| Паттерн APG на ARIA | нет нативного аналога: combobox, menu, tree | клавиатура и состояния вручную, проверка читалками | [Search Autocomplete](../cards/w04-d1-autocomplete/design.md) |
| Grid с roving tabindex + `aria-rowcount` | таблица или сетка с виртуализацией | фокус ячейки вне окна, много клавиш | [Data Table](../cards/w13-d2-data-table/design.md) |
| Клавиатурная альтернатива жесту | перетаскивание, рисование | отдельный режим и объявления | [Kanban Board](../cards/ex-17-kanban-board/design.md) |
| Intl + ICU-сообщения, данные в UTC | даты, часовые пояса, плюралы, валюты | каталоги переводов, загрузка по локали | [Calendar Event Conflicts](../cards/ex-13-calendar-conflicts/design.md) |

**По умолчанию:** нативный HTML, APG там, где его нет; фокус и live-регионы в дизайне состояний; строки — ICU-сообщения, форматирование — Intl, вёрстка — логические свойства.

## Ответ уровня L5

Фразы, которые можно сказать вслух:

1. "Accessibility and localization are requirements from the start: keyboard, screen readers, RTL and plurals."
2. "I'll use native elements first and follow the APG pattern only where HTML has no equivalent."
3. "Async results are announced through a status region that is already in the DOM."
4. "Every drag interaction has a keyboard alternative, which WCAG 2.2 requires."
5. "Strings are ICU messages, numbers and dates go through Intl, and the layout uses logical properties for RTL."

| Слабо (L4) | L5 |
|---|---|
| «добавим aria-label» | семантика, фокус, клавиатура, объявления |
| доступность «в конце, если успеем» | названа на шаге требований, проверка axe и читалками |
| i18n = перевод строк | плюралы, даты, часовые пояса, RTL, длина текста |

## Частые ошибки

| Don't | Do | Почему |
|---|---|---|
| `tabindex="3"` | порядок DOM = визуальный, `tabindex` только 0 и -1 | ломает порядок табуляции всей страницы |
| `outline: none` без замены | заметный стиль на `:focus-visible` | клавиатурный пользователь не видит, где он |
| Placeholder вместо подписи | `<label>` или `aria-labelledby` | исчезает при вводе, слабый контраст |
| Ошибка только красным цветом | текст, `aria-invalid`, `aria-describedby` | не видят дальтоники и читалка |
| `t('Hello') + name + t('!')` | `t('greeting', { name })` | порядок слов в языках разный |

## Проверь себя

1. **Когда нужна ARIA, а когда достаточно HTML?**
   Ориентир: HTML, пока есть нативный элемент; ARIA — для виджетов без аналога, по паттерну APG.
2. **Куда переходит фокус после закрытия диалога и после смены маршрута?**
   Ориентир: на элемент, открывший диалог; после маршрута — на заголовок страницы с `tabindex="-1"`.
3. **Почему live-регион не объявил результат?**
   Ориентир: появился в DOM вместе с текстом; регион должен существовать заранее, меняется только содержимое.
4. **Как вывести «5 файлов» на русском и арабском?**
   Ориентир: ICU plural по категориям `Intl.PluralRules`: в русском one/few/many/other, в арабском шесть.
5. **Что сломается при переходе на RTL и как это предотвратить?**
   Ориентир: физические отступы, выравнивание, стрелки; логические свойства, `dir`, зеркальные иконки.

## Источники

**Прочитать (20 минут)**

- [W3C · What's New in WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) — новые критерии: фокус, перетаскивание, размер цели.
- [WAI-ARIA APG · Patterns](https://www.w3.org/WAI/ARIA/apg/patterns/) — роли и клавиатура виджетов.

**Справка**

- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [MDN · aria-live](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-live)
- [MDN · Intl](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl) — даты, числа, плюралы, сортировка.
- [MDN · CSS logical properties and values](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values)
- [ICU · Formatting Messages](https://unicode-org.github.io/icu/userguide/format_parse/messages/) — синтаксис `plural` и `select`.
