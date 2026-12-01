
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
  Info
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

function App() {
  const [tab, setTab] = useState('home');
  const [spins, setSpins] = useState(0);
  const [plate, setPlate] = useState(null);
  const [balance, setBalance] = useState(25000000);
  const [selectedPlate, setSelectedPlate] = useState(false);
  const [installed, setInstalled] = useState(false);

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

    let tier =
      r > 0.997 ? 5 :
      r > 0.97 ? 4 :
      r > 0.88 ? 3 :
      r > 0.65 ? 2 :
      r > 0.3 ? 1 : 0;

    setPlate({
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

    setInstalled(false);
    setSpins(prev => prev + 1);
  };

  const money = n =>
    new Intl.NumberFormat('ru-RU').format(n) + ' ₽';

  const installPlate = () => {
    setInstalled(true);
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
            <div className="eyebrow">SEASON 01 · THE HUNT</div>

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
                <b>{plate ? '1' : '0'}</b>
              </div>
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

          <div className="empty">
            <Car size={36} />
            <b>Гараж пока пуст</b>
            <p>
              Посети автосалон, чтобы купить первый автомобиль.
            </p>

            {installed && plate && (
              <div className="inventory">
                <div className="license">{plate.code}</div>
                <b>Номер установлен на автомобиль</b>
              </div>
            )}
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
                if (e.key === 'Enter' || e.key === ' ') {
                  setSelectedPlate(true);
                }
              }}
              style={{ cursor: 'pointer' }}
            >
              <div className="license">{plate.code}</div>

              <b>
                {plate.country} · {plate.rarity}
              </b>

              <p>
                {installed ? 'Установлен' : 'Нажми, чтобы посмотреть подробности'}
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
              Покупай бизнесы и получай пассивный доход каждый день.
            </p>

            <button className="secondary">СКОРО В ИГРЕ</button>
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
                aria-label="Закрыть"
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
                <b>{money(plate.price || 2500000)}</b>
              </div>

              <div className="detail-row">
                <span>Статус</span>
                <b>{installed ? 'Установлен' : 'В инвентаре'}</b>
              </div>
            </div>

            {installed ? (
              <div className="installed-message">
                <CheckCircle size={20} />
                Номер уже установлен на автомобиль
              </div>
            ) : (
              <button
                className="primary install-button"
                onClick={installPlate}
              >
                <Car size={18} />
                УСТАНОВИТЬ НА АВТОМОБИЛЬ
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
        NUMBER HUNTER <span>· DEMO BUILD 0.1</span>
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
