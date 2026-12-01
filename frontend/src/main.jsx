
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Home,
  Car,
  Hash,
  Store,
  Wallet,
  Globe,
  Trophy,
  RefreshCw,
  Check,
  Search
} from "lucide-react";
import "./style.css";

const COUNTRIES = [
  { code: "UA", name: "Украина", flag: "🇺🇦", format: "AA 1234 BB" },
  { code: "RU", name: "Россия", flag: "🇷🇺", format: "А 123 АА 77" },
  { code: "SE", name: "Швеция", flag: "🇸🇪", format: "ABC 123" },
  { code: "GE", name: "Грузия", flag: "🇬🇪", format: "AB 123 CD" },
  { code: "KZ", name: "Казахстан", flag: "🇰🇿", format: "123 ABC 01" },
  { code: "AM", name: "Армения", flag: "🇦🇲", format: "AM 123 AB" }
];

const SAVE_KEY = "number_hunter_save_v3";

const random = (max) => Math.floor(Math.random() * max);
const latin = "ABCDEFGHJKLMNPRSTUVWXYZ";
const russian = "АВЕКМНОРСТУХ";

function letters(chars, count) {
  return Array.from(
    { length: count },
    () => chars[random(chars.length)]
  ).join("");
}

function generatePlate(countryCode) {
  switch (countryCode) {
    case "UA":
      return `${letters(latin, 2)} ${random(10)}${random(10)}${random(10)}${random(10)} ${letters(latin, 2)}`;

    case "RU":
      return `${letters(russian, 1)} ${random(10)}${random(10)}${random(10)} ${letters(russian, 2)} ${10 + random(90)}`;

    case "SE":
      return `${letters(latin, 3)} ${random(10)}${random(10)}${random(10)}`;

    case "GE":
      return `${letters(latin, 2)} ${random(10)}${random(10)}${random(10)} ${letters(latin, 2)}`;

    case "KZ":
      return `${random(10)}${random(10)}${random(10)} ${letters(latin, 3)} ${1 + random(20)}`;

    case "AM":
      return `AM ${random(10)}${random(10)}${random(10)} ${letters(latin, 2)}`;

    default:
      return generatePlate("RU");
  }
}

function loadSave() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));

    if (saved) {
      return {
        balance: Number(saved.balance) || 25000000,
        selectedCountry: saved.selectedCountry || "RU",
        plates: Array.isArray(saved.plates) ? saved.plates : [],
        cars: Array.isArray(saved.cars) ? saved.cars : []
      };
    }
  } catch (error) {
    console.error("Save load error:", error);
  }

  return {
    balance: 25000000,
    selectedCountry: "RU",
    plates: [],
    cars: []
  };
}

function LicensePlate({ code, countryCode, large = false }) {
  const country =
    COUNTRIES.find((item) => item.code === countryCode) || COUNTRIES[1];

  return (
    <div className={`physical-plate ${large ? "physical-plate-large" : ""}`}>
      <div className="physical-plate-country">
        <span>{country.flag}</span>
        <small>{country.code}</small>
      </div>

      <div className="physical-plate-code">{code}</div>
    </div>
  );
}

function App() {
  const [game, setGame] = useState(loadSave);
  const [tab, setTab] = useState("home");
  const [catalog, setCatalog] = useState([]);
  const [catalogError, setCatalogError] = useState("");
  const [spinning, setSpinning] = useState(false);
  const [preview, setPreview] = useState("");
  const [lastWon, setLastWon] = useState(null);
  const [search, setSearch] = useState("");

  const selectedCountry =
    COUNTRIES.find((country) => country.code === game.selectedCountry) ||
    COUNTRIES[1];

  useEffect(() => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(game));
  }, [game]);

  useEffect(() => {
    fetch("/api/catalog/cars")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Не удалось загрузить каталог");
        }
        return response.json();
      })
      .then((data) => {
        const cars = Array.isArray(data) ? data : data.cars || [];
        setCatalog(cars);
      })
      .catch((error) => {
        console.error(error);
        setCatalogError("Каталог автомобилей временно недоступен");
      });
  }, []);

  function chooseCountry(code) {
    if (spinning) return;

    setGame((previous) => ({
      ...previous,
      selectedCountry: code
    }));

    setPreview("");
    setLastWon(null);
  }

  function spin() {
    if (spinning) return;

    setSpinning(true);
    setLastWon(null);

    let ticks = 0;

    const interval = setInterval(() => {
      setPreview(generatePlate(game.selectedCountry));
      ticks += 1;

      if (ticks >= 18) {
        clearInterval(interval);

        const result = {
          id: `${Date.now()}-${Math.random()}`,
          code: generatePlate(game.selectedCountry),
          countryCode: game.selectedCountry,
          createdAt: new Date().toISOString()
        };

        setPreview(result.code);
        setLastWon(result);

        setGame((previous) => ({
          ...previous,
          plates: [result, ...previous.plates]
        }));

        setSpinning(false);
      }
    }, 110);
  }

  function sellPlate(plate) {
    setGame((previous) => ({
      ...previous,
      balance: previous.balance + 50000,
      plates: previous.plates.filter((item) => item.id !== plate.id)
    }));

    if (lastWon?.id === plate.id) {
      setLastWon(null);
    }
  }

  function buyCar(car) {
    const price = Number(car.price || car.cost || 0);

    if (!price || game.balance < price) return;

    setGame((previous) => ({
      ...previous,
      balance: previous.balance - price,
      cars: [
        ...previous.cars,
        {
          ...car,
          id: `${Date.now()}-${Math.random()}`
        }
      ]
    }));
  }

  const money = (value) =>
    `${Number(value || 0).toLocaleString("ru-RU")} $`;

  function HomePage() {
    return (
      <>
        <section className="hero">
          <div className="eyebrow">NUMBER HUNTER</div>

          <h1>
            ОХОТА ЗА <em>НОМЕРАМИ</em>
          </h1>

          <p>
            Выбирай страну, крути номера, собирай редкие комбинации
            и пополняй свою коллекцию.
          </p>

          <div className="hero-stats">
            <div>
              <small>БАЛАНС</small>
              <b>{money(game.balance)}</b>
            </div>

            <div>
              <small>НОМЕРА</small>
              <b>{game.plates.length}</b>
            </div>

            <div>
              <small>АВТО</small>
              <b>{game.cars.length}</b>
            </div>
          </div>
        </section>

        <section className="country-panel">
          <div className="eyebrow">ВЫБЕРИ СТРАНУ</div>

          <h2>Где будем искать номер?</h2>

          <p className="country-description">
            Выбранная страна определяет формат номеров в генераторе.
          </p>

          <div className="country-grid">
            {COUNTRIES.map((country) => (
              <button
                key={country.code}
                className={`country-option ${
                  game.selectedCountry === country.code
                    ? "country-option-active"
                    : ""
                }`}
                onClick={() => chooseCountry(country.code)}
                disabled={spinning}
              >
                <span className="country-flag">{country.flag}</span>

                <span className="country-info">
                  <b>{country.name}</b>
                  <small>{country.format}</small>
                </span>

                {game.selectedCountry === country.code && (
                  <Check size={17} />
                )}
              </button>
            ))}
          </div>

          <div className="selected-country-info">
            <Globe size={20} />
            <span>
              Выбрана страна:{" "}
              <b>
                {selectedCountry.flag} {selectedCountry.name}
              </b>
            </span>
          </div>
        </section>

        <section className="spin-card">
          <div className="eyebrow">ГЕНЕРАТОР НОМЕРОВ</div>

          <h2>Испытай удачу</h2>

          <p>
            Крути генератор и получи случайный автомобильный номер
            выбранной страны.
          </p>

          <div className={`spin-machine ${spinning ? "is-spinning" : ""}`}>
            <div className="spin-machine-label">
              {spinning ? "ПОИСК НОМЕРА..." : "ТВОЙ НОМЕР"}
            </div>

            <div className="spin-machine-window">
              <LicensePlate
                code={preview || "••• •••"}
                countryCode={game.selectedCountry}
                large
              />
            </div>

            <div className={lastWon ? "spin-win" : "spin-machine-light"}>
              {lastWon
                ? "✦ НОМЕР ПОЛУЧЕН ✦"
                : `${selectedCountry.flag} ${selectedCountry.name}`}
            </div>
          </div>

          <button
            className="primary"
            onClick={spin}
            disabled={spinning}
          >
            <RefreshCw size={17} />
            {spinning ? "ГЕНЕРАЦИЯ..." : "КРУТИТЬ НОМЕР"}
          </button>

          {lastWon && (
            <p className="country-description">
              Новый номер {lastWon.code} добавлен в твою коллекцию.
            </p>
          )}
        </section>
      </>
    );
  }

  function PlatesPage() {
    return (
      <div className="page">
        <div className="eyebrow">ТВОЯ КОЛЛЕКЦИЯ</div>
        <h1>Мои номера</h1>

        {game.plates.length === 0 ? (
          <div className="empty">
            <Hash size={35} />
            <b>Коллекция пока пуста</b>

            <p>
              Перейди на главную и крути генератор, чтобы получить
              первый номер.
            </p>

            <button
              className="secondary"
              onClick={() => setTab("home")}
            >
              На главную
            </button>
          </div>
        ) : (
          <div className="plate-list">
            {game.plates.map((plate) => {
              const country =
                COUNTRIES.find(
                  (item) => item.code === plate.countryCode
                ) || COUNTRIES[1];

              return (
                <div className="inventory" key={plate.id}>
                  <LicensePlate
                    code={plate.code}
                    countryCode={plate.countryCode}
                    large
                  />

                  <b>
                    {country.flag} {country.name}
                  </b>

                  <p>Номер из твоей коллекции</p>

                  <button
                    className="secondary"
                    onClick={() => sellPlate(plate)}
                  >
                    Продать за 50 000 $
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  function GaragePage() {
    return (
      <div className="page">
        <div className="eyebrow">ТВОИ АВТОМОБИЛИ</div>
        <h1>Гараж</h1>

        {game.cars.length === 0 ? (
          <div className="empty">
            <Car size={35} />
            <b>Гараж пока пуст</b>

            <p>
              Автомобили, приобретённые в автосалоне, появятся здесь.
            </p>

            <button
              className="secondary"
              onClick={() => setTab("showroom")}
            >
              Открыть автосалон
            </button>
          </div>
        ) : (
          game.cars.map((car) => (
            <div className="inventory" key={car.id}>
              <b>
                {car.brand || ""}{" "}
                {car.name || car.model || "Автомобиль"}
              </b>
              <p>{car.year || ""}</p>
            </div>
          ))
        )}
      </div>
    );
  }

  function ShowroomPage() {
    const filtered = catalog.filter((car) =>
      `${car.brand || ""} ${car.name || ""} ${car.model || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );

    return (
      <div className="page">
        <div className="eyebrow">КАТАЛОГ АВТОМОБИЛЕЙ</div>
        <h1>Автосалон</h1>

        <div className="showroom-search">
          <Search size={18} />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Найти автомобиль..."
          />
        </div>

        {catalogError && <p>{catalogError}</p>}

        {filtered.length === 0 ? (
          <div className="empty">
            <Car size={35} />
            <b>Автомобили не найдены</b>
            <p>Проверь загрузку каталога или измени запрос.</p>
          </div>
        ) : (
          <div className="showroom-list">
            {filtered.map((car, index) => {
              const price = Number(car.price || car.cost || 0);

              const owned = game.cars.some(
                (item) => item.id === car.id
              );

              return (
                <div
                  className="showroom-card"
                  key={car.id || index}
                >
                  <div className="car-visual">
                    <div className="car-visual-top">
                      <div className="car-visual-roof">
                        <div className="car-visual-window" />
                      </div>
                    </div>

                    <div className="car-visual-body">
                      <div className="car-visual-hood" />
                      <div className="car-visual-grille">
                        <span />
                        <span />
                      </div>
                      <div className="car-visual-lights">
                        <i />
                        <i />
                      </div>
                    </div>

                    <div className="car-visual-wheels">
                      <i />
                      <i />
                    </div>
                  </div>

                  <div className="showroom-car-info">
                    <small>{car.brand || "АВТОМОБИЛЬ"}</small>

                    <h3>
                      {car.name || car.model || "Без названия"}
                    </h3>

                    <b>
                      {price ? money(price) : "Цена не указана"}
                    </b>

                    <button
                      className="primary"
                      disabled={
                        !price ||
                        game.balance < price ||
                        owned
                      }
                      onClick={() => buyCar(car)}
                    >
                      {owned ? "УЖЕ В ГАРАЖЕ" : "КУПИТЬ"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  function PlaceholderPage({ title, description }) {
    return (
      <div className="page">
        <div className="eyebrow">NUMBER HUNTER</div>
        <h1>{title}</h1>

        <div className="feature">
          <Trophy size={35} />
          <b>Раздел готовится</b>
          <p>{description}</p>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: "home", label: "Главная", icon: Home },
    { id: "garage", label: "Гараж", icon: Car },
    { id: "plates", label: "Номера", icon: Hash },
    { id: "showroom", label: "Автосалон", icon: Store },
    { id: "market", label: "Рынок", icon: Wallet },
    { id: "families", label: "Семьи", icon: Trophy },
    { id: "business", label: "Бизнес", icon: Globe }
  ];

  return (
    <div className="app">
      <header>
        <div className="brand">
          <div className="brandmark">NH</div>

          <div>
            <b>NUMBER HUNTER</b>
            <small>COLLECT • DRIVE • WIN</small>
          </div>
        </div>

        <div className="wallet">
          <Wallet size={15} />
          {money(game.balance)}
        </div>
      </header>

      {tab === "home" && <HomePage />}
      {tab === "plates" && <PlatesPage />}
      {tab === "garage" && <GaragePage />}
      {tab === "showroom" && <ShowroomPage />}

      {tab === "market" && (
        <PlaceholderPage
          title="Рынок"
          description="Здесь появится торговля автомобилями и номерами между игроками."
        />
      )}

      {tab === "families" && (
        <PlaceholderPage
          title="Семьи"
          description="Здесь появятся автомобильные семьи и совместные активности."
        />
      )}

      {tab === "business" && (
        <PlaceholderPage
          title="Бизнес"
          description="Здесь появятся предприятия и способы получать доход."
        />
      )}

      <footer>
        NUMBER <span>HUNTER</span> • DEMO BUILD
      </footer>

      <nav>
        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              className={tab === item.id ? "active" : ""}
              onClick={() => setTab(item.id)}
            >
              <Icon />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
