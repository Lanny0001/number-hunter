
FROM python:3.11-slim

WORKDIR /app

ENV PYTHONUNBUFFERED=1
ENV DATA_DIR=/app/data

COPY . .

RUN python -m pip install --no-cache-dir fastapi "uvicorn[standard]" pydantic

RUN mkdir -p /app/data

EXPOSE 3000

CMD ["python", "-m", "uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "3000"]
