---
id: sd-component-api
status: draft
checked: 2026-12-14
---

# API компонента

## Зачем на интервью

В задаче-компоненте шаг «Интерфейсы» из [RADIO](./sd-radio.md) — это API: пропсы, события и части, которые получит команда-потребитель. По нему видно, думаете ли вы о потребителе, а не только о реализации.

## Ключевые идеи

- **Оба режима: контролируемый и неконтролируемый.** Компонент работает «из коробки» и подчиняется, когда команде нужно состояние в URL или сторе. [React · Controlled and uncontrolled](https://react.dev/learn/sharing-state-between-components#controlled-and-uncontrolled-components)
  - **Don't:** `<Dialog open={open} onClose={…} />` и только так — каждая команда пишет обёртку с `useState`.
  - **Do:** `open?` + `defaultOpen?` + `onOpenChange(open)`: нет `open` — состояние внутри, есть — снаружи.
- **Событие сообщает причину.** Причина позволяет потребителю решить, пропустить ли изменение, без нового пропа. Так устроен и нативный `<dialog>`: Escape шлёт отдельное событие `cancel`. [MDN · HTMLDialogElement: cancel event](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/cancel_event)
  - **Don't:** `onClose()` — Escape и клик по фону неразличимы, нельзя спросить «сохранить форму?».
  - **Do:**
    ```ts
    type Reason = 'escape' | 'overlay' | 'select';
    onOpenChange(open: boolean, details: { reason: Reason }): void
    ```
- **Доступность — часть контракта.** Роли, фокус и клавиатура живут внутри по паттерну WAI-ARIA; снаружи приходят только подписи. [APG · Menu Button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/)
  - **Don't:** `<Menu.Item onClick>` рендерит `div`, роль и стрелки — «на стороне команды»: каждая команда сделает по-своему или не сделает.
  - **Do:** компонент сам ставит `role="menu"`/`"menuitem"`, roving tabindex, Escape и возврат фокуса; потребитель передаёт `aria-label`.
- **Каждый проп — обязательство.** Добавить проп — минорная версия, убрать или изменить — мажорная. [Semantic Versioning](https://semver.org/)
  - **Don't:** `<Button primary danger small>` — флаги дают противоречивые сочетания, и каждый новый вид — ещё один булев проп.
  - **Do:** `variant: 'primary' | 'danger'`, `size: 'sm' | 'md'` — перечисление закрыто, типы ловят ошибки.
- **Выходы для стилей и интеграции.** `className`, атрибуты состояния и `ref` закрывают большинство просьб «добавьте проп» без форка. [Radix · Styling](https://www.radix-ui.com/primitives/docs/guides/styling)
  - **Don't:** `paddingTop`, `iconColor`, `headerBg` — API растёт под каждый экран.
  - **Do:** `className` на корень, `data-state="open"` для CSS `[data-state=open]`, `ref` на DOM-узел.
- **Состав частей повторяет разметку.** Когда команды раскладывают части по-разному, нужны составные части, а не всё более сложный конфиг. [React · Passing JSX as children](https://react.dev/learn/passing-props-to-a-component#passing-jsx-as-children)
  - **Don't:** `items={[{ label, icon, divider, submenu, badge }]}` — конфиг становится вторым языком разметки.
  - **Do:**
    ```tsx
    <Menu>
      <Menu.Item icon={<Copy />}>Копировать</Menu.Item>
      <Menu.Separator />
    </Menu>
    ```

## Варианты и компромиссы

| Подход | Когда брать | Цена | Пример задачи |
|---|---|---|---|
| Конфигурация и рендер-функция: `slides` + `renderSlide` | простой виджет, разметка почти не меняется | каждый новый вариант — новый проп | [Image Carousel](../cards/w02-d1-image-carousel/design.md) |
| Составные части: `<Menu><Menu.Item /></Menu>` | разметку собирают команды, состав меняется от экрана к экрану | общий контекст, правила вложенности, сложнее типы | [Dropdown Menu](../cards/w01-d1-dropdown-menu/design.md) |
| Headless: логика отдельно от разметки | одно поведение в нескольких обликах | разметку пишет потребитель и может сломать доступность | [Data Table](../cards/w13-d2-data-table/design.md) |
| Императивный SDK: `mount() → { open, close, destroy }` | встраивание на чужую страницу, не только React | жизненный цикл и версии вручную | [Streaming Chat Widget](../cards/ex-05-embeddable-streaming-chat/design.md) |

**По умолчанию:** составные части, оба режима, события с причиной. Конфигурация — для простого виджета, headless — для нескольких обликов, SDK — только для чужой страницы.

## Ответ уровня L5

Фразы, которые можно сказать вслух:

1. "I'll design the API from the consumer's side first: what does a product team write to use this?"
2. "It supports both controlled and uncontrolled modes, so it works out of the box and still lets a team own the state."
3. "Every change event carries a reason, so a team can veto closing an unsaved form without a new prop."
4. "Keyboard, focus and ARIA roles are built in and follow the WAI-ARIA pattern; consumers only provide labels."
5. "I'd keep the surface small: adding a prop later is cheap, removing one is a breaking change."

| Слабо (L4) | L5 |
|---|---|
| `isOpen` и `onClose` — и всё | оба режима, причины событий, составные части |
| набор булевых флагов под каждый случай | перечисления и выходы: `className`, `data-state`, `ref` |
| доступность «потом» | роли, фокус и клавиатура — часть контракта |
| API под одну страницу | думает о многих командах и об изменении API со временем |

## Частые ошибки

| Don't | Do | Почему |
|---|---|---|
| Пропсы повторяют внутреннее состояние: `activeIndex`, `isAnimating` | пропсы из сценариев потребителя: `value`, `onValueChange` | внутренности утекают в контракт, рефакторинг становится breaking change |
| Вызывать `onChange`, когда родитель сам поменял `value` | вызывать только на действие пользователя | родитель в ответ снова ставит `value` — цикл рендеров |
| `{...rest}` неизвестно на какой элемент | задокументировать: `rest` и `ref` уходят на корень | `aria-*` и обработчики оказываются не на том узле |
| Один `onEvent(type, payload)` на всё | отдельные типизированные колбэки | нет автодополнения и проверки типов, опечатка в строке молчит |
| Удалить проп в минорной версии | предупреждение в dev, codemod, удаление в мажорной | обновление «патча» ломает чужие экраны |

## Проверь себя

1. **Зачем компоненту одновременно `value` и `defaultValue`?**
   Ориентир: `defaultValue` — работа «из коробки» без состояния у потребителя, `value` + `onChange` — когда состояние нужно в URL или сторе.
2. **Команда просит не закрывать диалог, если форма не сохранена. Как это решает API?**
   Ориентир: `onOpenChange(false, { reason })` в контролируемом режиме: команда не меняет `open` и показывает подтверждение.
3. **Когда составные части лучше массива `items`?**
   Ориентир: когда разметка у экранов разная (иконки, разделители, вложенность) или пункт — не просто текст.
4. **Чем рискует headless-компонент и как это смягчить?**
   Ориентир: потребитель может сломать доступность; дать готовые части по умолчанию, проверки в dev-режиме и тесты с axe.
5. **Как убрать устаревший проп, не сломав десяток команд?**
   Ориентир: предупреждение в dev-режиме, codemod, удаление в следующей мажорной версии.

## Источники

**Прочитать (20 минут)**

- [WAI-ARIA Authoring Practices · Patterns](https://www.w3.org/WAI/ARIA/apg/patterns/) — роли и клавиатура для меню, диалога, карусели, таблицы.
- [React · Sharing state: controlled and uncontrolled](https://react.dev/learn/sharing-state-between-components#controlled-and-uncontrolled-components)

**Справка**

- [Radix Primitives · Composition](https://www.radix-ui.com/primitives/docs/guides/composition) — `asChild` и составные части.
- [Radix Primitives · Styling](https://www.radix-ui.com/primitives/docs/guides/styling) — `data-state` как выход для CSS.
- [MDN · HTMLDialogElement: cancel event](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/cancel_event)
- [Semantic Versioning](https://semver.org/) — когда изменение API считается breaking.
