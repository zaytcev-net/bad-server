https://github.com/zaytcev-net/bad-server.git

# WebLarek — защищённый backend

Учебный проект Яндекс Практикума: аудит безопасности и устранение уязвимостей приложения интернет-магазина WebLarek.

Проект состоит из frontend-приложения, REST API, MongoDB и Nginx. Сервисы запускаются через Docker Compose.

## Содержание

- [Стек технологий](#стек-технологий)
- [Архитектура](#архитектура)
- [Требования](#требования)
- [Локальный запуск](#локальный-запуск)
- [Переменные окружения](#переменные-окружения)
- [Проверка backend](#проверка-backend)
- [Реализованные меры безопасности](#реализованные-меры-безопасности)
- [CI](#ci)
- [Полезные адреса](#полезные-адреса)

## Стек технологий

| Компонент | Технологии |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, Express, TypeScript |
| База данных | MongoDB, Mongoose |
| Валидация | Joi, Celebrate |
| Аутентификация | JSON Web Token, bcryptjs |
| Защита запросов | Helmet, CSRF-защита, express-rate-limit |
| Веб-сервер | Nginx |
| Контейнеризация | Docker, Docker Compose |

## Архитектура

```text
Браузер
   |
   v
 Nginx :80
   |----------------------|
   v                      v
Frontend               Backend :3000
                          |
                          v
                       MongoDB :27017
```

Nginx отдаёт frontend-приложение и проксирует API-запросы к backend. Backend взаимодействует с MongoDB.

## Требования

Перед запуском установите:

- Docker Desktop с поддержкой Docker Compose;
- Git;
- Git Bash или WSL (для команд импорта данных с перенаправлением ввода).

## Локальный запуск

Все команды ниже выполняются из корневой директории репозитория.

### 1. Получить проект

```bash
git clone https://github.com/zaytcev-net/bad-server.git
cd bad-server
```

Если нужно проверить рабочую ветку проекта:

```bash
git switch review
```

### 2. Создать локальные файлы окружения

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Файлы `.env` предназначены для локальных значений и не должны попадать в Git.

Перед запуском замените демонстрационные секреты в `backend/.env` на собственные случайные значения. Для разных назначений используйте разные секреты: `AUTH_ACCESS_TOKEN_SECRET`, `AUTH_REFRESH_TOKEN_SECRET` и `CSRF_SECRET`.

### 3. Запустить MongoDB

```bash
docker compose up -d --wait mongo
```

MongoDB будет доступна с хоста по адресу:

```text
mongodb://root:example@localhost:27018/weblarek?authSource=admin
```

Эти учётные данные заданы в учебной конфигурации Docker Compose. Не используйте их в реальном окружении.

### 4. Импортировать учебные данные

Из корня репозитория выполните в Git Bash:

```bash
docker compose exec -T mongo mongoimport \
  --authenticationDatabase admin \
  -u root -p example \
  -d weblarek -c users \
  --jsonArray < .dump/weblarek.users.json

docker compose exec -T mongo mongoimport \
  --authenticationDatabase admin \
  -u root -p example \
  -d weblarek -c products \
  --jsonArray < .dump/weblarek.products.json
```

В каталоге `backend/src/public/images/` находятся изображения, используемые учебными товарами.

Если данные уже импортированы, повторно выполнять этот шаг не нужно: повторный импорт может привести к появлению дубликатов.

### 5. Собрать и запустить приложение

```bash
docker compose up -d --build
```

Проверить состояние контейнеров:

```bash
docker compose ps
```

Посмотреть логи backend:

```bash
docker compose logs -f backend
```

Открыть приложение:

- Каталог: http://localhost/
- Страница входа: http://localhost/login/
- Панель администратора: http://localhost/admin/

Если порт `80` занят, запустите Nginx на другом локальном порту:

В Git Bash / WSL:

```bash
BAD_SERVER_HTTP_PORT=18018 docker compose up -d --build
```

В Windows PowerShell:

```powershell
$env:BAD_SERVER_HTTP_PORT = "18018"
docker compose up -d --build
```

Тогда приложение будет доступно по адресу http://localhost:18018/.

### Остановка

```bash
docker compose down
```

Команда `docker compose down` останавливает и удаляет контейнеры и сеть, но сохраняет именованные тома. Не добавляйте `-v`, если хотите сохранить локальную базу данных и загруженные файлы.

## Переменные окружения

Основные параметры backend находятся в `backend/.env.example`:

| Переменная | Назначение |
|---|---|
| `PORT` | Порт backend внутри контейнера |
| `DB_ADDRESS` | Строка подключения к MongoDB |
| `UPLOAD_PATH` | Каталог загруженных изображений |
| `UPLOAD_PATH_TEMP` | Временный каталог загрузок |
| `ORIGIN_ALLOW` | Разрешённый origin frontend |
| `AUTH_ACCESS_TOKEN_EXPIRY` | Срок действия access-токена |
| `AUTH_REFRESH_TOKEN_EXPIRY` | Срок действия refresh-токена |
| `AUTH_ACCESS_TOKEN_SECRET` | Секрет подписи access-токена |
| `AUTH_REFRESH_TOKEN_SECRET` | Секрет подписи refresh-токена |
| `CSRF_SECRET` | Секрет CSRF-защиты |

Для frontend в `frontend/.env.example` предусмотрена переменная `VITE_API_ORIGIN`. В Docker-образе frontend используется относительный адрес `/api`.

Не публикуйте реальные `.env`, токены, пароли и секреты в репозитории, логах или скриншотах.

## Проверка backend

Перейдите в каталог backend:

```bash
cd backend
```

Установить зависимости:

```bash
npm ci
```

Проверить стиль кода:

```bash
npm run lint
```

Собрать TypeScript:

```bash
npm run build
```

Вернуться в корень проекта:

```bash
cd ..
```

Скрипт `npm test` в `backend/package.json` является заглушкой. Автоматические проектные проверки запускаются отдельным workflow GitHub Actions.

## Реализованные меры безопасности

В рамках аудита и исправления backend применены, в частности, следующие меры:

- проверка аутентификации и разграничение доступа по ролям;
- валидация входных данных и ограничение допустимых параметров запросов;
- защита от CSRF для изменяющих состояние запросов;
- ограничение частоты API-запросов;
- безопасная обработка загружаемых изображений и проверка их содержимого;
- ограничение размера загружаемого файла;
- нормализация пагинации и ограничение размера страницы;
- настройка HTTP security headers через Helmet;
- хеширование паролей с использованием bcrypt;
- очистка пользовательского HTML перед отображением.

Это описание отражает реализованные механизмы проекта, но не является гарантией отсутствия всех возможных уязвимостей. Перед использованием в production необходимы отдельная проверка конфигурации, секретов, инфраструктуры и бизнес-логики.

## CI

GitHub Actions запускает автоматические проверки при push в репозиторий.

Последний успешный запуск для коммита `ac5c309`:

- Workflow: **Tests**
- Ветка: `review`
- Результат: **success**

[Открыть успешный запуск GitHub Actions](https://github.com/zaytcev-net/bad-server/actions/runs/50162616597).

## Полезные адреса

- [Репозиторий GitHub](https://github.com/zaytcev-net/bad-server)
- [Workflow Tests](https://github.com/zaytcev-net/bad-server/actions/workflows/tests.yml)
- [Инструкция по учебным данным](.dump/README.md)
