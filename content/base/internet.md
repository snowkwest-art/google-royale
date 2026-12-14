---
id: internet
title: Как работает интернет
summary: 'От одной идеи к деталям: пакеты и слои, затем путь одного запроса — DNS, IP, TCP/QUIC, TLS, HTTP, real-time — и как всё это работает в масштабе Google.'
order: 1
---

# Как работает интернет

Конспект идёт от общего к частному: сначала одна идея, потом слои, потом путь одного запроса шаг за шагом — и в конце масштаб Google. На собеседовании сеть всплывает внутри system design и в вопросе «что происходит, когда вводишь google.com». Цель — рассказать эту историю уверенно и объяснить компромисс каждого протокола одной фразой.

Цвета на всех схемах одни и те же:

```mermaid
block-beta
  columns 4
  A["Приложение<br/>HTTP, DNS"] S["Защита<br/>TLS"] T["Транспорт<br/>TCP, UDP, QUIC"] N["Сеть<br/>IP"]
  style A fill:#fbe9c6,stroke:#b8891a,color:#3b2c05
  style S fill:#eadcf3,stroke:#7e57a3,color:#2e1940
  style T fill:#dbe8f7,stroke:#3f72b0,color:#0f2747
  style N fill:#dcefdc,stroke:#468a52,color:#123a19
```

## 1. Одна идея: сеть сетей и пакеты

Интернет — это тысячи независимых сетей (домашние, провайдеров, Google), которые договорились об одном языке — **IP**. Данные режутся на **пакеты**, каждый с адресом получателя. Роутеры передают пакет соседу, который ближе к цели. Пакеты одного сообщения могут идти разными путями, теряться и приходить не по порядку.

```mermaid
flowchart LR
  A(["Ваш ноутбук"]):::host --> H["Домашний<br/>роутер"]:::net
  H --> I1["Провайдер"]:::net
  I1 --> X1["Магистраль A"]:::net
  I1 --> X2["Магистраль B"]:::net
  X1 --> G["Сеть Google"]:::net
  X2 --> G
  G --> S(["Сервер"]):::host
  classDef net fill:#dcefdc,stroke:#468a52,color:#123a19
  classDef host fill:#ffffff,stroke:#555,color:#111
```

**Всё остальное — надстройки над этой ненадёжной доставкой.** Каждая добавляет одно обещание.

## 2. Слои: каждый добавляет одно обещание

```mermaid
flowchart TB
  A["<b>Приложение</b> · HTTP, DNS<br/>«вот смысл: запрос и ответ»"]:::app
  S["<b>TLS</b><br/>«никто не прочтёт и не подменит»"]:::sec
  T["<b>Транспорт</b> · TCP<br/>«дойдёт всё, целиком и по порядку, нужному процессу»"]:::tr
  N["<b>Сеть</b> · IP<br/>«постараюсь доставить пакет нужному компьютеру»"]:::net
  A --> S --> T --> N
  classDef app fill:#fbe9c6,stroke:#b8891a,color:#3b2c05
  classDef sec fill:#eadcf3,stroke:#7e57a3,color:#2e1940
  classDef tr fill:#dbe8f7,stroke:#3f72b0,color:#0f2747
  classDef net fill:#dcefdc,stroke:#468a52,color:#123a19
```

| Слой | Обещание | Адрес | Протоколы |
| --- | --- | --- | --- |
| Приложение (L7) | смысл сообщения | URL, имя | HTTP, DNS, gRPC, WebSocket |
| Транспорт (L4) | доставка процессу; TCP — надёжно и по порядку | порт | TCP, UDP, QUIC |
| Сеть (L3) | доставка компьютеру, без гарантий | IP-адрес | IP |
| Канал (L2) | доставка соседу по проводу или Wi-Fi | MAC | Ethernet, Wi-Fi |

Отправляя, каждый слой оборачивает данные верхнего в свой заголовок; получатель разворачивает в обратном порядке:

```mermaid
block-beta
  columns 4
  frame["Ethernet-кадр"]:4
  eth["Ethernet<br/>MAC"] packet["IP-пакет"]:3
  space ip["IP<br/>адреса, TTL"] seg["TCP-сегмент"]:2
  space space tcp["TCP<br/>порты, seq"] http["HTTP<br/>GET /"]
  style frame fill:#eeeeee,stroke:#888
  style eth fill:#eeeeee,stroke:#888
  style packet fill:#dcefdc,stroke:#468a52
  style ip fill:#dcefdc,stroke:#468a52
  style seg fill:#dbe8f7,stroke:#3f72b0
  style tcp fill:#dbe8f7,stroke:#3f72b0
  style http fill:#fbe9c6,stroke:#b8891a
```

«L4-балансировщик» видит только IP и порты, «L7-балансировщик» — HTTP. Отсюда эти названия.

## 3. Путь одного запроса

Вы ввели `google.com` и нажали Enter. Вот вся история; разделы ниже раскрывают каждый шаг.

```mermaid
flowchart TB
  subgraph C1["Найти и подключиться"]
    direction LR
    D["1 · DNS<br/>имя → IP"]:::app --> I["2 · IP<br/>маршрут до сервера"]:::net --> T["3 · TCP<br/>надёжный канал"]:::tr --> S["4 · TLS<br/>шифрование"]:::sec
  end
  subgraph C2["Поговорить"]
    direction LR
    H["5 · HTTP<br/>GET /"]:::app --> G["6 · Google<br/>балансировщики,<br/>сервисы"]:::infra --> R["7 · Ответ<br/>HTML, кеш"]:::app --> B["8 · Браузер<br/>рендеринг"]:::app
  end
  C1 --> C2
  classDef app fill:#fbe9c6,stroke:#b8891a,color:#3b2c05
  classDef sec fill:#eadcf3,stroke:#7e57a3,color:#2e1940
  classDef tr fill:#dbe8f7,stroke:#3f72b0,color:#0f2747
  classDef net fill:#dcefdc,stroke:#468a52,color:#123a19
  classDef infra fill:#e4e7ec,stroke:#5b6575,color:#1c2330
```

Цена холодного запроса — в **RTT** (round trip time, время «туда-обратно»). До первого байта ответа их 3–4:

```mermaid
sequenceDiagram
  participant B as Браузер
  participant D as DNS
  participant S as Сервер
  rect rgb(251, 233, 198)
  B->>D: где google.com?
  D-->>B: 142.250.74.46
  end
  rect rgb(219, 232, 247)
  B->>S: TCP SYN
  S-->>B: SYN-ACK
  end
  rect rgb(234, 220, 243)
  B->>S: TLS ClientHello
  S-->>B: ServerHello, сертификат
  end
  rect rgb(251, 233, 198)
  B->>S: GET /
  S-->>B: 200 OK, HTML
  end
```

Поэтому почти любая сетевая оптимизация — это **меньше RTT** (держать соединения открытыми, HTTP/3, 0-RTT) или **короче RTT** (CDN и серверы ближе к пользователю).

## 4. Найти адрес: DNS

**Идея**: DNS — телефонная книга интернета, разделённая на уровни. Никто не хранит всё; каждый уровень знает, кого спросить дальше.

```mermaid
flowchart TB
  R["Корень ."]:::app --> COM[".com"]:::app
  R --> ORG[".org"]:::app
  COM --> G["google.com"]:::app
  COM --> E["example.com"]:::app
  G --> M["mail.google.com"]:::app
  G --> W["www.google.com"]:::app
  classDef app fill:#fbe9c6,stroke:#b8891a,color:#3b2c05
```

**Как идёт запрос**: резолвер (провайдера или `8.8.8.8`) спускается по дереву сверху вниз и кеширует каждый ответ.

```mermaid
---
config:
  sequence:
    actorMargin: 24
    width: 110
---
sequenceDiagram
  participant B as Клиент
  participant R as Резолвер
  participant Root as Корень
  participant TLD as .com
  participant Auth as google.com
  B->>R: google.com?
  R->>Root: google.com?
  Root-->>R: спроси .com
  R->>TLD: google.com?
  TLD-->>R: спроси NS Google
  R->>Auth: google.com?
  Auth-->>R: A 142.250.74.46, TTL 300
  R-->>B: 142.250.74.46
  Note over B,R: ответ живёт в кешах 300 с
```

| Запись | Хранит |
| --- | --- |
| `A` / `AAAA` | IPv4 / IPv6 адрес |
| `CNAME` | алиас на другое имя (часто на CDN) |
| `NS` | кто отвечает за зону |
| `MX`, `TXT`, `SRV` | почта, проверки домена, сервисы |

**Для system design**: TTL — компромисс между скоростью переключения при аварии и нагрузкой на DNS. Часть клиентов TTL игнорирует, поэтому DNS-фейловер никогда не мгновенный. GeoDNS отдаёт разные IP в разных регионах — грубая глобальная балансировка.

## 5. Доставить пакет: IP

**Идея**: у каждого компьютера есть IP-адрес. Роутер смотрит на адрес назначения и отдаёт пакет соседу, который ближе к цели. Гарантий нет.

- **IPv4** — 32 бита, адресов не хватает. **IPv6** — 128 бит.
- **CIDR**: `10.0.0.0/8` — первые 8 бит задают сеть. `/24` — 256 адресов.
- **TTL** уменьшается на каждом роутере; на нуле пакет выбрасывается (так работает `traceroute`).
- **BGP** — так сети (провайдеры, Google) сообщают друг другу, какие адреса через них достижимы.

### NAT: один публичный адрес на всю сеть

```mermaid
flowchart LR
  L1["Ноутбук<br/>192.168.1.10"]:::host --> R
  L2["Телефон<br/>192.168.1.11"]:::host --> R
  R["Роутер с NAT<br/>203.0.113.7"]:::net -->|"свой адрес<br/>и новый порт"| S["Сервер"]:::host
  classDef net fill:#dcefdc,stroke:#468a52,color:#123a19
  classDef host fill:#ffffff,stroke:#555,color:#111
```

**Следствие**: снаружи нельзя первым «позвонить» устройству за NAT. Поэтому клиент сам держит соединение открытым (WebSocket, push), а P2P-звонкам нужны STUN и TURN.

### Anycast: один адрес во многих местах

```mermaid
flowchart TB
  U1["Пользователь<br/>в Европе"]:::host --> P1["Франкфурт"]:::net
  U2["Пользователь<br/>в Азии"]:::host --> P2["Токио"]:::net
  U3["Пользователь<br/>в США"]:::host --> P3["Айова"]:::net
  P1 & P2 & P3 --- IP(["один IP: 8.8.8.8"]):::net
  classDef net fill:#dcefdc,stroke:#468a52,color:#123a19
  classDef host fill:#ffffff,stroke:#555,color:#111
```

Один IP объявлен из многих точек, и маршрутизация сама ведёт к ближайшей. Так работают `8.8.8.8`, корневые DNS и вход в Google. Упавшая точка просто перестаёт объявлять адрес — трафик уходит к соседней.

## 6. Надёжный канал: TCP

**Идея**: IP теряет и переставляет пакеты. TCP превращает это в надёжный упорядоченный поток байтов: нумерует данные, ждёт подтверждений и отправляет потерянное заново.

```mermaid
sequenceDiagram
  participant C as Клиент
  participant S as Сервер
  rect rgb(219, 232, 247)
  Note over C,S: Рукопожатие · 1 RTT
  C->>S: SYN
  S-->>C: SYN-ACK
  C->>S: ACK
  end
  rect rgb(240, 245, 252)
  Note over C,S: Потеря и повтор
  C->>S: сегмент 1
  C-xS: сегмент 2 (потерян)
  C->>S: сегмент 3
  S-->>C: жду 2
  S-->>C: жду 2
  C->>S: сегмент 2, повтор
  S-->>C: получено всё до 3
  end
```

| Механизм | Зачем |
| --- | --- |
| Номера и подтверждения (ACK) | ничего не потеряется |
| Повтор по таймауту или дублям ACK | потерянное придёт заново |
| Сборка по номерам | приложение получает байты по порядку |
| Flow control | не завалить медленного получателя |
| Congestion control (CUBIC, BBR) | не завалить сеть |

**Head-of-line blocking** — цена порядка: пока сегмент 2 не пришёл заново, сегмент 3 ждёт в буфере, даже если он относится к другому запросу. Запомните: это ключ к HTTP/2 и HTTP/3.

Закрытие соединения оставляет у инициатора состояние `TIME_WAIT`. Тысячи коротких соединений исчерпывают порты — поэтому соединения держат в пулах.

## 7. Быстрее: UDP и QUIC

**UDP** — пакеты без соединения, подтверждений и порядка. Подходит, когда опоздавшие данные бесполезны (голос, видео, игры) или хватает одного пакета (DNS).

**QUIC** — надёжность, как у TCP, но поверх UDP и со встроенным TLS. Основа HTTP/3, начат в Google.

Сколько RTT до ответа — каждая колонка один RTT:

```mermaid
block-beta
  columns 4
  h0[" "] h1["RTT 1"] h2["RTT 2"] h3["RTT 3"]
  r1["TCP + TLS"] a1["TCP"] a2["TLS"] a3["запрос"]
  r2["QUIC"] b1["QUIC + TLS"] b2["запрос"] space
  r3["QUIC повторно"] c1["запрос · 0-RTT"] space space
  style h0 fill:none,stroke:none
  style h1 fill:none,stroke:none
  style h2 fill:none,stroke:none
  style h3 fill:none,stroke:none
  style r1 fill:#ffffff,stroke:#999
  style r2 fill:#ffffff,stroke:#999
  style r3 fill:#ffffff,stroke:#999
  style a1 fill:#dbe8f7,stroke:#3f72b0
  style a2 fill:#eadcf3,stroke:#7e57a3
  style a3 fill:#fbe9c6,stroke:#b8891a
  style b1 fill:#dbe8f7,stroke:#3f72b0
  style b2 fill:#fbe9c6,stroke:#b8891a
  style c1 fill:#fbe9c6,stroke:#b8891a
```

| | TCP | UDP | QUIC |
| --- | --- | --- | --- |
| Установка | 1 RTT (+1 на TLS) | нет | 1 RTT с TLS, 0-RTT повторно |
| Надёжность и порядок | один поток | нет | у каждого потока свои |
| Head-of-line blocking | да | — | нет между потоками |
| Смена сети (Wi-Fi → LTE) | соединение рвётся | — | переживает (connection ID) |

## 8. Защищённый канал: TLS

**Идея**: договориться о секретном ключе по открытому каналу и убедиться, что на той стороне действительно google.com.

```mermaid
sequenceDiagram
  participant C as Клиент
  participant S as Сервер
  rect rgb(234, 220, 243)
  C->>S: ClientHello<br/>шифры, ключевая доля ECDHE
  S-->>C: ServerHello, своя доля
  S-->>C: сертификат + подпись
  Note over C: проверяет сертификат,<br/>вычисляет общий ключ
  C->>S: Finished
  end
  rect rgb(251, 233, 198)
  C->>S: зашифрованный HTTP
  end
```

Почему сертификату можно верить — цепочка подписей до корня, который уже есть в системе:

```mermaid
flowchart LR
  L["google.com"]:::sec -->|"подпись"| I["Промежуточный CA"]:::sec -->|"подпись"| R["Корневой CA"]:::sec -.- T[("Хранилище ОС")]
  classDef sec fill:#eadcf3,stroke:#7e57a3,color:#2e1940
```

- Асимметричная криптография — только для обмена ключами и подписи. Данные шифруются симметрично: так быстрее.
- **Forward secrecy**: ключи ECDHE одноразовые. Утечка ключа сервера завтра не расшифрует сегодняшний трафик.
- TLS обычно завершают на балансировщике. Внутри дата-центра сервисы общаются по mTLS.

## 9. Разговор: HTTP

**Идея**: клиент шлёт запрос (метод, путь, заголовки, тело), сервер — ответ (статус, заголовки, тело). Протокол без состояния: память о пользователе живёт в cookies и токенах.

### Методы и безопасный повтор

| Метод | Идемпотентный | Для чего |
| --- | --- | --- |
| GET | да | читать |
| PUT, DELETE | да | заменить, удалить |
| POST | **нет** | создать, выполнить действие |

Идемпотентный запрос можно повторить после таймаута. POST делают безопасным ключом идемпотентности:

```mermaid
sequenceDiagram
  participant C as Клиент
  participant S as Сервер
  rect rgb(251, 233, 198)
  C->>S: POST /pay, ключ 7f3a
  Note over S: списал, запомнил<br/>7f3a → платёж 42
  S--xC: ответ потерян
  C->>S: повтор: POST /pay, ключ 7f3a
  Note over S: 7f3a уже есть
  S-->>C: платёж 42, без второго списания
  end
```

| Статус | Значит | Повторять? |
| --- | --- | --- |
| 2xx | успех | — |
| 304 | не изменилось, берите из кеша | — |
| 4xx | ошибка клиента (400, 401, 403, 404) | нет |
| 429 | слишком часто | да, после `Retry-After` |
| 5xx | ошибка сервера (500, 502, 503, 504) | да, с экспоненциальной задержкой и jitter |

### Кеширование

```mermaid
flowchart TB
  Q["Нужен ресурс"]:::app --> C{"В кеше?"}
  C -->|"нет"| OK1(["Запрос → 200 + тело"])
  C -->|"да"| F{"Ещё свежий?"}
  F -->|"да"| USE(["Из кеша, без сети"])
  F -->|"нет"| V["Проверить:<br/>If-None-Match: ETag"]:::app
  V --> M{"Изменился?"}
  M -->|"нет"| N(["304, без тела"])
  M -->|"да"| OK2(["200 + новое тело"])
  classDef app fill:#fbe9c6,stroke:#b8891a,color:#3b2c05
```

- Статика с хешем в имени (`app.3f9a.js`): `Cache-Control: max-age=31536000, immutable`.
- `index.html`: `no-cache` — всегда перепроверять, чтобы получить ссылки на новые файлы.
- Личные данные: `no-store`. Только браузер: `private`. Можно в CDN: `public`.

### HTTP/1.1 → HTTP/2 → HTTP/3

```mermaid
flowchart TB
  H1["<b>HTTP/1.1</b><br/>до 6 соединений, в каждом по одному запросу"]:::app
  H2["<b>HTTP/2</b><br/>одно TCP-соединение, запросы вперемешку<br/>но потеря пакета тормозит всех"]:::app
  H3["<b>HTTP/3</b><br/>QUIC: потоки независимы<br/>потеря тормозит только свой поток"]:::app
  H1 -->|"мультиплексирование"| H2 -->|"потоки в транспорте"| H3
  classDef app fill:#fbe9c6,stroke:#b8891a,color:#3b2c05
```

### Cookies и CORS

- **Cookie** ставит сервер, браузер возвращает её сам. `HttpOnly` — не видна JS, `Secure` — только https, `SameSite` — не уходит с чужих сайтов.
- **CORS**: JS с `app.com` читает ответы `api.com`, только если `api.com` разрешил это заголовком `Access-Control-Allow-Origin`. Перед «непростыми» запросами (PUT, JSON) браузер шлёт проверочный `OPTIONS`.

### Как оформить API

| | REST | gRPC | GraphQL |
| --- | --- | --- | --- |
| Суть | ресурсы + методы HTTP, JSON | вызов функций, protobuf по HTTP/2 | клиент описывает, какие поля нужны |
| Сильное | просто, кешируется | быстро, строгий контракт, стриминг | одним запросом ровно нужное |
| Где | публичные API | между сервисами | слой для клиентов |

Пагинация — курсором (`next_page_token`), а не offset: стабильна при вставках.

## 10. Когда сервер говорит первым: real-time

**Идея**: HTTP — «спросил, получил». Чтобы сервер мог сам прислать событие, соединение держат открытым.

```mermaid
sequenceDiagram
  participant C as Клиент
  participant S as Сервер
  rect rgb(245, 245, 245)
  Note over C,S: Long polling
  C->>S: есть новое?
  Note right of S: держит до события
  S-->>C: событие
  end
  rect rgb(251, 233, 198)
  Note over C,S: SSE: поток только к клиенту
  C->>S: GET /events
  S-->>C: событие
  S-->>C: событие
  end
  rect rgb(219, 232, 247)
  Note over C,S: WebSocket: в обе стороны
  C->>S: Upgrade
  S-->>C: 101
  C->>S: сообщение
  S-->>C: сообщение
  end
```

| Способ | Выбирать, когда |
| --- | --- |
| Polling | обновления редки, нужна простота |
| Long polling | WebSocket недоступен |
| SSE | сервер только сообщает: ленты, уведомления |
| WebSocket | обмен в обе стороны: чат, совместное редактирование, игры |

**Как это масштабируют**: у каждого сервера свои соединения, поэтому сообщение доставляют через pub/sub.

```mermaid
flowchart LR
  A["Клиент A"] --> G1["Gateway 1"]:::infra
  B["Клиент B"] --> G2["Gateway 2"]:::infra
  G1 <--> P[("Pub/Sub")]:::infra
  G2 <--> P
  classDef infra fill:#e4e7ec,stroke:#5b6575,color:#1c2330
```

Не забыть: память на каждое соединение, heartbeat для мёртвых соединений, переподключение с jitter после деплоя.

## 11. В масштабе: внутри Google

Теперь тот же запрос, но с точки зрения Google: как один IP обслуживает миллиард пользователей.

```mermaid
flowchart TB
  U["Пользователь"] --> POP["Ближайшая точка присутствия<br/>anycast"]:::net
  POP --> L4["L4-балансировщик · Maglev<br/>распределяет соединения"]:::tr
  L4 --> L7["L7-прокси · GFE<br/>TLS, маршруты по URL"]:::app
  L7 -->|"статика"| CDN[("Кеш CDN")]:::infra
  L7 -->|"динамика"| FE["Фронтенд-сервис"]:::infra
  FE --> B1["Бэкенды по RPC"]:::infra
  classDef app fill:#fbe9c6,stroke:#b8891a,color:#3b2c05
  classDef tr fill:#dbe8f7,stroke:#3f72b0,color:#0f2747
  classDef net fill:#dcefdc,stroke:#468a52,color:#123a19
  classDef infra fill:#e4e7ec,stroke:#5b6575,color:#1c2330
```

| | L4-балансировщик | L7-балансировщик |
| --- | --- | --- |
| Видит | IP и порт | HTTP: путь, заголовки |
| Распределяет | соединения | отдельные запросы |
| Плюс | очень быстрый | маршруты, ретраи, canary |
| Минус | не видит содержимое | дороже: TLS и разбор HTTP |

Алгоритмы распределения: round robin, least connections, **power of two choices** (из двух случайных — менее загруженный), **консистентное хеширование** (один ключ всегда на один сервер — для кешей).

**CDN** держит копии статики рядом с пользователем: меньше задержка, меньше нагрузка на origin, защита от DDoS. Новая версия файла — новое имя, а не очистка кеша.

## 12. Шпаргалка

### Задержки

| Операция | Порядок |
| --- | --- |
| Память | ~100 нс |
| Случайное чтение SSD | ~100 мкс |
| RTT внутри дата-центра | ~0,5 мс |
| RTT в пределах континента | 20–50 мс |
| RTT Европа ↔ США | ~90 мс |
| RTT через полмира | 150–250 мс |

### Безопасность

| Атака | Защита |
| --- | --- |
| XSS — чужой скрипт на вашей странице | экранирование, CSP, `HttpOnly` |
| CSRF — чужой сайт шлёт запрос с вашими cookies | `SameSite`, CSRF-токен |
| MITM — подслушивание и подмена | TLS, HSTS |
| DDoS | anycast, CDN, rate limiting (`429`) |

### Отладка

```bash
dig google.com +trace     # путь DNS от корня
curl -v https://google.com
curl -w 'dns %{time_namelookup} tcp %{time_connect} tls %{time_appconnect} ttfb %{time_starttransfer}\n' -o /dev/null -s https://google.com
```

### Вопросы с собеседований

**Что происходит, когда вводишь URL?** Раздел 3: восемь шагов за 30 секунд, потом спросите, куда углубиться.

**TCP или UDP?** Нужно всё и по порядку — TCP. Свежесть важнее полноты — UDP. Надёжно, но без head-of-line blocking и с быстрой установкой — QUIC.

**Почему HTTP/2 не решил head-of-line blocking?** Он убрал его в HTTP, но все потоки идут по одному TCP, и потеря пакета тормозит всех. QUIC разделяет потоки в транспорте.

**Как безопасно повторить POST?** Ключ идемпотентности: сервер хранит «ключ → результат» и на повтор возвращает сохранённое.

**WebSocket или SSE?** Сервер только сообщает — SSE. Обмен в обе стороны — WebSocket.

**Сайт медленный в Азии. Что делать?** Разложить время на DNS, connect, TLS, TTFB и загрузку. Долгие connect и TLS — сервер далеко: CDN, точки присутствия, HTTP/3. Долгий TTFB — далеко данные: региональные реплики и кеш. Долгая загрузка — объём: сжатие, code splitting.

## Источники

- [High Performance Browser Networking — Ilya Grigorik](https://hpbn.co/)
- [MDN: An overview of HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview)
- [Cloudflare Learning Center](https://www.cloudflare.com/learning/)
- [Maglev: A Fast and Reliable Software Network Load Balancer (Google)](https://research.google/pubs/maglev-a-fast-and-reliable-software-network-load-balancer/)
