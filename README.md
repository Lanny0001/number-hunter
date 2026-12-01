# NUMBER HUNTER — стартовый проект

Это стартовый прототип Mini App и API. Он ещё не подключён к Telegram-боту, базе данных и платежам.

## Состав
- `frontend/` — React + Vite, адаптивный тёмный интерфейс, демо-навигация и тестовая прокрутка номера.
- `backend/` — FastAPI, health-check и API-каталоги.
- `backend/app/game_data.json` — 100 моделей автомобилей, 25 бизнесов с ежедневным доходом и 60% выкупом государством, 6 стран номеров.

## Локальный запуск

### API
```bash
cd backend
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
Проверка: `http://localhost:8000/health`

### Mini App
```bash
cd frontend
npm install
npm run dev
```
Открой адрес Vite, обычно `http://localhost:5173`.

## Перед публикацией
1. Нужен HTTPS-домен для Telegram Mini App.
2. Нужен токен бота из BotFather — не отправляйте его в чат и не добавляйте в публичный архив.
3. Нужно проверить, поддерживает ли тариф Bothost Python-процесс/ASGI (Uvicorn), Node.js или только PHP.
4. Перед реальным запуском подключить PostgreSQL, проверку Telegram `initData`, авторизацию, игровые транзакции, античит и резервное копирование.
5. Telegram Stars подключать через Telegram Bot API invoice в валюте `XTR`; начислять валюту только после подтверждённого `successful_payment`. Для платежей добавить `/paysupport`.

## Важно
Сейчас это демонстрационный интерфейс: баланс и прокрутка работают только в браузере и не сохраняются между сессиями. Семьи, рынок, бизнес-начисления, инвентарь и платежи пока представлены как планируемые модули, а не готовые серверные функции.
