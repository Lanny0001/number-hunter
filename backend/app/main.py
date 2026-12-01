from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
import json

app = FastAPI(title="NUMBER HUNTER API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
DATA = json.loads((Path(__file__).parent / "game_data.json").read_text(encoding="utf-8"))

@app.get("/health")
def health():
    return {"status": "ok", "project": "NUMBER HUNTER"}

@app.get("/api/catalog/cars")
def cars():
    return DATA["cars"]

@app.get("/api/catalog/businesses")
def businesses():
    return DATA["businesses"]

@app.get("/api/catalog/countries")
def countries():
    return DATA["countries"]
