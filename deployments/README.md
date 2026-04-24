## Frontend Deploy

Фронтенд собирается как `Next.js standalone` и запускается в контейнере на порту `3000`.

### Что нужно на сервере

1. Образ фронтенда должен быть опубликован в registry.
2. На сервер нужно положить только [docker-compose.yaml](/home/saucesamba/Рабочий%20стол/avito-fron/deployments/docker-compose.yaml).
3. `nginx` из backend-стека должен проксировать фронт на `host.docker.internal:3000` или на опубликованный хостовый порт `3000`.

### Переменные окружения

- `FRONTEND_IMAGE` - образ фронтенда, например `ghcr.io/acme/avito-fron:latest`
- `API_BASE_URL` - публичный URL backend API, например `https://baumito.space/api/v1`
- `MEDIA_BASE_URL` - публичный URL медиа, например `https://media.baumito.space`
- `ADMIN_ID` - id администратора
- `SUPPORT_AD_ID` - id объявления для чата с поддержкой

### Запуск

```bash
docker compose -f docker-compose.yaml pull
docker compose -f docker-compose.yaml up -d
```

### Сборка образа с встроенным config.yaml

`config.yaml` теперь генерируется прямо внутри образа из `build-arg`.

Пример:

```bash
docker build \
  -t ghcr.io/<you>/avito-fron:latest \
  --build-arg API_BASE_URL=https://baumito.space/api/v1 \
  --build-arg MEDIA_BASE_URL=https://media.baumito.space \
  --build-arg ADMIN_ID=<admin-id> \
  --build-arg SUPPORT_AD_ID=<support-ad-id> \
  .
```

После этого на сервере можно использовать только `image:` без отдельного `config.yaml`.
