# Project Manifest

Точка входа во все спецификации проекта.

## Project Overview

**Google L5 prep** — подготовка к алгоритмическим интервью Google L5 на JavaScript по 17-недельному плану (W0–W16, 14.12.2026 – 23.04.2027) для автора и учебной группы.

Состав:
- **Контент** (`content/`) — роадмап, карточки задач, ступени по желанию (`content/ladder/`), конспекты по паттернам, контрольные точки. Контракт данных — `content/schema.ts`.
- **Инструменты** (`tools/`) — генерация роадмапа, проверка карточек и решений, сборники, раннер тестов.
- **Сайт** (`site/`, TASK-001) — статический SPA на GitHub Pages, только десктоп: роадмап, список задач, карточки, паттерны, КТ, прогресс в `localStorage`.

## Tech Stack

| Слой | Технологии |
|---|---|
| Контент | Markdown + YAML frontmatter, JSON; типы в TypeScript (`schema.ts`) |
| Инструменты | Node.js 24, ES modules, `yaml` |
| Сайт | Vite 8, React 19, TypeScript 6.0, React Router 8 (hash), unified (remark/rehype) — только при сборке, глобальные стили + CSS-переменные |
| Редактор кода | CodeMirror 6 (`@codemirror/*` без `basicSetup`), Web Worker (module) — TASK-005 |
| Тесты | Vitest, Testing Library, Playwright, Lighthouse CI |
| Хостинг и CI | GitHub Pages, GitHub Actions, npm workspaces |

## Specifications

| Документ | Назначение | Last Updated |
|---|---|---|
| [architect-architecture.md](architect-architecture.md) | Архитектура: слои, правила зависимостей, ADR, сущности, ступени, дизайн-система | 2026-12-10 (раздел 14: TASK-005, ADR-010–012) |
| [../tasks/TASK-001/writing-plans-plan.md](../tasks/TASK-001/writing-plans-plan.md) | План реализации TASK-001 (31 задача, TDD) | 2026-12-08 |
| [../tasks/TASK-005/writing-plans-plan.md](../tasks/TASK-005/writing-plans-plan.md) | План реализации TASK-005: режим решения (21 задача, TDD) | 2026-12-10 |
| [frontend-design-spec.md](frontend-design-spec.md) | Дизайн-система «Полевой журнал»: токены, типографика, навигация, компоненты, экраны | 2026-12-09 (TASK-002, TASK-003) |
| [../tasks/TASK-002/frontend-design-audit.md](../tasks/TASK-002/frontend-design-audit.md) | Аудит дизайна: навигация, UX, визуальная система (35 находок) | 2026-12-09 |

Шаблон `spec-desc.md`, на который ссылается навык `architect`, в репозитории отсутствует. Структура `architect-architecture.md` задана в его вступлении.

## Key Decisions

| Решение | Где | Задача |
|---|---|---|
| Статический SPA, без бэкенда | ADR-001 | TASK-001 |
| Контент компилируется Vite-плагином при сборке, в клиент идёт готовый HTML | ADR-002 | TASK-001 |
| Hash-роутинг; внутристраничные якоря `#id` запрещены | ADR-003 | TASK-001 |
| Прогресс — журнал попыток в `localStorage`, статус вычисляется | ADR-004 | TASK-001 |
| npm workspaces `tools` + `site` | ADR-005 | TASK-001 |
| LF во всём репозитории (`.gitattributes`) | ADR-006 | TASK-001 |
| Деплой через GitHub Actions с гейтами контента и тестов | ADR-007 | TASK-001 |
| Ступени по желанию: вне плана и КТ, все уровни открыты, «Пропустить» ничего не отмечает | architect-architecture.md §11 | TASK-001 |
| Ступени в календаре как «доп.»: предложенный день по правилу (`domain/extras.ts`), не дата плана; главные задачи с чернильной полосой | architect-architecture.md §13 | TASK-003 |
| Run / Submit не пишет в журнал попыток; Submit только показывается рядом с исходом | ADR-010 | TASK-005 |
| `tests.json` идёт в клиент сырым, `$gen` раскрывается в воркере; `hasTests` в индексе | ADR-011 | TASK-005 |
| `localStorage` только через `progress/storage.ts`; код пользователя — отдельный ключ `gprep.code`, стартовый код в нём и в экспорте не хранится | ADR-012 | TASK-005 |
| Режим решения — вторая страница фичи `features/problem/solve/`, CodeMirror 6 без подсказок, код в Web Worker | architect-architecture.md §14 | TASK-005 |
| Дизайн-система «Полевой журнал»: у каждого цвета одна роль (ручка, маркер, статусы), статус = форма + цвет | frontend-design-spec.md | TASK-002 |
| Самохостинг шрифтов: Golos Text, Source Serif 4, JetBrains Mono (`@fontsource`) | frontend-design-spec.md | TASK-002 |
| Навигация: «Эта неделя» + «Все недели» вместо полного дерева, единая ContextBar, маршрут из 17 станций | frontend-design-spec.md | TASK-002 |

## Modules

| Модуль | Путь | Назначение |
|---|---|---|
| content | `content/` | Данные плана; источник истины |
| tools | `tools/` | Генерация и проверка контента |
| site / build | `site/build/` | Компиляция контента для сайта (только Node) |
| site / app | `site/src/` | SPA: `app/`, `features/*`, `ui/`, `content/`, `progress/`, `domain/` |

## Tasks

| Задача | Статус | Документы |
|---|---|---|
| TASK-001 · Сайт подготовки | Реализовано (+ ступени по желанию внутри паттернов) | `tasks/TASK-001/requirements-analyst-requirements.md`, `tasks/TASK-001/brainstorming-design.md`, `specs/architect-architecture.md#task-001` |
| TASK-002 · Аудит и дизайн-система | Внедрено в `site/`, код-ревью пройдено, готово к деплою | `tasks/TASK-002/frontend-design-audit.md`, `tasks/TASK-002/frontend-design-preview.html`, `specs/frontend-design-spec.md`, `tasks/TASK-002/code-reviewer-report.md` |
| TASK-003 · Доп. задачи в календаре и роадмапе | Реализовано | `tasks/TASK-003/brainstorming-design.md`, `specs/architect-architecture.md#13-task-003-дополнительные-задачи-в-календаре-и-роадмапе-выделение-главных-2026-12-09` |
| TASK-004 · Ступени для matrix и W5–W10 | В работе: пакет 0 и matrix готовы, W5–W10 — пакетами по неделям | `tasks/TASK-004/brainstorming-design.md`, `tasks/TASK-004/writing-plans-plan.md` |
| TASK-005 · Режим решения: редактор, Run / Submit, свои тесты | Реализовано | `tasks/TASK-005/brainstorming-design.md`, `tasks/TASK-005/writing-plans-plan.md`, `specs/architect-architecture.md` §14 |
