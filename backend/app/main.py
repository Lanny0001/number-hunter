
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path
import json
import os
import uvicorn

# Создание приложения
app = FastAPI(
    title="NUMBER HUNTER API",
    version="0.4.0"
)

# Настройка CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

# Путь к backend
BASE_DIR = Path(__file__).parent

# Загрузка игровых данных
DATA_FILE = BASE_DIR / "game_data.json"

DATA = json.loads(
    DATA_FILE.read_text(encoding="utf-8")
)

# Путь к собранному React-интерфейсу
FRONTEND_DIR = Path("/opt/number-hunter/frontend")
INDEX_FILE = FRONTEND_DIR / "index.html"
ASSETS_DIR = FRONTEND_DIR / "assets"

# Проверка файлов интерфейса
if not INDEX_FILE.is_file():
    raise RuntimeError(
        f"Frontend index.html not found: {INDEX_FILE}"
    )

if not ASSETS_DIR.is_dir():
    raise RuntimeError(
        f"Frontend assets directory not found: {ASSETS_DIR}"
    )

# Подключение статических файлов
app.mount(
    "/assets",
    StaticFiles(directory=ASSETS_DIR),
    name="assets"
)


# Проверка API
@app.get("/health")
def health():
    return {
        "status": "ok",
        "project": "NUMBER HUNTER",
        "version": "0.4.0"
    }


# Каталог автомобилей
@app.get("/api/catalog/cars")
def cars():
    return DATA["cars"]


# Каталог бизнесов
@app.get("/api/catalog/businesses")
def businesses():
    return DATA["businesses"]


# Каталог стран
@app.get("/api/catalog/countries")
def countries():
    return DATA["countries"]


# Главная страница
@app.get("/")
def frontend():
    return FileResponse(INDEX_FILE)


# Маршруты React
@app.get("/{full_path:path}")
def frontend_routes(full_path: str):
    requested_file = FRONTEND_DIR / full_path

    if requested_file.is_file():
        return FileResponse(requested_file)

    return FileResponse(INDEX_FILE)


# Запуск сервера
if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=int(os.getenv("PORT", "3000"))
    )
