
FROM node:22-slim AS frontend-build

WORKDIR /frontend

# Установка зависимостей React
COPY frontend/package.json ./
RUN npm install

# Копирование исходников интерфейса
COPY frontend/ ./

# Проверка исходных файлов перед сборкой
RUN echo "=== FRONTEND SOURCE ===" && pwd && ls -la /frontend && echo "=== INDEX CHECK ===" && test -f /frontend/index.html && echo "INDEX FOUND"

# Сборка React-приложения
RUN npm run build

# Проверка результата сборки
RUN echo "=== FRONTEND DIST ===" && ls -la /frontend/dist && echo "=== ASSETS ===" && ls -la /frontend/dist/assets && echo "=== INDEX DIST CHECK ===" && test -f /frontend/dist/index.html && echo "INDEX DIST FOUND"

# Python API
FROM python:3.11-slim

WORKDIR /app

ENV PYTHONUNBUFFERED=1
ENV DATA_DIR=/app/data
ENV PORT=3000

# Копирование проекта
COPY . .

# Установка Python-зависимостей
RUN python -m pip install --no-cache-dir fastapi "uvicorn[standard]" pydantic

# Копирование собранного интерфейса
COPY --from=frontend-build /frontend/dist /app/frontend/dist

# Создание папки данных
RUN mkdir -p /app/data

EXPOSE 3000

# Запуск сервера
CMD ["python", "-m", "uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "3000"]
