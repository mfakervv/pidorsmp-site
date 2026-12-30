# PidorSMP Backend

Бекенд для сайта PidorSMP (статус, онлайн, новости, профили, кланы, топы, аирдропы, магазин). Раздаёт и статику сайта (index.html и все страницы).

## Запуск локально

```bash
cd backend
npm install
npm start          # http://localhost:3777
```

Открывай http://localhost:3777 — там и сайт, и API.

## API

| Метод | Путь | Описание |
|-------|------|----------|
| GET | `/api/status` | Статус сервера + онлайн + история активности |
| GET | `/api/online` | Онлайн через mcsrvstat.us |
| GET | `/api/news` | Новости |
| POST | `/api/news` | Добавить новость `{title,text,tag?,date?}` |
| DELETE | `/api/news/:id` | Удалить новость |
| GET | `/api/tops` | Топы игроков и кланов |
| GET | `/api/clans` | Список кланов |
| GET | `/api/drops` | Анонсы аирдропов |
| POST | `/api/drops` | Добавить анонс `{type,time?,status?,note?}` |
| GET | `/api/profile/:nick` | Профиль игрока |
| PUT | `/api/profile/:nick` | Сохранить профиль `{vis:{nick,badge,color,clan}}` |
| GET | `/api/store` | Тарифы магазина |
| POST | `/api/purchase` | Заявка оплаты `{nick,pack,comment?}` |

## Деплой (бесплатно)

Любая платформа Node (Render, Railway, Fly, Vercel, Koyeb). Пример для Render:

1. Создай новый **Web Service** из этого репозитория.
2. Build: `npm install` (в `backend/`), Root Directory: `backend`.
3. Start: `npm start`.
4. В настройках укажи переменную `PORT` не нужно — Render сам подставит.

После деплоя на сайт нужно указать URL бекенда — подробнее в `assets/js/app.js` (константа `BACKEND_URL`, по умолчанию пусто = берётся с того же хоста `/api`).

## Реальная статистика (Skript)

1. Положи `aternos-control/skript/stats-export.sk` в папку Skript сервера и выполни `sk reload stats-export.sk`.
2. Игра собирает баланс, убийства, смерти и клан. Команда `/exportstats` (оп) пишет строки `STAT;ник;баланс;убийства;смерти;клан` в лог.
3. Скопируй эти строки из `logs/latest.log` и отправь на бекенд:

```bash
curl -X POST https://<твой-бекенд>/api/stats/text \
  -H "X-Stats-Token: <STATS_TOKEN>" -H "Content-Type: text/plain" \
  --data-binary @stats.txt
```

Альтернатива — `POST /api/stats` с JSON `{players:[...], clans:[...]}`.

`STATS_TOKEN` задаётся переменной окружения на хостинге бекенда. Без неё запись отключена.

**Важно:** скрипт написан без проверки на живом сервере. Синтаксис баланса Vault и плейсхолдер UltimateTeams (`%%ultimateteams_teamName%%`) могут потребовать правки.

## Данные

Хранятся в `backend/data/db.json` (автосоздаётся при первом запуске). Не коммитится.
