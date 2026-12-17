
# Этап 1. Сборка приложения
FROM node:22.23.5-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build


# Этап 2. Production-образ
FROM node:22.23.5-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder /app/dist ./dist

# Создаём непривилегированного пользователя
RUN mkdir -p /app/dist/public/images /app/dist/public/temp \
  && chown -R node:node /app

USER node

EXPOSE 3000

CMD ["node", "dist/app.js"]
