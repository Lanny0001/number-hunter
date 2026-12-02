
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


app = FastAPI(title="NUMBER HUNTER API", version="1.0.0")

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
SPIN_RARITY_COSTS = [50000, 100000, 200000, 350000, 600000, 1000000]
MIN_PLATE_PRICES = [10000, 30000, 70000, 150000, 300000, 600000]
LISTING_FEE_PER_HOUR = 0
MAX_LISTING_HOURS = 720
TELEGRAM_AUTH_MAX_AGE = 86400

FAMILY_CREATE_COST = 100_000_000
FAMILY_MAX_MEMBERS = 20
FAMILY_UPGRADE_COSTS = [
    40_000_000,
    150_000_000,
    500_000_000,
    1_500_000_000,
    5_000_000_000
]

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
            for row in db.execute("PRAGMA table_info(players)").fetchall()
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

        # Семьи
        db.execute("""
            CREATE TABLE IF NOT EXISTS families (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                invite_code TEXT NOT NULL UNIQUE,
                leader_id INTEGER NOT NULL,
                treasury INTEGER NOT NULL DEFAULT 0,
                upgrade_level INTEGER NOT NULL DEFAULT 0,
                created_at INTEGER NOT NULL,
                FOREIGN KEY(leader_id)
                    REFERENCES players(telegram_id)
            )
        """)

        db.execute("""
            CREATE TABLE IF NOT EXISTS family_members (
                family_id INTEGER NOT NULL,
                telegram_id INTEGER NOT NULL UNIQUE,
                role TEXT NOT NULL DEFAULT 'member',
                joined_at INTEGER NOT NULL,
                PRIMARY KEY(family_id, telegram_id),
                FOREIGN KEY(family_id)
                    REFERENCES families(id) ON DELETE CASCADE,
                FOREIGN KEY(telegram_id)
                    REFERENCES players(telegram_id)
            )
        """)

        db.execute("""
            CREATE TABLE IF NOT EXISTS family_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                family_id INTEGER NOT NULL,
                telegram_id INTEGER,
                action TEXT NOT NULL,
                details TEXT NOT NULL DEFAULT '',
                created_at INTEGER NOT NULL,
                FOREIGN KEY(family_id)
                    REFERENCES families(id) ON DELETE CASCADE
            )
        """)

        db.execute("""
            CREATE INDEX IF NOT EXISTS idx_family_history
            ON family_history(family_id, id DESC)
        """)

        db.commit()


init_db()


# --------------------------------------------------
# ИГРОВЫЕ ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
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
        # Современный украинский формат: две буквы, 4 цифры, две буквы.
        ua_letters = "ABCEHIKMOPTX"
        return (
            f"{random_letters(2, alphabet=ua_letters, tier=tier)} "
            f"{digits(4)} "
            f"{random_letters(2, alphabet=ua_letters, tier=tier)}"
        )

    if country == "RU":
        # Российский формат: буква, три цифры, две буквы, код региона.
        return (
            f"{random.choice(PLATE_LETTERS)} {digits(3)} "
            f"{random_letters(2, alphabet='АВЕКМНОРСТУХ', tier=tier)} "
            f"{random.choice(REGIONS)}"
        )

    if country == "AE":
        # Формат Абу-Даби: код категории и пять цифр.
        return f"{random.randint(1, 7)} {digits(5)}"

    if country == "GE":
        # Современный грузинский формат: две буквы-три цифры-две буквы.
        return (
            f"{random_letters(2, tier=tier)}-"
            f"{digits(3)}-"
            f"{random_letters(2, tier=tier)}"
        )

    if country == "KZ":
        # Казахстан: три цифры, три буквы и двухзначный код региона.
        region_codes = [f"{number:02d}" for number in range(1, 21)]
        return (
            f"{digits(3)} "
            f"{random_letters(3, tier=tier)} "
            f"{random.choice(region_codes)}"
        )

    return generate_plate_code("RU", tier)


def generate_plate(country, rarity_level=0, spin_cost=None):
    # Базовые вероятности редкости: 40%, 25%, 17%, 10%, 6%, 2%.
    weights = [4000, 2500, 1700, 1000, 600, 200]
    level = max(0, min(int(rarity_level), 5))

    # Каждый следующий режим добавляет лишь 0.5 п.п. к шансу
    # выбранной редкости и всех более высоких, забирая долю у низших.
    boost = level * 50
    if level > 0:
        lower_total = sum(weights[:level])
        higher_total = sum(weights[level:])
        if lower_total and higher_total:
            weights = [
                max(0, weight - round(boost * weight / lower_total))
                if index < level else
                weight + round(boost * weight / higher_total)
                for index, weight in enumerate(weights)
            ]

    roll = random.randint(1, sum(weights))
    cumulative = 0
    tier = 0
    for index, weight in enumerate(weights):
        cumulative += weight
        if roll <= cumulative:
            tier = index
            break

    rarities = [
        "Обычный", "Необычный", "Редкий",
        "Эпический", "Легендарный", "Мифический"
    ]
    # Минимальная стоимость номера по его фактической редкости.
    # Значения проверяются на сервере, а не только в интерфейсе.
    maximum_prices = [30000, 100000, 500000, 3000000, 15000000, 100000000]
    # Нижняя граница зависит от выпавшей редкости и выбранного режима.
    # Дорогой режим прокрутки не выдаёт номер дешевле своего минимума.
    minimum = max(MIN_PLATE_PRICES[tier], MIN_PLATE_PRICES[level])
    # Цены привязаны к цене прокрутки: большинство результатов дешевле неё.
    selected_cost = int(spin_cost or SPIN_RARITY_COSTS[level])
    maximum = max(minimum + 1, min(maximum_prices[tier], int(selected_cost * 1.35)))
    # Небольшой бонус к шансу красивой комбинации: примерно 12%.
    # Редкость результата при этом не меняется.
    code_tier = min(5, tier + 1) if random.random() < 0.12 else tier
    code = generate_plate_code(country, code_tier)

    # Оцениваем красоту комбинации: повторы, пары, зеркальность и последовательности.
    import re
    digit_groups = re.findall(r"\\d+", code)
    letter_groups = re.findall(r"[A-ZА-ЯЁ]+", code.upper())
    digit_chars = "".join(digit_groups)
    letter_chars = "".join(letter_groups)

    def repetition_score(value):
        if not value:
            return 0.0
        counts = [value.count(ch) for ch in set(value)]
        return max(counts) / len(value)

    digit_score = repetition_score(digit_chars)
    letter_score = repetition_score(letter_chars)
    repeated_digits = len(digit_chars) >= 2 and len(set(digit_chars)) == 1
    repeated_letters = len(letter_chars) >= 2 and len(set(letter_chars)) == 1

    def has_sequence(value):
        nums = [int(ch) for ch in value if ch.isdigit()]
        if len(nums) < 3:
            return False
        return all(nums[i + 1] == (nums[i] + 1) % 10 for i in range(len(nums)-1)) or all(
            nums[i + 1] == (nums[i] - 1) % 10 for i in range(len(nums)-1)
        )

    digit_pairs = sum(1 for ch in set(digit_chars) if digit_chars.count(ch) >= 2)
    letter_pairs = sum(1 for ch in set(letter_chars) if letter_chars.count(ch) >= 2)
    palindrome = len(digit_chars) >= 3 and digit_chars == digit_chars[::-1]
    sequence = has_sequence(digit_chars)

    # Региональный код усиливает стоимость, если повторяет основную комбинацию.
    region_match = False
    if country == "RU":
        parts = code.split()
        if len(parts) >= 3:
            region, main_digits = parts[-1], parts[1]
            region_match = bool(region and main_digits and region[0] in main_digits and
                                (len(set(region)) == 1 or len(set(main_digits)) == 1))
    elif country == "KZ":
        parts = code.split()
        if len(parts) >= 2:
            main_digits, region = parts[0], parts[-1]
            region_match = bool(region and main_digits and region[-1] in main_digits and
                                (len(set(region)) == 1 or len(set(main_digits)) == 1))
    elif country == "AE":
        parts = code.split()
        if len(parts) >= 2:
            emirate, plate_digits = parts[0], parts[-1]
            region_match = bool(plate_digits and emirate == plate_digits[0] and len(set(plate_digits)) >= 1)

    perfect_combo = repeated_digits and repeated_letters and region_match
    if perfect_combo:
        # Исключительно редкая идеальная комбинация — свыше 80 млн.
        price = random.randint(max(minimum, 80_000_001), max(maximum, 100_000_000))
    else:
        # Существенная, но случайная надбавка за красивые сочетания.
        beauty = digit_score * 0.55 + letter_score * 0.45
        pattern_points = digit_pairs * 0.26 + letter_pairs * 0.30
        if repeated_digits:
            pattern_points += 1.00
        if repeated_letters:
            pattern_points += 0.90
        if palindrome:
            pattern_points += 0.60
        if sequence:
            pattern_points += 0.45
        if region_match:
            pattern_points += 0.35
        multiplier = 1.0 + beauty * 0.85 + pattern_points
        low = max(minimum, int(minimum * multiplier))
        # Красивые номера могут стоить заметно выше цены прокрутки,
        # но случайные обычные комбинации чаще остаются дешевле неё.
        high = max(maximum, int(selected_cost * min(4.0, multiplier + 0.9)), low + 1)
        price = int(random.triangular(low, high, low))

    return {
        "id": make_id(),
        "code": code,
        "country": country,
        "rarity": rarities[tier],
        "price": price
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
# ПРОФИЛЬ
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
# СОХРАНЕНИЕ НАСТРОЕК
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
# АДМИН: НАЧИСЛЕНИЕ ДЕНЕГ
# --------------------------------------------------

class AdminGrantRequest(BaseModel):
    username: str = Field(min_length=1, max_length=100)
    amount: int = Field(gt=0, le=10**12)


@app.post("/api/admin/grant")
def admin_grant_money(
    request: AdminGrantRequest,
    telegram_id: int = Depends(get_current_player)
):
    if not ADMIN_TELEGRAM_ID or str(telegram_id) != ADMIN_TELEGRAM_ID:
        raise HTTPException(status_code=403, detail="Admin access required")

    username = request.username.strip().lstrip("@").lower()
    if not username:
        raise HTTPException(status_code=400, detail="Username is required")

    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        player = db.execute(
            "SELECT * FROM players WHERE LOWER(username) = ?",
            (username,)
        ).fetchone()

        if player is None:
            raise HTTPException(
                status_code=404,
                detail="Player not found. Ask the player to open the game first."
            )

        state = read_state(player)
        state["balance"] = int(state.get("balance", 0)) + request.amount
        save_state(db, int(player["telegram_id"]), state)
        db.commit()

        return {
            "ok": True,
            "username": username,
            "telegram_id": int(player["telegram_id"]),
            "added": request.amount,
            "balance": int(state["balance"])
        }


class AdminWithdrawRequest(BaseModel):
    username: str = Field(min_length=1, max_length=100)
    amount: int = Field(gt=0, le=10**12)


@app.post("/api/admin/withdraw")
def admin_withdraw_money(
    request: AdminWithdrawRequest,
    telegram_id: int = Depends(get_current_player)
):
    if not ADMIN_TELEGRAM_ID or str(telegram_id) != ADMIN_TELEGRAM_ID:
        raise HTTPException(status_code=403, detail="Admin access required")

    username = request.username.strip().lstrip("@").lower()
    if not username:
        raise HTTPException(status_code=400, detail="Username is required")

    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        player = db.execute(
            "SELECT * FROM players WHERE LOWER(username) = ?",
            (username,)
        ).fetchone()

        if player is None:
            raise HTTPException(
                status_code=404,
                detail="Player not found. Ask the player to open the game first."
            )

        state = read_state(player)
        current_balance = int(state.get("balance", 0))
        if current_balance < request.amount:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient balance. Current balance: {current_balance}"
            )

        state["balance"] = current_balance - request.amount
        save_state(db, int(player["telegram_id"]), state)
        db.commit()

        return {
            "ok": True,
            "username": username,
            "telegram_id": int(player["telegram_id"]),
            "removed": request.amount,
            "balance": int(state["balance"])
        }


# --------------------------------------------------
# МИГРАЦИЯ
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
    rarity_level: int = Field(default=0, ge=0, le=5)


@app.post("/api/game/spin")
def spin_game(
    request: SpinRequest,
    telegram_id: int = Depends(get_current_player)
):
    if request.country not in {"UA", "RU", "AE", "GE", "KZ"}:
        raise HTTPException(status_code=400, detail="Invalid country")

    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        player = ensure_player(db, telegram_id)
        state = read_state(player)

        spin_cost = SPIN_RARITY_COSTS[request.rarity_level]
        if int(state["balance"]) < spin_cost:
            raise HTTPException(status_code=400, detail="Not enough money")

        plate = generate_plate(request.country, request.rarity_level, spin_cost)
        state["balance"] -= spin_cost
        state["spins"] = int(state.get("spins", 0)) + 1
        state["xp"] = int(state.get("xp", 0)) + 100
        state["spin_money_spent"] = int(state.get("spin_money_spent", 0)) + spin_cost
        previous_best = state.get("best_plate")
        if not previous_best or int(plate.get("price", 0)) > int(previous_best.get("price", 0)):
            state["best_plate"] = {"id":plate.get("id"),"code":plate.get("code"),"price":int(plate.get("price",0)),"rarity":plate.get("rarity","")}
        state.setdefault("plates", []).append(plate)

        save_state(db, telegram_id, state)
        db.commit()

        return {"ok": True, "plate": plate, "game_state": state}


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
            raise HTTPException(status_code=400, detail="Car already owned")

        price = int(catalog_car["price"])
        if state["balance"] < price:
            raise HTTPException(status_code=400, detail="Not enough money")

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

        return {"ok": True, "car": new_car, "game_state": state}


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
            state, request.item_type, request.item_id
        )
        if index is None:
            raise HTTPException(status_code=404, detail="Item not found")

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

        payout = (
            int(item.get("price", 0))
            if request.item_type == "plate"
            else int(item.get("price", 0)) // 2
        )

        if payout <= 0:
            raise HTTPException(status_code=400, detail="Invalid item price")

        state[key].pop(index)
        state["balance"] += payout
        save_state(db, telegram_id, state)
        db.commit()

        return {"ok": True, "payout": payout, "game_state": state}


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
            (item for item in state.get("cars", [])
             if str(item.get("id")) == str(request.car_id)),
            None
        )
        plate = next(
            (item for item in state.get("plates", [])
             if str(item.get("id")) == str(request.plate_id)),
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
            (item for item in state.get("cars", [])
             if str(item.get("id")) == str(request.car_id)),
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
                LEFT JOIN players ON players.telegram_id = listings.seller_id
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
                LEFT JOIN players ON players.telegram_id = listings.seller_id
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
            state, request.item_type, request.item_id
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

        db.execute(
            "UPDATE listings SET active = 0 WHERE id = ?",
            (listing_id,)
        )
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
            raise HTTPException(status_code=400, detail="Not enough money")

        item = json.loads(listing["item_json"])
        key = "cars" if listing["item_type"] == "car" else "plates"

        buyer_state.setdefault(key, []).append(item)
        buyer_state["balance"] -= price
        seller_state["balance"] += price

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
            "price": price,
            "game_state": buyer_state
        }


# --------------------------------------------------
# СЕМЬИ — ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
# --------------------------------------------------

def family_log(db, family_id, telegram_id, action, details=""):
    db.execute("""
        INSERT INTO family_history (
            family_id, telegram_id, action, details, created_at
        )
        VALUES (?, ?, ?, ?, ?)
    """, (
        family_id,
        telegram_id,
        action,
        details[:500],
        int(time.time())
    ))


def get_player_family(db, telegram_id):
    return db.execute("""
        SELECT f.*, fm.role
        FROM family_members fm
        JOIN families f ON f.id = fm.family_id
        WHERE fm.telegram_id = ?
    """, (telegram_id,)).fetchone()


def require_family(db, telegram_id):
    family = get_player_family(db, telegram_id)
    if not family:
        raise HTTPException(status_code=404, detail="You are not in a family")
    return family


def require_family_leader(family, telegram_id):
    if int(family["leader_id"]) != int(telegram_id):
        raise HTTPException(
            status_code=403,
            detail="Only the leader can do this"
        )


def require_family_manager(family):
    if family["role"] not in ("leader", "deputy"):
        raise HTTPException(
            status_code=403,
            detail="Leader or deputy role required"
        )


def family_members_data(db, family_id):
    rows = db.execute("""
        SELECT p.telegram_id, p.balance,
               p.first_name, p.last_name, p.username,
               fm.role, fm.joined_at
        FROM family_members fm
        JOIN players p ON p.telegram_id = fm.telegram_id
        WHERE fm.family_id = ?
        ORDER BY
            CASE fm.role
                WHEN 'leader' THEN 0
                WHEN 'deputy' THEN 1
                ELSE 2
            END,
            fm.joined_at ASC
    """, (family_id,)).fetchall()

    members = []
    aggregate_balance = 0

    for row in rows:
        balance = int(row["balance"])
        aggregate_balance += balance

        username = (row["username"] or "").strip()
        first_name = (row["first_name"] or "").strip()
        last_name = (row["last_name"] or "").strip()

        display_name = (
            f"@{username}" if username
            else f"{first_name} {last_name}".strip() or "Игрок"
        )

        members.append({
            "telegram_id": int(row["telegram_id"]),
            "name": display_name,
            "username": username,
            "balance": balance,
            "role": row["role"],
            "joined_at": int(row["joined_at"])
        })

    return members, aggregate_balance


def family_response(db, family):
    members, aggregate_balance = family_members_data(db, family["id"])

    history_rows = db.execute("""
        SELECT h.*, p.username, p.first_name, p.last_name
        FROM family_history h
        LEFT JOIN players p ON p.telegram_id = h.telegram_id
        WHERE h.family_id = ?
        ORDER BY h.id DESC
        LIMIT 50
    """, (family["id"],)).fetchall()

    history = []
    for row in history_rows:
        username = (row["username"] or "").strip()
        first_name = (row["first_name"] or "").strip()
        last_name = (row["last_name"] or "").strip()

        actor = (
            f"@{username}" if username
            else f"{first_name} {last_name}".strip() or "Игрок"
        )

        history.append({
            "id": int(row["id"]),
            "actor": actor,
            "action": row["action"],
            "details": row["details"],
            "created_at": int(row["created_at"])
        })

    return {
        "ok": True,
        "family": {
            "id": int(family["id"]),
            "name": family["name"],
            "invite_code": family["invite_code"],
            "leader_id": int(family["leader_id"]),
            "role": family["role"],
            "treasury": int(family["treasury"]),
            "aggregate_balance": aggregate_balance,
            "upgrade_level": int(family["upgrade_level"]),
            "upgrade_costs": FAMILY_UPGRADE_COSTS,
            "next_upgrade_cost": (
                FAMILY_UPGRADE_COSTS[int(family["upgrade_level"])]
                if int(family["upgrade_level"]) < len(FAMILY_UPGRADE_COSTS)
                else None
            ),
            "member_count": len(members),
            "max_members": FAMILY_MAX_MEMBERS,
            "members": members,
            "history": history,
            "created_at": int(family["created_at"])
        }
    }


def generate_family_code(db):
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    for _ in range(30):
        code = "".join(random.choices(alphabet, k=8))
        exists = db.execute(
            "SELECT id FROM families WHERE invite_code = ?",
            (code,)
        ).fetchone()
        if not exists:
            return code
    raise HTTPException(status_code=500, detail="Could not create invite code")


# --------------------------------------------------
# СЕМЬИ — МОДЕЛИ
# --------------------------------------------------

class CreateFamilyRequest(BaseModel):
    name: str = Field(min_length=3, max_length=24)


class JoinFamilyRequest(BaseModel):
    invite_code: str = Field(min_length=6, max_length=20)


class FamilyDepositRequest(BaseModel):
    amount: int = Field(gt=0, le=10**12)


class FamilyTargetRequest(BaseModel):
    telegram_id: int


class FamilyRoleRequest(BaseModel):
    telegram_id: int
    role: str


# --------------------------------------------------
# ПОЛУЧЕНИЕ СЕМЬИ
# --------------------------------------------------

@app.get("/api/family")
def get_my_family(telegram_id: int = Depends(get_current_player)):
    with closing(get_db()) as db:
        family = get_player_family(db, telegram_id)
        if not family:
            return {"ok": True, "family": None}
        return family_response(db, family)
# --------------------------------------------------
# РЕЙТИНГ СЕМЕЙ ПО БОГАТСТВУ
# --------------------------------------------------

@app.get("/api/family/leaderboard")
def family_leaderboard(telegram_id: int = Depends(get_current_player)):
    with closing(get_db()) as db:
        rows = db.execute("""
            SELECT
                f.id,
                f.name,
                f.treasury,
                f.upgrade_level,
                f.leader_id,
                COUNT(fm.telegram_id) AS members_count
            FROM families f
            LEFT JOIN family_members fm ON fm.family_id = f.id
            GROUP BY f.id
            ORDER BY f.treasury DESC, f.created_at ASC
            LIMIT 100
        """).fetchall()

        my_family = get_player_family(db, telegram_id)
        my_family_id = int(my_family["id"]) if my_family else None

        result = []
        my_rank = None

        for index, row in enumerate(rows, start=1):
            item = {
                "rank": index,
                "id": row["id"],
                "name": row["name"],
                "treasury": row["treasury"],
                "upgrade_level": row["upgrade_level"],
                "members_count": row["members_count"],
                "is_my_family": row["id"] == my_family_id
            }
            result.append(item)

            if item["is_my_family"]:
                my_rank = index

        return {
            "ok": True,
            "families": result,
            "my_rank": my_rank
        }

# --------------------------------------------------
# СОЗДАНИЕ СЕМЬИ
# --------------------------------------------------

@app.post("/api/family/create")
def create_family(
    request: CreateFamilyRequest,
    telegram_id: int = Depends(get_current_player)
):
    name = request.name.strip()
    if len(name) < 3 or len(name) > 24:
        raise HTTPException(status_code=400, detail="Name must be 3–24 characters")

    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")

        if get_player_family(db, telegram_id):
            raise HTTPException(status_code=400, detail="Already in a family")

        player = ensure_player(db, telegram_id)
        state = read_state(player)

        if int(state.get("balance", 0)) < FAMILY_CREATE_COST:
            raise HTTPException(status_code=400, detail="Not enough money")

        code = generate_family_code(db)
        state["balance"] -= FAMILY_CREATE_COST
        save_state(db, telegram_id, state)

        now = int(time.time())
        cursor = db.execute("""
            INSERT INTO families (
                name, invite_code, leader_id, treasury,
                upgrade_level, created_at
            )
            VALUES (?, ?, ?, 0, 0, ?)
        """, (name, code, telegram_id, now))

        family_id = cursor.lastrowid

        db.execute("""
            INSERT INTO family_members (
                family_id, telegram_id, role, joined_at
            )
            VALUES (?, ?, 'leader', ?)
        """, (family_id, telegram_id, now))

        family_log(db, family_id, telegram_id, "family_created", name)
        db.commit()

        return {
            "ok": True,
            "game_state": state,
            **family_response(db, get_player_family(db, telegram_id))
        }


# --------------------------------------------------
# ВСТУПЛЕНИЕ ПО КОДУ
# --------------------------------------------------

@app.post("/api/family/join")
def join_family(
    request: JoinFamilyRequest,
    telegram_id: int = Depends(get_current_player)
):
    code = request.invite_code.strip().upper()

    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")

        if get_player_family(db, telegram_id):
            raise HTTPException(status_code=400, detail="Already in a family")

        family = db.execute(
            "SELECT * FROM families WHERE invite_code = ?",
            (code,)
        ).fetchone()

        if not family:
            raise HTTPException(status_code=404, detail="Family not found")

        count = db.execute("""
            SELECT COUNT(*) AS total FROM family_members
            WHERE family_id = ?
        """, (family["id"],)).fetchone()["total"]

        if int(count) >= FAMILY_MAX_MEMBERS:
            raise HTTPException(status_code=400, detail="Family is full")

        ensure_player(db, telegram_id)

        db.execute("""
            INSERT INTO family_members (
                family_id, telegram_id, role, joined_at
            )
            VALUES (?, ?, 'member', ?)
        """, (family["id"], telegram_id, int(time.time())))

        family_log(db, family["id"], telegram_id, "member_joined", "Вступил в семью")
        db.commit()

        return family_response(db, get_player_family(db, telegram_id))


# --------------------------------------------------
# ВЫХОД ИЗ СЕМЬИ
# --------------------------------------------------

@app.post("/api/family/leave")
def leave_family(telegram_id: int = Depends(get_current_player)):
    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        family = require_family(db, telegram_id)

        if int(family["leader_id"]) == int(telegram_id):
            raise HTTPException(
                status_code=400,
                detail="Leader must transfer leadership or dissolve family"
            )

        db.execute("""
            DELETE FROM family_members
            WHERE family_id = ? AND telegram_id = ?
        """, (family["id"], telegram_id))

        family_log(db, family["id"], telegram_id, "member_left", "Покинул семью")
        db.commit()
        return {"ok": True}


# --------------------------------------------------
# НОВЫЙ КОД ПРИГЛАШЕНИЯ
# --------------------------------------------------

@app.post("/api/family/invite/refresh")
def refresh_family_invite(telegram_id: int = Depends(get_current_player)):
    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        family = require_family(db, telegram_id)
        require_family_manager(family)

        code = generate_family_code(db)
        db.execute(
            "UPDATE families SET invite_code = ? WHERE id = ?",
            (code, family["id"])
        )

        family_log(db, family["id"], telegram_id, "invite_refreshed", "Код приглашения обновлён")
        db.commit()

        return {"ok": True, "invite_code": code}


# --------------------------------------------------
# ИСКЛЮЧЕНИЕ УЧАСТНИКА
# --------------------------------------------------

@app.post("/api/family/kick")
def kick_family_member(
    request: FamilyTargetRequest,
    telegram_id: int = Depends(get_current_player)
):
    target_id = int(request.telegram_id)

    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        family = require_family(db, telegram_id)
        require_family_manager(family)

        if target_id == telegram_id:
            raise HTTPException(status_code=400, detail="Cannot kick yourself")

        if target_id == int(family["leader_id"]):
            raise HTTPException(status_code=403, detail="Cannot kick leader")

        target = db.execute("""
            SELECT role FROM family_members
            WHERE family_id = ? AND telegram_id = ?
        """, (family["id"], target_id)).fetchone()

        if not target:
            raise HTTPException(status_code=404, detail="Member not found")

        if family["role"] == "deputy" and target["role"] != "member":
            raise HTTPException(
                status_code=403,
                detail="Deputy can only kick regular members"
            )

        db.execute("""
            DELETE FROM family_members
            WHERE family_id = ? AND telegram_id = ?
        """, (family["id"], target_id))

        family_log(db, family["id"], telegram_id, "member_kicked", f"Исключён игрок {target_id}")
        db.commit()
        return {"ok": True}


# --------------------------------------------------
# НАЗНАЧЕНИЕ РОЛИ
# --------------------------------------------------

@app.post("/api/family/role")
def change_family_role(
    request: FamilyRoleRequest,
    telegram_id: int = Depends(get_current_player)
):
    target_id = int(request.telegram_id)

    if request.role not in ("member", "deputy"):
        raise HTTPException(status_code=400, detail="Invalid role")

    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        family = require_family(db, telegram_id)
        require_family_leader(family, telegram_id)

        target = db.execute("""
            SELECT role FROM family_members
            WHERE family_id = ? AND telegram_id = ?
        """, (family["id"], target_id)).fetchone()

        if not target:
            raise HTTPException(status_code=404, detail="Member not found")

        if target_id == telegram_id:
            raise HTTPException(status_code=400, detail="Cannot change your own role")

        db.execute("""
            UPDATE family_members
            SET role = ?
            WHERE family_id = ? AND telegram_id = ?
        """, (request.role, family["id"], target_id))

        family_log(
            db, family["id"], telegram_id,
            "role_changed", f"Игрок {target_id}: {request.role}"
        )
        db.commit()
        return {"ok": True}


# --------------------------------------------------
# ВЗНОС В КАЗНУ
# --------------------------------------------------

@app.post("/api/family/deposit")
def deposit_family(
    request: FamilyDepositRequest,
    telegram_id: int = Depends(get_current_player)
):
    amount = int(request.amount)

    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        family = require_family(db, telegram_id)
        player = ensure_player(db, telegram_id)
        state = read_state(player)

        if int(state.get("balance", 0)) < amount:
            raise HTTPException(status_code=400, detail="Not enough money")

        state["balance"] -= amount
        save_state(db, telegram_id, state)

        db.execute("""
            UPDATE families
            SET treasury = treasury + ?
            WHERE id = ?
        """, (amount, family["id"]))

        family_log(db, family["id"], telegram_id, "deposit", f"Взнос: {amount} ₽")
        db.commit()

        return {
            "ok": True,
            "amount": amount,
            "game_state": state,
            **family_response(db, get_player_family(db, telegram_id))
        }


# --------------------------------------------------
# УЛУЧШЕНИЯ СЕМЬИ
# --------------------------------------------------

@app.post("/api/family/upgrade")
def upgrade_family(telegram_id: int = Depends(get_current_player)):
    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        family = require_family(db, telegram_id)
        require_family_leader(family, telegram_id)

        level = int(family["upgrade_level"])

        if level >= len(FAMILY_UPGRADE_COSTS):
            raise HTTPException(status_code=400, detail="Maximum upgrade level reached")

        cost = FAMILY_UPGRADE_COSTS[level]

        if int(family["treasury"]) < cost:
            raise HTTPException(status_code=400, detail="Not enough money in treasury")

        db.execute("""
            UPDATE families
            SET treasury = treasury - ?,
                upgrade_level = upgrade_level + 1
            WHERE id = ?
        """, (cost, family["id"]))

        family_log(
            db, family["id"], telegram_id,
            "upgrade", f"Уровень {level + 1}, стоимость {cost} ₽"
        )

        db.commit()
        return family_response(db, get_player_family(db, telegram_id))


# --------------------------------------------------
# ПЕРЕДАЧА ЛИДЕРСТВА
# --------------------------------------------------

@app.post("/api/family/transfer")
def transfer_family_leadership(
    request: FamilyTargetRequest,
    telegram_id: int = Depends(get_current_player)
):
    target_id = int(request.telegram_id)

    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        family = require_family(db, telegram_id)
        require_family_leader(family, telegram_id)

        if target_id == telegram_id:
            raise HTTPException(status_code=400, detail="Already the leader")

        target = db.execute("""
            SELECT telegram_id FROM family_members
            WHERE family_id = ? AND telegram_id = ?
        """, (family["id"], target_id)).fetchone()

        if not target:
            raise HTTPException(status_code=404, detail="Member not found")

        db.execute("""
            UPDATE family_members SET role = 'member'
            WHERE family_id = ? AND telegram_id = ?
        """, (family["id"], telegram_id))

        db.execute("""
            UPDATE family_members SET role = 'leader'
            WHERE family_id = ? AND telegram_id = ?
        """, (family["id"], target_id))

        db.execute("""
            UPDATE families SET leader_id = ?
            WHERE id = ?
        """, (target_id, family["id"]))

        family_log(
            db, family["id"], telegram_id,
            "leadership_transferred", f"Новым лидером стал игрок {target_id}"
        )
        db.commit()
        return {"ok": True}


# --------------------------------------------------
# РОСПУСК СЕМЬИ
# --------------------------------------------------

@app.post("/api/family/disband")
def disband_family(telegram_id: int = Depends(get_current_player)):
    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        family = require_family(db, telegram_id)
        require_family_leader(family, telegram_id)

        db.execute(
            "DELETE FROM families WHERE id = ?",
            (family["id"],)
        )

        db.commit()
        return {"ok": True}



# BUSINESS OWNERSHIP + DAILY TASKS
BUSINESS_CATALOG = [
    {"id":1,"name":"Автосалон Premium","price":100000000,"income":1800000,"image":"icons8-автосалон-50.png"},
    {"id":2,"name":"Империя подержанных авто","price":180000000,"income":2900000,"image":"icons8-продажа-машины-50.png"},
    {"id":3,"name":"Суперкар-центр","price":450000000,"income":6200000,"image":"icons8-tesla-model-x-50.png"},
    {"id":4,"name":"Автосервис Pro","price":250000000,"income":3900000,"image":"icons8-автосервис-80.png"},
    {"id":5,"name":"Тюнинг-ателье","price":320000000,"income":4800000,"image":"icons8-автосервис-50.png"},
    {"id":6,"name":"Автомойка Deluxe","price":100000000,"income":1700000,"image":"icons8-автомойка-50.png"},
    {"id":7,"name":"Шиномонтаж 24/7","price":130000000,"income":2100000,"image":"icons8-колесо-50.png"},
    {"id":8,"name":"Магазин автозапчастей","price":210000000,"income":3300000,"image":"icons8-малый-бизнес-50.png"},
    {"id":9,"name":"Автопрокат","price":280000000,"income":4200000,"image":"icons8-прокат-автомобилей-64.png"},
    {"id":10,"name":"Таксопарк","price":160000000,"income":2600000,"image":"icons8-такси-50.png"},
    {"id":11,"name":"Гоночная команда","price":900000000,"income":11500000,"image":"icons8-tesla-model-x-50.png"},
    {"id":12,"name":"Детейлинг-центр","price":350000000,"income":5100000,"image":"детейлинг.png"},
    {"id":13,"name":"Кузовная мастерская","price":420000000,"income":5900000,"image":"icons8-авария-50.png"},
    {"id":14,"name":"Малярный цех","price":380000000,"income":5400000,"image":"icons8-автосервис-80.png"},
    {"id":15,"name":"Эвакуаторная служба","price":190000000,"income":3000000,"image":"icons8-эвакуатор-50.png"},
    {"id":16,"name":"Автоскупка","price":550000000,"income":7200000,"image":"icons8-продажа-машины-50.png"},
    {"id":17,"name":"Центр автострахования","price":650000000,"income":8300000,"image":"icons8-страховка-автомобиля-50.png"},
    {"id":18,"name":"Мотосалон","price":750000000,"income":9400000,"image":"icons8-продажа-машины-50.png"},
    {"id":19,"name":"Грузовой автопарк","price":1200000000,"income":14500000,"image":"icons8-грузовик-погрузчик-50.png"},
    {"id":20,"name":"Империя электромобилей","price":1800000000,"income":21000000,"image":"icons8-tesla-model-x-50.png"},
    {"id":21,"name":"Автокинотеатр","price":2400000000,"income":27000000,"image":"icons8-малый-бизнес-50.png"},
    {"id":22,"name":"Топливная сеть","price":3800000000,"income":42000000,"image":"icons8-автор-50.png"},
    {"id":23,"name":"Производство шин","price":5200000000,"income":57000000,"image":"icons8-колесо-50.png"},
    {"id":24,"name":"Автологистика","price":12000000000,"income":125000000,"image":"icons8-грузовик-погрузчик-50.png"},
    {"id":25,"name":"Мегаавтокомплекс","price":50000000000,"income":480000000,"image":"icons8-бизнес-структура-50.png"}
]
BUSINESS_TASKS = [
 {"kind":"assembly","title":"Собери деталь двигателя","description":"Нажми элементы по порядку: основание → крепёж → вал.","options":["Основание","Крепёж","Вал","Крышка"],"answer_count":3,"wanted":["Основание","Крепёж","Вал"]},
 {"kind":"wires","title":"Соедини провода","description":"Собери цепь: красный → синий → жёлтый провод.","options":["Красный провод","Синий провод","Жёлтый провод","Зелёный провод"],"answer_count":3,"wanted":["Красный провод","Синий провод","Жёлтый провод"]},
 {"kind":"tool","title":"Подбери инструмент","description":"Выбери инструмент для закрепления колеса.","options":["Баллонный ключ","Молоток","Отвёртка","Пассатижи"],"answer_count":1,"wanted":["Баллонный ключ"]}
]

class BusinessBuyRequest(BaseModel):
    business_id: int = Field(ge=1, le=25)

class BusinessTaskRequest(BaseModel):
    business_id: int = Field(ge=1, le=25)
    task_id: str = Field(min_length=1, max_length=10)
    answer: list[int] = Field(min_length=1, max_length=4)

class BusinessAccountRequest(BaseModel):
    business_id: int = Field(ge=1, le=25)
    amount: int = Field(gt=0, le=1000000000000000)

class BusinessUpgradeRequest(BaseModel):
    business_id: int = Field(ge=1, le=25)

def business_day(ts=None):
    return time.strftime("%Y-%m-%d", time.gmtime(ts or time.time()))

def make_business_tasks(player_id, business_id, day):
    rng = random.Random(f"{player_id}:{business_id}:{day}")
    result = []
    for i, template in enumerate(BUSINESS_TASKS, 1):
        options = list(template["options"])
        rng.shuffle(options)
        answer = [options.index(x) for x in template["wanted"]]
        result.append({"id":str(i),"kind":template["kind"],"title":template["title"],
          "description":template["description"],"options":options,
          "answer_count":template["answer_count"],"answer":answer,"completed":False})
    return result

def refresh_businesses(state, player_id):
    today = business_day()
    yesterday = business_day(time.time()-86400)
    kept, confiscated = [], []
    for item in state.setdefault("owned_businesses", []):
        count = sum(1 for t in item.get("tasks",[]) if t.get("completed"))
        if item.get("day") != today:
            if count != 3 or item.get("day") != yesterday:
                confiscated.append(item.get("name","Бизнес"))
                continue
            item["day"] = today
            item["tasks"] = make_business_tasks(player_id,item["id"],today)
            item["income_paid"] = False
        kept.append(item)
    state["owned_businesses"] = kept
    return confiscated

def business_response(state, confiscated=None):
    ids = {x["id"] for x in state.get("owned_businesses",[])}
    owned = []
    for item in state.get("owned_businesses",[]):
        public = {k:v for k,v in item.items() if k != "tasks"}
        public["tasks"] = [{k:v for k,v in t.items() if k != "answer"} for t in item.get("tasks",[])]
        public["completed_count"] = sum(1 for t in item.get("tasks",[]) if t.get("completed"))
        level = int(item.get("upgrade_level",0))
        public["upgrade_level"] = level
        public["bonus_percent"] = [0,10,25,40][min(level,3)]
        public["next_upgrade_cost"] = int(item.get("price",0) * [0.10,0.20,0.30][level]) if level < 3 else 0
        public["next_upgrade_bonus"] = [10,15,15][level] if level < 3 else 0
        owned.append(public)
    return {"catalog":[{**x,"owned":x["id"] in ids} for x in BUSINESS_CATALOG],
      "owned":owned,"confiscated":confiscated or []}

@app.get("/api/businesses")
def list_businesses(player_id: int = Depends(get_current_player)):
    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        player = ensure_player(db,player_id)
        state = read_state(player)
        confiscated = refresh_businesses(state,player_id)
        if confiscated: save_state(db,player_id,state)
        db.commit()
        return {"ok":True,**business_response(state,confiscated)}

@app.post("/api/businesses/buy")
def purchase_business(request: BusinessBuyRequest, player_id: int = Depends(get_current_player)):
    item = next((x for x in BUSINESS_CATALOG if x["id"] == request.business_id),None)
    if not item: raise HTTPException(status_code=404,detail="Бизнес не найден")
    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        player = ensure_player(db,player_id)
        state = read_state(player)
        confiscated = refresh_businesses(state,player_id)
        owned = state.setdefault("owned_businesses",[])
        if any(x["id"] == item["id"] for x in owned):
            raise HTTPException(status_code=400,detail="Этот бизнес уже твой")
        if int(state.get("balance",0)) < item["price"]:
            raise HTTPException(status_code=400,detail="Недостаточно денег")
        state["balance"] = int(state.get("balance",0))-item["price"]
        today = business_day()
        owned.append({"id":item["id"],"name":item["name"],"price":item["price"],
          "income":item["income"],"business_balance":0,"image":item["image"],"purchased_at":int(time.time()),
          "day":today,"income_paid":False,"tasks":make_business_tasks(player_id,item["id"],today)})
        save_state(db,player_id,state)
        db.commit()
        return {"ok":True,"game_state":state,**business_response(state,confiscated)}

@app.post("/api/businesses/task")
def finish_business_task(request: BusinessTaskRequest, player_id: int = Depends(get_current_player)):
    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        player = ensure_player(db,player_id)
        state = read_state(player)
        confiscated = refresh_businesses(state,player_id)
        item = next((x for x in state.get("owned_businesses",[]) if x["id"] == request.business_id),None)
        if not item: raise HTTPException(status_code=404,detail="Бизнес больше не принадлежит тебе")
        task = next((x for x in item.get("tasks",[]) if x["id"] == request.task_id),None)
        if not task: raise HTTPException(status_code=404,detail="Задание не найдено")
        if task.get("completed"): raise HTTPException(status_code=400,detail="Задание уже выполнено")
        if request.answer != task["answer"]: raise HTTPException(status_code=400,detail="Неверное решение. Попробуй ещё раз.")
        task["completed"] = True
        reward = 0
        if all(x.get("completed") for x in item["tasks"]) and not item.get("income_paid"):
            base_income = int(item["income"])
            bonus_percent = [0,10,25,40][min(int(item.get("upgrade_level",0)),3)]
            reward = base_income * (100 + bonus_percent) // 100
            item["business_balance"] = int(item.get("business_balance",0))+reward
            item["income_paid"] = True
        save_state(db,player_id,state)
        db.commit()
        return {"ok":True,"reward":reward,"game_state":state,**business_response(state,confiscated)}


@app.post("/api/businesses/account/deposit")
def deposit_business_account(request: BusinessAccountRequest, player_id: int = Depends(get_current_player)):
    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        player = ensure_player(db,player_id)
        state = read_state(player)
        item = next((x for x in state.get("owned_businesses",[]) if x["id"] == request.business_id),None)
        if not item: raise HTTPException(status_code=404,detail="Бизнес не найден")
        if int(state.get("balance",0)) < request.amount:
            raise HTTPException(status_code=400,detail="Недостаточно денег на основном счёте")
        state["balance"] = int(state.get("balance",0)) - request.amount
        item["business_balance"] = int(item.get("business_balance",0)) + request.amount
        save_state(db,player_id,state)
        db.commit()
        return {"ok":True,"game_state":state,**business_response(state)}

@app.post("/api/businesses/account/withdraw")
def withdraw_business_account(request: BusinessAccountRequest, player_id: int = Depends(get_current_player)):
    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        player = ensure_player(db,player_id)
        state = read_state(player)
        item = next((x for x in state.get("owned_businesses",[]) if x["id"] == request.business_id),None)
        if not item: raise HTTPException(status_code=404,detail="Бизнес не найден")
        if int(item.get("business_balance",0)) < request.amount:
            raise HTTPException(status_code=400,detail="Недостаточно денег на счёте бизнеса")
        item["business_balance"] = int(item.get("business_balance",0)) - request.amount
        state["balance"] = int(state.get("balance",0)) + request.amount
        save_state(db,player_id,state)
        db.commit()
        return {"ok":True,"game_state":state,**business_response(state)}

@app.post("/api/businesses/upgrade")
def upgrade_business(request: BusinessUpgradeRequest, player_id: int = Depends(get_current_player)):
    with closing(get_db()) as db:
        db.execute("BEGIN IMMEDIATE")
        player = ensure_player(db,player_id)
        state = read_state(player)
        item = next((x for x in state.get("owned_businesses",[]) if x["id"] == request.business_id),None)
        if not item: raise HTTPException(status_code=404,detail="Бизнес не найден")
        level = int(item.get("upgrade_level",0))
        if level >= 3: raise HTTPException(status_code=400,detail="Все улучшения уже установлены")
        cost = int(item.get("price",0) * [0.10,0.20,0.30][level])
        if int(item.get("business_balance",0)) < cost:
            raise HTTPException(status_code=400,detail="Недостаточно средств на счёте бизнеса для улучшения")
        item["business_balance"] = int(item.get("business_balance",0)) - cost
        item["upgrade_level"] = level + 1
        save_state(db,player_id,state)
        db.commit()
        return {"ok":True,"game_state":state,**business_response(state)}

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
    return BUSINESS_CATALOG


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
        "version": "1.0.0",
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
