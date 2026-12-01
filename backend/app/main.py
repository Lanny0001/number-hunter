
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path
import json
import os
import uvicorn

app = FastAPI(title="NUMBER HUNTER API", version="0.3.1")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

BASE_DIR = Path(__file__).parent

DATA = json.loads(
    (BASE_DIR / "game_data.json").read_text(encoding="utf-8")
)

FRONTEND_DIR = Path("/app/frontend/dist")
INDEX_FILE = FRONTEND_DIR / "index.html"
ASSETS_DIR = FRONTEND_DIR / "assets"

# Создаём папки, если их ещё нет
ASSETS_DIR.mkdir(parents=True, exist_ok=True)

# Подключаем статические файлы интерфейса
app.mount(
    "/assets",
    StaticFiles(directory=ASSETS_DIR),
    name="assets"
)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "project": "NUMBER HUNTER"
    }


@app.get("/api/catalog/cars")
def cars():
    return DATA["cars"]


@app.get("/api/catalog/businesses")
def businesses():
    return DATA["businesses"]


@app.get("/api/catalog/countries")
def countries():
    return DATA["countries"]


# Главная страница
@app.get("/")
def frontend():
    if not INDEX_FILE.is_file():
        return {
            "error": "Frontend index.html not found",
            "frontend_dir_exists": FRONTEND_DIR.exists(),
            "files": [
                p.name for p in FRONTEND_DIR.iterdir()
            ] if FRONTEND_DIR.exists() else []
        }

    return FileResponse(INDEX_FILE)


# Обработка маршрутов React
@app.get("/{full_path:path}")
def frontend_routes(full_path: str):
    requested_file = FRONTEND_DIR / full_path

    if requested_file.is_file():
        return FileResponse(requested_file)

    if INDEX_FILE.is_file():
        return FileResponse(INDEX_FILE)

    return {
        "error": "Frontend index.html not found",
        "requested_path": full_path,
        "frontend_dir_exists": FRONTEND_DIR.exists(),
        "files": [
            p.name for p in FRONTEND_DIR.iterdir()
        ] if FRONTEND_DIR.exists() else []
    }


if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=int(os.getenv("PORT", "3000"))
    )
