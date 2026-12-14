---
id: sd-state
status: draft
checked: 2026-12-14
---

# Состояние

## Зачем на интервью

На шаге «Модель данных» интервьюер ждёт ответа, где живёт каждое состояние и кто им владеет. Ошибка всплывает дальше: копии расходятся, фильтры теряются при «назад», клик перерисовывает весь экран.

## Ключевые идеи

- **Сначала классифицировать.** Серверное, URL, локальное UI, глобальное клиентское и форма — у каждого свой владелец и срок жизни. [TanStack Query · Does this replace client state?](https://tanstack.com/query/latest/docs/framework/react/guides/does-this-replace-client-state)
  - **Don't:** "Everything goes into the global store." — ответы сервера, открытость меню и черновик в одной куче.
  - **Do:** "Server data goes in the query cache, filters in the URL, open state in the component, session in a small global store."
- **Серверное состояние — копия с владельцем и сроком.** Клиент им не владеет: нужен кеш со свежестью, повторами и инвалидацией, подробнее — [Клиентский кеш](./sd-client-cache.md). [TanStack Query · Overview](https://tanstack.com/query/latest/docs/framework/react/overview)
  - **Don't:** `useEffect(() => { fetch('/user').then(setUser) }, [])` в каждом экране — ни кеша, ни повторов, копии расходятся.
  - **Do:** `useQuery({ queryKey: ['user', id], queryFn })` — один кеш на всё приложение.
- **Чем делятся и что переживает перезагрузку — в URL.** Ссылка воспроизводит экран, «назад» работает. [MDN · URLSearchParams](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams)
  - **Don't:** фильтры в `useState` — перезагрузка и «назад» их теряют.
  - **Do:** URL — источник правды; `replaceState` на каждый символ ввода, `pushState` на значимый шаг; параметры в каноническом порядке.
- **Производное вычислять, а не хранить.** Каждая сохранённая копия требует синхронизации и рано или поздно расходится. [React · Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure)
  - **Don't:** `useEffect(() => setVisible(items.filter(match)), [items, match])` — лишний рендер и кадр со старым списком.
  - **Do:** `const visible = items.filter(match);` при рендере; `useMemo` — если замер показал, что дорого.
- **Сущности — по id и один раз.** Нормализованный стор: `byId` и списки id; выбранное — id, а не копия объекта. [Redux · Normalizing State Shape](https://redux.js.org/usage/structuring-reducers/normalizing-state-shape)
  - **Don't:** `selected: { id: 7, title: 'Отчёт' }` — после переименования выбранный элемент показывает старое название.
  - **Do:** `cards: { byId, ids }` и `selectedId: 7`; объект берётся из стора при рендере.
- **Локальное — как можно ниже.** Состояние рядом с читателем перерисовывает только его и сбрасывается вместе с ним. [React · Sharing State Between Components](https://react.dev/learn/sharing-state-between-components)
  - **Don't:** `isMenuOpen` в глобальном сторе — открытие меню будит подписчиков, а состояние переживает уход со страницы.
  - **Do:** `useState` в меню; поднимать до ближайшего общего родителя, когда значение нужно соседу.
- **Оптимистичное обновление: применить сразу, откатить при ошибке.** Нужны снимок для отката и сверка с ответом сервера. [TanStack Query · Optimistic Updates](https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates)
  - **Don't:** поменять стор и не смотреть на ответ — при ошибке интерфейс врёт, что лайк поставлен.
  - **Do:** `cancelQueries` → снимок → применить → при ошибке вернуть снимок → после ответа инвалидировать

## Варианты и компромиссы

| Подход | Когда брать | Цена | Пример задачи |
|---|---|---|---|
| Кеш серверных данных: TanStack Query, Apollo | всё, что пришло с сервера | ключи, сроки свежести, инвалидация | [News Feed](../cards/w05-d1-news-feed/design.md) |
| URL как источник правды | фильтры, сортировка, страница, вкладка | сериализация, валидация, история | [Travel Booking Search](../cards/w08-d2-travel-booking-search/design.md) |
| Локальное состояние и форма | открыт ли список, ввод, черновик до отправки | не видно снаружи | [E-commerce Marketplace](../cards/w06-d2-e-commerce/design.md) |
| Нормализованный клиентский стор и очередь операций | частые правки, оптимистичность, реалтайм | слияние, откат, конфликты пишете сами | [Kanban Board](../cards/ex-17-kanban-board/design.md) |

**По умолчанию:** серверное — в кеше запросов, разделяемое — в URL, остальное — локально. Глобальный стор — для сессии и настроек или когда клиент сам источник правды: доска, редактор.

## Ответ уровня L5

Фразы, которые можно сказать вслух:

1. "Let me classify the state first: server cache, URL, local UI, global client state and forms."
2. "Server data isn't owned by the client; it's a cache with a freshness policy, so it goes in the query cache, not in a global store."
3. "Filters, sort and page live in the URL, so links, reload and the back button just work."
4. "Anything derivable I compute during render instead of storing a second copy."
5. "Entities are normalized by id; selection is an id, not a copy of the object."
6. "Likes are optimistic: apply now, keep a snapshot, roll back on error and reconcile with the server response."

| Слабо (L4) | L5 |
|---|---|
| всё в одном глобальном сторе | у каждого вида состояния свой владелец |
| копирует ответы сервера в стор через `useEffect` | кеш запросов с ключами и инвалидацией |
| фильтры в компоненте | фильтры в URL, канонический порядок |
| хранит отфильтрованную копию списка | вычисляет при рендере |

## Частые ошибки

| Don't | Do | Почему |
|---|---|---|
| Скопировать проп в состояние: `useState(props.value)` | читать проп напрямую; для сброса — `key` | состояние не следит за пропом и показывает первое значение |
| Сбрасывать форму в `useEffect` при смене `userId` | `<ProfileForm key={userId} />` | лишний рендер со старыми данными |
| Флаги `isLoading`, `isError`, `isSuccess` по отдельности | одно поле `status` с перечислением | возможны невозможные сочетания: загрузка и ошибка сразу |
| Черновик формы в кеше серверных данных | черновик — в форме, в кеш — ответ после сохранения | фоновое обновление перетирает ввод |
| Один контекст на всё приложение | разделить контексты или стор с селекторами | любое изменение перерисовывает всех потребителей |

## Проверь себя

1. **Куда положить: выбранную вкладку, профиль пользователя, открыт ли тултип, тему, текст комментария?**
   Ориентир: URL; кеш запросов; локально; глобальный стор и `localStorage`; локально в форме.
2. **Почему не хранить `filteredItems` в состоянии?**
   Ориентир: это производное от `items` и фильтра; копия расходится и стоит лишнего рендера.
3. **Когда нормализованный стор оправдан?**
   Ориентир: одна сущность в нескольких местах и часто меняется — лайк, «прочитано», карточка на доске; иначе хватит кеша по запросу.
4. **Оптимистичный лайк, сервер вернул ошибку. Что видит пользователь?**
   Ориентир: откат к снимку и короткое сообщение об ошибке.
5. **Когда клиентский стор — источник правды, а не кеш?**
   Ориентир: редактор и доска: клиент применяет операции первым, сервер упорядочивает и рассылает; см. [Совместное редактирование](./sd-collab.md).

## Источники

**Прочитать (20 минут)**

- [React · Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure) — без дублей, противоречий и производного.
- [React · You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect) — вычислять при рендере, сброс через `key`.

**Справка**

- [TanStack Query · Does this replace client state?](https://tanstack.com/query/latest/docs/framework/react/guides/does-this-replace-client-state)
- [TanStack Query · Optimistic Updates](https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates)
- [Redux · Normalizing State Shape](https://redux.js.org/usage/structuring-reducers/normalizing-state-shape)
- [React · useOptimistic](https://react.dev/reference/react/useOptimistic)
