
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path
import json
import os
import uvicorn

app = FastAPI(title="NUMBER HUNTER API", version="0.2.0")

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

# Создаём папку assets, если её ещё нет
(FRONTEND_DIR / "assets").mkdir(parents=True, exist_ok=True)

app.mount(
    "/assets",
    StaticFiles(directory=FRONTEND_DIR / "assets"),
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

# Временная диагностика главной страницы
@app.get("/")
def frontend():
    return {
        "frontend_dir_exists": FRONTEND_DIR.exists(),
        "index_exists": (FRONTEND_DIR / "index.html").exists(),
        "assets_exists": (FRONTEND_DIR / "assets").exists(),
        "files": [
            p.name for p in FRONTEND_DIR.iterdir()
        ] if FRONTEND_DIR.exists() else []
    }

@app.get("/{full_path:path}")
def frontend_routes(full_path: str):
    return {
        "frontend_dir_exists": FRONTEND_DIR.exists(),
        "index_exists": (FRONTEND_DIR / "index.html").exists(),
        "assets_exists": (FRONTEND_DIR / "assets").exists(),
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
