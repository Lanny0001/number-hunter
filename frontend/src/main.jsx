
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Car, Ticket, Store, Users, Briefcase, Wallet,
  ChevronRight, Menu, Shield, X, CheckCircle,
  Search, Coins, Sparkles
} from 'lucide-react';
import './style.css';

const SPIN_COST = 50000;

const COUNTRIES = [
  { code: 'UA', name: 'Украина', flag: '🇺🇦', format: 'AA 1234 BB' },
  { code: 'RU', name: 'Россия', flag: '🇷🇺', format: 'А 123 АА 77' },
  { code: 'SE', name: 'Швеция', flag: '🇸🇪', format: 'ABC 123' },
  { code: 'GE', name: 'Грузия', flag: '🇬🇪', format: 'AB 123 CD' },
  { code: 'KZ', name: 'Казахстан', flag: '🇰🇿', format: '123 ABC 01' },
  { code: 'AM', name: 'Армения', flag: '🇦🇲', format: 'AM 123 AB' }
];

const LATIN_LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';

function randomLetters(length, alphabet = LATIN_LETTERS) {
  return Array.from(
    { length },
    () => alphabet[Math.floor(Math.random() * alphabet.length)]
  ).join('');
}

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
  balance: 1000000,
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
    catalogId: null,
    price: 1000000
  }],
  plates: [{
    id: 1,
    code: 'А 777 АА 99',
    country: 'RU',
    rarity: 'Необычный',
    price: 2500000
  }]
};

const PLATE_LETTERS = [
  'А', 'В', 'Е', 'К', 'М', 'Н',
  'О', 'Р', 'С', 'Т', 'У', 'Х'
];

const REGIONS = [
  '01', '02', '03', '04', '05', '06', '07',
  '08', '09', '10', '11', '12', '13', '14',
  '15', '16', '17', '18', '19', '21', '22',
  '23', '24', '25', '26', '27', '28', '29',
  '30', '31', '32', '33', '34', '35', '36',
  '37', '38', '39', '40', '41', '42', '43',
  '44', '45', '46', '47', '48', '49', '50',
  '51', '52', '53', '54', '55', '56', '57',
  '58', '59', '60', '61', '62', '63', '64',
  '65', '66', '67', '68', '69', '70', '71',
  '72', '73', '74', '75', '76', '77', '78',
  '79', '86', '87', '89', '90', '91', '92',
  '93', '94', '95', '97', '98', '99',
  '102', '116', '123', '124', '125', '134',
  '142', '150', '152', '154', '159', '161',
  '163', '164', '173', '174', '177', '178',
  '186', '190', '196', '197', '199', '702',
  '716', '750', '761', '763', '774', '777',
  '790', '797', '799'
];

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

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function generatePlateCode(countryCode = 'RU') {
  const letter = () => randomItem(PLATE_LETTERS);
  const digits = (length = 3) =>
    Array.from(
      { length },
      () => Math.floor(Math.random() * 10)
    ).join('');

  switch (countryCode) {
    case 'UA':
      return `${randomLetters(2)} ${digits(4)} ${randomLetters(2)}`;

    case 'RU':
      return `${letter()} ${digits(3)} ${letter()}${letter()} ${randomItem(REGIONS)}`;

    case 'SE':
      return `${randomLetters(3)} ${digits(3)}`;

    case 'GE':
      return `${randomLetters(2)} ${digits(3)} ${randomLetters(2)}`;

    case 'KZ':
      return `${digits(3)} ${randomLetters(3)} ${String(
        Math.floor(Math.random() * 20) + 1
      ).padStart(2, '0')}`;

    case 'AM':
      return `AM ${digits(3)} ${randomLetters(2)}`;

    default:
      return `${letter()} ${digits(3)} ${letter()}${letter()} ${randomItem(REGIONS)}`;
  }
}

function getPlateParts(code = '', country = 'RU') {
  if (country === 'RU') {
    const match = code.match(
      /^([АВЕКМНОРСТУХ])\s*(\d{3})\s*([АВЕКМНОРСТУХ]{2})\s*(\d{2,3})$/
    );

    if (match) {
      return {
        main: `${match[1]} ${match[2]} ${match[3]}`,
        region: match[4]
      };
    }
  }

  if (country === 'KZ') {
    const match = code.match(/^(\d{3})\s+([A-Z]{3})\s+(\d{2})$/);

    if (match) {
      return {
        main: `${match[1]} ${match[2]}`,
        region: match[3]
      };
    }
  }

  return {
    main: code,
    region: ''
  };
}

function LicensePlate({ code, country = 'RU', large = false }) {
  const parts = getPlateParts(code, country);
  const countryInfo =
    COUNTRIES.find(item => item.code === country) || COUNTRIES[1];

  return (
    <div className={`physical-plate ${large ? 'physical-plate-large' : ''}`}>
      <div className="physical-plate-flag">
        <span className="rus-mark">
          {countryInfo.flag}
        </span>
      </div>

      <div className="physical-plate-main">
        <div className="physical-plate-code">
          {parts.main}
        </div>
      </div>

      <div className="physical-plate-region">
        <b>{parts.region || countryInfo.code}</b>
        <small>{countryInfo.code}</small>
      </div>
    </div>
  );
}

function CarVisual({ car, plate, large = false }) {
  return (
    <div className={`car-visual ${large ? 'car-visual-large' : ''}`}>
      <div className="car-visual-glow" />

      <div className="car-visual-top">
        <div className="car-visual-roof" />
        <div className="car-visual-window" />
      </div>

      <div className="car-visual-body">
        <div className="car-visual-hood" />

        <div className="car-visual-grille">
          <span />
          <span />
          <span />
        </div>

        <div className="car-visual-lights">
          <i />
          <i />
        </div>

        {plate && (
          <div className="car-visual-mounted-plate">
            <LicensePlate
              code={plate.code}
              country={plate.country}
            />
          </div>
        )}
      </div>

      <div className="car-visual-wheels">
        <i />
        <i />
      </div>

      <div className="car-visual-caption">
        {car.name || `${car.brand || ''} ${car.model || ''}`}
      </div>
    </div>
  );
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
  const [selectedPlateIds, setSelectedPlateIds] = useState([]);
  const [pendingPlateId, setPendingPlateId] = useState(null);

  const [plateModal, setPlateModal] = useState(false);
  const [carModal, setCarModal] = useState(false);

  const [selectedCountry, setSelectedCountry] = useState('RU');
  const [countryOpen, setCountryOpen] = useState(false);

  const [spinning, setSpinning] = useState(false);
  const [spinPreview, setSpinPreview] = useState('');
  const [spinResult, setSpinResult] = useState(null);
  const [showWin, setShowWin] = useState(false);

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

  const activeCountry =
    COUNTRIES.find(country => country.code === selectedCountry) ||
    COUNTRIES[1];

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
        if (active) setCatalogError(error.message);
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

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

    const matchesSearch = (car.name || '')
      .toLowerCase()
      .includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  const generatePlate = () => {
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

    const r = Math.random();

    const tier =
      r > 0.997 ? 5 :
      r > 0.97 ? 4 :
      r > 0.88 ? 3 :
      r > 0.65 ? 2 :
      r > 0.3 ? 1 : 0;

    return {
      id: Date.now() + Math.floor(Math.random() * 100000),
      code: generatePlateCode(selectedCountry),
      country: selectedCountry,
      rarity: rarity[tier],
      price: prices[tier]
    };
  };

  const spin = () => {
    if (spinning || spinResult) return;

    if (balance < SPIN_COST) {
      alert(
        `Недостаточно денег для прокрутки!\n\n` +
        `Стоимость: ${money(SPIN_COST)}\n` +
        `Ваш баланс: ${money(balance)}`
      );
      return;
    }

    setGame(prev => ({
      ...prev,
      balance: prev.balance - SPIN_COST
    }));

    setSpinning(true);
    setShowWin(false);
    setSpinResult(null);

    const result = generatePlate();

    let count = 0;
    const total = 24;
    const duration = 3000;
    const start = Date.now();

    const animate = () => {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      const delay = 45 + Math.pow(progress, 3) * 230;

      setSpinPreview(generatePlateCode(selectedCountry));

      count++;

      if (progress < 1 && count < total) {
        setTimeout(animate, delay);
      } else {
        setSpinPreview(result.code);
        setSpinResult(result);
        setSpinning(false);
        setShowWin(true);
      }
    };

    animate();
  };

  const keepWonPlate = () => {
    if (!spinResult || spinning) return;

    const prize = spinResult;

    setGame(prev => ({
      ...prev,
      spins: prev.spins + 1,
      plates: [...prev.plates, prize]
    }));

    setSpinResult(null);
    setShowWin(false);
    setSpinPreview('');
  };

  const sellWonPlate = () => {
    if (!spinResult || spinning) return;

    const prize = spinResult;
    const payout = Math.floor(prize.price * 0.5);

    setGame(prev => ({
      ...prev,
      balance: prev.balance + payout,
      spins: prev.spins + 1
    }));

    setSpinResult(null);
    setShowWin(false);
    setSpinPreview('');
  };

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

    setSelectedPlateIds(prev =>
      prev.filter(id => id !== plate.id)
    );

    setPlateModal(false);
    setSelectedPlateId(null);
  };

  const sellCar = car => {
    const carName = getCarName(car);
    const carPrice = car.price || 1000000;
    const payout = Math.floor(carPrice * 0.5);

    const accepted = window.confirm(
      `Продать ${carName} государству?\n\n` +
      `Вы получите: ${money(payout)}\n\n` +
      `Установленный номер вернётся в инвентарь.`
    );

    if (!accepted) return;

    setGame(prev => ({
      ...prev,
      balance: prev.balance + payout,
      cars: prev.cars.filter(item => item.id !== car.id)
    }));

    setCarModal(false);
    setSelectedCarId(null);

    alert(`${carName} продан государству за ${money(payout)}!`);
  };

  const togglePlateSelection = plateId => {
    const car = getCarForPlate(plateId);

    if (car) {
      alert('Сначала сними номер с автомобиля.');
      return;
    }

    setSelectedPlateIds(prev =>
      prev.includes(plateId)
        ? prev.filter(id => id !== plateId)
        : [...prev, plateId]
    );
  };

  const sellMultiplePlates = (sellAll = false) => {
    const sellable = plates.filter(
      plate => !getCarForPlate(plate.id)
    );

    const idsToSell = sellAll
      ? sellable.map(plate => plate.id)
      : selectedPlateIds.filter(id =>
          sellable.some(plate => plate.id === id)
        );

    const platesToSell = sellable.filter(
      plate => idsToSell.includes(plate.id)
    );

    if (platesToSell.length === 0) {
      alert('Нет номеров для продажи.');
      return;
    }

    const payout = platesToSell.reduce(
      (total, plate) =>
        total + Math.floor(plate.price * 0.5),
      0
    );

    const accepted = window.confirm(
      `Продать ${platesToSell.length} номеров государству?\n\n` +
      `Вы получите: ${money(payout)}`
    );

    if (!accepted) return;

    const ids = new Set(idsToSell);

    setGame(prev => ({
      ...prev,
      balance: prev.balance + payout,
      plates: prev.plates.filter(
        plate => !ids.has(plate.id)
      )
    }));

    setSelectedPlateIds([]);
    setPlateModal(false);
    setSelectedPlateId(null);

    alert(
      `Продано номеров: ${platesToSell.length}\n` +
      `Получено: ${money(payout)}`
    );
  };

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

  const getCountryName = countryCode =>
    COUNTRIES.find(country => country.code === countryCode)?.name || 'Россия';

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
            <div className="eyebrow">SEASON 01 · THE HUNT</div>
            <h1>ТВОЯ ОХОТА<br />НАЧИНАЕТСЯ <em>ЗДЕСЬ</em></h1>
            <p>
              Собирай редкие номера. Создавай коллекцию.
              Строй автомобильную империю.
            </p>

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
              <span className="tag">
                {money(SPIN_COST)} / ПРОКРУТКА
              </span>
            </div>

            <p>
              Испытай удачу — найди номер,
              который станет украшением твоего гаража.
            </p>

            <div className="country-selector">
              <label>СТРАНА НОМЕРНОГО ЗНАКА</label>

              <div className="country-picker">
                <button
                  type="button"
                  className="country-picker-trigger"
                  onClick={() => setCountryOpen(prev => !prev)}
                  disabled={spinning || !!spinResult}
                  aria-expanded={countryOpen}
                >
                  <span className="country-picker-flag">
                    {activeCountry.flag}
                  </span>

                  <span className="country-picker-info">
                    <b>{activeCountry.name}</b>
                    <small>{activeCountry.format}</small>
                  </span>

                  <ChevronRight
                    className={
                      countryOpen
                        ? 'country-picker-arrow open'
                        : 'country-picker-arrow'
                    }
                    size={20}
                  />
                </button>

                {countryOpen && (
                  <div className="country-picker-list">
                    {COUNTRIES.map(country => (
                      <button
                        type="button"
                        key={country.code}
                        className={
                          selectedCountry === country.code
                            ? 'country-picker-option selected'
                            : 'country-picker-option'
                        }
                        onClick={() => {
                          setSelectedCountry(country.code);
                          setCountryOpen(false);
                        }}
                      >
                        <span className="country-picker-flag">
                          {country.flag}
                        </span>

                        <span className="country-picker-info">
                          <b>{country.name}</b>
                          <small>{country.format}</small>
                        </span>

                        {selectedCountry === country.code && (
                          <CheckCircle
                            size={18}
                            className="country-picker-check"
                          />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className={`spin-machine ${spinning ? 'is-spinning' : ''}`}>
              <div className="spin-machine-label">
                {spinning
                  ? 'ПОИСК НОМЕРА...'
                  : spinResult
                    ? 'ВЫБЕРИ СУДЬБУ НОМЕРА'
                    : 'ГОТОВ К ОХОТЕ'}
              </div>

              <div className="spin-machine-window">
                <LicensePlate
                  code={spinPreview || generatePlateCode(selectedCountry)}
                  country={selectedCountry}
                  large
                />
              </div>

              {spinning && (
                <div className="spin-machine-light">
                  <Sparkles size={18} />
                  УДАЧА УЖЕ БЛИЗКО
                </div>
              )}

              {showWin && spinResult && (
                <div className="spin-win">
                  <Sparkles size={18} />
                  {spinResult.rarity} · {money(spinResult.price)}
                </div>
              )}
            </div>

            {spinResult && !spinning ? (
              <div className="prize-choice">
                <div className="prize-heading">
                  <Sparkles size={22} />
                  <div>
                    <div className="prize-overline">ТВОЯ НАГРАДА</div>
                    <div className="prize-choice-title">НОМЕР ВЫПАЛ!</div>
                  </div>
                  <Sparkles size={22} />
                </div>

                <div className="prize-number-info">
                  <div className="prize-code">{spinResult.code}</div>
                  <div className="prize-rarity">
                    {spinResult.rarity.toUpperCase()}
                  </div>
                  <small>
                    {getCountryName(spinResult.country)}
                  </small>
                </div>

                <div className="prize-choice-value">
                  <span>ПОЛНАЯ СТОИМОСТЬ</span>
                  <b>{money(spinResult.price)}</b>
                </div>

                <button
                  className="primary"
                  onClick={keepWonPlate}
                >
                  <Ticket size={18} />
                  ОСТАВИТЬ В ИНВЕНТАРЕ
                </button>

                <button
                  className="secondary"
                  onClick={sellWonPlate}
                >
                  <Coins size={18} />
                  ПРОДАТЬ ГОСУДАРСТВУ · {money(Math.floor(spinResult.price * 0.5))}
                </button>

                <small className="prize-choice-note">
                  При продаже начисляется 50% стоимости номера.
                </small>
              </div>
            ) : (
              <>
                <button
                  className="primary"
                  onClick={spin}
                  disabled={spinning || balance < SPIN_COST}
                >
                  <Ticket size={18} />
                  {spinning
                    ? 'ИДЁТ ПРОКРУТКА...'
                    : `ПРОКРУТИТЬ НОМЕР · ${money(SPIN_COST)}`}
                  <ChevronRight size={18} />
                </button>

                {balance < SPIN_COST && !spinning && (
                  <small className="prize-choice-note">
                    Недостаточно средств для прокрутки.
                  </small>
                )}

                <small className="prize-choice-note">
                  Стоимость одной прокрутки: {money(SPIN_COST)}.
                  Деньги списываются с баланса при запуске.
                </small>
              </>
            )}
          </section>
        </>
      )}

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

          {cars.length === 0 && (
            <div className="empty">
              <Car size={36} />
              <b>Гараж пуст</b>
              <p>Отправляйся в автосалон за автомобилем.</p>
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
                <CarVisual car={car} plate={carPlate} />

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
                {plates.filter(plate => getCarForPlate(plate.id)).length}
              </b>
            </div>
          </div>

          <div className="sell-all-panel">
            <button
              className="primary"
              onClick={() => sellMultiplePlates(true)}
              disabled={!plates.some(plate => !getCarForPlate(plate.id))}
            >
              <Coins size={17} />
              ПРОДАТЬ ВСЕ НОМЕРА
            </button>

            <button
              className="secondary"
              onClick={() => sellMultiplePlates(false)}
              disabled={selectedPlateIds.length === 0}
            >
              <CheckCircle size={17} />
              ПРОДАТЬ ВЫБРАННЫЕ ({selectedPlateIds.length})
            </button>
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
                    {!car && (
                      <label className="plate-select">
                        <input
                          type="checkbox"
                          checked={selectedPlateIds.includes(plate.id)}
                          onChange={() => togglePlateSelection(plate.id)}
                          onClick={e => e.stopPropagation()}
                        />
                        <span>Выбрать для продажи</span>
                      </label>
                    )}

                    <div onClick={() => openPlate(plate.id)}>
                      <LicensePlate
                        code={plate.code}
                        country={plate.country || 'RU'}
                      />
                      <b>
                        {getCountryName(plate.country || 'RU')} · {plate.rarity}
                      </b>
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
                    <div className="showroom-car-image">
                      <CarVisual car={car} />
                    </div>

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
                <div className="empty">Автомобили не найдены.</div>
              )}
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
              Семейные ранги, казна, улучшения
              и еженедельные чемпионаты.
            </p>
            <button className="secondary">СКОРО В ИГРЕ</button>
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
              Покупай бизнесы и получай пассивный доход.
            </p>
            <button className="secondary">СКОРО В ИГРЕ</button>
          </div>
        </section>
      )}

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
              <LicensePlate
                code={selectedPlate.code}
                country={selectedPlate.country || 'RU'}
                large
              />
            </div>

            <div className="plate-details">
              <div className="detail-row">
                <span>Страна</span>
                <b>{getCountryName(selectedPlate.country || 'RU')}</b>
              </div>
              <div className="detail-row">
                <span>Регион</span>
                <b>
                  {getPlateParts(
                    selectedPlate.code,
                    selectedPlate.country || 'RU'
                  ).region || '—'}
                </b>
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
                <b>
                  {getCarForPlate(selectedPlate.id)
                    ? 'Установлен'
                    : 'В инвентаре'}
                </b>
              </div>
            </div>

            {!getCarForPlate(selectedPlate.id) && (
              <button className="primary install-button" onClick={chooseCar}>
                <Car size={18} />
                ВЫБРАТЬ АВТОМОБИЛЬ
              </button>
            )}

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

            <CarVisual
              car={selectedCar}
              plate={getPlateForCar(selectedCar)}
              large
            />

            <div className="plate-details">
              <div className="detail-row">
                <span>Автомобиль</span><b>{getCarName(selectedCar)}</b>
              </div>
              <div className="detail-row">
                <span>Категория</span>
                <b>{selectedCar.category || 'Стартовый'}</b>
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
              <div className="detail-row">
                <span>Стоимость</span>
                <b>{money(selectedCar.price || 1000000)}</b>
              </div>
              <div className="detail-row">
                <span>Продажа государству</span>
                <b>
                  {money(Math.floor((selectedCar.price || 1000000) * 0.5))}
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
              onClick={() => sellCar(selectedCar)}
            >
              <Coins size={17} />
              ПРОДАТЬ ГОСУДАРСТВУ · {
                money(Math.floor((selectedCar.price || 1000000) * 0.5))
              }
            </button>

            <button className="secondary modal-secondary" onClick={closeModals}>
              ЗАКРЫТЬ
            </button>
          </div>
        </div>
      )}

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
        NUMBER HUNTER <span>· DEMO BUILD 0.6</span>
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
