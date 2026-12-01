
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Car,
  Ticket,
  Store,
  Users,
  Briefcase,
  Wallet,
  ChevronRight,
  Menu,
  Shield,
  X,
  CheckCircle,
  Info,
  Trash2
} from 'lucide-react';
import './style.css';

const tabs = [
  ['home', 'Главная'],
  ['garage', 'Гараж'],
  ['numbers', 'Номера'],
  ['market', 'Рынок'],
  ['family', 'Семьи'],
  ['business', 'Бизнес']
];

const INITIAL_GAME = {
  balance: 25000000,
  spins: 0,
  cars: [
    {
      id: 1,
      brand: 'BMW',
      model: 'M3 E46',
      year: 2003,
      color: 'Серебристый',
      price: 0,
      power: 343,
      image: '🏎️',
      plateId: 1
    }
  ],
  plates: [
    {
      id: 1,
      code: 'А 777 АА 99',
      country: '🇸🇪',
      rarity: 'Необычный',
      price: 2500000
    }
  ]
};

function loadGame() {
  try {
    const saved = localStorage.getItem('number_hunter_save_v3');

    if (saved) {
      const data = JSON.parse(saved);

      if (
        Array.isArray(data.cars) &&
        Array.isArray(data.plates)
      ) {
        return {
          ...INITIAL_GAME,
          ...data
        };
      }
    }
  } catch (error) {
    console.error('Ошибка загрузки сохранения:', error);
  }

  return INITIAL_GAME;
}

function App() {
  const [game, setGame] = useState(loadGame);
  const [tab, setTab] = useState('home');

  const [selectedPlateId, setSelectedPlateId] = useState(null);
  const [selectedCarId, setSelectedCarId] = useState(null);
  const [pendingPlateId, setPendingPlateId] = useState(null);

  const [plateModal, setPlateModal] = useState(false);
  const [carModal, setCarModal] = useState(false);

  const money = n =>
    new Intl.NumberFormat('ru-RU').format(n) + ' ₽';

  // Автоматическое сохранение игры
  useEffect(() => {
    try {
      localStorage.setItem(
        'number_hunter_save_v3',
        JSON.stringify(game)
      );
    } catch (error) {
      console.error('Ошибка сохранения:', error);
    }
  }, [game]);

  const { balance, spins, cars, plates } = game;

  const selectedPlate = plates.find(
    plate => plate.id === selectedPlateId
  );

  const selectedCar = cars.find(
    car => car.id === selectedCarId
  );

  const getCarForPlate = plateId =>
    cars.find(car => car.plateId === plateId);

  const getPlateForCar = car =>
    plates.find(plate => plate.id === car.plateId);

  // Генерация нового номера
  const spin = () => {
    const countries = ['🇺🇦', '🇷🇺', '🇸🇪', '🇬🇪', '🇰🇿', '🇦🇲'];

    const rarity = [
      'Обычный',
      'Необычный',
      'Редкий',
      'Эпический',
      'Легендарный',
      'Мифический'
    ];

    const prices = [
      100000,
      500000,
      1000000,
      2500000,
      5000000,
      10000000
    ];

    const codes = [
      'А 123 ВС 77',
      'А 777 АА 99',
      '777 ABC 01',
      'ABC 777',
      'А 001 АА',
      'А 000 АА'
    ];

    const r = Math.random();

    const tier =
      r > 0.997 ? 5 :
      r > 0.97 ? 4 :
      r > 0.88 ? 3 :
      r > 0.65 ? 2 :
      r > 0.3 ? 1 : 0;

    const newPlate = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      code: codes[tier],
      country: countries[
        Math.floor(Math.random() * countries.length)
      ],
      rarity: rarity[tier],
      price: prices[tier]
    };

    setGame(prev => ({
      ...prev,
      spins: prev.spins + 1,
      plates: [...prev.plates, newPlate]
    }));
  };

  // Открыть подробности номера
  const openPlate = plateId => {
    setSelectedPlateId(plateId);
    setPlateModal(true);
  };

  // Открыть подробности автомобиля
  const openCar = carId => {
    if (pendingPlateId !== null) {
      installPlate(carId);
      return;
    }

    setSelectedCarId(carId);
    setCarModal(true);
  };

  // Выбрать автомобиль для установки номера
  const chooseCar = () => {
    setPendingPlateId(selectedPlateId);
    setPlateModal(false);
    setTab('garage');
  };

  // Установка номера на автомобиль
  const installPlate = carId => {
    if (pendingPlateId === null) return;

    setGame(prev => ({
      ...prev,
      cars: prev.cars.map(car => ({
        ...car,
        plateId:
          car.id === carId
            ? pendingPlateId
            : car.plateId === pendingPlateId
              ? null
              : car.plateId
      }))
    }));

    setPendingPlateId(null);
    setCarModal(false);
    setPlateModal(false);
  };

  // Снятие номера с автомобиля
  const removePlate = carId => {
    setGame(prev => ({
      ...prev,
      cars: prev.cars.map(car =>
        car.id === carId
          ? { ...car, plateId: null }
          : car
      )
    }));

    setCarModal(false);
  };

  const closeModals = () => {
    setPlateModal(false);
    setCarModal(false);
  };

  return (
    <div className="app">

      <header>
        <div className="brand">
          <div className="brandmark">NH</div>
          <div>
            <b>NUMBER HUNTER</b>
            <small>ПРЕМИАЛЬНАЯ АВТОИГРА</small>
          </div>
        </div>

        <div className="wallet">
          <Wallet size={16} />
          {money(balance)}
        </div>
      </header>

      {/* ГЛАВНАЯ */}

      {tab === 'home' && (
        <>
          <section className="hero">
            <div className="eyebrow">
              SEASON 01 · THE HUNT
            </div>

            <h1>
              ТВОЯ ОХОТА
              <br />
              НАЧИНАЕТСЯ <em>ЗДЕСЬ</em>
            </h1>

            <p>
              Собирай редкие номера. Создавай коллекцию.
              Строй автомобильную империю.
            </p>

            <div className="hero-car">
              <div className="car-glow"></div>
              <div className="car-emoji">🏎️</div>
              <div className="plate-mini">NUMBER HUNTER</div>
            </div>

            <div className="hero-stats">
              <div>
                <small>УРОВЕНЬ</small>
                <b>01</b>
              </div>

              <div>
                <small>ПРОКРУТКИ</small>
                <b>{spins}</b>
              </div>

              <div>
                <small>КОЛЛЕКЦИЯ</small>
                <b>{plates.length}</b>
              </div>
            </div>
          </section>

          <section className="spin-card">
            <div className="section-head">
              <div>
                <small className="eyebrow">
                  ГЛАВНАЯ МЕХАНИКА
                </small>
                <h2>Охота за номером</h2>
              </div>

              <span className="tag">FREE SPIN</span>
            </div>

            <p>
              Испытай удачу — найди номер,
              который станет украшением твоего гаража.
            </p>

            <button className="primary" onClick={spin}>
              <Ticket size={18} />
              ПРОКРУТИТЬ НОМЕР
              <ChevronRight size={18} />
            </button>

            {plates.length > 0 && (
              <div className="reveal">
                <div className="reveal-label">
                  ПОСЛЕДНИЙ ВЫИГРАННЫЙ НОМЕР
                </div>

                <div className="license">
                  {plates[plates.length - 1].code}
                </div>

                <p>
                  {plates[plates.length - 1].country}
                  {' · '}
                  {plates[plates.length - 1].rarity}
                </p>
              </div>
            )}
          </section>
        </>
      )}

      {/* ГАРАЖ */}

      {tab === 'garage' && (
        <section className="page">
          <div className="eyebrow">MY COLLECTION</div>
          <h1>Мой гараж</h1>

          <div className="garage-summary">
            <div>
              <small>АВТОМОБИЛЕЙ</small>
              <b>{cars.length}</b>
            </div>

            <div>
              <small>С НОМЕРАМИ</small>
              <b>
                {cars.filter(car => car.plateId).length}
              </b>
            </div>
          </div>

          {pendingPlateId !== null && (
            <div className="starter-note">
              <Ticket size={17} />
              Выбери автомобиль для установки номера
            </div>
          )}

          {cars.map(car => {
            const carPlate = getPlateForCar(car);

            return (
              <div
                className="car-card"
                key={car.id}
                onClick={() => openCar(car.id)}
                role="button"
                tabIndex={0}
                onKeyDown={e => {
                  if (e.key === 'Enter') openCar(car.id);
                }}
              >
                <div className="car-card-image">
                  <span>{car.image}</span>
                </div>

                <div className="car-card-info">
                  <div className="eyebrow">
                    {car.brand}
                  </div>

                  <h2>{car.model}</h2>

                  <p>
                    {car.year} · {car.color}
                  </p>

                  {carPlate ? (
                    <div className="car-plate">
                      <CheckCircle size={14} />
                      {carPlate.code}
                    </div>
                  ) : (
                    <div className="car-no-plate">
                      Номер не установлен
                    </div>
                  )}
                </div>

                <ChevronRight size={20} />
              </div>
            );
          })}

          <div className="starter-note">
            <CheckCircle size={17} />
            BMW M3 E46 получен бесплатно
          </div>
        </section>
      )}

      {/* ИНВЕНТАРЬ НОМЕРОВ */}

      {tab === 'numbers' && (
        <section className="page">
          <div className="eyebrow">PLATE COLLECTION</div>
          <h1>Инвентарь номеров</h1>

          <div className="garage-summary">
            <div>
              <small>ВСЕГО НОМЕРОВ</small>
              <b>{plates.length}</b>
            </div>

            <div>
              <small>УСТАНОВЛЕНО</small>
              <b>
                {plates.filter(
                  plate => getCarForPlate(plate.id)
                ).length}
              </b>
            </div>
          </div>

          {plates.length === 0 ? (
            <div className="empty">
              <Ticket size={36} />
              <b>Номеров пока нет</b>
              <p>
                Отправляйся на охоту за первым номером.
              </p>
            </div>
          ) : (
            <div className="plate-list">
              {[...plates].reverse().map(plate => {
                const car = getCarForPlate(plate.id);

                return (
                  <div
                    className="inventory"
                    key={plate.id}
                    onClick={() => openPlate(plate.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        openPlate(plate.id);
                      }
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="license">
                      {plate.code}
                    </div>

                    <b>
                      {plate.country} · {plate.rarity}
                    </b>

                    <p>
                      {car
                        ? `Установлен на ${car.brand} ${car.model}`
                        : 'В инвентаре'}
                    </p>

                    <div className="detail-row">
                      <span>Стоимость</span>
                      <b>{money(plate.price)}</b>
                    </div>

                    <ChevronRight size={18} />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* РЫНОК */}

      {tab === 'market' && (
        <section className="page">
          <div className="eyebrow">PLAYER EXCHANGE</div>
          <h1>Общий рынок</h1>

          <div className="empty">
            <Store size={36} />
            <b>Торговая площадка</b>
            <p>
              Здесь игроки смогут покупать и продавать
              автомобили с номерами.
            </p>
          </div>
        </section>
      )}

      {/* СЕМЬИ */}

      {tab === 'family' && (
        <section className="page">
          <div className="eyebrow">
            CREW & CHAMPIONSHIP
          </div>

          <h1>Семьи</h1>

          <div className="feature">
            <Shield />
            <b>Создай свою команду</b>
            <p>
              Семейные ранги, казна, 10 улучшений,
              профиксы и еженедельные чемпионаты.
            </p>

            <button className="secondary">
              СКОРО В ИГРЕ
            </button>
          </div>
        </section>
      )}

      {/* БИЗНЕС */}

      {tab === 'business' && (
        <section className="page">
          <div className="eyebrow">BUSINESS EMPIRE</div>
          <h1>Бизнесы</h1>

          <div className="feature">
            <Briefcase />
            <b>25 предприятий</b>
            <p>
              Покупай бизнесы и получай пассивный доход
              каждый день.
            </p>

            <button className="secondary">
              СКОРО В ИГРЕ
            </button>
          </div>
        </section>
      )}

      {/* ОКНО ПОДРОБНОСТЕЙ НОМЕРА */}

      {plateModal && selectedPlate && (
        <div
          className="plate-modal-overlay"
          onClick={closeModals}
        >
          <div
            className="plate-modal"
            onClick={e => e.stopPropagation()}
          >
            <div className="plate-modal-header">
              <div>
                <div className="eyebrow">
                  PLATE DETAILS
                </div>

                <h2>Подробности номера</h2>
              </div>

              <button
                className="modal-close"
                onClick={closeModals}
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-plate">
              <div className="license">
                {selectedPlate.code}
              </div>
            </div>

            <div className="plate-details">
              <div className="detail-row">
                <span>Страна</span>
                <b>{selectedPlate.country}</b>
              </div>

              <div className="detail-row">
                <span>Редкость</span>
                <b>{selectedPlate.rarity}</b>
              </div>

              <div className="detail-row">
                <span>Стоимость</span>
                <b>{money(selectedPlate.price)}</b>
              </div>

              <div className="detail-row">
                <span>Статус</span>
                <b>
                  {getCarForPlate(selectedPlate.id)
                    ? 'Установлен'
                    : 'В инвентаре'}
                </b>
              </div>

              {getCarForPlate(selectedPlate.id) && (
                <div className="detail-row">
                  <span>Автомобиль</span>
                  <b>
                    {getCarForPlate(selectedPlate.id).brand}{' '}
                    {getCarForPlate(selectedPlate.id).model}
                  </b>
                </div>
              )}
            </div>

            <button
              className="primary install-button"
              onClick={chooseCar}
            >
              <Car size={18} />
              ВЫБРАТЬ АВТОМОБИЛЬ
            </button>

            <button
              className="secondary modal-secondary"
              onClick={closeModals}
            >
              ЗАКРЫТЬ
            </button>

            <div className="modal-note">
              <Info size={14} />
              Стоимость указана в игровой валюте.
            </div>
          </div>
        </div>
      )}

      {/* ОКНО ПОДРОБНОСТЕЙ АВТОМОБИЛЯ */}

      {carModal && selectedCar && (
        <div
          className="plate-modal-overlay"
          onClick={closeModals}
        >
          <div
            className="plate-modal car-modal"
            onClick={e => e.stopPropagation()}
          >
            <div className="plate-modal-header">
              <div>
                <div className="eyebrow">
                  VEHICLE DETAILS
                </div>

                <h2>
                  {selectedCar.brand} {selectedCar.model}
                </h2>
              </div>

              <button
                className="modal-close"
                onClick={closeModals}
              >
                <X size={20} />
              </button>
            </div>

            <div className="car-modal-image">
              <span>{selectedCar.image}</span>
            </div>

            <div className="plate-details">
              <div className="detail-row">
                <span>Марка</span>
                <b>{selectedCar.brand}</b>
              </div>

              <div className="detail-row">
                <span>Модель</span>
                <b>{selectedCar.model}</b>
              </div>

              <div className="detail-row">
                <span>Год</span>
                <b>{selectedCar.year}</b>
              </div>

              <div className="detail-row">
                <span>Цвет</span>
                <b>{selectedCar.color}</b>
              </div>

              <div className="detail-row">
                <span>Мощность</span>
                <b>{selectedCar.power} л.с.</b>
              </div>

              <div className="detail-row">
                <span>Стоимость покупки</span>
                <b>Бесплатно</b>
              </div>

              <div className="detail-row">
                <span>Номер</span>
                <b>
                  {getPlateForCar(selectedCar)
                    ? getPlateForCar(selectedCar).code
                    : 'Не установлен'}
                </b>
              </div>
            </div>

            {getPlateForCar(selectedCar) && (
              <button
                className="secondary"
                onClick={() => removePlate(selectedCar.id)}
              >
                СНЯТЬ НОМЕР
              </button>
            )}

            <button
              className="secondary modal-secondary"
              onClick={closeModals}
            >
              ЗАКРЫТЬ
            </button>
          </div>
        </div>
      )}

      {/* НИЖНЕЕ МЕНЮ */}

      <nav>
        {tabs.map(([id, label]) => (
          <button
            className={tab === id ? 'active' : ''}
            onClick={() => {
              setTab(id);
              setPendingPlateId(null);
            }}
            key={id}
          >
            {({
              home: <Menu />,
              garage: <Car />,
              numbers: <Ticket />,
              market: <Store />,
              family: <Users />,
              business: <Briefcase />
            })[id]}

            <span>{label}</span>
          </button>
        ))}
      </nav>

      <footer>
        NUMBER HUNTER <span>· DEMO BUILD 0.3</span>
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
