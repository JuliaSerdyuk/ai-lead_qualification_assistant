# AI-помощник первичной квалификации входящих заявок

Веб-приложение для B2B-отделов продаж: принимает заявку (имя, телефон, текст) и за ~10 секунд выдаёт менеджеру структурированное досье на базе GigaChat API.

## Что возвращает

- тип лида: целевой / нецелевой / неясно
- известные факты: бюджет, сроки, количество, спецификации
- чего не хватает для КП
- следующий шаг менеджера
- черновик ответа клиенту (кнопка копирования)
- флаг «требуется человек» + контакт клиента
- журнал обработанных заявок с фильтрами

## Демо и скриншоты

**Целевая заявка:**

![Целевая заявка](lead-target.jpg)

**Нецелевая заявка:**

![Нецелевая заявка](lead-non-target.jpg)

**Неясная заявка:**

![Неясная заявка](lead-unclear.jpg)

**Запись обработки заявки:**

![Демо обработки](demo.gif)

## Стек

Node.js · Express · GigaChat API (Sber) · ванильный JS (single-file frontend) · localStorage для журнала

## Запуск

Требуется Node.js 18+.

1. `git clone https://github.com/JuliaSerdyuk/ai-lead_qualification_assistant.git` и `cd ai-lead_qualification_assistant`
2. `npm install`
3. Скопируй `.env.example` в `.env` и заполни ключи из консоли GigaChat
4. Запуск на Windows: `$env:NODE_TLS_REJECT_UNAUTHORIZED="0"; npm start`
5. Открой http://localhost:3000

## Структура проекта

- `server.js` — Express: OAuth, запрос к GigaChat, нормализация JSON
- `public/index.html` — интерфейс: форма, досье заявки, журнал
- `.env.example` — шаблон ключей без секретов
- `.gitignore` — исключает node_modules и .env из Git
- `LICENSE` — лицензия MIT
- `docs/` — архив кейсов
- `lead-target.jpg`, `lead-non-target.jpg`, `lead-unclear.jpg` — скриншоты трёх типов заявок
- `demo.gif` — запись обработки заявки

## Архив кейсов

- [ИИ-ассистент для компании по установке окон](docs/case-windows-assistant.md) — диалог на Qwen + Suvvy + Google Calendar; 78% обращений без человека, 42% конверсия в запись на замер.

## Лицензия

[MIT](LICENSE)
