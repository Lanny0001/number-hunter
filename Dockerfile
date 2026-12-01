
FROM node:22-slim AS frontend-build

WORKDIR /frontend

# Установка зависимостей React
COPY frontend/package.json ./
RUN npm install

# Копирование исходников интерфейса
COPY frontend/ ./

# Проверка исходников
RUN echo "=== FRONTEND SOURCE ===" \
    && ls -la /frontend \
    && test -f /frontend/index.html \
    && echo "INDEX FOUND"

# Сборка React-приложения
RUN npm run build

# Проверка готовой сборки
RUN echo "=== FRONTEND DIST ===" \
    && ls -la /frontend/dist \
    && ls -la /frontend/dist/assets \
    && test -f /frontend/dist/index.html \
    && echo "INDEX DIST FOUND"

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

# Копирование интерфейса ВНЕ папки проекта
COPY --from=frontend-build /frontend/dist /opt/number-hunter/frontend

# Проверка скопированного интерфейса
RUN echo "=== FINAL FRONTEND ===" \
    && ls -la /opt/number-hunter/frontend \
    && test -f /opt/number-hunter/frontend/index.html \
    && echo "FINAL INDEX FOUND"

# Создание папки данных
RUN mkdir -p /app/data

EXPOSE 3000

# Запуск сервера
CMD ["python", "-m", "uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "3000"]
