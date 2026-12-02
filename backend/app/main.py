
from fastapi import FastAPI, HTTPException, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from pathlib import Path
from typing import Optional
from contextlib import closing
import hashlib
import hmac
import json
import os
import sqlite3
import time
import random
import uvicorn
from urllib.parse import parse_qsl


app = FastAPI(title="NUMBER HUNTER API", version="0.9.6")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)


# --------------------------------------------------
# НАСТРОЙКИ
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

SPIN_COST = 50000

LISTING_FEE_PER_HOUR = 0
MAX_LISTING_HOURS = 720
TELEGRAM_AUTH_MAX_AGE = 86400

PLATE_LETTERS = list("АВЕКМНОРСТУХ")
LATIN_LETTERS = "ABCDEFGHJKLMNPRSTUVWXYZ"

REGIONS = [
    "01", "02", "03", "04", "05", "06", "07",
    "08", "09", "10", "11", "12", "13", "14",
    "15", "16", "17", "18", "19", "21", "22",
    "23", "24", "25", "26", "27", "28", "29",
    "30", "31", "32", "33", "34", "35", "36",
    "37", "38", "39", "40", "41", "42", "43",
    "44", "45", "46", "47", "48", "49", "50",
    "51", "52", "53", "54", "55", "56", "57",
    "58", "59", "60", "61", "62", "63", "64",
    "65", "66", "67", "68", "69", "70", "71",
    "72", "73", "74", "75", "76", "77", "78",
    "79", "86", "87", "89", "90", "91", "92",
    "93", "94", "95", "97", "98", "99"
]


# --------------------------------------------------
# SQLITE
# --------------------------------------------------

def get_db():
    connection = sqlite3.connect(DB_PATH, timeout=30)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute("PRAGMA busy_timeout = 30000")
    return connection


def init_db():
    with closing(get_db()) as db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS players (
                telegram_id INTEGER PRIMARY KEY,
                balance INTEGER NOT NULL DEFAULT 1000000,
                game_state TEXT NOT NULL,
                migration_done INTEGER NOT NULL DEFAULT 0,
                created_at INTEGER NOT NULL
            )
        """)

        columns = {
            row["name"]
            for row in db.execute(
                "PRAGMA table_info(players)"
            ).fetchall()
        }

        for column in ("first_name", "last_name", "username"):
            if column not in columns:
                db.execute(
                    f"ALTER TABLE players ADD COLUMN "
                    f"{column} TEXT NOT NULL DEFAULT ''"
                )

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
                FOREIGN KEY(seller_id)
                    REFERENCES players(telegram_id)
            )
        """)

        db.execute("""
            CREATE INDEX IF NOT EXISTS idx_listings_active
            ON listings(active, expires_at)
        """)

        db.execute("""
            CREATE INDEX IF NOT EXISTS idx_players_balance
            ON players(balance DESC)
        """)

        db.commit()


init_db()


# --------------------------------------------------
# ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
# --------------------------------------------------

def make_id():
    return int(time.time() * 1000) + random.randint(1, 999999)


def random_letters(length, alphabet=LATIN_LETTERS, tier=0):
    if tier >= 4:
        letter = random.choice(alphabet)
        return letter * length

    if tier >= 3 and length == 2:
        letter = random.choice(alphabet)
        return letter * 2

    if tier >= 2 and length == 3:
        letter = random.choice(alphabet)
        other = random.choice(alphabet)
        return random.choice([
            letter * 2 + other,
            letter + other + letter,
            other + letter * 2
        ])

    return "".join(random.choice(alphabet) for _ in range(length))


def generate_plate_code(country, tier=0):
    def digits(count):
        if tier == 0:
            return "".join(str(random.randint(0, 9)) for _ in range(count))

        if count == 3:
            patterns = {
                1: ["112", "121", "211", "007", "100", "200"],
                2: ["007", "101", "202", "303", "505", "707",
                    "808", "909", "123", "321"],
                3: ["111", "222", "333", "444", "555", "666",
                    "777", "888", "999"],
                4: ["777", "888", "999", "111", "222", "001"],
                5: ["777", "888", "999", "111", "222"]
            }
            return random.choice(patterns.get(tier, patterns[1]))

        if count == 4:
            patterns = {
                1: ["1100", "1122", "1212", "1001"],
                2: ["1001", "1221", "2002", "2020", "1234", "4321"],
                3: ["1111", "2222", "7777", "8888", "9999"],
                4: ["7777", "8888", "9999", "1111"],
                5: ["7777", "8888", "9999"]
            }
            return random.choice(patterns.get(tier, patterns[1]))

        if count == 2 and tier >= 3:
            digit = random.choice("1789")
            return digit * 2

        return "".join(str(random.randint(0, 9)) for _ in range(count))

    if country == "UA":
        return (
            f"{random_letters(2, tier=tier)} "
            f"{digits(4)} "
            f"{random_letters(2, tier=tier)}"
        )

    if country == "RU":
        return (
            f"{random.choice(PLATE_LETTERS)} {digits(3)} "
            f"{random_letters(2, alphabet='АВЕКМНОРСТУХ', tier=tier)} "
            f"{random.choice(REGIONS)}"
        )

    if country == "SE":
        return f"{random_letters(3, tier=tier)} {digits(3)}"

    if country == "GE":
        return (
            f"{random_letters(2, tier=tier)} "
            f"{digits(3)} "
            f"{random_letters(2, tier=tier)}"
        )

    if country == "KZ":
        return (
            f"{digits(3)} "
            f"{random_letters(3, tier=tier)} "
            f"{str(random.randint(1, 20)).zfill(2)}"
        )

    if country == "AM":
        return f"AM {digits(3)} {random_letters(2, tier=tier)}"

    return generate_plate_code("RU", tier)


def generate_plate(country):
    roll = random.randint(1, 10000)

    if roll <= 4000:
        tier = 0
    elif roll <= 6500:
        tier = 1
    elif roll <= 8200:
        tier = 2
    elif roll <= 9200:
        tier = 3
    elif roll <= 9800:
        tier = 4
    else:
        tier = 5

    rarities = [
        "Обычный",
        "Необычный",
        "Редкий",
        "Эпический",
        "Легендарный",
        "Мифический"
    ]

    price_ranges = [
        (10000, 30000),
        (50000, 100000),
        (200000, 500000),
        (1000000, 3000000),
        (5000000, 15000000),
        (30000000, 100000000)
    ]

    minimum, maximum = price_ranges[tier]

    return {
        "id": make_id(),
        "code": generate_plate_code(country, tier),
        "country": country,
        "rarity": rarities[tier],
        "price": random.randint(minimum, maximum)
    }


def default_game_state():
    return {
        "balance": 1000000,
        "spins": 0,
        "cars": [{
            "id": 1,
            "brand": "BMW",
            "model": "M3 E46",
            "name": "BMW M3 E46",
            "year": 2003,
            "color": "Серебристый",
            "power": 343,
            "image": "🏎️",
            "plateId": 1,
            "catalogId": None,
            "price": 1000000
        }],
        "plates": [{
            "id": 1,
            "code": "А 777 АА 99",
            "country": "RU",
            "rarity": "Необычный",
            "price": 2500000
        }],
        "selectedCarId": None,
        "selectedPlateId": None
    }


def read_state(player):
    return json.loads(player["game_state"])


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

        player = get_player_row(db, telegram_id)

    return player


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


def player_response(telegram_id, state, migration_done=False):
    return {
        "telegram_id": telegram_id,
        "game_state": state,
        "migration_done": bool(migration_done)
    }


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

            inventory = state.setdefault(key, [])
            existing_ids = {
                str(existing.get("id")) for existing in inventory
            }

            if str(item.get("id")) not in existing_ids:
                inventory.append(item)

            save_state(db, listing["seller_id"], state)

        db.execute(
            "UPDATE listings SET active = 0 WHERE id = ?",
            (listing["id"],)
        )


def find_inventory_item(state, item_type, item_id):
    key = "cars" if item_type == "car" else "plates"

    for index, item in enumerate(state.get(key, [])):
        if str(item.get("id")) == str(item_id):
            return key, index, item

    return key, None, None


def get_catalog_car(catalog_id):
    for car in DATA["cars"]:
        if str(car.get("id")) == str(catalog_id):
            return car

    return None


# --------------------------------------------------
# TELEGRAM MINI APP AUTH
# --------------------------------------------------

def verify_telegram_init_data(init_data):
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
            raise ValueError()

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
            raise ValueError()

        auth_date = int(pairs.get("auth_date", "0"))
        now = int(time.time())

        if auth_date <= 0 or now - auth_date > TELEGRAM_AUTH_MAX_AGE:
            raise ValueError()

        if auth_date > now + 60:
            raise ValueError()

        user = json.loads(pairs.get("user", "{}"))

        return {
            "id": int(user["id"]),
            "first_name": str(user.get("first_name", ""))[:100],
            "last_name": str(user.get("last_name", ""))[:100],
            "username": str(user.get("username", ""))[:100]
        }

    except HTTPException:
        raise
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
    profile = verify_telegram_init_data(x_telegram_init_data or "")
    telegram_id = profile["id"]

    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")

        ensure_player(db, telegram_id)

        db.execute("""
            UPDATE players
            SET first_name = ?,
                last_name = ?,
                username = ?
            WHERE telegram_id = ?
        """, (
            profile["first_name"],
            profile["last_name"],
            profile["username"],
            telegram_id
        ))

        db.commit()

    return telegram_id


# --------------------------------------------------
# АВТОРИЗАЦИЯ И ПРОФИЛЬ
# --------------------------------------------------

@app.post("/api/auth/telegram")
def telegram_login(telegram_id: int = Depends(get_current_player)):
    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        restore_expired_listings(db)
        player = ensure_player(db, telegram_id)
        db.commit()

        return player_response(
            telegram_id,
            read_state(player),
            player["migration_done"]
        )


@app.get("/api/player/me")
def get_my_profile(telegram_id: int = Depends(get_current_player)):
    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        restore_expired_listings(db)
        ensure_player(db, telegram_id)
        db.commit()

        player = get_player_row(db, telegram_id)

        return player_response(
            telegram_id,
            read_state(player),
            player["migration_done"]
        )


# --------------------------------------------------
# ЛИДЕРБОРД
# --------------------------------------------------

@app.get("/api/leaderboard")
def get_leaderboard(
    limit: int = 100,
    telegram_id: int = Depends(get_current_player)
):
    limit = max(1, min(limit, 500))

    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        restore_expired_listings(db)

        rows = db.execute("""
            SELECT telegram_id, balance, game_state,
                   first_name, last_name, username
            FROM players
            ORDER BY balance DESC, telegram_id ASC
        """).fetchall()

        db.commit()

        leaderboard = []
        my_position = None

        for index, row in enumerate(rows):
            try:
                state = json.loads(row["game_state"])
            except (TypeError, json.JSONDecodeError):
                state = {}

            cars = state.get("cars", [])
            plates = state.get("plates", [])

            if not isinstance(cars, list):
                cars = []

            if not isinstance(plates, list):
                plates = []

            player_id = int(row["telegram_id"])
            position = index + 1

            if player_id == telegram_id:
                my_position = {
                    "rank": position,
                    "balance": int(row["balance"]),
                    "cars_count": len(cars),
                    "plates_count": len(plates),
                    "spins": int(state.get("spins", 0) or 0)
                }

            username = (row["username"] or "").strip()
            first_name = (row["first_name"] or "").strip()
            last_name = (row["last_name"] or "").strip()

            if username:
                player_label = f"@{username}"
            elif first_name or last_name:
                player_label = f"{first_name} {last_name}".strip()
            else:
                player_label = "Игрок"

            leaderboard.append({
                "rank": position,
                "player": player_label,
                "username": username,
                "balance": int(row["balance"]),
                "cars_count": len(cars),
                "plates_count": len(plates),
                "spins": int(state.get("spins", 0) or 0),
                "is_me": player_id == telegram_id
            })

        return {
            "ok": True,
            "total_players": len(leaderboard),
            "my_position": my_position,
            "players": leaderboard[:limit]
        }


# --------------------------------------------------
# СОХРАНЕНИЕ НЕЭКОНОМИЧЕСКИХ НАСТРОЕК
# --------------------------------------------------

class SaveGameRequest(BaseModel):
    selectedCarId: Optional[int] = None
    selectedPlateId: Optional[int] = None


@app.post("/api/player/save")
def save_my_game(
    request: SaveGameRequest,
    telegram_id: int = Depends(get_current_player)
):
    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        player = ensure_player(db, telegram_id)
        state = read_state(player)

        car_ids = {
            int(item["id"]) for item in state.get("cars", [])
            if item.get("id") is not None
        }

        plate_ids = {
            int(item["id"]) for item in state.get("plates", [])
            if item.get("id") is not None
        }

        if request.selectedCarId is not None:
            if request.selectedCarId not in car_ids:
                raise HTTPException(
                    status_code=400,
                    detail="Car is not owned by player"
                )

        if request.selectedPlateId is not None:
            if request.selectedPlateId not in plate_ids:
                raise HTTPException(
                    status_code=400,
                    detail="Plate is not owned by player"
                )

        state["selectedCarId"] = request.selectedCarId
        state["selectedPlateId"] = request.selectedPlateId

        save_state(db, telegram_id, state)
        db.commit()

        return {"ok": True, "game_state": state}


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
        raise HTTPException(
            status_code=403,
            detail="Migration is not allowed"
        )

    state = request.game_state

    try:
        balance = int(state.get("balance", 0))
        spins = int(state.get("spins", 0))
        cars = state.get("cars", [])
        plates = state.get("plates", [])

        if not 0 <= balance <= 10**12:
            raise ValueError()

        if not 0 <= spins <= 10**9:
            raise ValueError()

        if not isinstance(cars, list) or not isinstance(plates, list):
            raise ValueError()

        if len(cars) > 10000 or len(plates) > 10000:
            raise ValueError()

        if not all(isinstance(item, dict) for item in cars + plates):
            raise ValueError()

    except (ValueError, TypeError, AttributeError):
        raise HTTPException(
            status_code=400,
            detail="Invalid game save data"
        )

    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        player = ensure_player(db, telegram_id)

        if player["migration_done"]:
            raise HTTPException(
                status_code=409,
                detail="Game save has already been migrated"
            )

        state["balance"] = balance
        state["spins"] = spins
        state.setdefault("selectedCarId", None)
        state.setdefault("selectedPlateId", None)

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
# ИГРОВЫЕ ОПЕРАЦИИ
# --------------------------------------------------

class SpinRequest(BaseModel):
    country: str = "RU"


@app.post("/api/game/spin")
def spin_game(
    request: SpinRequest,
    telegram_id: int = Depends(get_current_player)
):
    allowed = {"UA", "RU", "SE", "GE", "KZ", "AM"}

    if request.country not in allowed:
        raise HTTPException(status_code=400, detail="Invalid country")

    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        player = ensure_player(db, telegram_id)
        state = read_state(player)

        if int(state["balance"]) < SPIN_COST:
            raise HTTPException(
                status_code=400,
                detail="Not enough money"
            )

        plate = generate_plate(request.country)

        state["balance"] -= SPIN_COST
        state["spins"] = int(state.get("spins", 0)) + 1
        state.setdefault("plates", []).append(plate)

        save_state(db, telegram_id, state)
        db.commit()

        return {
            "ok": True,
            "plate": plate,
            "game_state": state
        }


class BuyCarRequest(BaseModel):
    catalog_id: str


@app.post("/api/game/buy-car")
def buy_game_car(
    request: BuyCarRequest,
    telegram_id: int = Depends(get_current_player)
):
    catalog_car = get_catalog_car(request.catalog_id)

    if not catalog_car:
        raise HTTPException(status_code=404, detail="Car not found")

    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        player = ensure_player(db, telegram_id)
        state = read_state(player)

        already_owned = any(
            str(car.get("catalogId")) == str(catalog_car["id"])
            for car in state.get("cars", [])
        )

        if already_owned:
            raise HTTPException(
                status_code=400,
                detail="Car already owned"
            )

        price = int(catalog_car["price"])

        if state["balance"] < price:
            raise HTTPException(
                status_code=400,
                detail="Not enough money"
            )

        new_car = {
            "id": make_id(),
            "catalogId": catalog_car["id"],
            "name": catalog_car["name"],
            "brand": catalog_car["name"],
            "model": "",
            "category": catalog_car.get("category", ""),
            "price": price,
            "year": 2026,
            "color": "Стандартный",
            "power": 0,
            "image": "🚘",
            "plateId": None
        }

        state["balance"] -= price
        state.setdefault("cars", []).append(new_car)

        save_state(db, telegram_id, state)
        db.commit()

        return {
            "ok": True,
            "car": new_car,
            "game_state": state
        }


class SellItemRequest(BaseModel):
    item_type: str
    item_id: str


@app.post("/api/game/sell-item")
def sell_game_item(
    request: SellItemRequest,
    telegram_id: int = Depends(get_current_player)
):
    if request.item_type not in ("car", "plate"):
        raise HTTPException(status_code=400, detail="Invalid item type")

    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        player = ensure_player(db, telegram_id)
        state = read_state(player)

        key, index, item = find_inventory_item(
            state,
            request.item_type,
            request.item_id
        )

        if index is None:
            raise HTTPException(
                status_code=404,
                detail="Item not found"
            )

        if request.item_type == "plate":
            installed = any(
                str(car.get("plateId")) == str(item["id"])
                for car in state.get("cars", [])
            )

            if installed:
                raise HTTPException(
                    status_code=400,
                    detail="Remove plate from car first"
                )

        if request.item_type == "car":
            item["plateId"] = None

        if request.item_type == "plate":
            payout = int(item.get("price", 0))
        else:
            payout = int(item.get("price", 0)) // 2

        if payout <= 0:
            raise HTTPException(
                status_code=400,
                detail="Invalid item price"
            )

        state[key].pop(index)
        state["balance"] += payout

        save_state(db, telegram_id, state)
        db.commit()

        return {
            "ok": True,
            "payout": payout,
            "game_state": state
        }


# --------------------------------------------------
# УСТАНОВКА И СНЯТИЕ НОМЕРОВ
# --------------------------------------------------

class InstallPlateRequest(BaseModel):
    car_id: str
    plate_id: str


@app.post("/api/game/install-plate")
def install_game_plate(
    request: InstallPlateRequest,
    telegram_id: int = Depends(get_current_player)
):
    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        player = ensure_player(db, telegram_id)
        state = read_state(player)

        car = next(
            (
                item for item in state.get("cars", [])
                if str(item.get("id")) == str(request.car_id)
            ),
            None
        )

        plate = next(
            (
                item for item in state.get("plates", [])
                if str(item.get("id")) == str(request.plate_id)
            ),
            None
        )

        if not car:
            raise HTTPException(status_code=404, detail="Car not found")

        if not plate:
            raise HTTPException(status_code=404, detail="Plate not found")

        for existing_car in state.get("cars", []):
            if str(existing_car.get("plateId")) == str(plate["id"]):
                existing_car["plateId"] = None

        car["plateId"] = plate["id"]

        save_state(db, telegram_id, state)
        db.commit()

        return {"ok": True, "game_state": state}


class RemovePlateRequest(BaseModel):
    car_id: str


@app.post("/api/game/remove-plate")
def remove_game_plate(
    request: RemovePlateRequest,
    telegram_id: int = Depends(get_current_player)
):
    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        player = ensure_player(db, telegram_id)
        state = read_state(player)

        car = next(
            (
                item for item in state.get("cars", [])
                if str(item.get("id")) == str(request.car_id)
            ),
            None
        )

        if not car:
            raise HTTPException(status_code=404, detail="Car not found")

        if car.get("plateId") is None:
            raise HTTPException(
                status_code=400,
                detail="Car has no installed plate"
            )

        car["plateId"] = None

        save_state(db, telegram_id, state)
        db.commit()

        return {"ok": True, "game_state": state}


# --------------------------------------------------
# ТОРГОВАЯ ПЛОЩАДКА
# --------------------------------------------------

class CreateListingRequest(BaseModel):
    item_type: str
    item_id: str
    price: int = Field(gt=0, le=10**12)
    hours: int = Field(ge=1, le=MAX_LISTING_HOURS)


def listing_to_dict(row):
    username = (row["seller_username"] or "").strip()
    first_name = (row["seller_first_name"] or "").strip()
    last_name = (row["seller_last_name"] or "").strip()

    if username:
        seller_name = f"@{username}"
    elif first_name or last_name:
        seller_name = f"{first_name} {last_name}".strip()
    else:
        seller_name = "Игрок"

    return {
        "id": row["id"],
        "seller_id": row["seller_id"],
        "seller_name": seller_name,
        "seller_username": username,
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

    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        restore_expired_listings(db)

        if item_type:
            rows = db.execute("""
                SELECT listings.*,
                       players.username AS seller_username,
                       players.first_name AS seller_first_name,
                       players.last_name AS seller_last_name
                FROM listings
                LEFT JOIN players
                    ON players.telegram_id = listings.seller_id
                WHERE listings.active = 1
                  AND listings.expires_at > ?
                  AND listings.item_type = ?
                ORDER BY listings.created_at DESC
            """, (int(time.time()), item_type)).fetchall()
        else:
            rows = db.execute("""
                SELECT listings.*,
                       players.username AS seller_username,
                       players.first_name AS seller_first_name,
                       players.last_name AS seller_last_name
                FROM listings
                LEFT JOIN players
                    ON players.telegram_id = listings.seller_id
                WHERE listings.active = 1
                  AND listings.expires_at > ?
                ORDER BY listings.created_at DESC
            """, (int(time.time()),)).fetchall()

        db.commit()
        return [listing_to_dict(row) for row in rows]


@app.post("/api/market/listings")
def create_market_listing(
    request: CreateListingRequest,
    telegram_id: int = Depends(get_current_player)
):
    if request.item_type not in ("car", "plate"):
        raise HTTPException(status_code=400, detail="Invalid item type")

    fee = 0
    now = int(time.time())

    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        restore_expired_listings(db)

        player = ensure_player(db, telegram_id)
        state = read_state(player)

        if state["balance"] < fee:
            raise HTTPException(
                status_code=400,
                detail="Not enough money for listing fee"
            )

        key, index, item = find_inventory_item(
            state,
            request.item_type,
            request.item_id
        )

        if index is None:
            raise HTTPException(
                status_code=404,
                detail="Item not found in your inventory"
            )

        if request.item_type == "plate":
            installed = any(
                str(car.get("plateId")) == str(item["id"])
                for car in state.get("cars", [])
            )

            if installed:
                raise HTTPException(
                    status_code=400,
                    detail="Remove plate from car first"
                )

        state[key].pop(index)

        if request.item_type == "car":
            item["plateId"] = None

        state["balance"] -= fee
        save_state(db, telegram_id, state)

        expires_at = now + request.hours * 3600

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
            "expires_at": expires_at,
            "game_state": state
        }


@app.post("/api/market/listings/{listing_id}/cancel")
def cancel_market_listing(
    listing_id: int,
    telegram_id: int = Depends(get_current_player)
):
    with closing(get_db()) as db:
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

        refund = 0

        state["balance"] += refund
        save_state(db, telegram_id, state)

        db.execute("""
            UPDATE listings SET active = 0
            WHERE id = ?
        """, (listing_id,))

        db.commit()

        return {
            "ok": True,
            "returned_item": True,
            "refund": refund,
            "game_state": state
        }


@app.post("/api/market/listings/{listing_id}/buy")
def buy_market_listing(
    listing_id: int,
    telegram_id: int = Depends(get_current_player)
):
    with closing(get_db()) as db:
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
                detail="Cannot buy your own listing"
            )

        buyer = ensure_player(db, telegram_id)
        seller = get_player_row(db, listing["seller_id"])

        if not seller:
            raise HTTPException(status_code=404, detail="Seller not found")

        buyer_state = read_state(buyer)
        seller_state = read_state(seller)

        price = int(listing["price"])

        if buyer_state["balance"] < price:
            raise HTTPException(
                status_code=400,
                detail="Not enough money"
            )

        item = json.loads(listing["item_json"])
        key = "cars" if listing["item_type"] == "car" else "plates"

        buyer_state.setdefault(key, []).append(item)
        buyer_state["balance"] -= price
        seller_state["balance"] += price

        save_state(db, telegram_id, buyer_state)
        save_state(db, listing["seller_id"], seller_state)

        db.execute("""
            UPDATE listings SET active = 0
            WHERE id = ?
        """, (listing_id,))

        db.commit()

        return {
            "ok": True,
            "purchased_item": item,
            "price": price,
            "game_state": buyer_state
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
# FRONTEND И HEALTH
# --------------------------------------------------

@app.get("/health")
def health():
    return {
        "status": "ok",
        "project": "NUMBER HUNTER",
        "version": "0.9.6",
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
