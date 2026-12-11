---
id: ex-06
slug: virtual-agent-handoff
title: Virtual Agent to Human Support Handoff
week: extra
tier: extra
level: L2
timer: 45
evidence: B
evidence_note: отчёт SWE в Google на PracHub (июль 2026, сложность hard)
theory: [sd-backend-2, sd-delivery, sd-realtime, sd-backend-1]
related:
  algorithms: [W3 очередь, W7 куча]
sources:
  - title: PracHub · Design customer support with virtual agent to human escalation
    url: https://prachub.com/interview-questions/design-customer-support-with-virtual-agent-to-human-escalation
    used: постановка, требования и follow-up пересказаны своими словами
---

# Virtual Agent to Human Support Handoff

## Задача

### Prompt

> Customers contact support through a chat that is answered first by an AI virtual agent. The virtual agent can look things up and take actions such as issuing a refund. When it cannot help, or the customer asks for a person, the conversation is handed over to a human agent. Design the system so that at any moment exactly one party is in charge of a conversation, no message is lost or duplicated during the handover, the human sees the full context including what the virtual agent already did, and everything recovers from disconnects and agent reassignments.

### Requirements given

- Conversations start with the virtual agent; escalation by the bot, by rules or at the customer's request.
- Exactly one owner at a time: bot, waiting in queue, or a specific human agent.
- Escalation is idempotent; a waiting state with a visible status for the customer.
- The human agent gets the transcript and the outcomes of the bot's actions.
- No message loss between loading history and receiving live messages.
- Survives customer disconnects, agent disconnects and reassignment.

### Out of scope

- How the virtual agent model is built.
- Voice and email channels (follow-up).

### Как это может звучать в Google

Постановка из отчёта кандидата (доверие B); пересказана своими словами.

- *Design a customer support platform where an AI agent handles chats and escalates to humans; focus on ownership, consistency during handoff and failure recovery.* (PracHub)
- *The virtual agent is still writing a reply when a human takes over. How do you stop the stale reply from reaching the customer?* (follow-up там же)

### Как тренироваться

Таймер 45 минут, вслух, схема в Excalidraw или в документе. Сначала задай вопросы, потом открой решение и пройди чек-лист.

## Решение

### Ход ответа по минутам

| Минуты | Шаг | Что сказать | Что нарисовать или записать |
|---|---|---|---|
| 0–5 | Вопросы и требования | масштаб, каналы, SLA ожидания, какие действия у бота; темы: владелец, передача, восстановление | требования и числа |
| 5–12 | Архитектура | шлюз соединений, сервис разговоров как единственный писатель, журнал сообщений, бот, маршрутизация, консоль оператора | схема |
| 12–17 | Модель данных | разговор с владельцем и версией владения, журнал событий с seq | типы |
| 17–24 | Интерфейсы | команды и события, подключение консоли со снимком | API |
| 24–42 | Глубина | владелец и fencing, эскалация и очередь, контекст, снимок + поток, сбои | машина состояний |
| 42–45 | Итог | метрики, follow-up | 3 строки |

### Вопросы интервьюеру

| Вопрос | Зачем | Ответ для эталона |
|---|---|---|
| Сколько разговоров и какая доля эскалаций? | ёмкость очередей и операторов | 10 млн в день, ~5 % эскалаций |
| Какие действия делает бот? | контекст и риски | поиск заказа, возврат, смена адреса |
| Какое ожидание допустимо? | очередь и SLA | p90 ≤ 2 минут в рабочее время |
| Сколько разговоров у оператора одновременно? | маршрутизация | до 3 |
| Возвращать ли разговор боту после человека? | машина состояний | нет, в первой версии |
| Регионы? | консистентность владельца | один регион, мультирегион — follow-up |

### Требования и оценки

**Функциональные**

1. Разговор с ботом; эскалация ботом, правилом или по просьбе клиента.
2. Очередь ожидания с позицией или оценкой времени для клиента.
3. Назначение оператору по навыку и языку; принятие, перевод другому оператору, закрытие.
4. Консоль оператора: транскрипт, действия бота и их результаты, краткое резюме.

**Нефункциональные**

1. Ровно один владелец; устаревший писатель не может отправить клиенту ответ.
2. Ни одного потерянного или задвоенного сообщения на любой границе.
3. Восстановление после отключений без участия людей.
4. Задержка доставки сообщения p95 < 500 мс.

**Оценки на салфетке**

| Величина | Оценка | Вывод |
|---|---|---|
| Разговоры | 10 млн/день ≈ 115/с, пик ×5 ≈ 600/с | разбиение по `conversationId` |
| Сообщения | ×20 на разговор ≈ 2,3 тыс./с, пик ≈ 12 тыс./с | один кластер журнала справится |
| Эскалации | 5 % = 500 тыс./день, пик ≈ 30/с | очередь маршрутизации небольшая, но с приоритетами |
| Операторы | ~20 тыс. онлайн | присутствие и heartbeat операторов |
| Хранение | 200 млн сообщений × 1 КБ ≈ 200 ГБ/день | транскрипты в объектное хранилище после закрытия |

**Вне скоупа:** обучение модели, голос, email.

### Архитектура

```mermaid
flowchart LR
  C[Customer widget] <-->|WebSocket| GW[Connection gateway]
  AC[Agent console] <-->|WebSocket| GW
  GW --> CS[Conversation service: single writer per conversation]
  CS --> LOG[(Event log per conversation: messages, ownership, tool outcomes)]
  CS --> DB[(Conversation state: owner, ownerVersion)]
  LOG --> BUS[Event bus]
  BUS --> GW
  BUS --> BOT[Virtual agent runtime]
  BOT -->|write with ownerVersion| CS
  BOT --> TOOLS[Tools: orders, refunds]
  CS -->|escalated| RT[Routing: queues by skill and language, SLA, agent capacity]
  RT -->|offer and assign| CS
  RT --> PRES[(Agent presence and capacity)]
```

| Часть | Ответственность |
|---|---|
| Connection gateway | WebSocket клиентов и операторов, heartbeat, без бизнес-логики |
| Conversation service | машина состояний разговора; все записи в разговор проходят через него; разбиение по `conversationId` → один писатель на разговор |
| Event log | упорядоченные события разговора с `seq`; источник транскрипта |
| Virtual agent runtime | отвечает, пока владелец — бот; каждая запись несёт `ownerVersion` |
| Routing | очереди по навыкам, приоритеты, SLA, ёмкость операторов |
| Agent console | снимок + живой поток, ответы, действия |

### Модель данных

```ts
type Owner =
  | { kind: 'bot' }
  | { kind: 'queue'; queue: string; since: string }
  | { kind: 'human'; agentId: string }
  | { kind: 'closed' };

type Conversation = {
  id: string;
  owner: Owner;
  ownerVersion: number;          // +1 on every ownership change; fencing token for writers
  lastSeq: number;
  escalation?: { requestId: string; reason: string; at: string };
};

type ConversationEvent = {
  conversationId: string;
  seq: number;                   // assigned by the conversation service, gapless
  type: 'message' | 'owner_changed' | 'tool_call' | 'tool_result' | 'summary';
  author: 'customer' | 'bot' | { agentId: string } | 'system';
  clientId?: string;             // idempotency for customer and agent messages
  payload: unknown;
  at: string;
};
```

### Интерфейсы

```
// customer and agent commands (WebSocket or HTTP)
POST /conversations/:id/messages        { clientId, text }                  → { seq }
POST /conversations/:id/escalate        { requestId, reason }               → { owner, ownerVersion }
// bot runtime writes, fenced
POST /conversations/:id/bot-messages    { clientId, text, ownerVersion }    → 409 STALE_OWNER if version moved
// routing and agents
POST /conversations/:id/assign          { agentId, expectedVersion }        → { ownerVersion }
POST /conversations/:id/transfer        { toQueue | toAgentId, expectedVersion }
// agent console join
GET  /conversations/:id/transcript      → { upToSeq, events }
SUB  conversation:<id> from seq         → live events with seq
```

### Глубина

#### Один владелец и защита от устаревших писателей

- **Проблема.** Бот ещё генерирует ответ, а разговор уже передан человеку. Если бот допишет и отправит, клиент получит два голоса. Похожая гонка — два оператора принимают один разговор.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Флаг `assignedTo` без проверок | просто | гонки, устаревшие записи |
| Распределённая блокировка на разговор | один писатель | блокировка может истечь у «зависшего» держателя, а он всё ещё пишет |
| Один писатель на разговор + версия владения как fencing token | устаревшая запись отклоняется на входе | все записи через сервис разговоров |

- **Выбор и почему.** Каждая смена владельца — атомарный переход в сервисе разговоров с `ownerVersion + 1` (compare-and-set по `expectedVersion`). Бот получает версию, когда становится владельцем, и прикладывает её к каждой записи; запись с устаревшей версией получает `409 STALE_OWNER` и отбрасывается. Два принятия одного разговора: побеждает первый CAS, второй получает текущего владельца.
- **Цена решения.** Все писатели идут через один сервис; генерация бота может пропасть впустую.
- **Как измерить.** Число отклонённых устаревших записей (ожидаемо > 0, но без последствий); число конфликтов принятия.
- **Ответ за минуту.** «Владелец меняется только CAS-переходом с увеличением версии. Каждая запись несёт версию, устаревшая отклоняется — это fencing, а не блокировка».

#### Эскалация и ожидание

- **Проблема.** Эскалацию может запросить бот, правило (три неудачных ответа, негатив) и клиент — одновременно и повторно. Клиент должен понимать, что происходит, пока ждёт.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Каждый запрос ставит задачу в очередь | просто | дубли в очереди, два оператора |
| Эскалация как переход `bot → queue`, идемпотентный по `requestId` и по состоянию | одна запись в очереди | маршрутизация читает состояние разговора |
| Отдельная таблица заявок | гибко | две правды о владельце |

- **Выбор и почему.** `escalate` — переход состояния: если владелец уже `queue` или `human`, вызов возвращает текущее состояние без побочных эффектов. Переход пишет событие `owner_changed`, по нему маршрутизация ставит разговор в очередь навыка с приоритетом (VIP, время ожидания). Клиент видит системное сообщение и оценку ожидания; бот в состоянии `queue` не отвечает, но может собирать данные по шаблону. Очередь выдаёт разговор оператору с ёмкостью (≤ 3 разговора), предложение с таймаутом 20 с; не принял — следующий оператор.
- **Цена решения.** Маршрутизация следит за ёмкостью и присутствием операторов; таймауты предложений.
- **Как измерить.** Время ожидания p50/p90 по очередям; доля брошенных ожиданий; доля отклонённых предложений.
- **Ответ за минуту.** «Эскалация — это переход bot → queue, повтор возвращает текущее состояние. Очередь по навыкам с приоритетом, предложение оператору с таймаутом, клиент видит статус».

#### Контекст для оператора

- **Проблема.** Оператор должен за 10 секунд понять, что произошло: что спросил клиент, что ответил бот, какие действия уже сделаны — например, возврат уже оформлен, и второй делать нельзя.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Только текст переписки | просто | действия бота не видны, риск повторного возврата |
| Журнал событий с вызовами инструментов и их результатами | полная картина | нужен рендер разных типов событий |
| Плюс автоматическое резюме при эскалации | быстрое понимание | резюме может ошибаться — ссылки на события |

- **Выбор и почему.** Вызовы инструментов — события журнала (`tool_call` с ключом идемпотентности и `tool_result`). Если вызов был в полёте во время передачи, результат всё равно записывается, и консоль показывает «в процессе» → «выполнено». Резюме генерируется при эскалации и ссылается на `seq` событий. Сами инструменты идемпотентны по ключу вызова, поэтому даже повтор оператором не создаст второй возврат.
- **Цена решения.** Схема событий и рендер в консоли; генерация резюме.
- **Как измерить.** Время до первого ответа оператора; доля повторных действий; оценка полезности резюме операторами.
- **Ответ за минуту.** «Транскрипт — это журнал событий, включая вызовы инструментов и результаты; резюме со ссылками на события; инструменты идемпотентны».

#### Снимок истории и живые события без потерь

- **Проблема.** Консоль загружает транскрипт и подписывается на новые события. Если подписаться после загрузки — можно пропустить сообщение между ними; если до — получить дубли.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Загрузить, потом подписаться | просто | окно потери |
| Подписаться, буферизовать живые, загрузить снимок, склеить по `seq` | без потерь и дублей | логика склейки |
| Подписка «с seq N» на сервере (журнал досылает) | просто на клиенте | сервер хранит позицию в журнале |

- **Выбор и почему.** Подписка и буфер → снимок `{ upToSeq, events }` → из буфера берём только `seq > upToSeq`, без дублей, по порядку; если обнаружен разрыв — догружаем недостающее. После переподключения — подписка «с `lastSeq`». Тот же механизм у виджета клиента.
- **Цена решения.** Буфер в клиенте; сервер отдаёт события по `seq`.
- **Как измерить.** Число обнаруженных разрывов; расхождения транскриптов у клиента и оператора (аудит).
- **Ответ за минуту.** «Сначала подписка с буфером, потом снимок с upToSeq, склейка по seq, разрыв — догрузка. При переподключении — с последнего seq».

#### Сбои: отключения и переназначение

- **Проблема.** Клиент закрыл ноутбук; оператор потерял сеть или ушёл; разговор нужно перевести на другую смену.
- **Варианты**

| Вариант | Плюсы | Минусы |
|---|---|---|
| Ждать, пока оператор вернётся | просто | клиент брошен |
| Аренда (lease) с heartbeat: нет heartbeat N секунд → переназначение с новой версией | автоматическое восстановление | ложные срабатывания при коротких обрывах |
| Ручное переназначение супервайзером | контроль | медленно |

- **Выбор и почему.** Присутствие оператора — heartbeat каждые 10 с; нет 60 с — разговор возвращается в очередь с приоритетом и `ownerVersion + 1`, старый оператор при возвращении получает `STALE_OWNER` и видит «разговор передан». Клиент при переподключении догоняет по `seq`; если клиент неактивен 24 часа — разговор закрывается с возможностью продолжить. Перевод другому оператору — тот же CAS-переход.
- **Цена решения.** Порог heartbeat — компромисс между ложными переназначениями и ожиданием клиента.
- **Как измерить.** Число автоматических переназначений; время восстановления; жалобы на «потерянные» разговоры.
- **Ответ за минуту.** «Аренда с heartbeat у оператора; истекла — разговор в очередь с новой версией, старый оператор отсечён fencing-ом. Клиент догоняет по seq».

```mermaid
stateDiagram-v2
  [*] --> bot
  bot --> queue: escalate (idempotent, version+1)
  queue --> human: assign CAS (version+1)
  human --> queue: lease expired or transfer (version+1)
  human --> human: transfer to agent (version+1)
  bot --> closed
  human --> closed
  queue --> closed: customer left
```

### Если интервьюер уходит в бэкенд

1. **Один писатель:** события разговора идут в партицию по `conversationId` (журнал или шард БД); сервис разговоров владеет партицией и назначает `seq`.
2. **Хранилище состояния:** строка разговора с `ownerVersion`, CAS-обновления; журнал — append-only.
3. **Доставка:** шина событий → шлюзы, где есть подписчики разговора; присутствие клиентов и операторов в быстром хранилище с TTL.
4. **Маршрутизация:** очереди по навыкам в памяти с периодическим снимком; приоритет как куча по (приоритет, время ожидания).
5. **Мультирегион:** разговор привязан к домашнему региону; при отказе региона — переключение владения партициями.
6. **Приватность:** маскирование персональных данных в транскрипте для бота и аналитики; срок хранения.

### Эксплуатация

**Метрики и логирование**

- Ожидание в очереди p50/p90, брошенные ожидания, время до первого ответа оператора.
- Доля эскалаций по причинам (бот не справился, правило, просьба клиента).
- Отклонённые устаревшие записи, конфликты принятия, автоматические переназначения.
- Задержка доставки сообщений, разрывы последовательности.

**Тестирование**

- Модель машины состояний: свойства «ровно один владелец» и «версия только растёт» — property-based тесты.
- Хаос-тесты: убить сервис разговоров посреди передачи, обрывы WebSocket, медленный бот.
- Сверка транскриптов клиента и оператора.

**Безопасность и приватность**

- Оператор видит только назначенные разговоры; аудит всех действий.
- Действия с деньгами — только через инструменты с проверкой прав и идемпотентностью.
- Маскирование персональных данных в логах.

### Где попросят написать код

**1. Переходы владельца с версией (fencing)**

```js
// conv: { owner: { kind, agentId? }, ownerVersion, escalation? }. Returns { conv, ok, reason? }; never mutates input.
export function applyCommand(conv, cmd) {
  const next = (owner, extra = {}) => ({ conv: { ...conv, ...extra, owner, ownerVersion: conv.ownerVersion + 1 }, ok: true });
  const reject = (reason) => ({ conv, ok: false, reason });
  if (conv.owner.kind === 'closed') return reject('CLOSED');
  switch (cmd.type) {
    case 'escalate':
      if (conv.owner.kind !== 'bot') return { conv, ok: true };          // already escalated: idempotent no-op
      return next({ kind: 'queue', queue: cmd.queue }, { escalation: { requestId: cmd.requestId } });
    case 'assign':
      if (cmd.expectedVersion !== conv.ownerVersion) return reject('VERSION_CONFLICT');
      if (conv.owner.kind !== 'queue') return reject('NOT_IN_QUEUE');
      return next({ kind: 'human', agentId: cmd.agentId });
    case 'lease_expired':
      if (conv.owner.kind !== 'human' || conv.owner.agentId !== cmd.agentId) return reject('NOT_OWNER');
      return next({ kind: 'queue', queue: cmd.queue });
    case 'write': {                                                       // bot or agent message
      if (cmd.ownerVersion !== conv.ownerVersion) return reject('STALE_OWNER');
      const isOwner = cmd.author === 'bot' ? conv.owner.kind === 'bot'
        : conv.owner.kind === 'human' && conv.owner.agentId === cmd.author;
      return isOwner ? { conv, ok: true } : reject('NOT_OWNER');
    }
    case 'close':
      return next({ kind: 'closed' });
    default:
      return reject('UNKNOWN');
  }
}
```

**2. Склейка снимка и живых событий**

```js
// snapshot: { upToSeq, events } with seq 1..upToSeq; live: events buffered while the snapshot was loading.
// Returns { events, lastSeq, missingFrom }: missingFrom is the first seq to fetch if there is a gap, else null.
export function mergeTranscript(snapshot, live) {
  const events = [...snapshot.events];
  let lastSeq = snapshot.upToSeq;
  const bySeq = new Map();
  for (const e of live) if (e.seq > lastSeq) bySeq.set(e.seq, e);      // drop what the snapshot already has, dedup
  const seqs = [...bySeq.keys()].sort((a, b) => a - b);
  for (const s of seqs) {
    if (s !== lastSeq + 1) return { events, lastSeq, missingFrom: lastSeq + 1 };
    events.push(bySeq.get(s));
    lastSeq = s;
  }
  return { events, lastSeq, missingFrom: null };
}
```

### Follow-up вопросы

1. **Бот был посреди возврата денег, когда разговор передали человеку. Что видит оператор и что будет с возвратом?**
   Ориентир: вызов инструмента уже в журнале, результат дописывается; инструмент идемпотентен; консоль показывает статус.
2. **Два оператора нажали «принять» одновременно.**
   Ориентир: CAS по `expectedVersion`, второй получает текущего владельца.
3. **Клиент нажал «позвать человека» три раза, а бот одновременно сам эскалировал.**
   Ориентир: эскалация — переход, повторы возвращают текущее состояние.
4. **Оператор потерял сеть на 2 минуты и вернулся.**
   Ориентир: аренда истекла, разговор переназначен; запись старого оператора отклонена по версии; ему показывают «разговор передан».
5. **Как вернуть разговор боту после того, как человек решил проблему?**
   Ориентир: ещё один переход `human → bot` с новой версией и правилами, что бот может делать.
6. **Как не потерять сообщение клиента, отправленное ровно в момент передачи?**
   Ориентир: сообщения клиента пишутся в журнал независимо от владельца; новый владелец видит его по `seq`.
7. **Ожидание в очереди выросло до 20 минут. Что делать системе?**
   Ориентир: оценка ожидания клиенту, callback или email, бот продолжает собирать данные, перелив в соседние очереди.
8. **Как перенести это на несколько регионов?**
   Ориентир: домашний регион разговора, владение партицией, переключение при отказе; операторы из любого региона пишут через домашний.

### Частые ошибки

- Владелец — флаг без версии; устаревший бот отправляет ответ после передачи.
- Распределённая блокировка без fencing.
- Эскалация как «добавить в очередь» — дубли.
- Транскрипт без действий бота.
- Загрузить историю, потом подписаться — окно потери.
- Нет плана на отключение оператора.

### Уровни ответа

| Аспект | L4 | L5 | L6 |
|---|---|---|---|
| Владелец | поле `assignedTo` | CAS-переходы и fencing по версии, один писатель на разговор | плюс доказуемые инварианты и мультирегион |
| Эскалация | очередь задач | переход состояния, идемпотентность, SLA, предложения с таймаутом | плюс прогноз ожидания и перелив |
| Контекст | текст переписки | журнал с инструментами и результатами, резюме | плюс маскирование данных и аудит |
| Сбои | переподключение | аренда с heartbeat, догон по seq | плюс хаос-тесты и SLO восстановления |

### Чек-лист самопроверки

- [ ] Назвал инвариант «ровно один владелец» и как он обеспечен.
- [ ] Fencing по версии для устаревших писателей.
- [ ] Идемпотентная эскалация.
- [ ] Очередь с навыками, ёмкостью и таймаутами предложений.
- [ ] Действия бота в транскрипте, инструменты идемпотентны.
- [ ] Снимок + живые события без потерь.
- [ ] Отключения и переназначение.
- [ ] Числа и метрики.

### Источники

- [PracHub · Design customer support with virtual agent to human escalation](https://prachub.com/interview-questions/design-customer-support-with-virtual-agent-to-human-escalation) — постановка пересказана своими словами.
- [Martin Kleppmann · How to do distributed locking](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html) — fencing token.
