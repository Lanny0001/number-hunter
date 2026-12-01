
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path
import json
import os
import uvicorn

app = FastAPI(
    title="NUMBER HUNTER API",
    version="0.5.1"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

BASE_DIR = Path(__file__).parent

# Данные игры
DATA_FILE = BASE_DIR / "game_data.json"

if not DATA_FILE.is_file():
    raise RuntimeError(f"Game data file not found: {DATA_FILE}")

DATA = json.loads(DATA_FILE.read_text(encoding="utf-8"))

# Папка с фотографиями автомобилей
CAR_IMAGES_DIR = BASE_DIR / "car_images"

# Исправление конфликта: если car_images оказался файлом,
# удаляем его и создаём настоящую папку
if CAR_IMAGES_DIR.exists() and CAR_IMAGES_DIR.is_file():
    CAR_IMAGES_DIR.unlink()

CAR_IMAGES_DIR.mkdir(parents=True, exist_ok=True)

# Собранный React-интерфейс
FRONTEND_DIR = Path("/opt/number-hunter/frontend")
INDEX_FILE = FRONTEND_DIR / "index.html"
ASSETS_DIR = FRONTEND_DIR / "assets"

if not INDEX_FILE.is_file():
    raise RuntimeError(
        f"Frontend index.html not found: {INDEX_FILE}"
    )

if not ASSETS_DIR.is_dir():
    raise RuntimeError(
        f"Frontend assets directory not found: {ASSETS_DIR}"
    )

# Статические файлы React
app.mount(
    "/assets",
    StaticFiles(directory=ASSETS_DIR),
    name="assets"
)

# Фотографии автомобилей
app.mount(
    "/car-images",
    StaticFiles(directory=CAR_IMAGES_DIR),
    name="car-images"
)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "project": "NUMBER HUNTER",
        "version": "0.5.1"
    }


@app.get("/api/catalog/cars")
def cars():
    result = []

    for car in DATA["cars"]:
        item = car.copy()
        item["image"] = f"/car-images/{car['id']}.webp"
        result.append(item)

    return result


@app.get("/api/catalog/businesses")
def businesses():
    return DATA["businesses"]


@app.get("/api/catalog/countries")
def countries():
    return DATA["countries"]


# Главная страница
@app.get("/")
def frontend():
    return FileResponse(INDEX_FILE)


# Внутренние маршруты React
@app.get("/{full_path:path}")
def frontend_routes(full_path: str):
    requested_file = FRONTEND_DIR / full_path

    if requested_file.is_file():
        return FileResponse(requested_file)

    return FileResponse(INDEX_FILE)


if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=int(os.getenv("PORT", "3000"))
    )
