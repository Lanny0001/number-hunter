
import React, { useState } from 'react';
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
  Wrench,
  Gauge,
  Calendar,
  ArrowLeft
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

const STARTER_CAR = {
  id: 1,
  brand: 'BMW',
  model: 'M3 E46',
  year: 2003,
  color: 'Серебристый',
  price: 0,
  power: 343,
  image: '🏎️'
};

function App() {
  const [tab, setTab] = useState('home');
  const [spins, setSpins] = useState(0);
  const [plate, setPlate] = useState(null);
  const [balance, setBalance] = useState(25000000);

  const [cars, setCars] = useState([STARTER_CAR]);
  const [selectedCarId, setSelectedCarId] = useState(null);

  const [selectedPlate, setSelectedPlate] = useState(false);
  const [carModal, setCarModal] = useState(false);

  const money = n =>
    new Intl.NumberFormat('ru-RU').format(n) + ' ₽';

  const selectedCar = cars.find(
    car => car.id === selectedCarId
  );

  const installedCar = cars.find(
    car => car.plateId && plate && car.plateId === plate.id
  );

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

    const r = Math.random();

    const tier =
      r > 0.997 ? 5 :
      r > 0.97 ? 4 :
      r > 0.88 ? 3 :
      r > 0.65 ? 2 :
      r > 0.3 ? 1 : 0;

    setPlate({
      id: Date.now(),
      country: countries[Math.floor(Math.random() * countries.length)],
      code: [
        'А 123 ВС 77',
        'А 777 АА 99',
        '777 ABC 01',
        'ABC 777',
        'А 001 АА',
        'А 000 АА'
      ][tier],
      rarity: rarity[tier],
      price: 2500000
    });

    setSpins(prev => prev + 1);
  };

  const installPlate = carId => {
    if (!plate) return;

    setCars(prev =>
      prev.map(car => ({
        ...car,
        plateId: car.id === carId ? plate.id : (
          car.plateId === plate.id ? null : car.plateId
        )
      }))
    );

    setSelectedPlate(false);
    setCarModal(false);
  };

  const removePlate = carId => {
    setCars(prev =>
      prev.map(car =>
        car.id === carId
          ? { ...car, plateId: null }
          : car
      )
    );
  };

  const openCar = carId => {
    setSelectedCarId(carId);
    setCarModal(true);
  };

  const goToGarage = () => {
    setTab('garage');
    setSelectedPlate(false);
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
                <small>АВТОМОБИЛИ</small>
                <b>{cars.length}</b>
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
              Испытай удачу — найди номер, который станет
              украшением твоего гаража.
            </p>

            <button className="primary" onClick={spin}>
              <Ticket size={18} />
              ПРОКРУТИТЬ НОМЕР
              <ChevronRight size={18} />
            </button>

            {plate && (
              <div className="reveal">
                <div className="reveal-label">
                  НОВЫЙ НОМЕР · {plate.country} · {plate.rarity}
                </div>

                <div className="license">{plate.code}</div>
              </div>
            )}
          </section>
        </>
      )}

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
              <b>{cars.filter(car => car.plateId).length}</b>
            </div>
          </div>

          {cars.length === 0 ? (
            <div className="empty">
              <Car size={36} />
              <b>Гараж пока пуст</b>
            </div>
          ) : (
            <div className="car-list">
              {cars.map(car => {
                const carPlate =
                  plate && car.plateId === plate.id ? plate : null;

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
            </div>
          )}

          <div className="starter-note">
            <CheckCircle size={17} />
            BMW M3 E46 получен бесплатно
          </div>
        </section>
      )}

      {tab === 'numbers' && (
        <section className="page">
          <div className="eyebrow">PLATE COLLECTION</div>
          <h1>Инвентарь номеров</h1>

          {plate ? (
            <div
              className="inventory"
              onClick={() => setSelectedPlate(true)}
              role="button"
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === 'Enter') setSelectedPlate(true);
              }}
              style={{ cursor: 'pointer' }}
            >
              <div className="license">{plate.code}</div>

              <b>
                {plate.country} · {plate.rarity}
              </b>

              <p>
                {installedCar
                  ? `Установлен на ${installedCar.brand} ${installedCar.model}`
                  : 'В инвентаре'}
              </p>

              <ChevronRight size={20} />
            </div>
          ) : (
            <div className="empty">
              <Ticket size={36} />
              <b>Номеров пока нет</b>
              <p>
                Отправляйся на охоту за первым номером.
              </p>
            </div>
          )}
        </section>
      )}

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

      {tab === 'family' && (
        <section className="page">
          <div className="eyebrow">CREW & CHAMPIONSHIP</div>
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

      {tab === 'business' && (
        <section className="page">
          <div className="eyebrow">BUSINESS EMPIRE</div>
          <h1>Бизнесы</h1>

          <div className="feature">
            <Briefcase />
            <b>25 предприятий</b>
            <p>
              Покупай бизнесы и получай пассивный доход каждый день.
            </p>

            <button className="secondary">
              СКОРО В ИГРЕ
            </button>
          </div>
        </section>
      )}

      {selectedPlate && plate && (
        <div
          className="plate-modal-overlay"
          onClick={() => setSelectedPlate(false)}
        >
          <div
            className="plate-modal"
            onClick={e => e.stopPropagation()}
          >
            <div className="plate-modal-header">
              <div>
                <div className="eyebrow">PLATE DETAILS</div>
                <h2>Подробности номера</h2>
              </div>

              <button
                className="modal-close"
                onClick={() => setSelectedPlate(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-plate">
              <div className="license">{plate.code}</div>
            </div>

            <div className="plate-details">
              <div className="detail-row">
                <span>Страна</span>
                <b>{plate.country}</b>
              </div>

              <div className="detail-row">
                <span>Редкость</span>
                <b>{plate.rarity}</b>
              </div>

              <div className="detail-row">
                <span>Стоимость</span>
                <b>{money(plate.price)}</b>
              </div>

              <div className="detail-row">
                <span>Статус</span>
                <b>
                  {installedCar
                    ? `На ${installedCar.brand} ${installedCar.model}`
                    : 'В инвентаре'}
                </b>
              </div>
            </div>

            {installedCar ? (
              <div className="installed-message">
                <CheckCircle size={20} />
                Номер установлен на {installedCar.brand} {installedCar.model}
              </div>
            ) : (
              <button
                className="primary install-button"
                onClick={goToGarage}
              >
                <Car size={18} />
                ВЫБРАТЬ АВТОМОБИЛЬ
              </button>
            )}

            <button
              className="secondary modal-secondary"
              onClick={() => setSelectedPlate(false)}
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

      {carModal && selectedCar && (
        <div
          className="plate-modal-overlay"
          onClick={() => setCarModal(false)}
        >
          <div
            className="plate-modal car-modal"
            onClick={e => e.stopPropagation()}
          >
            <div className="plate-modal-header">
              <div>
                <div className="eyebrow">VEHICLE DETAILS</div>
                <h2>{selectedCar.brand} {selectedCar.model}</h2>
              </div>

              <button
                className="modal-close"
                onClick={() => setCarModal(false)}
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
                  {plate && selectedCar.plateId === plate.id
                    ? plate.code
                    : 'Не установлен'}
                </b>
              </div>
            </div>

            {plate && selectedCar.plateId !== plate.id && (
              <button
                className="primary install-button"
                onClick={() => installPlate(selectedCar.id)}
              >
                <Ticket size={18} />
                УСТАНОВИТЬ МОЙ НОМЕР
              </button>
            )}

            {plate && selectedCar.plateId === plate.id && (
              <button
                className="secondary"
                onClick={() => removePlate(selectedCar.id)}
              >
                СНЯТЬ НОМЕР
              </button>
            )}

            <button
              className="secondary modal-secondary"
              onClick={() => setCarModal(false)}
            >
              ЗАКРЫТЬ
            </button>
          </div>
        </div>
      )}

      <nav>
        {tabs.map(([id, label]) => (
          <button
            className={tab === id ? 'active' : ''}
            onClick={() => setTab(id)}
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
        NUMBER HUNTER <span>· DEMO BUILD 0.2</span>
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
