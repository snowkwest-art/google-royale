---
id: ex-23
slug: coding-judge
title: Online Coding Judge
week: extra
tier: extra
level: L2
timer: 45
evidence: B
evidence_note: отчёт SWE в Google на PracHub (онсайт, май 2026); на странице только темы — требования и числа наши
theory: [sd-backend-2, sd-backend-3, sd-security, sd-realtime]
related:
  algorithms: [W3 очередь, W7 куча, W2 сортировки и компаратор]
sources:
  - title: PracHub · Design an online coding judge platform
    url: https://prachub.com/interview-questions/design-an-online-coding-judge-platform
    used: список тем пересказан своими словами
---

# Online Coding Judge

## Задача

### Prompt

> Design an online judge where people solve programming problems: they submit code in one of several languages, the system compiles and runs it against hidden tests under time and memory limits, and returns a verdict. The platform also hosts timed contests with tens of thousands of participants and a live leaderboard; most submissions arrive in the last minutes. Code is untrusted. Cover the submission pipeline, sandboxed execution, fair and repeatable time measurement, capacity planning and autoscaling for contest peaks, and the leaderboard.

### Requirements given

- Submit code in several languages; compile, run against tests, return a verdict and per-test details.
- Secure multi-tenant execution of untrusted code.
- Contests with live leaderboards and a submission spike at the end.
- Capacity planning, queueing and autoscaling; trade-offs between performance, cost and operations.

### Out of scope

- Problem authoring tools.
- Plagiarism detection in depth (follow-up).

### Как это может звучать в Google

Постановка из отчёта кандидата (доверие B); пересказана своими словами.

- *Design an online coding judge platform: secure multi-tenant execution, capacity planning, queueing and autoscaling.* (PracHub, онсайт)
- *A contest ends in ten minutes and the queue is growing. What happens?*

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | языки, лимиты, размеры контестов, правила рейтинга | требования |
| 5–10 | Оценки | отправки в секунду, CPU на отправку, пик контеста | расчёт |
| 10–17 | Архитектура | API отправок → очередь с приоритетами → судейские воркеры в песочницах → вердикты → табло | схема |
| 17–22 | Модель данных и API | отправка, тест-результаты, контест | таблицы |
| 22–42 | Глубина | очередь и автомасштабирование, песочница и измерение времени, тесты и вердикты, табло контеста, честность | путь отправки |
| 42–45 | Итог | метрики, follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Сколько отправок? | ёмкость | 1 млн в день; контест на 50 тыс. участников |
| Языки и лимиты? | песочница | C++, Java, Python, Go; 1–5 с, 256 МБ |
| Сколько тестов на задачу? | CPU на отправку | 20–100 |
| Правила контеста? | табло | ICPC: решённые, затем штраф |
| Нужен ли мгновенный вердикт? | очередь | в контесте ≤ 30 с, в практике — до минуты |

### Требования и оценки

**Функциональные**

1. Отправка кода, компиляция, прогон тестов, вердикт (OK, неверный ответ, превышение времени/памяти, ошибка выполнения, ошибка компиляции).
2. Детали: первый упавший тест (кроме скрытых данных), время и память.
3. Контесты: регистрация, задачи, табло в реальном времени, заморозка в конце.

**Нефункциональные**

1. Изоляция: код не видит тесты других задач, сеть, хост и соседей.
2. Повторяемость: одна и та же программа получает тот же вердикт и близкое время.
3. Вердикт в контесте ≤ 30 с p95 даже в пиковые минуты.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Обычный поток | 1 млн/день ≈ 12/с | ~600 CPU-секунд в секунду при 50 тестах × 1 с |
| Пик контеста | 50 тыс. × 2 отправки в последние 10 мин ≈ 170/с | ~8500 ядер на пике — заранее прогретый пул |
| Тесты | 100 задач × 100 тестов × 10 МБ ≈ 100 ГБ | кэш тестовых данных на воркерах |
| Табло | 50 тыс. строк, обновление на каждый вердикт | инкрементальное ранжирование, раздача через CDN или push |

**Вне скоупа:** авторские инструменты, детальный антиплагиат.

### Архитектура

```mermaid
flowchart LR
  U[Browser: editor, submit, live verdict] --> API[Submission API: auth, rate limits, store code]
  API --> Q[Priority queues: contest > practice, per-tenant fairness]
  Q --> W[Judge workers: sandbox per run, compile once, run tests]
  W --> TD[(Test data cache, read-only mount)]
  W --> RES[(Submissions DB: verdicts, per-test results)]
  RES --> EV[Verdict events]
  EV --> U
  EV --> SB[Scoreboard service: incremental ranking, freeze]
  SB --> CDN[Scoreboard snapshots via CDN + push]
  AS[Autoscaler: queue depth, contest schedule] --> W
```

| Часть | Ответственность |
|---|---|
| Submission API | приём, лимиты частоты, хранение кода, идемпотентность |
| Очереди | приоритет контестов, честность между пользователями, видимость позиции |
| Judge workers | песочница на запуск, компиляция один раз, прогон тестов, ранняя остановка |
| Test data cache | тесты монтируются только для чтения, загружаются заранее |
| Scoreboard | инкрементальный пересчёт, заморозка, снимки |
| Autoscaler | масштаб по глубине очереди и расписанию контестов |

### Модель данных

```
submissions   PK submission_id -> user_id, problem_id, contest_id?, language, code_ref, created_at,
                                 state (queued|compiling|running|done), verdict, time_ms, memory_kb, failed_test
test_results  PK (submission_id, test_no) -> verdict, time_ms, memory_kb
problems      PK problem_id -> limits (time_ms per language factor, memory_kb), tests_version, checker
contests      PK contest_id -> start, end, freeze_at, rules (icpc|points)
standings     PK (contest_id, user_id) -> solved, penalty, per-problem { attempts, solved_at }
```

### Интерфейсы

```
POST /v1/submissions  Idempotency-Key  { problemId, contestId?, language, code }  → 202 { submissionId, queuePosition }
GET  /v1/submissions/:id                → { state, verdict?, timeMs?, memoryKb?, failedTest? }
SSE  /v1/submissions/:id/events         → state changes (queued → compiling → running test 7/50 → verdict)
GET  /v1/contests/:id/scoreboard?page   → snapshot (CDN, refreshed every few seconds), frozen view after freeze_at
```

### Глубина

#### Очередь и пики контестов

- **Проблема.** В последние 10 минут контеста поток растёт в 15 раз; практика не должна отнимать ресурсы у контеста; один пользователь не должен забить очередь.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Одна очередь FIFO | просто | практика и спамеры задерживают контест |
| Приоритетные очереди + лимиты на пользователя | контест первым | настройка |
| Автомасштабирование только по глубине очереди | реагирует | холодный старт отстаёт от пика |
| Плюс заранее прогретый пул по расписанию контестов | готовы к пику | стоимость простоя |

- **Выбор и почему.** Очереди: контест (с честным выбором между участниками) выше практики; лимит одновременных отправок на пользователя. Автомасштабирование по глубине очереди и среднему времени оценки + расписание: за 30 минут до конца крупного контеста пул прогрет. Если ёмкости не хватает — практика ждёт дольше (показываем позицию), контест держит SLO. Пользователь видит позицию в очереди.
- **Цена решения.** Прогретый пул стоит денег; честность между пользователями требует состояния.
- **Как измерить.** Время в очереди p95 по классам, использование пула, стоимость за отправку.
- **Ответ за минуту.** «Контест выше практики, честность между пользователями, масштабирование по глубине очереди плюс прогрев по расписанию контестов».

#### Песочница и честное измерение времени

- **Проблема.** Код недоверенный; время выполнения должно быть повторяемым, а на перегруженном хосте программа «тормозит» из-за соседей.
- **Варианты**

| Вариант | Изоляция | Повторяемость |
|---|---|---|
| Процесс с `ulimit` | слабая | плохая |
| Контейнер с seccomp и cgroups | средняя | лучше при закреплённых ядрах |
| Микро-ВМ / gVisor на запуск (как ex-18) | высокая | при закреплённых ядрах и отсутствии overcommit |

- **Выбор и почему.** Песочница на отправку: без сети, только чтение тестов, временный каталог, лимиты памяти, процессов, вывода. Время — процессорное (user + sys) по cgroup, а не настенное; лимит настенного времени ×2–3 от процессорного против «зависания» на `sleep`. Каждый запуск на закреплённом ядре, без overcommit CPU; коэффициенты лимитов по языкам (Python ×3). Сомнительный TLE близко к лимиту — автоматический повтор на другом воркере.
- **Цена решения.** Закреплённые ядра — меньше плотность.
- **Как измерить.** Разброс времени одной программы при повторах, повторные прогоны TLE.
- **Ответ за минуту.** «Песочница на отправку без сети, CPU-время по cgroup на закреплённом ядре, настенный лимит против sleep, коэффициенты по языкам, повтор пограничных TLE».

#### Тесты и вердикты

- **Проблема.** 100 тестов по секунде — это 100 секунд; тестовые данные большие; некоторые задачи допускают несколько правильных ответов.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Все тесты всегда | полные детали | долго |
| Остановка на первом провале (ICPC) | быстро | меньше деталей |
| Параллельно по нескольким ядрам | быстрее | сложнее изоляция и измерение |

- **Выбор и почему.** Компиляция один раз (кэш по хэшу кода и компилятора), тесты по порядку с ранней остановкой для контеста; для практики — опционально все. Тестовые данные — версия задачи, загружены на воркер заранее (кэш, монтирование только для чтения). Проверка: точное сравнение с нормализацией пробелов или программа-чекер (тоже в песочнице). Вердикт = первый не-OK тест; время и память — максимум по тестам.
- **Цена решения.** Кэш тестов на воркерах; песочница для чекеров.
- **Как измерить.** Время оценки, попадания в кэш тестов и компиляции.
- **Ответ за минуту.** «Компилирую один раз, тесты по порядку с ранней остановкой, данные заранее на воркере, чекер в песочнице, вердикт — первый провал».

#### Табло контеста

- **Проблема.** 50 тыс. участников, каждый вердикт меняет позиции; все смотрят табло; в последний час — заморозка.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Пересчитывать всё табло на каждый запрос | просто | дорого при тысячах зрителей |
| Инкрементальное обновление строки участника + отсортированная структура | дёшево | своя структура |
| Снимки раз в несколько секунд через CDN + push изменений | масштабирует чтение | задержка секунд |

- **Выбор и почему.** Вердикт обновляет строку участника (решённые, штраф = время решения в минутах + 20 за каждую ошибку до решения) и его позицию в отсортированном множестве (решённые по убыванию, штраф по возрастанию, время последнего решения). Табло — снимки страниц раз в 5 с через CDN; свою строку участник видит сразу. После заморозки вердикты в табло показываются как «ожидает», финал раскрывается после конца.
- **Цена решения.** Задержка снимков.
- **Как измерить.** Задержка от вердикта до табло, нагрузка на сервис табло.
- **Ответ за минуту.** «Инкрементальная строка участника и отсортированное множество, снимки через CDN раз в несколько секунд, заморозка — ожидающие вердикты».

#### Честность и злоупотребления

- **Проблема.** Попытки атаковать песочницу, вытащить тесты через вывод, спам отправками, списывание.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Доверять | — | взлом и утечки |
| Изоляция + лимиты вывода + не раскрывать скрытые тесты + лимиты частоты + антиплагиат после контеста | защищает | ложные срабатывания антиплагиата |

- **Выбор и почему.** Вывод программы ограничен и не показывается для скрытых тестов; лимит отправок в минуту; попытки выйти из песочницы — алерт и блокировка. Плагиат — после контеста: нормализованные токены, сравнение отпечатков (winnowing), ручная проверка совпадений.
- **Цена решения.** Ручная проверка.
- **Как измерить.** Алерты песочницы, отклонённые отправки, подтверждённые случаи плагиата.
- **Ответ за минуту.** «Скрытые тесты не раскрываются, лимиты вывода и частоты, алерты песочницы, антиплагиат по отпечаткам после контеста».

```mermaid
sequenceDiagram
  participant U as User
  participant A as Submission API
  participant Q as Contest queue
  participant W as Judge worker
  participant S as Scoreboard
  U->>A: submit (idempotency key)
  A->>Q: enqueue (contest priority)
  A-->>U: 202, position 140
  Q->>W: lease submission
  W->>W: compile once, sandbox, tests 1..n, stop at first failure
  W-->>A: verdict WA on test 7, time, memory
  A-->>U: SSE verdict
  A->>S: update participant row and rank
```

### Если интервьюер уходит в бэкенд

Карточка и есть бэкенд; фронтенд-часть:

1. **Редактор:** подсветка и автодополнение (лениво грузимый редактор), автосохранение черновика по задаче.
2. **Вердикт в реальном времени:** SSE с прогрессом «тест 7 из 50».
3. **Табло:** виртуализированная таблица (w13-d2), своя строка закреплена, обновления без прыжков.

### Эксплуатация

**Метрики и логирование**

- Время в очереди и оценки по классам; использование пула; стоимость отправки.
- Разброс времени повторных прогонов; доля пограничных TLE.
- Задержка табло; алерты песочницы.

**Тестирование**

- Набор «злых» программ (форк-бомба, сеть, огромный вывод, чтение файлов).
- Нагрузочный тест пика контеста по записи прошлых контестов.
- Сверка вердиктов эталонных решений при смене версии компиляторов.

**Безопасность и приватность**

- Песочница, отсутствие сети, раздельные пулы для контестов.
- Код участников виден только им и организаторам до конца контеста.

### Где попросят написать код

**1. Итоговый вердикт по результатам тестов**

```js
// results: in test order, [{ verdict: 'OK' | 'WA' | 'TLE' | 'MLE' | 'RE', timeMs, memoryKb }].
// The run stops at the first failure; the submission gets that verdict, max time and memory so far.
export function judge(results, { compileError = false } = {}) {
  if (compileError) return { verdict: 'CE', failedTest: null, timeMs: 0, memoryKb: 0, testsRun: 0 };
  let timeMs = 0;
  let memoryKb = 0;
  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    timeMs = Math.max(timeMs, r.timeMs);
    memoryKb = Math.max(memoryKb, r.memoryKb);
    if (r.verdict !== 'OK') return { verdict: r.verdict, failedTest: i + 1, timeMs, memoryKb, testsRun: i + 1 };
  }
  return { verdict: 'OK', failedTest: null, timeMs, memoryKb, testsRun: results.length };
}
```

**2. Табло ICPC**

```js
// submissions: [{ user, problem, verdict, at (ms) }] in arrival order. Penalty: minutes from start to the first
// accepted submission + 20 per rejected attempt before it. Submissions after freezeAt count as pending.
export function rankIcpc(submissions, { start, freezeAt = Infinity }) {
  const rows = new Map();
  for (const s of submissions) {
    if (!rows.has(s.user)) rows.set(s.user, { user: s.user, solved: 0, penalty: 0, lastSolvedAt: 0, problems: new Map() });
    const row = rows.get(s.user);
    if (!row.problems.has(s.problem)) row.problems.set(s.problem, { attempts: 0, solvedAt: null, pending: 0 });
    const p = row.problems.get(s.problem);
    if (p.solvedAt !== null || s.verdict === 'CE') continue;        // after AC, and compile errors, do not count
    if (s.at >= freezeAt) { p.pending++; continue; }
    if (s.verdict === 'OK') {
      p.solvedAt = s.at;
      row.solved++;
      row.penalty += Math.floor((s.at - start) / 60_000) + 20 * p.attempts;
      row.lastSolvedAt = Math.max(row.lastSolvedAt, s.at);
    } else {
      p.attempts++;
    }
  }
  return [...rows.values()]
    .sort((a, b) => b.solved - a.solved || a.penalty - b.penalty || a.lastSolvedAt - b.lastSolvedAt || (a.user < b.user ? -1 : 1))
    .map((r, i) => ({ rank: i + 1, user: r.user, solved: r.solved, penalty: r.penalty }));
}
```

**3. Сколько воркеров нужно**

```js
// Little's law style estimate: to drain `queueDepth` jobs and keep up with `arrivalPerSec`
// within `targetWaitSec`, given `avgJobSec` per job on one worker.
export function workersNeeded({ queueDepth, arrivalPerSec, avgJobSec, targetWaitSec, min = 1, max = Infinity }) {
  const steady = arrivalPerSec * avgJobSec;                        // workers busy just with new arrivals
  const backlog = (queueDepth * avgJobSec) / Math.max(1, targetWaitSec);
  return Math.min(max, Math.max(min, Math.ceil(steady + backlog)));
}
```

### Follow-up вопросы

1. **Контест заканчивается, очередь растёт.**
   Ориентир: приоритет контеста, прогретый пул, честность между участниками, практика ждёт.
2. **Одна и та же программа то укладывается во время, то нет.**
   Ориентир: CPU-время, закреплённые ядра, без overcommit, повтор пограничных TLE.
3. **Как не дать вытащить скрытые тесты?**
   Ориентир: вывод не показывается, лимиты вывода, только номер упавшего теста.
4. **Задача с несколькими правильными ответами.**
   Ориентир: программа-чекер в песочнице.
5. **Как поддержать новый язык?**
   Ориентир: образ песочницы, коэффициент лимитов, сверка эталонных решений.
6. **50 тыс. человек обновляют табло.**
   Ориентир: снимки через CDN, своя строка — отдельно, push изменений.
7. **Обновили компилятор — вердикты изменились.**
   Ориентир: версия окружения в отправке, перепроверка эталонов перед выкаткой.

### Частые ошибки

- Запуск кода без песочницы или с сетью.
- Настенное время вместо CPU на общем хосте.
- Одна очередь без приоритетов.
- Масштабирование только по факту пика.
- Пересчёт всего табло на каждый запрос.
- Показывать вывод на скрытых тестах.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Очередь | FIFO | приоритеты, честность, масштабирование по очереди и расписанию | плюс стоимость и SLO по классам |
| Песочница | контейнер | изоляция, CPU-время, закреплённые ядра, повтор TLE | плюс модель угроз и повторяемость окружения |
| Вердикты | все тесты | компиляция один раз, ранняя остановка, чекеры, кэш тестов | плюс параллельные тесты с корректным измерением |
| Табло | SELECT ORDER BY | инкрементально, снимки, заморозка | плюс антиплагиат и апелляции |

### Чек-лист самопроверки

- [ ] Оценки обычного потока и пика.
- [ ] Очереди и автомасштабирование.
- [ ] Песочница и измерение времени.
- [ ] Тесты, кэш, чекеры, вердикты.
- [ ] Табло и заморозка.
- [ ] Злоупотребления.
- [ ] Метрики.
- [ ] Повторяемость.

### Источники

- [PracHub · Design an online coding judge platform](https://prachub.com/interview-questions/design-an-online-coding-judge-platform) — темы пересказаны своими словами.
- [ICPC · World Finals rules (scoring)](https://icpc.global/worldfinals/rules)
- [Schleimer et al. · Winnowing: local algorithms for document fingerprinting](https://theory.stanford.edu/~aiken/publications/papers/sigmod03.pdf)
