
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Car, Ticket, Store, Users, Briefcase, Wallet,
  ChevronRight, Menu, Shield, X, CheckCircle,
  Search, Coins
} from 'lucide-react';
import './style.css';

const tabs = [
  ['home', 'Главная'],
  ['garage', 'Гараж'],
  ['numbers', 'Номера'],
  ['showroom', 'Автосалон'],
  ['market', 'Рынок'],
  ['family', 'Семьи'],
  ['business', 'Бизнес']
];

const INITIAL_GAME = {
  balance: 25000000,
  spins: 0,
  cars: [{
    id: 1,
    brand: 'BMW',
    model: 'M3 E46',
    name: 'BMW M3 E46',
    year: 2003,
    color: 'Серебристый',
    power: 343,
    image: '🏎️',
    plateId: 1,
    catalogId: null
  }],
  plates: [{
    id: 1,
    code: 'А 777 АА 99',
    country: '🇸🇪',
    rarity: 'Необычный',
    price: 2500000
  }]
};

function loadGame() {
  try {
    const saved = localStorage.getItem('number_hunter_save_v3');

    if (saved) {
      const data = JSON.parse(saved);

      if (Array.isArray(data.cars) && Array.isArray(data.plates)) {
        return { ...INITIAL_GAME, ...data };
      }
    }
  } catch (e) {
    console.error('Ошибка загрузки сохранения:', e);
  }

  return INITIAL_GAME;
}

function App() {
  const [game, setGame] = useState(loadGame);
  const [tab, setTab] = useState('home');

  const [catalog, setCatalog] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  const [category, setCategory] = useState('Все');
  const [search, setSearch] = useState('');

  const [selectedPlateId, setSelectedPlateId] = useState(null);
  const [selectedCarId, setSelectedCarId] = useState(null);
  const [pendingPlateId, setPendingPlateId] = useState(null);

  const [plateModal, setPlateModal] = useState(false);
  const [carModal, setCarModal] = useState(false);

  const { balance, spins, cars, plates } = game;

  const money = n =>
    new Intl.NumberFormat('ru-RU').format(n) + ' ₽';

  const getCarName = car =>
    car.name || `${car.brand || ''} ${car.model || ''}`.trim();

  const getCarForPlate = plateId =>
    cars.find(car => car.plateId === plateId);

  const getPlateForCar = car =>
    plates.find(plate => plate.id === car.plateId);

  const selectedPlate = plates.find(
    plate => plate.id === selectedPlateId
  );

  const selectedCar = cars.find(
    car => car.id === selectedCarId
  );

  // Загрузка всех 100 автомобилей с сервера
  useEffect(() => {
    let active = true;

    fetch('/api/catalog/cars')
      .then(response => {
        if (!response.ok) {
          throw new Error('Не удалось загрузить каталог');
        }
        return response.json();
      })
      .then(data => {
        if (!active) return;

        if (!Array.isArray(data)) {
          throw new Error('Неверный формат каталога');
        }

        setCatalog(data);
        setCatalogError('');
      })
      .catch(error => {
        if (active) {
          setCatalogError(error.message);
        }
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Автоматическое сохранение баланса, машин и номеров
  useEffect(() => {
    try {
      localStorage.setItem(
        'number_hunter_save_v3',
        JSON.stringify(game)
      );
    } catch (e) {
      console.error('Ошибка сохранения:', e);
    }
  }, [game]);

  const categories = [
    'Все',
    ...new Set(catalog.map(car => car.category).filter(Boolean))
  ];

  const filteredCatalog = catalog.filter(car => {
    const matchesCategory =
      category === 'Все' || car.category === category;

    const matchesSearch = car.name
      .toLowerCase()
      .includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  // Генерация номера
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
      country: countries[Math.floor(Math.random() * countries.length)],
      rarity: rarity[tier],
      price: prices[tier]
    };

    setGame(prev => ({
      ...prev,
      spins: prev.spins + 1,
      plates: [...prev.plates, newPlate]
    }));
  };

  // Продажа номера государству за 50% его стоимости
  const sellPlate = plate => {
    const installedCar = getCarForPlate(plate.id);

    if (installedCar) {
      alert(
        'Сначала сними этот номер с автомобиля ' +
        getCarName(installedCar) + '.'
      );
      return;
    }

    const payout = Math.floor(plate.price * 0.5);

    const accepted = window.confirm(
      `Продать номер ${plate.code} государству?\n\n` +
      `Вы получите: ${money(payout)}`
    );

    if (!accepted) return;

    setGame(prev => {
      const stillExists = prev.plates.some(
        item => item.id === plate.id
      );

      if (!stillExists) return prev;

      return {
        ...prev,
        balance: prev.balance + payout,
        plates: prev.plates.filter(
          item => item.id !== plate.id
        )
      };
    });

    setPlateModal(false);
    setSelectedPlateId(null);
  };

  // Покупка автомобиля из каталога
  const buyCar = catalogCar => {
    const alreadyOwned = cars.some(
      car => car.catalogId === catalogCar.id
    );

    if (alreadyOwned) {
      alert('Этот автомобиль уже есть в твоём гараже.');
      return;
    }

    if (balance < catalogCar.price) {
      alert(
        `Недостаточно денег!\n\n` +
        `Цена: ${money(catalogCar.price)}\n` +
        `Баланс: ${money(balance)}`
      );
      return;
    }

    const accepted = window.confirm(
      `Купить ${catalogCar.name}?\n\n` +
      `Цена: ${money(catalogCar.price)}`
    );

    if (!accepted) return;

    const newCar = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      catalogId: catalogCar.id,
      name: catalogCar.name,
      brand: catalogCar.name,
      model: '',
      category: catalogCar.category,
      price: catalogCar.price,
      year: new Date().getFullYear(),
      color: 'Стандартный',
      power: 0,
      image: '🚘',
      plateId: null
    };

    setGame(prev => ({
      ...prev,
      balance: prev.balance - catalogCar.price,
      cars: [...prev.cars, newCar]
    }));

    alert(`${catalogCar.name} куплен и добавлен в гараж!`);
  };

  const openPlate = plateId => {
    setSelectedPlateId(plateId);
    setPlateModal(true);
  };

  const openCar = carId => {
    if (pendingPlateId !== null) {
      installPlate(carId);
      return;
    }

    setSelectedCarId(carId);
    setCarModal(true);
  };

  const chooseCar = () => {
    setPendingPlateId(selectedPlateId);
    setPlateModal(false);
    setTab('garage');
  };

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
            <div className="eyebrow">SEASON 01 · THE HUNT</div>
            <h1>ТВОЯ ОХОТА<br />НАЧИНАЕТСЯ <em>ЗДЕСЬ</em></h1>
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
              <div><small>УРОВЕНЬ</small><b>01</b></div>
              <div><small>ПРОКРУТКИ</small><b>{spins}</b></div>
              <div><small>КОЛЛЕКЦИЯ</small><b>{plates.length}</b></div>
            </div>
          </section>

          <section className="spin-card">
            <div className="section-head">
              <div>
                <small className="eyebrow">ГЛАВНАЯ МЕХАНИКА</small>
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
            <div><small>АВТОМОБИЛЕЙ</small><b>{cars.length}</b></div>
            <div>
              <small>С НОМЕРАМИ</small>
              <b>{cars.filter(car => car.plateId).length}</b>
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
              >
                <div className="car-card-image">
                  <span>{car.image || '🚘'}</span>
                </div>

                <div className="car-card-info">
                  <div className="eyebrow">
                    {car.category || car.brand}
                  </div>
                  <h2>{getCarName(car)}</h2>
                  <p>{car.year} · {car.color}</p>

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
        </section>
      )}

      {/* НОМЕРА */}
      {tab === 'numbers' && (
        <section className="page">
          <div className="eyebrow">PLATE COLLECTION</div>
          <h1>Инвентарь номеров</h1>

          <div className="garage-summary">
            <div><small>ВСЕГО НОМЕРОВ</small><b>{plates.length}</b></div>
            <div>
              <small>УСТАНОВЛЕНО</small>
              <b>
                {plates.filter(plate => getCarForPlate(plate.id)).length}
              </b>
            </div>
          </div>

          {plates.length === 0 ? (
            <div className="empty">
              <Ticket size={36} />
              <b>Номеров пока нет</b>
              <p>Отправляйся на охоту за первым номером.</p>
            </div>
          ) : (
            <div className="plate-list">
              {[...plates].reverse().map(plate => {
                const car = getCarForPlate(plate.id);
                const payout = Math.floor(plate.price * 0.5);

                return (
                  <div className="inventory" key={plate.id}>
                    <div
                      onClick={() => openPlate(plate.id)}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="license">{plate.code}</div>
                      <b>{plate.country} · {plate.rarity}</b>
                      <p>
                        {car
                          ? `Установлен на ${getCarName(car)}`
                          : 'В инвентаре'}
                      </p>
                      <div className="detail-row">
                        <span>Стоимость</span>
                        <b>{money(plate.price)}</b>
                      </div>
                    </div>

                    <button
                      className="secondary"
                      disabled={!!car}
                      onClick={() => sellPlate(plate)}
                    >
                      <Coins size={16} />
                      {car
                        ? 'СНАЧАЛА СНЯТЬ'
                        : `ПРОДАТЬ ЗА ${money(payout)}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* АВТОСАЛОН */}
      {tab === 'showroom' && (
        <section className="page">
          <div className="eyebrow">OFFICIAL CAR DEALERSHIP</div>
          <h1>Автосалон</h1>

          <div className="garage-summary">
            <div>
              <small>АВТОМОБИЛЕЙ В КАТАЛОГЕ</small>
              <b>{catalog.length || 100}</b>
            </div>
            <div>
              <small>ТВОЙ ГАРАЖ</small>
              <b>{cars.length}</b>
            </div>
          </div>

          <div className="showroom-search">
            <Search size={18} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Поиск автомобиля..."
            />
          </div>

          <div className="category-list">
            {categories.map(item => (
              <button
                key={item}
                className={category === item ? 'category-active' : ''}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          {catalogLoading && (
            <div className="empty">Загружаем автомобили...</div>
          )}

          {!catalogLoading && catalogError && (
            <div className="empty">
              <b>Не удалось загрузить автосалон</b>
              <p>{catalogError}</p>
              <button
                className="secondary"
                onClick={() => window.location.reload()}
              >
                ПОВТОРИТЬ
              </button>
            </div>
          )}

          {!catalogLoading && !catalogError && (
            <div className="showroom-list">
              {filteredCatalog.map(car => {
                const owned = cars.some(
                  item => item.catalogId === car.id
                );

                return (
                  <div className="showroom-card" key={car.id}>
                    <div className="showroom-car-image">🚘</div>

                    <div className="showroom-car-info">
                      <small>{car.category}</small>
                      <h3>{car.name}</h3>
                      <b>{money(car.price)}</b>

                      {owned ? (
                        <button className="secondary" disabled>
                          <CheckCircle size={15} />
                          УЖЕ КУПЛЕН
                        </button>
                      ) : (
                        <button
                          className="primary"
                          onClick={() => buyCar(car)}
                        >
                          КУПИТЬ
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredCatalog.length === 0 && (
                <div className="empty">
                  Автомобили не найдены.
                </div>
              )}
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
          <div className="eyebrow">CREW & CHAMPIONSHIP</div>
          <h1>Семьи</h1>
          <div className="feature">
            <Shield />
            <b>Создай свою команду</b>
            <p>
              Семейные ранги, казна, улучшения
              и еженедельные чемпионаты.
            </p>
            <button className="secondary">СКОРО В ИГРЕ</button>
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
              Покупай бизнесы и получай пассивный доход.
            </p>
            <button className="secondary">СКОРО В ИГРЕ</button>
          </div>
        </section>
      )}

      {/* ПОДРОБНОСТИ НОМЕРА */}
      {plateModal && selectedPlate && (
        <div className="plate-modal-overlay" onClick={closeModals}>
          <div className="plate-modal" onClick={e => e.stopPropagation()}>
            <div className="plate-modal-header">
              <div>
                <div className="eyebrow">PLATE DETAILS</div>
                <h2>Подробности номера</h2>
              </div>
              <button className="modal-close" onClick={closeModals}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-plate">
              <div className="license">{selectedPlate.code}</div>
            </div>

            <div className="plate-details">
              <div className="detail-row">
                <span>Страна</span><b>{selectedPlate.country}</b>
              </div>
              <div className="detail-row">
                <span>Редкость</span><b>{selectedPlate.rarity}</b>
              </div>
              <div className="detail-row">
                <span>Стоимость</span><b>{money(selectedPlate.price)}</b>
              </div>
              <div className="detail-row">
                <span>Продажа государству</span>
                <b>{money(Math.floor(selectedPlate.price * 0.5))}</b>
              </div>
              <div className="detail-row">
                <span>Статус</span>
                <b>{getCarForPlate(selectedPlate.id) ? 'Установлен' : 'В инвентаре'}</b>
              </div>
            </div>

            <button className="primary install-button" onClick={chooseCar}>
              <Car size={18} />
              ВЫБРАТЬ АВТОМОБИЛЬ
            </button>

            {!getCarForPlate(selectedPlate.id) && (
              <button
                className="secondary modal-secondary"
                onClick={() => sellPlate(selectedPlate)}
              >
                <Coins size={16} />
                ПРОДАТЬ ГОСУДАРСТВУ
              </button>
            )}

            <button className="secondary modal-secondary" onClick={closeModals}>
              ЗАКРЫТЬ
            </button>
          </div>
        </div>
      )}

      {/* ПОДРОБНОСТИ АВТОМОБИЛЯ */}
      {carModal && selectedCar && (
        <div className="plate-modal-overlay" onClick={closeModals}>
          <div className="plate-modal car-modal" onClick={e => e.stopPropagation()}>
            <div className="plate-modal-header">
              <div>
                <div className="eyebrow">VEHICLE DETAILS</div>
                <h2>{getCarName(selectedCar)}</h2>
              </div>
              <button className="modal-close" onClick={closeModals}>
                <X size={20} />
              </button>
            </div>

            <div className="car-modal-image">
              <span>{selectedCar.image || '🚘'}</span>
            </div>

            <div className="plate-details">
              <div className="detail-row">
                <span>Автомобиль</span><b>{getCarName(selectedCar)}</b>
              </div>
              <div className="detail-row">
                <span>Категория</span><b>{selectedCar.category || 'Стартовый'}</b>
              </div>
              <div className="detail-row">
                <span>Год</span><b>{selectedCar.year}</b>
              </div>
              <div className="detail-row">
                <span>Цвет</span><b>{selectedCar.color}</b>
              </div>
              <div className="detail-row">
                <span>Мощность</span><b>{selectedCar.power || '—'} л.с.</b>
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

            <button className="secondary modal-secondary" onClick={closeModals}>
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
              showroom: <Store />,
              market: <Store />,
              family: <Users />,
              business: <Briefcase />
            })[id]}
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <footer>
        NUMBER HUNTER <span>· DEMO BUILD 0.4</span>
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
