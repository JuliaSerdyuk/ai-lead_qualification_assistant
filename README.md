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
3. Скопируй `.env.example` → `.env`, заполни ключи из [консоли GigaChat](https://developers.sber.ru/portal/products/gigachat-api)
4. Запуск на Windows (цепочка сертификатов GigaChat не входит в доверенное хранилище Node): `$env:NODE_TLS_REJECT_UNAUTHORIZED="0"; npm start`
5. Открой http://localhost:3000

## Структура проекта
