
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
  Search,
} from "lucide-react";
import "./style.css";

const COUNTRIES = [
  { code: "UA", name: "Украина", flag: "🇺🇦", format: "AA 1234 BB" },
  { code: "RU", name: "Россия", flag: "🇷🇺", format: "А 123 АА 77" },
  { code: "SE", name: "Швеция", flag: "🇸🇪", format: "ABC 123" },
  { code: "GE", name: "Грузия", flag: "🇬🇪", format: "AB 123 CD" },
  { code: "KZ", name: "Казахстан", flag: "🇰🇿", format: "123 ABC 01" },
  { code: "AM", name: "Армения", flag: "🇦🇲", format: "AM 123 AB" },
];

const STORAGE_KEY = "number_hunter_save_v3";

const INITIAL_GAME = {
  balance: 25000000,
  selectedCountry: "RU",
  plates: [],
  cars: [],
};

const LATIN = "ABCDEFGHJKLMNPRSTUVWXYZ";
const CYRILLIC = "АВЕКМНОРСТУХ";

function randomNumber(length) {
  return Array.from({ length }, () => Math.floor(Math.random() * 10)).join("");
}

function randomLetters(length, alphabet = LATIN) {
  return Array.from(
    { length },
    () => alphabet[Math.floor(Math.random() * alphabet.length)]
  ).join("");
}

function generatePlateCode(countryCode) {
  switch (countryCode) {
    case "UA":
      return `${randomLetters(2)} ${randomNumber(4)} ${randomLetters(2)}`;

    case "RU":
      return `${randomLetters(1, CYRILLIC)} ${randomNumber(3)} ${randomLetters(2, CYRILLIC)} ${Math.floor(
        1 + Math.random() * 99
      )}`;

    case "SE":
      return `${randomLetters(3)} ${randomNumber(3)}`;

    case "GE":
      return `${randomLetters(2)} ${randomNumber(3)} ${randomLetters(2)}`;

    case "KZ":
      return `${randomNumber(3)} ${randomLetters(3)} ${String(
        Math.floor(1 + Math.random() * 20)
      ).padStart(2, "0")}`;

    case "AM":
      return `AM ${randomNumber(3)} ${randomLetters(2)}`;

    default:
      return `${randomLetters(3)} ${randomNumber(3)}`;
  }
}

function loadGame() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      const parsed = JSON.parse(saved);

      return {
        ...INITIAL_GAME,
        ...parsed,
        plates: Array.isArray(parsed.plates) ? parsed.plates : [],
        cars: Array.isArray(parsed.cars) ? parsed.cars : [],
      };
    }
  } catch (error) {
    console.error("Ошибка загрузки сохранения:", error);
  }

  return { ...INITIAL_GAME };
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
  const [game, setGame] = useState(loadGame);
  const [activeTab, setActiveTab] = useState("home");
  const [catalog, setCatalog] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState("");
  const [search, setSearch] = useState("");
  const [generatedPlate, setGeneratedPlate] = useState(null);
  const [spinning, setSpinning] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
  }, [game]);

  useEffect(() => {
    async function loadCars() {
      setCatalogLoading(true);
      setCatalogError("");

      try {
        const response = await fetch("/api/catalog/cars");

        if (!response.ok) {
          throw new Error("Не удалось загрузить каталог автомобилей");
        }

        const data = await response.json();
        const cars = Array.isArray(data) ? data : data.cars || [];

        setCatalog(cars);
      } catch (error) {
        console.error(error);
        setCatalogError(
          "Не удалось загрузить автомобили. Попробуйте обновить страницу."
        );
      } finally {
        setCatalogLoading(false);
      }
    }

    loadCars();
  }, []);

  const selectedCountry =
    COUNTRIES.find((country) => country.code === game.selectedCountry) ||
    COUNTRIES[1];

  function updateGame(updates) {
    setGame((previous) => ({
      ...previous,
      ...updates,
    }));
  }

  function selectCountry(code) {
    updateGame({ selectedCountry: code });
    setGeneratedPlate(null);
    setMessage("");
  }

  function spinPlate() {
    if (spinning) return;

    setSpinning(true);
    setGeneratedPlate(null);
    setMessage("");

    let counter = 0;

    const animation = setInterval(() => {
      const preview = generatePlateCode(game.selectedCountry);

      setGeneratedPlate({
        code: preview,
        countryCode: game.selectedCountry,
      });

      counter += 1;

      if (counter >= 12) {
        clearInterval(animation);

        const finalCode = generatePlateCode(game.selectedCountry);
        const plate = {
          id: Date.now(),
          code: finalCode,
          countryCode: game.selectedCountry,
          countryName: selectedCountry.name,
          countryFlag: selectedCountry.flag,
          createdAt: new Date().toISOString(),
        };

        setGeneratedPlate(plate);

        setGame((previous) => ({
          ...previous,
          plates: [...previous.plates, plate],
        }));

        setSpinning(false);
        setMessage("Новый номер добавлен в гараж!");
      }
    }, 120);
  }

  function sellPlate(plateId) {
    const plate = game.plates.find((item) => item.id === plateId);

    if (!plate) return;

    setGame((previous) => ({
      ...previous,
      balance: previous.balance + 50000,
      plates: previous.plates.filter((item) => item.id !== plateId),
    }));

    setMessage("Номер продан за 50 000 $");
  }

  function buyCar(car) {
    const price = Number(car.price || 0);

    if (!price || price <= 0) {
      setMessage("У этого автомобиля пока нет цены.");
      return;
    }

    if (game.balance < price) {
      setMessage("Недостаточно средств!");
      return;
    }

    const newCar = {
      id: Date.now(),
      name: car.name || car.title || "Автомобиль",
      brand: car.brand || "",
      price,
      image: car.image || car.image_url || "",
      plate: null,
    };

    setGame((previous) => ({
      ...previous,
      balance: previous.balance - price,
      cars: [...previous.cars, newCar],
    }));

    setMessage("Автомобиль куплен и добавлен в гараж!");
    setActiveTab("garage");
  }

  function installPlate(carId, plateId) {
    const plate = game.plates.find((item) => item.id === plateId);

    if (!plate) return;

    setGame((previous) => ({
      ...previous,
      cars: previous.cars.map((car) =>
        car.id === carId ? { ...car, plate } : car
      ),
      plates: previous.plates.filter((item) => item.id !== plateId),
    }));

    setMessage("Номер установлен на автомобиль!");
  }

  function removePlate(carId) {
    const car = game.cars.find((item) => item.id === carId);

    if (!car || !car.plate) return;

    setGame((previous) => ({
      ...previous,
      cars: previous.cars.map((item) =>
        item.id === carId ? { ...item, plate: null } : item
      ),
      plates: [...previous.plates, car.plate],
    }));

    setMessage("Номер возвращён в коллекцию.");
  }

  const filteredCars = catalog.filter((car) => {
    const title = `${car.name || car.title || ""} ${car.brand || ""}`.toLowerCase();
    return title.includes(search.toLowerCase());
  });

  function renderHome() {
    return (
      <>
        <section className="hero">
          <div className="hero-content">
            <div className="hero-label">NUMBER HUNTER</div>
            <h1>Охота за идеальными номерами</h1>
            <p>
              Генерируй автомобильные номера, собирай редкие комбинации и
              создавай собственную коллекцию.
            </p>
          </div>
        </section>

        <section className="balance-card">
          <div>
            <span>ТВОЙ БАЛАНС</span>
            <h2>{game.balance.toLocaleString("ru-RU")} $</h2>
          </div>
          <Wallet size={32} />
        </section>

        <section className="country-panel">
          <h2>
            <Globe size={21} /> Выбери страну
          </h2>

          <div className="country-grid">
            {COUNTRIES.map((country) => (
              <button
                key={country.code}
                className={`country-option ${
                  game.selectedCountry === country.code
                    ? "country-option-active"
                    : ""
                }`}
                onClick={() => selectCountry(country.code)}
              >
                <span className="country-flag">{country.flag}</span>
                <span className="country-name">{country.name}</span>
                <span className="country-format">{country.format}</span>

                {game.selectedCountry === country.code && (
                  <Check size={18} />
                )}
              </button>
            ))}
          </div>

          <div className="selected-country-info">
            Выбрана страна: {selectedCountry.flag} {selectedCountry.name}
          </div>
        </section>

        <section className="spin-card">
          <h2>Генератор номеров</h2>
          <p>Попробуй получить редкую комбинацию!</p>

          <div className="spin-machine">
            {generatedPlate ? (
              <LicensePlate
                code={generatedPlate.code}
                countryCode={generatedPlate.countryCode}
                large
              />
            ) : (
              <div className="physical-plate physical-plate-large">
                <div className="physical-plate-country">
                  <span>{selectedCountry.flag}</span>
                  <small>{selectedCountry.code}</small>
                </div>
                <div className="physical-plate-code">??? ???</div>
              </div>
            )}
          </div>

          <button
            className="primary-button"
            onClick={spinPlate}
            disabled={spinning}
          >
            <RefreshCw size={18} />
            {spinning ? "Генерация..." : "Сгенерировать номер"}
          </button>

          {message && <div className="notice">{message}</div>}
        </section>

        <section className="stats-grid">
          <div className="stat-card">
            <Hash size={22} />
            <strong>{game.plates.length}</strong>
            <span>Номеров в коллекции</span>
          </div>

          <div className="stat-card">
            <Car size={22} />
            <strong>{game.cars.length}</strong>
            <span>Автомобилей в гараже</span>
          </div>
        </section>
      </>
    );
  }

  function renderInventory() {
    return (
      <section className="page-section">
        <h1>
          <Hash size={25} /> Моя коллекция номеров
        </h1>

        {game.plates.length === 0 ? (
          <div className="empty-state">
            <Hash size={40} />
            <h3>Коллекция пока пуста</h3>
            <p>Перейди на главную и сгенерируй свой первый номер.</p>
          </div>
        ) : (
          <div className="inventory-grid">
            {game.plates.map((plate) => (
              <div className="inventory-item" key={plate.id}>
                <LicensePlate
                  code={plate.code}
                  countryCode={plate.countryCode}
                />

                <div className="inventory-country">
                  {plate.countryFlag} {plate.countryName}
                </div>

                <button
                  className="secondary-button"
                  onClick={() => sellPlate(plate.id)}
                >
                  Продать за 50 000 $
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  function renderGarage() {
    return (
      <section className="page-section">
        <h1>
          <Car size={25} /> Мой гараж
        </h1>

        {game.cars.length === 0 ? (
          <div className="empty-state">
            <Car size={40} />
            <h3>Гараж пуст</h3>
            <p>Купи автомобиль в автосалоне.</p>
          </div>
        ) : (
          <div className="garage-grid">
            {game.cars.map((car) => (
              <div className="garage-item" key={car.id}>
                {car.image && (
                  <img src={car.image} alt={car.name} className="car-image" />
                )}

                <h3>{car.name}</h3>
                {car.brand && <p>{car.brand}</p>}

                {car.plate ? (
                  <>
                    <LicensePlate
                      code={car.plate.code}
                      countryCode={car.plate.countryCode}
                    />
                    <div className="inventory-country">
                      {car.plate.countryFlag} {car.plate.countryName}
                    </div>
                    <button
                      className="secondary-button"
                      onClick={() => removePlate(car.id)}
                    >
                      Снять номер
                    </button>
                  </>
                ) : game.plates.length > 0 ? (
                  <div className="plate-install">
                    <label>Установить номер:</label>
                    <select
                      defaultValue=""
                      onChange={(event) => {
                        if (event.target.value) {
                          installPlate(car.id, Number(event.target.value));
                        }
                      }}
                    >
                      <option value="">Выбери номер</option>
                      {game.plates.map((plate) => (
                        <option key={plate.id} value={plate.id}>
                          {plate.code} — {plate.countryName}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <p>Нет свободных номеров</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  function renderShowroom() {
    return (
      <section className="page-section">
        <h1>
          <Store size={25} /> Автосалон
        </h1>

        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Поиск автомобиля..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {catalogLoading && <p>Загружаем автомобили...</p>}
        {catalogError && <p className="error-message">{catalogError}</p>}

        {!catalogLoading && filteredCars.length === 0 && (
          <div className="empty-state">
            <Car size={40} />
            <h3>Автомобили не найдены</h3>
          </div>
        )}

        <div className="showroom-grid">
          {filteredCars.map((car, index) => {
            const price = Number(car.price || 0);

            return (
              <div className="showroom-item" key={car.id || index}>
                {(car.image || car.image_url) && (
                  <img
                    src={car.image || car.image_url}
                    alt={car.name || car.title}
                    className="car-image"
                  />
                )}

                <h3>{car.name || car.title || "Автомобиль"}</h3>

                {car.brand && <p>{car.brand}</p>}

                <strong>
                  {price > 0
                    ? `${price.toLocaleString("ru-RU")} $`
                    : "Цена не указана"}
                </strong>

                <button
                  className="primary-button"
                  disabled={!price || game.balance < price}
                  onClick={() => buyCar(car)}
                >
                  Купить
                </button>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  function renderPlaceholder(title, description) {
    return (
      <section className="page-section">
        <h1>{title}</h1>
        <div className="empty-state">
          <Trophy size={40} />
          <h3>{description}</h3>
          <p>Этот раздел появится в следующих обновлениях.</p>
        </div>
      </section>
    );
  }

  function renderContent() {
    switch (activeTab) {
      case "home":
        return renderHome();
      case "garage":
        return renderGarage();
      case "plates":
        return renderInventory();
      case "showroom":
        return renderShowroom();
      case "market":
        return renderPlaceholder("Рынок", "Рынок номеров");
      case "families":
        return renderPlaceholder("Семьи", "Система автомобильных семей");
      case "business":
        return renderPlaceholder("Бизнес", "Система бизнеса");
      default:
        return renderHome();
    }
  }

  const navigation = [
    { id: "home", label: "Главная", icon: Home },
    { id: "garage", label: "Гараж", icon: Car },
    { id: "plates", label: "Номера", icon: Hash },
    { id: "showroom", label: "Автосалон", icon: Store },
    { id: "market", label: "Рынок", icon: Wallet },
    { id: "families", label: "Семьи", icon: Trophy },
    { id: "business", label: "Бизнес", icon: Globe },
  ];

  return (
    <div className="app">
      <header className="app-header">
        <div className="logo">
          <Hash size={25} />
          <span>NUMBER HUNTER</span>
        </div>

        <div className="header-balance">
          <Wallet size={17} />
          {game.balance.toLocaleString("ru-RU")} $
        </div>
      </header>

      <main className="main-content">{renderContent()}</main>

      <nav className="bottom-nav">
        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              className={`nav-item ${
                activeTab === item.id ? "nav-item-active" : ""
              }`}
              onClick={() => {
                setActiveTab(item.id);
                setMessage("");
              }}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <footer className="app-footer">NUMBER HUNTER · DEMO BUILD 0.7</footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
