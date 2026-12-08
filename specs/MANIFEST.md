# Project Manifest

Точка входа во все спецификации проекта.

## Project Overview

**Google L5 prep** — подготовка к алгоритмическим интервью Google L5 на JavaScript по 17-недельному плану (W0–W16, 14.12.2026 – 23.04.2027) для автора и учебной группы.

Состав:
- **Контент** (`content/`) — роадмап, карточки задач, конспекты по паттернам, контрольные точки. Контракт данных — `content/schema.ts`.
- **Инструменты** (`tools/`) — генерация роадмапа, проверка карточек и решений, сборники, раннер тестов.
- **Сайт** (`site/`, TASK-001) — статический SPA на GitHub Pages, только десктоп: роадмап, список задач, карточки, паттерны, КТ, прогресс в `localStorage`.

## Tech Stack

| Слой | Технологии |
|---|---|
| Контент | Markdown + YAML frontmatter, JSON; типы в TypeScript (`schema.ts`) |
| Инструменты | Node.js 24, ES modules, `yaml` |
| Сайт | Vite 8, React 19, TypeScript 6.0, React Router 8 (hash), unified (remark/rehype) — только при сборке, глобальные стили + CSS-переменные |
| Тесты | Vitest, Testing Library, Playwright, Lighthouse CI |
| Хостинг и CI | GitHub Pages, GitHub Actions, npm workspaces |

## Specifications

| Документ | Назначение | Last Updated |
|---|---|---|
| [architect-architecture.md](architect-architecture.md) | Архитектура: слои, правила зависимостей, ADR, сущности | 2026-12-08 (TASK-001, уточнения из плана) |
| [../tasks/TASK-001/writing-plans-plan.md](../tasks/TASK-001/writing-plans-plan.md) | План реализации TASK-001 (31 задача, TDD) | 2026-12-08 |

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
| TASK-001 · Сайт подготовки | Требования, дизайн, архитектура готовы | `tasks/TASK-001/requirements-analyst-requirements.md`, `tasks/TASK-001/brainstorming-design.md`, `specs/architect-architecture.md#task-001` |
