
FROM node:22-slim AS frontend-build

WORKDIR /frontend

COPY frontend/package.json ./
RUN npm install

COPY frontend/ ./
RUN npm run build

FROM python:3.11-slim

WORKDIR /app

ENV PYTHONUNBUFFERED=1
ENV DATA_DIR=/app/data
ENV PORT=3000

COPY . .

RUN python -m pip install --no-cache-dir fastapi "uvicorn[standard]" pydantic

COPY --from=frontend-build /frontend/dist /app/frontend/dist

RUN mkdir -p /app/data

EXPOSE 3000

CMD ["python", "-m", "uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "3000"]
