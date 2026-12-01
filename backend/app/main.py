
from fastapi import FastAPI, HTTPException, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from pathlib import Path
from typing import Optional
import hashlib
import hmac
import json
import os
import sqlite3
import time
import uvicorn
from urllib.parse import parse_qsl


app = FastAPI(
    title="NUMBER HUNTER API",
    version="0.7.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)


# --------------------------------------------------
# ПУТИ И НАСТРОЙКИ
# --------------------------------------------------

BASE_DIR = Path(__file__).parent
DATA_FILE = BASE_DIR / "game_data.json"

if not DATA_FILE.is_file():
    raise RuntimeError(f"Game data file not found: {DATA_FILE}")

DATA = json.loads(DATA_FILE.read_text(encoding="utf-8"))

CAR_IMAGES_DIR = BASE_DIR / "car_images"

if CAR_IMAGES_DIR.exists() and CAR_IMAGES_DIR.is_file():
    CAR_IMAGES_DIR.unlink()

CAR_IMAGES_DIR.mkdir(parents=True, exist_ok=True)

FRONTEND_DIR = Path("/opt/number-hunter/frontend")
INDEX_FILE = FRONTEND_DIR / "index.html"
ASSETS_DIR = FRONTEND_DIR / "assets"

if not INDEX_FILE.is_file():
    raise RuntimeError(f"Frontend index.html not found: {INDEX_FILE}")

if not ASSETS_DIR.is_dir():
    raise RuntimeError(f"Frontend assets directory not found: {ASSETS_DIR}")

DATA_DIR = Path(os.getenv("DATA_DIR", "/app/data"))
DATA_DIR.mkdir(parents=True, exist_ok=True)

DB_PATH = DATA_DIR / "number_hunter.sqlite3"

BOT_TOKEN = os.getenv("BOT_TOKEN", "").strip()
ADMIN_TELEGRAM_ID = os.getenv("ADMIN_TELEGRAM_ID", "").strip()

LISTING_FEE_PER_HOUR = 20000
MAX_LISTING_HOURS = 720
TELEGRAM_AUTH_MAX_AGE = 86400


# --------------------------------------------------
# SQLITE
# --------------------------------------------------

def get_db():
    connection = sqlite3.connect(DB_PATH, timeout=30)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def init_db():
    with get_db() as db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS players (
                telegram_id INTEGER PRIMARY KEY,
                balance INTEGER NOT NULL DEFAULT 1000000,
                game_state TEXT NOT NULL,
                migration_done INTEGER NOT NULL DEFAULT 0,
                created_at INTEGER NOT NULL
            )
        """)

        db.execute("""
            CREATE TABLE IF NOT EXISTS listings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                seller_id INTEGER NOT NULL,
                item_type TEXT NOT NULL,
                item_json TEXT NOT NULL,
                price INTEGER NOT NULL,
                fee_paid INTEGER NOT NULL,
                expires_at INTEGER NOT NULL,
                created_at INTEGER NOT NULL,
                active INTEGER NOT NULL DEFAULT 1,
                FOREIGN KEY(seller_id) REFERENCES players(telegram_id)
            )
        """)

        db.execute("""
            CREATE INDEX IF NOT EXISTS idx_listings_active
            ON listings(active, expires_at)
        """)

        db.commit()


init_db()


# --------------------------------------------------
# TELEGRAM MINI APP AUTH
# --------------------------------------------------

def verify_telegram_init_data(init_data: str):
    if not BOT_TOKEN:
        raise HTTPException(
            status_code=500,
            detail="BOT_TOKEN is not configured"
        )

    if not init_data:
        raise HTTPException(
            status_code=401,
            detail="Telegram authorization data is missing"
        )

    try:
        pairs = dict(parse_qsl(init_data, keep_blank_values=True))
        received_hash = pairs.pop("hash", None)

        if not received_hash:
            raise ValueError("Missing hash")

        data_check_string = "\n".join(
            f"{key}={value}"
            for key, value in sorted(pairs.items())
        )

        secret_key = hmac.new(
            b"WebAppData",
            BOT_TOKEN.encode(),
            hashlib.sha256
        ).digest()

        calculated_hash = hmac.new(
            secret_key,
            data_check_string.encode(),
            hashlib.sha256
        ).hexdigest()

        if not hmac.compare_digest(calculated_hash, received_hash):
            raise ValueError("Invalid Telegram signature")

        auth_date = int(pairs.get("auth_date", "0"))
        current_time = int(time.time())

        if auth_date <= 0 or current_time - auth_date > TELEGRAM_AUTH_MAX_AGE:
            raise ValueError("Telegram authorization has expired")

        if auth_date > current_time + 60:
            raise ValueError("Invalid authorization date")

        user_data = json.loads(pairs.get("user", "{}"))
        telegram_id = int(user_data["id"])

        return telegram_id

    except Exception:
        raise HTTPException(
            status_code=401,
            detail="Telegram authorization failed"
        )


def get_current_player(
    x_telegram_init_data: Optional[str] = Header(
        default=None,
        alias="X-Telegram-Init-Data"
    )
):
    return verify_telegram_init_data(x_telegram_init_data or "")


# --------------------------------------------------
# ИГРОВЫЕ ПРОФИЛИ
# --------------------------------------------------

def default_game_state():
    return {
        "balance": 1000000,
        "spins": 0,
        "cars": [],
        "plates": [],
        "selectedCarId": None,
        "selectedPlateId": None
    }


def get_player_row(db, telegram_id):
    return db.execute(
        "SELECT * FROM players WHERE telegram_id = ?",
        (telegram_id,)
    ).fetchone()


def ensure_player(db, telegram_id):
    player = get_player_row(db, telegram_id)

    if player is None:
        state = default_game_state()

        db.execute("""
            INSERT INTO players (
                telegram_id, balance, game_state, created_at
            )
            VALUES (?, ?, ?, ?)
        """, (
            telegram_id,
            state["balance"],
            json.dumps(state, ensure_ascii=False),
            int(time.time())
        ))

        db.commit()
        player = get_player_row(db, telegram_id)

    return player


def read_state(player):
    return json.loads(player["game_state"])


def save_state(db, telegram_id, state):
    balance = int(state.get("balance", 0))

    db.execute("""
        UPDATE players
        SET balance = ?, game_state = ?
        WHERE telegram_id = ?
    """, (
        balance,
        json.dumps(state, ensure_ascii=False),
        telegram_id
    ))


def restore_expired_listings(db):
    now = int(time.time())

    expired = db.execute("""
        SELECT * FROM listings
        WHERE active = 1 AND expires_at <= ?
    """, (now,)).fetchall()

    for listing in expired:
        seller = get_player_row(db, listing["seller_id"])

        if seller:
            state = read_state(seller)
            key = "cars" if listing["item_type"] == "car" else "plates"
            item = json.loads(listing["item_json"])

            existing_ids = {
                str(existing.get("id"))
                for existing in state.setdefault(key, [])
            }

            if str(item.get("id")) not in existing_ids:
                state[key].append(item)

            save_state(db, listing["seller_id"], state)

        db.execute(
            "UPDATE listings SET active = 0 WHERE id = ?",
            (listing["id"],)
        )

    db.commit()


@app.post("/api/auth/telegram")
def telegram_login(telegram_id: int = Depends(get_current_player)):
    with get_db() as db:
        restore_expired_listings(db)
        player = ensure_player(db, telegram_id)

        return {
            "telegram_id": telegram_id,
            "game_state": read_state(player),
            "migration_done": bool(player["migration_done"])
        }


@app.get("/api/player/me")
def get_my_profile(telegram_id: int = Depends(get_current_player)):
    with get_db() as db:
        restore_expired_listings(db)
        player = ensure_player(db, telegram_id)

        return {
            "telegram_id": telegram_id,
            "game_state": read_state(player),
            "migration_done": bool(player["migration_done"])
        }


# --------------------------------------------------
# СОХРАНЕНИЕ ИГРЫ
# --------------------------------------------------

class SaveGameRequest(BaseModel):
    game_state: dict


@app.post("/api/player/save")
def save_my_game(
    request: SaveGameRequest,
    telegram_id: int = Depends(get_current_player)
):
    state = request.game_state

    if not isinstance(state, dict):
        raise HTTPException(status_code=400, detail="Invalid game save")

    try:
        balance = int(state.get("balance", 0))
        spins = int(state.get("spins", 0))
        cars = state.get("cars", [])
        plates = state.get("plates", [])

        if balance < 0 or balance > 10**12:
            raise ValueError()

        if spins < 0 or spins > 10**9:
            raise ValueError()

        if not isinstance(cars, list) or not isinstance(plates, list):
            raise ValueError()

        if len(cars) > 10000 or len(plates) > 10000:
            raise ValueError()

        if not all(isinstance(item, dict) for item in cars + plates):
            raise ValueError()

    except (ValueError, TypeError):
        raise HTTPException(
            status_code=400,
            detail="Invalid game save data"
        )

    state["balance"] = balance
    state["spins"] = spins

    with get_db() as db:
        db.execute("BEGIN IMMEDIATE")

        restore_expired_listings(db)
        player = ensure_player(db, telegram_id)

        active_rows = db.execute("""
            SELECT item_type, item_json
            FROM listings
            WHERE seller_id = ? AND active = 1
        """, (telegram_id,)).fetchall()

        listed_ids = {
            "car": set(),
            "plate": set()
        }

        for row in active_rows:
            listed_item = json.loads(row["item_json"])
            listed_ids[row["item_type"]].add(
                str(listed_item.get("id"))
            )

        state["cars"] = [
            item for item in cars
            if str(item.get("id")) not in listed_ids["car"]
        ]

        state["plates"] = [
            item for item in plates
            if str(item.get("id")) not in listed_ids["plate"]
        ]

        save_state(db, telegram_id, state)
        db.commit()

    return {
        "ok": True,
        "game_state": state
    }


# --------------------------------------------------
# МИГРАЦИЯ СТАРОГО СОХРАНЕНИЯ
# --------------------------------------------------

class MigrationRequest(BaseModel):
    game_state: dict


@app.post("/api/player/migrate")
def migrate_old_save(
    request: MigrationRequest,
    telegram_id: int = Depends(get_current_player)
):
    if not ADMIN_TELEGRAM_ID or str(telegram_id) != ADMIN_TELEGRAM_ID:
        raise HTTPException(status_code=403, detail="Migration is not allowed")

    state = request.game_state

    if not isinstance(state, dict):
        raise HTTPException(status_code=400, detail="Invalid game save")

    try:
        balance = int(state.get("balance", 0))
        cars = state.get("cars", [])
        plates = state.get("plates", [])

        if balance < 0 or balance > 10**12:
            raise ValueError()

        if not isinstance(cars, list) or not isinstance(plates, list):
            raise ValueError()

        if len(cars) > 10000 or len(plates) > 10000:
            raise ValueError()

        if not all(isinstance(item, dict) for item in cars + plates):
            raise ValueError()

    except (ValueError, TypeError):
        raise HTTPException(status_code=400, detail="Invalid game save data")

    with get_db() as db:
        player = ensure_player(db, telegram_id)

        if player["migration_done"]:
            raise HTTPException(
                status_code=409,
                detail="Game save has already been migrated"
            )

        state["balance"] = balance
        state.setdefault("spins", 0)
        state.setdefault("cars", [])
        state.setdefault("plates", [])

        db.execute("""
            UPDATE players
            SET balance = ?, game_state = ?, migration_done = 1
            WHERE telegram_id = ?
        """, (
            balance,
            json.dumps(state, ensure_ascii=False),
            telegram_id
        ))

        db.commit()

    return {"ok": True, "message": "Game save migrated"}


# --------------------------------------------------
# ТОРГОВАЯ ПЛОЩАДКА
# --------------------------------------------------

class CreateListingRequest(BaseModel):
    item_type: str
    item_id: str
    price: int = Field(gt=0)
    hours: int = Field(ge=1, le=MAX_LISTING_HOURS)


def listing_to_dict(row):
    return {
        "id": row["id"],
        "seller_id": row["seller_id"],
        "item_type": row["item_type"],
        "item": json.loads(row["item_json"]),
        "price": row["price"],
        "fee_paid": row["fee_paid"],
        "created_at": row["created_at"],
        "expires_at": row["expires_at"]
    }


@app.get("/api/market/listings")
def get_market_listings(
    item_type: Optional[str] = None,
    telegram_id: int = Depends(get_current_player)
):
    if item_type not in (None, "car", "plate"):
        raise HTTPException(status_code=400, detail="Invalid category")

    with get_db() as db:
        restore_expired_listings(db)

        if item_type:
            rows = db.execute("""
                SELECT * FROM listings
                WHERE active = 1 AND expires_at > ? AND item_type = ?
                ORDER BY created_at DESC
            """, (int(time.time()), item_type)).fetchall()
        else:
            rows = db.execute("""
                SELECT * FROM listings
                WHERE active = 1 AND expires_at > ?
                ORDER BY created_at DESC
            """, (int(time.time()),)).fetchall()

        return [listing_to_dict(row) for row in rows]


@app.post("/api/market/listings")
def create_market_listing(
    request: CreateListingRequest,
    telegram_id: int = Depends(get_current_player)
):
    if request.item_type not in ("car", "plate"):
        raise HTTPException(status_code=400, detail="Invalid item type")

    fee = request.hours * LISTING_FEE_PER_HOUR
    now = int(time.time())
    expires_at = now + request.hours * 3600

    with get_db() as db:
        db.execute("BEGIN IMMEDIATE")
        restore_expired_listings(db)

        player = ensure_player(db, telegram_id)
        state = read_state(player)

        if int(state.get("balance", 0)) < fee:
            raise HTTPException(
                status_code=400,
                detail="Not enough money to publish this listing"
            )

        key = "cars" if request.item_type == "car" else "plates"
        inventory = state.setdefault(key, [])

        item_index = next(
            (
                index for index, item in enumerate(inventory)
                if str(item.get("id")) == str(request.item_id)
            ),
            None
        )

        if item_index is None:
            raise HTTPException(
                status_code=404,
                detail="Item not found in your inventory"
            )

        item = inventory.pop(item_index)
        state["balance"] = int(state.get("balance", 0)) - fee
        save_state(db, telegram_id, state)

        cursor = db.execute("""
            INSERT INTO listings (
                seller_id, item_type, item_json, price,
                fee_paid, expires_at, created_at, active
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, 1)
        """, (
            telegram_id,
            request.item_type,
            json.dumps(item, ensure_ascii=False),
            request.price,
            fee,
            expires_at,
            now
        ))

        db.commit()

        return {
            "ok": True,
            "listing_id": cursor.lastrowid,
            "fee_paid": fee,
            "expires_at": expires_at
        }


@app.post("/api/market/listings/{listing_id}/cancel")
def cancel_market_listing(
    listing_id: int,
    telegram_id: int = Depends(get_current_player)
):
    now = int(time.time())

    with get_db() as db:
        db.execute("BEGIN IMMEDIATE")
        restore_expired_listings(db)

        listing = db.execute("""
            SELECT * FROM listings
            WHERE id = ? AND active = 1
        """, (listing_id,)).fetchone()

        if not listing:
            raise HTTPException(status_code=404, detail="Listing not found")

        if listing["seller_id"] != telegram_id:
            raise HTTPException(status_code=403, detail="Not your listing")

        player = ensure_player(db, telegram_id)
        state = read_state(player)

        key = "cars" if listing["item_type"] == "car" else "plates"
        item = json.loads(listing["item_json"])

        existing_ids = {
            str(existing.get("id"))
            for existing in state.setdefault(key, [])
        }

        if str(item.get("id")) not in existing_ids:
            state[key].append(item)

        remaining_seconds = max(0, listing["expires_at"] - now)
        refundable_hours = remaining_seconds // 3600
        refund = int(refundable_hours) * LISTING_FEE_PER_HOUR

        state["balance"] = int(state.get("balance", 0)) + refund
        save_state(db, telegram_id, state)

        db.execute(
            "UPDATE listings SET active = 0 WHERE id = ?",
            (listing_id,)
        )

        db.commit()

        return {
            "ok": True,
            "returned_item": True,
            "refund": refund
        }


@app.post("/api/market/listings/{listing_id}/buy")
def buy_market_listing(
    listing_id: int,
    telegram_id: int = Depends(get_current_player)
):
    with get_db() as db:
        db.execute("BEGIN IMMEDIATE")
        restore_expired_listings(db)

        listing = db.execute("""
            SELECT * FROM listings
            WHERE id = ? AND active = 1 AND expires_at > ?
        """, (listing_id, int(time.time()))).fetchone()

        if not listing:
            raise HTTPException(status_code=404, detail="Listing not found")

        if listing["seller_id"] == telegram_id:
            raise HTTPException(
                status_code=400,
                detail="You cannot buy your own listing"
            )

        buyer = ensure_player(db, telegram_id)
        seller = get_player_row(db, listing["seller_id"])

        if not seller:
            raise HTTPException(status_code=404, detail="Seller not found")

        buyer_state = read_state(buyer)
        seller_state = read_state(seller)

        price = int(listing["price"])

        if int(buyer_state.get("balance", 0)) < price:
            raise HTTPException(
                status_code=400,
                detail="Not enough money"
            )

        item = json.loads(listing["item_json"])
        key = "cars" if listing["item_type"] == "car" else "plates"

        buyer_state.setdefault(key, []).append(item)
        buyer_state["balance"] = int(buyer_state.get("balance", 0)) - price

        seller_state["balance"] = int(seller_state.get("balance", 0)) + price

        save_state(db, telegram_id, buyer_state)
        save_state(db, listing["seller_id"], seller_state)

        db.execute(
            "UPDATE listings SET active = 0 WHERE id = ?",
            (listing_id,)
        )

        db.commit()

        return {
            "ok": True,
            "purchased_item": item,
            "price": price
        }


# --------------------------------------------------
# КАТАЛОГИ
# --------------------------------------------------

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


# --------------------------------------------------
# СЛУЖЕБНЫЕ МАРШРУТЫ И FRONTEND
# --------------------------------------------------

@app.get("/health")
def health():
    return {
        "status": "ok",
        "project": "NUMBER HUNTER",
        "version": "0.7.0",
        "database": "sqlite"
    }


@app.get("/")
def frontend():
    return FileResponse(INDEX_FILE)


app.mount(
    "/assets",
    StaticFiles(directory=ASSETS_DIR),
    name="assets"
)

app.mount(
    "/car-images",
    StaticFiles(directory=CAR_IMAGES_DIR),
    name="car-images"
)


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
