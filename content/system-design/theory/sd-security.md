---
id: sd-security
status: draft
checked: 2026-12-14
---

# Безопасность

## Зачем на интервью

Тема всплывает в «Глубине», когда в задаче есть чужой контент (письмо, комментарий, вставка в редактор), вход пользователя или встраивание на чужой сайт. Интервьюер смотрит, назовёте ли вы угрозы сами и закроете ли их слоями. Как устроены TLS, cookies и CORS — в [Базе](../../base/internet.md).

## Ключевые идеи

- **Чужие данные попадают в DOM только как текст.** Фреймворк экранирует по контексту сам, пока вы его не обходите. [OWASP · XSS Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
  - **Don't:** `<div dangerouslySetInnerHTML={{ __html: comment }} />` — `<img src=x onerror=…>` выполнится у каждого читателя.
  - **Do:** `{comment}` как текст; разметка — через санитайзер по белому списку `DOMPurify.sanitize(html)` или ограниченный Markdown со своими компонентами.
- **Strict CSP — второй слой, если XSS всё-таки прошёл.** Выполняется только скрипт с nonce текущего ответа; allowlist доменов обходят через JSONP и старые библиотеки на этих доменах. [web.dev · Strict CSP](https://web.dev/articles/strict-csp)
  - **Don't:** `script-src 'self' https://cdn.example.com 'unsafe-inline'` — `unsafe-inline` выключает защиту, а домен разрешает любой свой скрипт.
  - **Do:** сначала `Content-Security-Policy-Report-Only`, по отчётам — боевой заголовок:
    ```http
    Content-Security-Policy:
      script-src 'nonce-r4nd0m' 'strict-dynamic';
      object-src 'none'; base-uri 'none'
    ```
- **Trusted Types закрывают DOM XSS в приёмниках.** С `require-trusted-types-for 'script'` браузер отклоняет строку в `innerHTML` или `script.src`; проходит только значение из именованной политики. [web.dev · Trusted Types](https://web.dev/articles/trusted-types)
  - **Don't:** искать `innerHTML` грепом на ревью — новый приёмник придёт в следующем PR или с зависимостью.
  - **Do:** одна политика `trustedTypes.createPolicy('sanitize', { createHTML: (s) => DOMPurify.sanitize(s) })`.
- **Токен сессии — в `HttpOnly`-cookie, не в `localStorage`.** XSS читает `localStorage` и уносит токен; `HttpOnly`-cookie скрипту не видна, хотя слать запросы от имени пользователя XSS всё ещё может. [OWASP · HTML5 Security](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html)
  - **Don't:** `localStorage.setItem('token', jwt)` — долгоживущий токен уходит одной строкой.
  - **Do:** `Set-Cookie: sid=…; HttpOnly; Secure; SameSite=Lax`; если API нужен bearer — короткий access-токен в памяти, refresh — в `HttpOnly`-cookie.
- **Cookie-сессии нужна защита от CSRF, `SameSite` — только её часть.** «Сайт» для `SameSite` — регистрируемый домен: соседний поддомен с XSS остаётся same-site. [OWASP · CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
  - **Don't:** `GET /cart/remove?id=7` — `Lax`-cookie уходит при переходе по ссылке с чужого сайта, и ссылка выполняет действие.
  - **Do:** мутации только POST/PUT/DELETE; `SameSite` явно, не по умолчанию браузера; сервер проверяет CSRF-токен или `Origin` / `Sec-Fetch-Site`.
- **Встраивание — явные списки: кто обрамляет и чьи сообщения принимать.** `frame-ancestors` решает, кто покажет страницу во фрейме (защита от clickjacking), проверка `event.origin` — чьи `postMessage` слушать. [MDN · postMessage](https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage)
  - **Don't:** `addEventListener('message', (e) => apply(e.data))` и `parent.postMessage(token, '*')` — любая страница шлёт команды и читает токен.
  - **Do:** `frame-ancestors` со списком хостов тенанта, и в коде:
    ```js
    if (!allowedHosts.has(e.origin)) return;
    if (e.source !== frame.contentWindow) return;
    parent.postMessage(msg, hostOrigin);
    ```

## Варианты и компромиссы

| Подход | Когда брать | Цена | Пример задачи |
|---|---|---|---|
| Структурная модель: JSON-узлы, рендер своими компонентами | редактор, форматированные комментарии | парсер вставки, белый список узлов | [Rich Text Editor](../cards/w09-d2-rich-text-editor/design.md) |
| Санитайзер по белому списку + strict CSP | чужой HTML-фрагмент на своей странице | обновлять санитайзер; CSP ломает inline-скрипты | [E-commerce Marketplace](../cards/w06-d2-e-commerce/design.md) |
| `<iframe sandbox srcdoc>` без `allow-same-origin` | целые чужие документы: письма, превью | высота и ссылки через родителя | [Email Client](../cards/w07-d2-email-client/design.md) |
| Iframe на своём origin + `postMessage` | виджет или оплата на чужих страницах | протокол сообщений, ресайз, фокус | [Streaming Chat Widget](../cards/ex-05-embeddable-streaming-chat/design.md) |

**По умолчанию:** текст как текст; HTML — через модель или санитайзер; чужие документы — в песочнице; везде strict CSP, `HttpOnly`-cookie и CSRF-защита мутаций.

## Ответ уровня L5

Фразы, которые можно сказать вслух:

1. "User content is data: it reaches the DOM as text, and the only HTML path goes through an allowlist sanitizer."
2. "I'd add a nonce-based strict CSP as defense in depth, rolled out in report-only mode first."
3. "The session lives in an HttpOnly, Secure, SameSite cookie, and mutations also check a CSRF token or the Origin header."
4. "Untrusted documents like emails render in a sandboxed iframe without allow-same-origin."
5. "For the embeddable widget, both sides check the postMessage origin, and frame-ancestors lists the allowed hosts."

| Слабо (L4) | L5 |
|---|---|
| «санитайзим на сервере» — и всё | слои: экранирование, санитайзер, CSP, Trusted Types |
| токен в `localStorage`, «XSS у нас нет» | `HttpOnly`-cookie и CSRF-защита; исходит из того, что XSS случится |
| CORS как защита от атак | CORS решает, кто читает ответы; CSRF — кто отправляет запросы |
| виджет «скриптом на страницу» | iframe на своём origin, проверка origin, `frame-ancestors` |

## Частые ошибки

| Don't | Do | Почему |
|---|---|---|
| `Access-Control-Allow-Origin` = присланный `Origin` при `Allow-Credentials: true` | список разрешённых origin | любой сайт читает ответы с cookies пользователя |
| `<a href={userUrl}>` без проверки схемы | пропускать только `https:` и `mailto:` | `javascript:`-ссылка выполнится по клику |
| `sandbox="allow-scripts allow-same-origin"` для чужого HTML | одно из двух или отдельный домен | скрипт внутри снимает `sandbox` со своего фрейма |
| Править HTML строками после санитайзера | санитайзер — последний шаг перед вставкой | склейка возвращает опасную разметку |
| Отдавать файлы пользователей с основного домена | отдельный домен, `Content-Disposition: attachment`, `nosniff` | загруженный HTML или SVG выполнится в вашем origin |

## Проверь себя

1. **Почему `SameSite=Lax` не отменяет CSRF-токен?**
   Ориентир: same-site — весь регистрируемый домен, соседний поддомен обходит защиту; `Lax` пропускает переходы верхнего уровня.
2. **Что остаётся у XSS, если токен в `HttpOnly`-cookie?**
   Ориентир: запросы от имени пользователя, пока страница открыта; токен не утечёт, но CSP всё равно нужен.
3. **Чем strict CSP на nonce лучше allowlist доменов?**
   Ориентир: на доменах из списка бывают JSONP и библиотеки, обходящие CSP; nonce новый на каждый ответ.
4. **Как безопасно показать HTML-письмо?**
   Ориентир: санитайзер по белому списку, `<iframe sandbox srcdoc>` без скриптов и `allow-same-origin`, изображения через прокси без cookie.
5. **Виджет встраивается на сайты клиентов. Что проверяет каждая сторона?**
   Ориентир: обе стороны проверяют `origin` (хост — ещё и `source`) по списку тенанта; `targetOrigin` вместо `*`; `frame-ancestors` по тому же списку.

## Источники

**Прочитать (20 минут)**

- [OWASP · Cross Site Scripting Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html) — контексты экранирования и санитайзеры.
- [web.dev · Mitigate XSS with a strict CSP](https://web.dev/articles/strict-csp)

**Справка**

- [OWASP · CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) — токены, `Origin`, Fetch Metadata.
- [web.dev · SameSite cookies explained](https://web.dev/articles/samesite-cookies-explained)
- [MDN · CSP: frame-ancestors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy/frame-ancestors) — защита от clickjacking.
- [MDN · CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)
