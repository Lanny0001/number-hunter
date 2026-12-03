
import React, { useEffect, useState, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Car, Ticket, Store, Users, Briefcase, Wallet,
  ChevronRight, Menu, Shield, X, CheckCircle,
  Search, Coins, Sparkles, RefreshCw, Clock,
  Tag, PlusCircle, Trophy, Crown, Medal
} from 'lucide-react';
import './style.css';

const SPIN_COST = 50000;
const SPIN_RARITY_COSTS = [50000, 100000, 200000, 350000, 600000, 1000000];
const SPIN_RARITIES = [
  {name:'Обычный',desc:'Стандартные шансы',chance:'+0 п.п.',icon:'⚪'},
  {name:'Необычный',desc:'Небольшой бонус редким',chance:'+0,5 п.п.',icon:'🟢'},
  {name:'Редкий',desc:'Чуть выше шанс ценного',chance:'+1 п.п.',icon:'🔵'},
  {name:'Эпический',desc:'Повышенный шанс топ-номеров',chance:'+1,5 п.п.',icon:'🟣'},
  {name:'Легендарный',desc:'Шанс на редкие номера выше',chance:'+2 п.п.',icon:'🟠'},
  {name:'Мифический',desc:'Максимальный бонус шанса',chance:'+2,5 п.п.',icon:'🔴'}
];
const LISTING_FEE = 20000;
const ADMIN_ID = '6597209114';

const COUNTRIES = [
  { code: 'UA', name: 'Украина', flag: '🇺🇦', format: 'AA 1234 BB' },
  { code: 'RU', name: 'Россия', flag: '🇷🇺', format: 'А 123 АА 77' },
  { code: 'AE', name: 'ОАЭ', flag: '🇦🇪', format: '5 12345' },
  { code: 'GE', name: 'Грузия', flag: '🇬🇪', format: 'AB-123-CD' },
  { code: 'KZ', name: 'Казахстан', flag: '🇰🇿', format: '123 ABC 01' },
];

const LATIN_LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';

const tabs = [
  ['home', 'Главная'],
  ['profile', 'Профиль'],
  ['garage', 'Гараж'],
  ['numbers', 'Номера'],
  ['showroom', 'Автосалон'],
  ['market', 'Рынок'],
  ['leaderboard', 'Лидеры'],
  ['family', 'Семьи'],
  ['business', 'Бизнес'],
  ['work', 'Работа'],
  ['battlepass', 'Боевой пропуск'],
  ['shop', 'Магазин'],
  ['admin', 'Админ-панель']
];

const INITIAL_GAME = {
  balance: 1000000,
  spins: 0,
  cars: [{
    id: 1, brand: 'BMW', model: 'M3 E46', name: 'BMW M3 E46',
    year: 2003, color: 'Серебристый', power: 343,
    image: '🏎️', plateId: 1, catalogId: null, price: 1000000
  }],
  plates: [{
    id: 1, code: 'А 777 АА 99', country: 'RU',
    rarity: 'Необычный', price: 2500000
  }]
};

const BUSINESS_MAP_POSITIONS = [[13,19],[29,14],[49,17],[69,13],[86,21],[18,39],[37,34],[58,39],[78,36],[10,59],[29,56],[49,57],[68,57],[88,61],[18,79],[38,76],[58,79],[78,81],[94,43],[43,91],[7,84],[63,25],[91,89],[31,91],[73,94]];

const BUSINESS_ITEMS = [
  { id:1, name:'Автосалон Premium', price:100000000, income:1800000, image:'icons8-автосалон-50.png', task:'Продай 3 автомобиля клиентам.' },
  { id:2, name:'Империя подержанных авто', price:180000000, income:2900000, image:'icons8-продажа-машины-50.png', task:'Оформи 5 сделок по обмену авто.' },
  { id:3, name:'Суперкар-центр', price:450000000, income:6200000, image:'icons8-tesla-model-x-50.png', task:'Подготовь 2 премиальных автомобиля.' },
  { id:4, name:'Автосервис Pro', price:250000000, income:3900000, image:'icons8-автосервис-80.png', task:'Выполни 4 ремонта.' },
  { id:5, name:'Тюнинг-ателье', price:320000000, income:4800000, image:'icons8-автосервис-50.png', task:'Установи 3 улучшения на автомобили.' },
  { id:6, name:'Автомойка Deluxe', price:100000000, income:1700000, image:'icons8-автомойка-50.png', task:'Обслужи 10 автомобилей.' },
  { id:7, name:'Шиномонтаж 24/7', price:130000000, income:2100000, image:'icons8-колесо-50.png', task:'Замени комплект колёс 5 клиентам.' },
  { id:8, name:'Магазин автозапчастей', price:210000000, income:3300000, image:'icons8-малый-бизнес-50.png', task:'Продай 8 комплектов запчастей.' },
  { id:9, name:'Автопрокат', price:280000000, income:4200000, image:'icons8-прокат-автомобилей-64.png', task:'Сдай автомобили в аренду 5 раз.' },
  { id:10, name:'Таксопарк', price:160000000, income:2600000, image:'icons8-такси-50.png', task:'Выполни 10 поездок.' },
  { id:11, name:'Гоночная команда', price:900000000, income:11500000, image:'icons8-tesla-model-x-50.png', task:'Заверши 3 гоночных заезда.' },
  { id:12, name:'Детейлинг-центр', price:350000000, income:5100000, image:'детейлинг.png', task:'Проведи полную полировку 3 авто.' },
  { id:13, name:'Кузовная мастерская', price:420000000, income:5900000, image:'icons8-авария-50.png', task:'Восстанови 3 повреждённых кузова.' },
  { id:14, name:'Малярный цех', price:380000000, income:5400000, image:'icons8-автосервис-80.png', task:'Покрась 4 автомобиля.' },
  { id:15, name:'Эвакуаторная служба', price:190000000, income:3000000, image:'icons8-эвакуатор-50.png', task:'Выполни 6 вызовов эвакуатора.' },
  { id:16, name:'Автоскупка', price:550000000, income:7200000, image:'icons8-продажа-машины-50.png', task:'Выкупи 3 автомобиля.' },
  { id:17, name:'Центр автострахования', price:650000000, income:8300000, image:'icons8-страховка-автомобиля-50.png', task:'Оформи 7 страховых полисов.' },
  { id:18, name:'Мотосалон', price:750000000, income:9400000, image:'icons8-продажа-машины-50.png', task:'Продай 3 мотоцикла.' },
  { id:19, name:'Грузовой автопарк', price:1200000000, income:14500000, image:'icons8-грузовик-погрузчик-50.png', task:'Выполни 5 грузовых рейсов.' },
  { id:20, name:'Империя электромобилей', price:1800000000, income:21000000, image:'icons8-tesla-model-x-50.png', task:'Продай 4 электромобиля.' },
  { id:21, name:'Автокинотеатр', price:2400000000, income:27000000, image:'icons8-малый-бизнес-50.png', task:'Проведи 3 вечерних сеанса.' },
  { id:22, name:'Топливная сеть', price:3800000000, income:42000000, image:'icons8-автор-50.png', task:'Обслужи 20 заправок автомобилей.' },
  { id:23, name:'Производство шин', price:5200000000, income:57000000, image:'icons8-колесо-50.png', task:'Выпусти 10 партий шин.' },
  { id:24, name:'Автологистика', price:12000000000, income:125000000, image:'icons8-грузовик-погрузчик-50.png', task:'Заверши 8 доставок автомобилей.' },
  { id:25, name:'Мегаавтокомплекс', price:50000000000, income:480000000, image:'icons8-бизнес-структура-50.png', task:'Выполни 5 любых заданий комплекса.' }
];

const PLATE_LETTERS = ['А', 'В', 'Е', 'К', 'М', 'Н', 'О', 'Р', 'С', 'Т', 'У', 'Х'];

const REGIONS = [
  '01','02','03','04','05','06','07','08','09','10','11','12','13','14','15',
  '16','17','18','19','21','22','23','24','25','26','27','28','29','30','31',
  '32','33','34','35','36','37','38','39','40','41','42','43','44','45','46',
  '47','48','49','50','51','52','53','54','55','56','57','58','59','60','61',
  '62','63','64','65','66','67','68','69','70','71','72','73','74','75','76',
  '77','78','79','86','87','89','90','91','92','93','94','95','97','98','99',
  '102','116','123','124','125','134','142','150','152','154','159','161',
  '163','164','173','174','177','178','186','190','196','197','199','702',
  '716','750','761','763','774','777','790','797','799'
];

function money(value) {
  return new Intl.NumberFormat('ru-RU').format(Number(value) || 0) + ' ₽';
}

function getSavedGame() {
  try {
    const saved = localStorage.getItem('number_hunter_save_v3');
    if (!saved) return null;
    const data = JSON.parse(saved);
    if (Array.isArray(data.cars) && Array.isArray(data.plates)) {
      return { ...INITIAL_GAME, ...data };
    }
  } catch (error) {
    console.error('Ошибка чтения сохранения:', error);
  }
  return null;
}

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function randomLetters(length, alphabet = LATIN_LETTERS) {
  return Array.from({ length }, () =>
    alphabet[Math.floor(Math.random() * alphabet.length)]
  ).join('');
}

function generatePlateCode(countryCode = 'RU') {
  const letter = () => randomItem(PLATE_LETTERS);
  const digits = (length = 3) => Array.from(
    { length }, () => Math.floor(Math.random() * 10)
  ).join('');

  switch (countryCode) {
    case 'UA': return `${randomLetters(2, 'ABCEHIKMOPTX')} ${digits(4)} ${randomLetters(2, 'ABCEHIKMOPTX')}`;
    case 'RU': return `${letter()} ${digits(3)} ${letter()}${letter()} ${randomItem(REGIONS)}`;
    case 'AE': return `${Math.floor(Math.random() * 7) + 1} ${digits(5)}`;
    case 'GE': return `${randomLetters(2)}-${digits(3)}-${randomLetters(2)}`;
    case 'KZ': return `${digits(3)} ${randomLetters(3)} ${String(Math.floor(Math.random() * 20) + 1).padStart(2, '0')}`;
    default: return `${letter()} ${digits(3)} ${letter()}${letter()} ${randomItem(REGIONS)}`;
  }
}

function getPlateParts(code = '', country = 'RU') {
  if (country === 'RU') {
    const match = code.match(/^([АВЕКМНОРСТУХ])\s*(\d{3})\s*([АВЕКМНОРСТУХ]{2})\s*(\d{2,3})$/);
    if (match) return { main: `${match[1]} ${match[2]} ${match[3]}`, region: match[4] };
  }
  if (country === 'KZ') {
    const match = code.match(/^(\d{3})\s+([A-Z]{3})\s+(\d{2})$/);
    if (match) return { main: `${match[1]} ${match[2]}`, region: match[3] };
  }
  return { main: code, region: '' };
}

function LicensePlate({ code, country = 'RU', large = false }) {
  const parts = getPlateParts(code, country);
  const countryInfo = COUNTRIES.find(item => item.code === country) || COUNTRIES[1];

  return (
    <div className={`physical-plate ${large ? 'physical-plate-large' : ''}`}>
      <div className="physical-plate-flag">
        <span className="rus-mark">{countryInfo.flag}</span>
      </div>
      <div className="physical-plate-main">
        <div className="physical-plate-code">{parts.main}</div>
      </div>
      <div className="physical-plate-region">
        <b>{parts.region || countryInfo.code}</b>
        <small>{countryInfo.code}</small>
      </div>
    </div>
  );
}

const CAR_MAKES = [
  'Mercedes-Benz', 'Mercedes-AMG', 'Aston Martin', 'Rolls-Royce',
  'Range Rover', 'Land Rover', 'Alfa Romeo', 'Volkswagen', 'Chevrolet',
  'Lamborghini', 'Mitsubishi', 'Porsche', 'Ferrari', 'McLaren', 'Bugatti',
  'Koenigsegg', 'Polestar', 'Genesis', 'Citroen', 'Mini', 'Rimac', 'Lotus',
  'Pagani', 'Toyota', 'BMW', 'Mercedes', 'Audi', 'Skoda', 'Lexus', 'Nissan',
  'Ford', 'Dodge', 'Jeep', 'Cadillac', 'Tesla', 'Jaguar', 'Bentley',
  'Maserati', 'Honda', 'Hyundai', 'Subaru', 'Mazda', 'Volvo', 'Renault',
  'Peugeot', 'Lada', 'UAZ', 'Dacia', 'Kia'
];

function getCarPhotoParts(car) {
  let make = String(car?.brand || '').trim();
  let model = String(car?.model || '').trim();
  const name = String(car?.name || '').trim();

  if (!make || !model) {
    const matchedMake = CAR_MAKES.find(value => name.toLowerCase().startsWith(value.toLowerCase() + ' '));
    if (matchedMake) {
      make = matchedMake;
      model = name.slice(matchedMake.length).trim();
    } else if (name.includes(' ')) {
      [make, ...model] = name.split(' ');
      model = model.join(' ');
    } else {
      make = name || make;
      model = '';
    }
  }

  // Brand aliases used by the Wikidata vehicle resolver.
  if (make === 'Range Rover') {
    make = 'Land Rover';
    model = 'Range Rover ' + model;
  }
  if (make === 'Mercedes-AMG') {
    make = 'Mercedes-Benz';
    model = 'AMG ' + model;
  }
  return { make, model };
}

function getCarPhotoModelCandidates(model = '') {
  const clean = String(model).replace(/\s+/g, ' ').trim();
  const candidates = [clean];
  const add = value => {
    const normalized = String(value || '').trim();
    if (normalized && !candidates.some(item => item.toLowerCase() === normalized.toLowerCase())) candidates.push(normalized);
  };
  // Drop generation codes, trim levels and marketing suffixes when exact lookup misses.
  add(clean.replace(/\s+(E\d{2}|F\d{2}|G\d{2}|R\d{2}|C\d{2}|W\d{3})$/i, ''));
  add(clean.replace(/\s+(GTI|GT|GTS|Turbo S|Type R|STI|QV|Sport|Vogue|Travel|RS|S|R|Evo)$/i, ''));
  add(clean.split(' ').slice(0, 2).join(' '));
  add(clean.split(' ')[0]);
  const aliases = {
    'Lancer Evo': 'Lancer Evolution',
    'GT-R R35': 'GT-R',
    'Civic Type R': 'Civic',
    'Giulia QV': 'Giulia',
    'Vesta Sport': 'Vesta',
    'Niva Travel': 'Niva',
    'Golf R': 'Golf',
    'M3 E46': 'M3',
    '320i E90': '3 Series'
  };
  if (aliases[clean]) add(aliases[clean]);
  return candidates;
}

function CarVisual({ car, plate, large = false, compact = false }) {
  const name = String(car?.name || ((car?.brand || '') + ' ' + (car?.model || ''))).trim();
  const brand = String(car?.brand || name.split(' ')[0] || '').toLowerCase();
  const model = String(car?.model || name).toLowerCase();
  const seed = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const paints = ['#d7e0e8', '#aeb8c4', '#a52d35', '#176b9b', '#c5a15b', '#26745d', '#343b49', '#ece9df', '#704d8c'];
  const paint = car?.colorHex || paints[seed % paints.length];
  const suv = /suv|range rover|defender|urus|cayenne|gle|x[0-9]|q[0-9]|niva|patrol|land cruiser|tucson|sportage|duster/i.test(name);
  const hatch = /golf|gti|golf r|mini|polo|fiesta|focus|civic|megane|clio|vesta|lada/i.test(name);
  const exotic = /ferrari|lamborghini|mclaren|bugatti|koenigsegg|pagani|huracan|aventador|chiron|jesko|720s|sf90|bolide|regera|huayra|valkyrie/i.test(name);
  const porsche = /porsche|911|cayman|boxster|macan/i.test(name);
  const bmw = /bmw|m[234568]|x[1-7]/i.test(name);
  const mercedes = /mercedes|amg|maybach/i.test(name);
  const audi = /audi|r8/i.test(name);
  const lambo = /lamborghini|huracan|aventador|urus/i.test(name);
  const pickup = /ram 1500|f-150|ranger|hilux|tacoma|pickup/i.test(name);
  const coupe = exotic || porsche || /supra|corvette|mustang|challenger|amg gt|aston martin|continental gt|r8|m4|m3/i.test(name);
  const roof = suv
    ? 'M166 139 L191 73 Q202 58 234 58 L392 58 Q426 61 448 101 L476 139 Z'
    : porsche
      ? 'M174 145 Q207 100 252 91 Q298 80 372 91 Q416 99 450 145 Z'
      : lambo
        ? 'M165 147 L225 111 L279 87 L389 87 L456 147 Z'
        : exotic
          ? 'M168 147 L224 116 Q257 88 300 88 L382 88 Q421 95 456 147 Z'
          : hatch
            ? 'M176 143 L211 91 Q227 76 252 76 L375 76 Q405 78 429 119 L448 143 Z'
            : coupe
              ? 'M174 145 L230 111 Q256 91 292 91 L374 91 Q408 93 435 130 L453 145 Z'
              : 'M172 143 L215 94 Q233 78 263 78 L378 78 Q407 80 433 119 L453 143 Z';
  const body = pickup
    ? 'M78 164 L170 143 L477 143 Q520 147 548 179 L565 215 L565 235 L75 235 L75 208Z'
    : suv
      ? 'M91 166 Q111 137 164 137 L475 137 Q518 140 545 178 L558 216 Q558 232 535 237 L88 237 Q70 230 78 204Z'
      : porsche
        ? 'M88 184 Q111 157 166 149 Q220 137 276 145 L461 145 Q518 150 548 184 L555 207 Q553 224 529 228 L102 228 Q79 222 81 204Z'
        : lambo
          ? 'M83 183 L147 157 L205 147 L475 147 L535 181 L557 211 L541 228 L93 228 L75 209Z'
          : exotic
            ? 'M91 182 Q132 151 192 145 L463 145 Q516 150 545 182 L557 207 L540 226 L95 226 Q78 219 82 202Z'
            : hatch
              ? 'M111 178 Q132 148 177 144 L448 144 Q492 147 522 181 L540 207 Q542 220 522 225 L105 225 Q88 220 94 204Z'
              : 'M105 180 Q129 151 181 144 L466 144 Q506 148 536 181 L550 207 Q552 221 530 226 L98 226 Q82 219 91 202Z';
  const glass = suv || pickup
    ? 'M205 75 L258 73 L258 132 L168 132Z M272 73 L390 73 L430 132 L272 132Z'
    : porsche
      ? 'M231 112 Q266 91 301 94 L371 96 Q406 103 424 141 L231 141Z'
      : lambo
        ? 'M237 116 L286 91 L377 91 L414 141 L237 141Z'
        : exotic
          ? 'M231 116 L278 94 L373 94 L414 141 L231 141Z'
          : hatch
            ? 'M225 94 L264 82 L270 137 L195 137Z M281 82 L374 82 L411 137 L281 137Z'
            : coupe
              ? 'M246 112 L289 96 L293 139 L215 139Z M305 96 L372 96 L414 139 L305 139Z'
              : 'M235 101 L272 83 L278 139 L205 139Z M291 83 L376 83 L416 139 L291 139Z';
  const wheelY = suv ? 220 : 218;
  const wheelR = suv ? 38 : 35;
  const grille = bmw
    ? <><path d="M286 177 Q300 172 310 179 L308 207 L286 207Z M316 179 Q328 172 341 177 L341 207 L318 207Z" fill="#070b10" stroke="#aab7c4" strokeWidth="2"/><path d="M294 180V204 M301 179V204 M324 179V204 M332 180V204" stroke="#8d9aa8" strokeWidth="2"/></>
    : audi
      ? <><path d="M279 176 L362 176 L352 210 L289 210Z" fill="#080d12" stroke="#b3bfca" strokeWidth="2"/><path d="M289 181H353 M287 188H355 M287 195H354 M290 202H351" stroke="#566575" strokeWidth="2"/></>
      : mercedes
        ? <><path d="M280 177 L360 177 L350 210 L290 210Z" fill="#101820" stroke="#b9c5d0" strokeWidth="2"/><circle cx="320" cy="189" r="10" fill="none" stroke="#d7e2eb" strokeWidth="2"/><path d="M320 179V199 M311 194L320 189L329 194" stroke="#d7e2eb" strokeWidth="2"/></>
        : porsche
          ? <><path d="M288 180 Q320 172 352 180 L344 207 Q320 213 296 207Z" fill="#101820" stroke="#d1d9e1" strokeWidth="2"/><path d="M300 184 Q320 180 340 184" stroke="#8493a2" strokeWidth="3"/></>
          : lambo
            ? <path d="M266 178 L374 178 L350 211 L290 211Z" fill="#080d12" stroke="#d6e0e9" strokeWidth="2"/>
            : <path d="M280 181 L359 181 L350 207 L290 207Z" fill="#101820" stroke="#9aa7b5" strokeOpacity=".6" strokeWidth="2"/>;
  const sid = String(seed);
  return (
    <div className={'car-visual ' + (large ? 'car-visual-large ' : '') + (compact ? 'car-visual-compact ' : '') + 'car-art-wrap'}>
      <svg className="car-art" viewBox="0 0 640 300" role="img" aria-label={name}>
        <defs>
          <linearGradient id={'studio-' + sid} x1="0" y1="0" x2="0.9" y2="1"><stop offset="0" stopColor="#354456"/><stop offset=".55" stopColor="#18222e"/><stop offset="1" stopColor="#090e14"/></linearGradient>
          <linearGradient id={'paint-' + sid} x1="0" y1="0" x2=".2" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity=".9"/><stop offset=".16" stopColor={paint}/><stop offset=".62" stopColor={paint}/><stop offset="1" stopColor="#101820"/></linearGradient>
          <linearGradient id={'glass-' + sid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c6e1f1"/><stop offset=".35" stopColor="#29485e"/><stop offset="1" stopColor="#101923"/></linearGradient>
          <linearGradient id={'metal-' + sid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f4f7fa"/><stop offset=".5" stopColor="#687583"/><stop offset="1" stopColor="#dce4ec"/></linearGradient>
          <radialGradient id={'spot-' + sid}><stop offset="0" stopColor="#dce8f4" stopOpacity=".35"/><stop offset="1" stopColor="#dce8f4" stopOpacity="0"/></radialGradient>
        </defs>
        <rect width="640" height="300" fill={'url(#studio-' + sid + ')'} />
        <ellipse cx="320" cy="145" rx="270" ry="155" fill={'url(#spot-' + sid + ')'} />
        <path d="M0 224 Q320 192 640 224 L640 300 L0 300Z" fill="#080d13" opacity=".8"/>
        <ellipse cx="320" cy="246" rx="235" ry="22" fill="#02060a" opacity=".8"/>
        <ellipse cx="320" cy="238" rx="190" ry="13" fill="#b9d8f0" opacity=".15"/>
        <path d={roof} fill={'url(#paint-' + sid + ')'} stroke="#edf4fb" strokeOpacity=".7" strokeWidth="2.5"/>
        <path d={glass} fill={'url(#glass-' + sid + ')'} stroke="#dce8f4" strokeOpacity=".48" strokeWidth="2"/>
        <path d="M281 83 L281 139" stroke="#111923" strokeWidth="5"/>
        <path d={body} fill={'url(#paint-' + sid + ')'} stroke="#e8eef5" strokeOpacity=".7" strokeWidth="2.5"/>
        <path d="M108 189 Q178 166 248 168 L430 168 Q495 169 535 191" fill="none" stroke="#fff" strokeOpacity=".42" strokeWidth="3"/>
        <path d="M112 194 Q147 181 186 184 L175 201 L105 204Z" fill="#dff4ff" opacity=".95"/>
        <path d="M451 183 Q493 181 526 198 L535 205 L458 201Z" fill="#ff4350" opacity=".95"/>
        {grille}
        <path d="M245 173 L390 173" stroke="#fff" strokeOpacity=".28" strokeWidth="2"/>
        <path d="M130 213 L510 213" stroke="#101820" strokeWidth="5"/>
        <path d="M190 157 Q318 170 454 155" fill="none" stroke="#fff" strokeOpacity=".38" strokeWidth="2"/>
        <path d="M210 146 L207 190 M438 145 L448 191" stroke="#fff" strokeOpacity=".2" strokeWidth="2"/>
        {[205, 445].map((x) => <g key={x}>
          <circle cx={x} cy={wheelY} r={wheelR+4} fill="#070a0e" stroke="#0a0d11" strokeWidth="5"/>
          <circle cx={x} cy={wheelY} r={wheelR-11} fill="#151d26" stroke={'url(#metal-' + sid + ')'} strokeWidth="4"/>
          <circle cx={x} cy={wheelY} r="9" fill="#aebbc8"/>
          {Array.from({length:8},(_,n)=><path key={n} d={`M${x} ${wheelY-22}V${wheelY+22}`} transform={`rotate(${n*45} ${x} ${wheelY})`} stroke="#b8c4d0" strokeWidth="2.5"/>)}
        </g>)}
        <path d="M97 218 Q315 238 543 218" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="2"/>
        <text x="320" y="276" fill="#dbe5ef" fontSize="14" textAnchor="middle" letterSpacing="2" opacity=".85">{name}</text>
      </svg>
      {plate && <div className="car-visual-mounted-plate"><LicensePlate code={plate.code} country={plate.country}/></div>}
    </div>
  );
}

// Имя продавца приходит с backend.
// Если у игрока нет публичного username, backend передаст имя и фамилию.
function getListingSellerName(listing) {
  const sellerName = String(
    listing?.seller_name ||
    listing?.seller_username ||
    ''
  ).trim();

  if (sellerName) {
    return sellerName.startsWith('@') ? sellerName : sellerName;
  }

  return 'Игрок';
}

function App() {
  const [game, setGame] = useState(getSavedGame() || INITIAL_GAME);
  const [tab, setTab] = useState('home');
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [telegramId, setTelegramId] = useState(null);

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
  const [selectedRarityLevel, setSelectedRarityLevel] = useState(0);
  const [countryOpen, setCountryOpen] = useState(false);
  const [rarityOpen, setRarityOpen] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [spinPreview, setSpinPreview] = useState('');
  const [spinResult, setSpinResult] = useState(null);
  const [showWin, setShowWin] = useState(false);

  const [marketCategory, setMarketCategory] = useState('car');
  const [marketListings, setMarketListings] = useState([]);
  const [marketLoading, setMarketLoading] = useState(false);
  const [marketError, setMarketError] = useState('');
  const [marketItemId, setMarketItemId] = useState('');
  const [marketPrice, setMarketPrice] = useState('');
  const [marketHours, setMarketHours] = useState('24');
  const [marketBusy, setMarketBusy] = useState(false);

  const [leaderboard, setLeaderboard] = useState(null);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState('');

  const [notice, setNotice] = useState('');
  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const [businessData, setBusinessData] = useState({ catalog: [], owned: [], confiscated: [] });
  const [businessLoading, setBusinessLoading] = useState(false);
  const [businessError, setBusinessError] = useState('');
  const [activeBusinessTask, setActiveBusinessTask] = useState(null);
  const [businessTaskAnswer, setBusinessTaskAnswer] = useState([]);
  const [businessBusy, setBusinessBusy] = useState(false);
  const [businessAccountAmount, setBusinessAccountAmount] = useState('1000000');
  const [grantUsername, setGrantUsername] = useState('');
  const [grantAmount, setGrantAmount] = useState('1000000000');
  const [grantDonationStars, setGrantDonationStars] = useState('100');
  const [grantToolLevel, setGrantToolLevel] = useState('1');
  const [grantBusy, setGrantBusy] = useState(false);
  const [grantMessage, setGrantMessage] = useState('');
  const [workChallenge, setWorkChallenge] = useState(null);
  const [workElapsedMs, setWorkElapsedMs] = useState(0);
  const [workTimeLeft, setWorkTimeLeft] = useState(10);
  const [workHitIds, setWorkHitIds] = useState([]);
  const [workBusy, setWorkBusy] = useState(false);
  const [workMessage, setWorkMessage] = useState('');
  const [shopBusy, setShopBusy] = useState('');
  const [battlePass, setBattlePass] = useState(null);
  const [battlePassBusy, setBattlePassBusy] = useState('');
  const [battlePassError, setBattlePassError] = useState('');



// FAMILY SYSTEM
const [family, setFamily] = useState(null);
const [familyLoading, setFamilyLoading] = useState(false);
const [familyBusy, setFamilyBusy] = useState(false);
const [familyError, setFamilyError] = useState('');
const [familyName, setFamilyName] = useState('');
const [familyInvite, setFamilyInvite] = useState('');
const [familyDeposit, setFamilyDeposit] = useState('');
const [familyLeaderboard, setFamilyLeaderboard] = useState([]);
const [familyMyRank, setFamilyMyRank] = useState(null);
const [familyLeaderboardLoading, setFamilyLeaderboardLoading] = useState(false);

  const { balance = 0, spins = 0, cars = [], plates = [] } = game;

  const totalXp = Number(game.xp || 0);
  let profileLevel = 1;
  let xpForNextLevel = 100;
  let xpIntoLevel = totalXp;
  while (profileLevel < 1000 && xpIntoLevel >= xpForNextLevel) {
    xpIntoLevel -= xpForNextLevel;
    profileLevel += 1;
    xpForNextLevel = profileLevel * 100;
  }
  if (profileLevel === 1000) { xpIntoLevel = 0; xpForNextLevel = 0; }
  const bestPlate = game.best_plate || [...plates].sort((a,b) => Number(b.price || 0)-Number(a.price || 0))[0] || null;
  const workToolLevel = Math.max(0, Math.min(4, Number(game.shop?.tool_level || 0)));
  const currentWorkReward = [1000, 2000, 3000, 4000, 5000][workToolLevel] * (Number(game.shop?.mining_until || 0) > Date.now()/1000 ? 2 : 1);

  const getCarName = car => car.name || `${car.brand || ''} ${car.model || ''}`.trim();
  const getCarForPlate = plateId => cars.find(car => String(car.plateId) === String(plateId));
  const getPlateForCar = car => plates.find(plate => String(plate.id) === String(car.plateId));

  const selectedPlate = plates.find(plate => String(plate.id) === String(selectedPlateId));
  const selectedCar = cars.find(car => String(car.id) === String(selectedCarId));
  const activeCountry = COUNTRIES.find(country => country.code === selectedCountry) || COUNTRIES[1];

  const api = useCallback(async (path, options = {}) => {
    const initData = window.Telegram?.WebApp?.initData;
    if (!initData) {
      throw new Error('Открой игру через Telegram-бота. Данные авторизации Telegram не найдены.');
    }

    const response = await fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': initData,
        ...(options.headers || {})
      }
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = data.detail;
      throw new Error(typeof detail === 'string' ? detail : 'Ошибка запроса к серверу');
    }
    return data;
  }, []);

  const loadBattlePass = async () => {
    try { const result = await api('/api/battle-pass'); setBattlePass(result); setBattlePassError(''); }
    catch (error) { setBattlePassError(error.message || 'Не удалось загрузить боевой пропуск'); }
  };
  useEffect(() => { if (tab === 'battlepass') loadBattlePass(); }, [tab]);
  const claimBattlePassTask = async taskId => {
    if (battlePassBusy) return;
    setBattlePassBusy(taskId);
    try {
      const result = await api('/api/battle-pass/claim-task', {method:'POST',body:JSON.stringify({task_id:taskId})});
      setBattlePass(result.battle_pass); if (result.game_state) setGame(result.game_state);
      setNotice(`Получено +${result.xp_added} XP!`);
    } catch (error) { setBattlePassError(error.message || 'Не удалось забрать XP'); }
    finally { setBattlePassBusy(''); }
  };
  const claimBattlePassLevel = async (level, track) => {
    if (battlePassBusy) return;
    setBattlePassBusy(`${track}-${level}`);
    try {
      const result = await api('/api/battle-pass/claim-level', {method:'POST',body:JSON.stringify({level,track})});
      setBattlePass(result.battle_pass); if (result.game_state) setGame(result.game_state);
      setNotice(result.reward?.type === 'car' ? `Уровень ${level}: получен автомобиль ${result.reward.brand} ${result.reward.model} и ${money(result.reward.money)}!` : `Награда уровня ${level}: +${money(result.reward?.money ?? result.reward)}`);
    } catch (error) { setBattlePassError(error.message || 'Не удалось забрать награду'); }
    finally { setBattlePassBusy(''); }
  };

  const startWorkChallenge = async () => {
    if (workBusy) return;
    setWorkBusy(true);
    setWorkMessage('');
    setWorkHitIds([]);
    setWorkElapsedMs(0);
    setWorkTimeLeft(10);
    try {
      const result = await api('/api/work/challenge', { method: 'POST' });
      if (!result || result.ok !== true || !result.challenge_id || !Array.isArray(result.targets)) {
        setWorkChallenge(null);
        const wait = Number(result?.available_in ?? result?.retry_after ?? 0);
        setWorkMessage(wait > 0
          ? `Следующая игра будет доступна через ${wait} сек.`
          : (result?.message || 'Сервер пока не выдал раунд. Нажми «Начать игру» ещё раз через несколько секунд.'));
      } else {
        setWorkChallenge(result);
      }
    } catch (error) {
      setWorkMessage(error.message || 'Не удалось начать игру');
    } finally {
      setWorkBusy(false);
    }
  };

  useEffect(() => {
    if (!workChallenge) return;
    const updateClock = () => {
      const elapsed = Math.max(0, Date.now() - Number(workChallenge.started_at) * 1000);
      setWorkElapsedMs(Math.min(10000, elapsed));
      setWorkTimeLeft(Math.max(0, Math.ceil((10000 - elapsed) / 1000)));
    };
    updateClock();
    const timer = setInterval(updateClock, 50);
    return () => clearInterval(timer);
  }, [workChallenge]);

  const hitWorkTarget = async () => {
    if (!workChallenge || workElapsedMs >= 10000 || workBusy) return;
    const clickId = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    setWorkHitIds(prev => [...prev, clickId]);
    try {
      const result = await api('/api/work/hit', {
        method: 'POST',
        body: JSON.stringify({ challenge_id: workChallenge.challenge_id, target_id: clickId })
      });
      setWorkHitIds(prev => Array.from({ length: Math.max(prev.length, Number(result.score || 0)) }, (_, index) => String(index)));
    } catch (error) {
      setWorkHitIds(prev => prev.filter(id => id !== clickId));
      setWorkMessage(error.message || 'Не удалось засчитать клик');
    }
  };

  const submitWorkAnswer = async () => {
    if (!workChallenge || workBusy) return;
    setWorkBusy(true);
    try {
      const result = await api('/api/work/claim', {
        method: 'POST',
        body: JSON.stringify({ challenge_id: workChallenge.challenge_id })
      });
      if (result.game_state) setGame(result.game_state);
      setWorkMessage(`Попаданий: ${result.hits}/10. Получено ${money(result.reward)}. Следующая игра через ${result.cooldown} сек.`);
      setWorkChallenge(null);
      setWorkHitIds([]);
    } catch (error) {
      setWorkMessage(error.message || 'Не удалось получить награду');
      setWorkChallenge(null);
      setWorkHitIds([]);
    } finally {
      setWorkBusy(false);
    }
  };

  useEffect(() => {
    if (workChallenge && workTimeLeft === 0 && !workBusy) submitWorkAnswer();
  }, [workChallenge, workTimeLeft, workBusy]);

  const buyShopProduct = async productId => {
    if (shopBusy) return;
    setShopBusy(productId);
    try {
      const invoice = await api('/api/shop/invoice', {
        method: 'POST',
        body: JSON.stringify({ product_id: productId })
      });
      const webApp = window.Telegram?.WebApp;
      if (webApp?.openInvoice) {
        webApp.openInvoice(invoice.invoice_url, async status => {
          if (status === 'paid') {
            let confirmed = false;
            for (let attempt = 0; attempt < 8; attempt++) {
              try {
                const payment = await api(`/api/shop/status?order_id=${encodeURIComponent(invoice.order_id)}`);
                if (payment.status === 'paid') {
                  const profile = await api('/api/player/me');
                  if (profile.game_state) setGame(profile.game_state);
                  setNotice('Покупка оплачена. Товар активирован!');
                  confirmed = true;
                  break;
                }
              } catch (error) {}
              await new Promise(resolve => setTimeout(resolve, 1000));
            }
            if (!confirmed) setNotice('Платёж принят Telegram. Активация задерживается — обнови игру чуть позже.');
          } else if (status === 'failed') {
            setNotice('Telegram не смог обработать оплату.');
          } else if (status === 'cancelled') {
            setNotice('Оплата отменена.');
          }
          setShopBusy('');
        });
      } else {
        window.open(invoice.invoice_url, '_blank');
        setNotice('Счёт открыт. После оплаты вернись в игру и обнови её.');
        setShopBusy('');
      }
    } catch (error) {
      setNotice(error.message || 'Не удалось создать счёт');
      setShopBusy('');
    }
  };

  const grantMoney = async () => {
    const username = grantUsername.trim().replace(/^@/, '');
    const amount = Number(grantAmount);
    if (!username || !Number.isSafeInteger(amount) || amount <= 0) {
      setGrantMessage('Проверь username и сумму');
      return;
    }
    setGrantBusy(true);
    setGrantMessage('');
    try {
      const result = await api('/api/admin/grant', {
        method: 'POST',
        body: JSON.stringify({ username, amount })
      });
      setGrantMessage(`Начислено ${money(result.added)} игроку @${result.username}. Новый баланс: ${money(result.balance)}`);
      setGrantUsername('');
    } catch (error) {
      setGrantMessage(error.message || 'Не удалось начислить деньги');
    } finally {
      setGrantBusy(false);
    }
  };

  const withdrawMoney = async () => {
    const username = grantUsername.trim().replace(/^@/, '');
    const amount = Number(grantAmount);
    if (!username || !Number.isSafeInteger(amount) || amount <= 0) {
      setGrantMessage('Проверь username и сумму');
      return;
    }
    setGrantBusy(true);
    setGrantMessage('');
    try {
      const result = await api('/api/admin/withdraw', {
        method: 'POST',
        body: JSON.stringify({ username, amount })
      });
      setGrantMessage(`Снято ${money(result.removed)} у игрока @${result.username}. Новый баланс: ${money(result.balance)}`);
      setGrantUsername('');
    } catch (error) {
      setGrantMessage(error.message || 'Не удалось снять деньги');
    } finally {
      setGrantBusy(false);
    }
  };


  const grantAdminAssets = async kind => {
    const username = grantUsername.trim().replace(/^@/, '');
    const donation_stars = kind === 'stars' ? Number(grantDonationStars) : 0;
    const tool_level = kind === 'tool' ? Number(grantToolLevel) : 0;
    if (!username || (kind === 'stars' && (!Number.isSafeInteger(donation_stars) || donation_stars <= 0))) {
      setGrantMessage('Укажи username и корректное количество Stars');
      return;
    }
    setGrantBusy(true);
    setGrantMessage('');
    try {
      const result = await api('/api/admin/grant-assets', {
        method: 'POST',
        body: JSON.stringify({ username, donation_stars, tool_level })
      });
      setGrantMessage(kind === 'stars'
        ? `Выдано ${donation_stars} ⭐ игроку @${result.username}. Донат-баланс: ${result.donation_balance} ⭐`
        : `Выдан инструмент уровня ${result.tool_level} игроку @${result.username}.`);
    } catch (error) {
      setGrantMessage(error.message || 'Не удалось выдать предмет');
    } finally {
      setGrantBusy(false);
    }
  };

  const grantBattlePass = async () => {
    const username = grantUsername.trim().replace(/^@/, '');
    if (!username) { setGrantMessage('Укажи Telegram username игрока'); return; }
    setGrantBusy(true); setGrantMessage('');
    try {
      const result = await api('/api/admin/grant-battle-pass', {method:'POST',body:JSON.stringify({username})});
      setGrantMessage(`Боевой пропуск PRO выдан игроку @${result.username}.`);
    } catch (error) { setGrantMessage(error.message || 'Не удалось выдать пропуск'); }
    finally { setGrantBusy(false); }
  };

  const revokeBattlePass = async () => {
    const username = grantUsername.trim().replace(/^@/, '');
    if (!username) { setGrantMessage('Укажи Telegram username игрока'); return; }
    if (!window.confirm(`Забрать Боевой пропуск PRO у @${username}?`)) return;
    setGrantBusy(true); setGrantMessage('');
    try {
      const result = await api('/api/admin/revoke-battle-pass', {method:'POST',body:JSON.stringify({username})});
      setGrantMessage(`Боевой пропуск PRO забран у игрока @${result.username}.`);
    } catch (error) { setGrantMessage(error.message || 'Не удалось забрать пропуск'); }
    finally { setGrantBusy(false); }
  };

  const loadBusinesses = useCallback(async () => {
    setBusinessLoading(true); setBusinessError('');
    try {
      const data = await api('/api/businesses');
      setBusinessData(data);
      if (data.confiscated?.length) setNotice('Государство забрало бизнес: ' + data.confiscated.join(', ') + '. Не выполнены 3 задания за день.');
    } catch (error) { setBusinessError(error.message || 'Ошибка загрузки бизнесов'); }
    finally { setBusinessLoading(false); }
  }, [api]);

  const buyBusiness = async item => {
    if (!window.confirm(`Купить «${item.name}» за ${money(item.price)}?`)) return;
    setBusinessBusy(true); setBusinessError('');
    try {
      const data = await api('/api/businesses/buy',{method:'POST',body:JSON.stringify({business_id:item.id})});
      setGame(data.game_state); setBusinessData(data); setSelectedBusiness(null);
      setNotice('Бизнес куплен! Сегодня нужно выполнить все 3 задания.');
    } catch(error) { setBusinessError(error.message || 'Не удалось купить бизнес'); }
    finally { setBusinessBusy(false); }
  };

  const completeBusinessTask = async () => {
    if (!activeBusinessTask || businessTaskAnswer.length !== activeBusinessTask.task.answer_count) return;
    setBusinessBusy(true); setBusinessError('');
    try {
      const data = await api('/api/businesses/task',{method:'POST',body:JSON.stringify({
        business_id:activeBusinessTask.businessId,task_id:activeBusinessTask.task.id,answer:businessTaskAnswer
      })});
      setGame(data.game_state); setBusinessData(data);
      const refreshedOwned = (data.owned || []).find(x => x.id === activeBusinessTask.businessId);
      if (refreshedOwned) setSelectedBusiness(current => current && current.id === activeBusinessTask.businessId ? {...current,owned:refreshedOwned} : current);
      setActiveBusinessTask(null); setBusinessTaskAnswer([]);
      setNotice(data.reward ? `Все задания пройдены! ${money(data.reward)} зачислено на счёт бизнеса.` : 'Мини-задание выполнено!');
    } catch(error) { setBusinessError(error.message || 'Неверное решение'); }
    finally { setBusinessBusy(false); }
  };

  const runBusinessFinance = async (action) => {
    if (!selectedBusiness?.owned) return;
    const amount = Math.floor(Number(businessAccountAmount));
    if (!Number.isSafeInteger(amount) || amount <= 0) { setBusinessError('Укажи корректную сумму больше нуля'); return; }
    setBusinessBusy(true); setBusinessError('');
    try {
      const data = await api('/api/businesses/account/' + action, {method:'POST',body:JSON.stringify({business_id:selectedBusiness.id,amount})});
      setGame(data.game_state); setBusinessData(data);
      const updated = (data.owned || []).find(x => x.id === selectedBusiness.id);
      if (updated) setSelectedBusiness(current => current ? {...current,owned:updated} : current);
      setNotice(action === 'deposit' ? 'Деньги переведены на счёт бизнеса.' : 'Деньги сняты со счёта бизнеса.');
    } catch(error) { setBusinessError(error.message || 'Не удалось выполнить перевод'); }
    finally { setBusinessBusy(false); }
  };

  const upgradeBusiness = async () => {
    if (!selectedBusiness?.owned) return;
    setBusinessBusy(true); setBusinessError('');
    try {
      const data = await api('/api/businesses/upgrade',{method:'POST',body:JSON.stringify({business_id:selectedBusiness.id})});
      setGame(data.game_state); setBusinessData(data);
      const updated = (data.owned || []).find(x => x.id === selectedBusiness.id);
      if (updated) setSelectedBusiness(current => current ? {...current,owned:updated} : current);
      setNotice('Улучшение установлено! Доход предприятия увеличен.');
    } catch(error) { setBusinessError(error.message || 'Не удалось улучшить бизнес'); }
    finally { setBusinessBusy(false); }
  };

  const refreshProfile = useCallback(async () => {
    const profile = await api('/api/player/me');
    if (profile.game_state) setGame(profile.game_state);
    return profile;
  }, [api]);

  // ==================== FAMILY SYSTEM ====================

const loadFamily = useCallback(async () => {
  setFamilyLoading(true);
  setFamilyError('');

  try {
    const data = await api('/api/family');
    setFamily(data.family || null);
  } catch (error) {
    setFamilyError(error.message || 'Не удалось загрузить семью');
  } finally {
    setFamilyLoading(false);
  }
}, [api]);

  const loadFamilyLeaderboard = useCallback(async () => {
    setFamilyLeaderboardLoading(true);
    try {
      const data = await api('/api/family/leaderboard');
      setFamilyLeaderboard(data.families || []);
      setFamilyMyRank(data.my_rank || null);
    } catch (error) {
      console.error('Family leaderboard error:', error);
    } finally {
      setFamilyLeaderboardLoading(false);
    }
  }, [api]);

const runFamilyAction = async (path, payload = {}) => {
  setFamilyBusy(true);
  setFamilyError('');

  try {
    const response = await api(path, {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (response.game_state) {
      setGame(response.game_state);
    }

    if (response.family) {
      setFamily(response.family);
    } else {
      await loadFamily();
    }

    if (!response.game_state) {
      await refreshProfile();
    }

    return response;
  } catch (error) {
    setFamilyError(error.message || 'Произошла ошибка');
    return null;
  } finally {
    setFamilyBusy(false);
  }
};

const createFamily = async () => {
  const name = familyName.trim();

  if (!name) {
    setFamilyError('Введи название семьи');
    return;
  }

  const result = await runFamilyAction('/api/family/create', { name });

  if (result) setFamilyName('');
};

const joinFamily = async () => {
  const invite_code = familyInvite.trim().toUpperCase();

  if (!invite_code) {
    setFamilyError('Введи код приглашения');
    return;
  }

  const result = await runFamilyAction('/api/family/join', { invite_code });

  if (result) setFamilyInvite('');
};

const leaveFamily = async () => {
  if (!window.confirm('Точно покинуть семью?')) return;
  await runFamilyAction('/api/family/leave');
};

const depositToFamily = async () => {
  const amount = Number(familyDeposit);

  if (!Number.isFinite(amount) || amount <= 0) {
    setFamilyError('Введи корректную сумму');
    return;
  }

  const result = await runFamilyAction('/api/family/deposit', { amount });

  if (result) setFamilyDeposit('');
};

const refreshFamilyInvite = async () => {
  setFamilyBusy(true);
  setFamilyError('');

  try {
    const response = await api('/api/family/invite/refresh', {
      method: 'POST',
      body: JSON.stringify({}),
    });

    if (response.invite_code) {
      setFamily(current =>
        current ? { ...current, invite_code: response.invite_code } : current
      );
    }
  } catch (error) {
    setFamilyError(error.message || 'Не удалось обновить приглашение');
  } finally {
    setFamilyBusy(false);
  }
};

const upgradeFamily = async () => {
  if (!window.confirm('Купить улучшение семьи за средства казны?')) return;
  await runFamilyAction('/api/family/upgrade');
};

const kickFamilyMember = async telegram_id => {
  if (!window.confirm('Исключить участника из семьи?')) return;
  await runFamilyAction('/api/family/kick', { telegram_id });
};

const changeFamilyRole = async (telegram_id, role) => {
  await runFamilyAction('/api/family/role', { telegram_id, role });
};

const transferFamilyLeadership = async telegram_id => {
  if (!window.confirm('Передать этому участнику руководство семьёй?')) return;
  await runFamilyAction('/api/family/transfer', { telegram_id });
};

const disbandFamily = async () => {
  if (!window.confirm(
    'Распустить семью? Казна не возвращается. Это действие нельзя отменить.'
  )) return;

  await runFamilyAction('/api/family/disband');
};

useEffect(() => { if (tab === 'business' && !authLoading && !authError) loadBusinesses(); }, [tab, authLoading, authError, loadBusinesses]);

// Загружаем семью при открытии вкладки
useEffect(() => {
  if (tab === 'family' && !authLoading && !authError) {
    loadFamily();
    loadFamilyLeaderboard();
  }
}, [tab, authLoading, authError, loadFamily, loadFamilyLeaderboard]);
// ================== END FAMILY SYSTEM ==================

  const loadMarket = useCallback(async (type = marketCategory) => {
    setMarketLoading(true);
    setMarketError('');
    try {
      const data = await api(`/api/market/listings?item_type=${encodeURIComponent(type)}`);
      setMarketListings(Array.isArray(data) ? data : []);
    } catch (error) {
      setMarketError(error.message);
    } finally {
      setMarketLoading(false);
    }
  }, [api, marketCategory]);

  const loadLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    setLeaderboardError('');

    try {
      const data = await api('/api/leaderboard?limit=100');
      setLeaderboard(data);
    } catch (error) {
      setLeaderboardError(error.message);
    } finally {
      setLeaderboardLoading(false);
    }
  }, [api]);

  useEffect(() => {
    let active = true;

    async function start() {
      try {
        const telegram = window.Telegram?.WebApp;
        if (!telegram?.initData) {
          throw new Error('Игра доступна через Telegram. Запусти её кнопкой в боте.');
        }

        telegram.ready();
        telegram.expand();

        const auth = await api('/api/auth/telegram', {
          method: 'POST',
          body: JSON.stringify({})
        });

        if (!active) return;
        setTelegramId(auth.telegram_id);

        const oldSave = getSavedGame();
        if (String(auth.telegram_id) === ADMIN_ID && !auth.migration_done && oldSave) {
          await api('/api/player/migrate', {
            method: 'POST',
            body: JSON.stringify({ game_state: oldSave })
          });
        }

        const profile = await api('/api/player/me');
        if (!active) return;
        if (profile.game_state) setGame(profile.game_state);
        setAuthError('');
      } catch (error) {
        if (active) setAuthError(error.message);
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    start();
    return () => { active = false; };
  }, [api]);


  useEffect(() => {
    if (!authLoading && !authError) {
      try {
        localStorage.setItem('number_hunter_save_v3', JSON.stringify(game));
      } catch (error) {
        console.error('Ошибка локального сохранения:', error);
      }
    }
  }, [game, authLoading, authError]);

  useEffect(() => {
    let active = true;
    fetch('/api/catalog/cars')
      .then(response => {
        if (!response.ok) throw new Error('Не удалось загрузить каталог');
        return response.json();
      })
      .then(data => {
        if (!active) return;
        if (!Array.isArray(data)) throw new Error('Неверный формат каталога');
        setCatalog(data);
        setCatalogError('');
      })
      .catch(error => { if (active) setCatalogError(error.message); })
      .finally(() => { if (active) setCatalogLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (tab === 'market' && !authLoading && !authError) loadMarket(marketCategory);
  }, [tab, marketCategory, authLoading, authError, loadMarket]);

  useEffect(() => {
    if (tab === 'leaderboard' && !authLoading && !authError) {
      loadLeaderboard();
    }
  }, [tab, authLoading, authError, loadLeaderboard]);

  const categories = ['Все', ...new Set(catalog.map(car => car.category).filter(Boolean))];
  const filteredCatalog = catalog.filter(car => {
    const matchesCategory = category === 'Все' || car.category === category;
    const matchesSearch = (car.name || '').toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const getCountryName = countryCode =>
    COUNTRIES.find(country => country.code === countryCode)?.name || 'Россия';

  const notifyError = error => alert(error?.message || 'Произошла ошибка');

  const spin = async () => {
    const spinCost = SPIN_RARITY_COSTS[selectedRarityLevel];
    if (spinning || spinResult) return;
    if (balance < spinCost) {
      alert(`Недостаточно денег для прокрутки!\\n\\nСтоимость: ${money(spinCost)}\\nВаш баланс: ${money(balance)}`);
      return;
    }

    setSpinning(true);
    setShowWin(false);
    setSpinResult(null);

    try {
      const response = await api('/api/game/spin', {
        method: 'POST',
        body: JSON.stringify({ country: selectedCountry, rarity_level: selectedRarityLevel })
      });
      if (response.game_state) setGame(response.game_state);

      const result = response.plate;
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
    } catch (error) {
      setSpinning(false);
      notifyError(error);
    }
  };

  const keepWonPlate = () => {
    setSpinResult(null);
    setShowWin(false);
    setSpinPreview('');
  };

  const sellWonPlate = async () => {
    if (!spinResult || spinning) return;
    try {
      const response = await api('/api/game/sell-item', {
        method: 'POST',
        body: JSON.stringify({ item_type: 'plate', item_id: String(spinResult.id) })
      });
      if (response.game_state) setGame(response.game_state);
      setSpinResult(null);
      setShowWin(false);
      setSpinPreview('');
      setNotice(`Номер продан за ${money(response.payout)}.`);
    } catch (error) {
      notifyError(error);
    }
  };

  const sellPlate = async plate => {
    const installedCar = getCarForPlate(plate.id);
    if (installedCar) {
      alert('Сначала сними этот номер с автомобиля ' + getCarName(installedCar) + '.');
      return;
    }

    const payout = Number(plate.price) || 0;
    if (!window.confirm(`Продать номер ${plate.code} государству?\n\nВы получите: ${money(payout)}`)) return;

    try {
      const response = await api('/api/game/sell-item', {
        method: 'POST',
        body: JSON.stringify({ item_type: 'plate', item_id: String(plate.id) })
      });
      if (response.game_state) setGame(response.game_state);
      setSelectedPlateIds(prev => prev.filter(id => String(id) !== String(plate.id)));
      setPlateModal(false);
      setSelectedPlateId(null);
      setNotice(`Номер продан за ${money(response.payout)}.`);
    } catch (error) {
      notifyError(error);
    }
  };

  const sellCar = async car => {
    const carName = getCarName(car);
    const payout = Math.floor((car.price || 1000000) * 0.5);
    if (!window.confirm(
      `Продать ${carName} государству?\n\nВы получите: ${money(payout)}\n\nУстановленный номер останется в вашем инвентаре.`
    )) return;

    try {
      const response = await api('/api/game/sell-item', {
        method: 'POST',
        body: JSON.stringify({ item_type: 'car', item_id: String(car.id) })
      });
      if (response.game_state) setGame(response.game_state);
      setCarModal(false);
      setSelectedCarId(null);
      setNotice(`${carName} продан за ${money(response.payout)}.`);
    } catch (error) {
      notifyError(error);
    }
  };

  const togglePlateSelection = plateId => {
    if (getCarForPlate(plateId)) {
      alert('Сначала сними номер с автомобиля.');
      return;
    }
    setSelectedPlateIds(prev =>
      prev.includes(plateId) ? prev.filter(id => id !== plateId) : [...prev, plateId]
    );
  };

  const sellMultiplePlates = async (sellAll = false) => {
    const sellable = plates.filter(plate => !getCarForPlate(plate.id));
    const idsToSell = sellAll
      ? sellable.map(plate => plate.id)
      : selectedPlateIds.filter(id =>
          sellable.some(plate => String(plate.id) === String(id))
        );

    if (!idsToSell.length) {
      alert('Нет номеров для продажи.');
      return;
    }

    const payout = sellable
      .filter(plate => idsToSell.some(id => String(id) === String(plate.id)))
      .reduce((total, plate) => total + (Number(plate.price) || 0), 0);

    if (!window.confirm(
      `Продать ${idsToSell.length} номеров государству?\n\nВы получите: ${money(payout)}`
    )) return;

    try {
      let latestState = null;
      for (const id of idsToSell) {
        const response = await api('/api/game/sell-item', {
          method: 'POST',
          body: JSON.stringify({ item_type: 'plate', item_id: String(id) })
        });
        latestState = response.game_state;
      }
      if (latestState) setGame(latestState);
      setSelectedPlateIds([]);
      setPlateModal(false);
      setSelectedPlateId(null);
      setNotice(`Номера проданы. Начислено: ${money(payout)}.`);
    } catch (error) {
      await refreshProfile();
      notifyError(error);
    }
  };

  const buyCar = async catalogCar => {
    const alreadyOwned = cars.some(car => String(car.catalogId) === String(catalogCar.id));
    if (alreadyOwned) {
      alert('Этот автомобиль уже есть в твоём гараже.');
      return;
    }
    if (!window.confirm(`Купить ${catalogCar.name}?\n\nЦена: ${money(catalogCar.price)}`)) return;

    try {
      const response = await api('/api/game/buy-car', {
        method: 'POST',
        body: JSON.stringify({ catalog_id: String(catalogCar.id) })
      });
      if (response.game_state) setGame(response.game_state);
      setNotice(`${catalogCar.name} куплен и добавлен в гараж!`);
    } catch (error) {
      notifyError(error);
    }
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

  const installPlate = async carId => {
    if (pendingPlateId === null) return;
    try {
      const response = await api('/api/game/install-plate', {
        method: 'POST',
        body: JSON.stringify({ car_id: String(carId), plate_id: String(pendingPlateId) })
      });
      if (response.game_state) setGame(response.game_state);
      setPendingPlateId(null);
      setCarModal(false);
      setPlateModal(false);
    } catch (error) {
      notifyError(error);
    }
  };

  const removePlate = async carId => {
    try {
      const response = await api('/api/game/remove-plate', {
        method: 'POST',
        body: JSON.stringify({ car_id: String(carId) })
      });
      if (response.game_state) setGame(response.game_state);
      setCarModal(false);
    } catch (error) {
      notifyError(error);
    }
  };

  const closeModals = () => {
    setPlateModal(false);
    setCarModal(false);
  };

  const createListing = async () => {
    if (!marketItemId) {
      alert('Сначала выбери автомобиль или номер.');
      return;
    }

    const price = Number(marketPrice);
    const hours = Number(marketHours);
    if (!Number.isInteger(price) || price <= 0) {
      alert('Укажи корректную цену продажи.');
      return;
    }
    if (!Number.isInteger(hours) || hours < 1 || hours > 720) {
      alert('Срок размещения должен быть от 1 до 720 часов.');
      return;
    }

    const fee = hours * LISTING_FEE;
    if (balance < fee) {
      alert(`Недостаточно денег для размещения.\n\nСтоимость: ${money(fee)}\nБаланс: ${money(balance)}`);
      return;
    }

    const item = marketCategory === 'car'
      ? cars.find(car => String(car.id) === String(marketItemId))
      : plates.find(plate => String(plate.id) === String(marketItemId));

    if (!item) {
      alert('Предмет не найден в инвентаре.');
      return;
    }

    if (!window.confirm(
      `Выставить ${marketCategory === 'car' ? getCarName(item) : item.code}?\n\nЦена продажи: ${money(price)}\nСрок: ${hours} ч.\nКомиссия: ${money(fee)}`
    )) return;

    setMarketBusy(true);
    try {
      const response = await api('/api/market/listings', {
        method: 'POST',
        body: JSON.stringify({
          item_type: marketCategory,
          item_id: String(marketItemId),
          price,
          hours
        })
      });
      if (response.game_state) setGame(response.game_state);
      setMarketItemId('');
      setMarketPrice('');
      setNotice(`Объявление опубликовано. Комиссия: ${money(response.fee_paid)}.`);
      await loadMarket(marketCategory);
    } catch (error) {
      notifyError(error);
    } finally {
      setMarketBusy(false);
    }
  };

  const cancelListing = async listing => {
    if (!window.confirm(
      'Снять объявление с продажи?\n\nПредмет вернётся в инвентарь. За неиспользованные полные часы комиссия будет возвращена.'
    )) return;

    setMarketBusy(true);
    try {
      const response = await api(`/api/market/listings/${listing.id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({})
      });
      if (response.game_state) setGame(response.game_state);
      setNotice(`Объявление снято. Возврат комиссии: ${money(response.refund)}.`);
      await loadMarket(marketCategory);
    } catch (error) {
      notifyError(error);
    } finally {
      setMarketBusy(false);
    }
  };

  const buyListing = async listing => {
    const itemName = listing.item_type === 'car'
      ? getCarName(listing.item)
      : listing.item.code;

    if (!window.confirm(`Купить ${itemName}?\n\nЦена: ${money(listing.price)}`)) return;

    setMarketBusy(true);
    try {
      const response = await api(`/api/market/listings/${listing.id}/buy`, {
        method: 'POST',
        body: JSON.stringify({})
      });
      if (response.game_state) setGame(response.game_state);
      setNotice(`Покупка завершена: ${itemName}.`);
      await loadMarket(marketCategory);
    } catch (error) {
      notifyError(error);
    } finally {
      setMarketBusy(false);
    }
  };

  const marketInventory = marketCategory === 'car'
    ? cars
    : plates.filter(plate => !getCarForPlate(plate.id));

  const myListings = marketListings.filter(
    listing => String(listing.seller_id) === String(telegramId)
  );

  const otherListings = marketListings.filter(
    listing => String(listing.seller_id) !== String(telegramId)
  );

  const formatRemaining = timestamp => {
    const seconds = Math.max(0, timestamp - Math.floor(Date.now() / 1000));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours} ч. ${minutes} мин.`;
  };

  if (authLoading) {
    return (
      <div className="app">
        <header>
          <div className="brand">
            <div className="brandmark">NH</div>
            <div><b>NUMBER HUNTER</b><small>ПРЕМИАЛЬНАЯ АВТОИГРА</small></div>
          </div>
        </header>
        <div className="empty">
          <RefreshCw size={30} />
          <b>Подключаем игру...</b>
          <p>Проверяем Telegram и загружаем твой профиль.</p>
        </div>
      </div>
    );
  }

  if (authError) {
    return (
      <div className="app">
        <header>
          <div className="brand">
            <div className="brandmark">NH</div>
            <div><b>NUMBER HUNTER</b><small>ПРЕМИАЛЬНАЯ АВТОИГРА</small></div>
          </div>
        </header>
        <div className="empty">
          <Shield size={36} />
          <b>Не удалось подключиться</b>
          <p>{authError}</p>
          <button className="primary" onClick={() => window.location.reload()}>
            <RefreshCw size={17} /> ПОВТОРИТЬ
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header>
        <div className="brand">
          <div className="brandmark">NH</div>
          <div><b>NUMBER HUNTER</b><small>ПРЕМИАЛЬНАЯ АВТОИГРА</small></div>
        </div>
        <div className="wallet"><Wallet size={16} />{money(balance)}</div>
      </header>

      {notice && (
        <div className="starter-note">
          <CheckCircle size={17} />
          <span>{notice}</span>
          <button className="modal-close" onClick={() => setNotice('')} aria-label="Закрыть">
            <X size={16} />
          </button>
        </div>
      )}

      {tab === 'admin' && String(telegramId) === ADMIN_ID && (
        <main className="admin-page">
          <section className="admin-hero">
            <div className="admin-hero-icon"><Shield size={28} /></div>
            <div className="admin-eyebrow">CONTROL CENTER · ROOT ACCESS</div>
            <h1>АДМИН <span>ПАНЕЛЬ</span></h1>
            <p>Управление экономикой NUMBER HUNTER</p>
            <div className="admin-access"><span /> ДОСТУП АДМИНИСТРАТОРА</div>
          </section>

          <section className="admin-balance-card">
            <div className="admin-card-top">
              <div>
                <small>ЭКОНОМИКА ИГРОКОВ</small>
                <h2>Управление балансом</h2>
              </div>
              <div className="admin-card-symbol"><Coins size={22} /></div>
            </div>
            <p className="admin-description">Выбери игрока и укажи сумму. Начисление добавляет деньги, снятие вычитает их с баланса игрока.</p>

            <label className="admin-field-label">TELEGRAM USERNAME</label>
            <input
              className="admin-input"
              value={grantUsername}
              onChange={event => setGrantUsername(event.target.value)}
              placeholder="@bavvarets"
              autoComplete="off"
            />

            <label className="admin-field-label">СУММА В РУБЛЯХ</label>
            <input
              className="admin-input"
              value={grantAmount}
              onChange={event => setGrantAmount(event.target.value)}
              placeholder="1000000000"
              inputMode="numeric"
            />

            <div className="admin-actions">
              <button type="button" className="admin-add-button" onClick={grantMoney} disabled={grantBusy}>
                <PlusCircle size={17} /> {grantBusy ? 'ОБРАБОТКА…' : 'НАЧИСЛИТЬ'}
              </button>
              <button type="button" className="admin-remove-button" onClick={withdrawMoney} disabled={grantBusy}>
                <Wallet size={17} /> {grantBusy ? 'ОБРАБОТКА…' : 'СНЯТЬ ДЕНЬГИ'}
              </button>
            </div>
            {grantMessage && <div className="admin-result"><CheckCircle size={17} /><span>{grantMessage}</span></div>}

            <div className="admin-assets-panel" style={{marginTop: 24}}>
              <div className="admin-assets-heading"><Sparkles size={18} /><b>БОНУСЫ И ПРЕДМЕТЫ</b></div>
              <label className="admin-field-label">ВЫДАТЬ ДОНАТ-БАЛАНС (STARS)</label>
              <input className="admin-input" value={grantDonationStars} onChange={event => setGrantDonationStars(event.target.value)} inputMode="numeric" placeholder="100" />
              <button type="button" className="admin-add-button admin-asset-button" onClick={() => grantAdminAssets('stars')} disabled={grantBusy}>
                <PlusCircle size={17} /> {grantBusy ? 'ОБРАБОТКА…' : 'ВЫДАТЬ STARS'}
              </button>
              <label className="admin-field-label">ВЫДАТЬ ИНСТРУМЕНТ РАБОТЫ</label>
              <select className="admin-input" value={grantToolLevel} onChange={event => setGrantToolLevel(event.target.value)}>
                <option value="1">Инструмент I — 2 000 ₽ за задание</option>
                <option value="2">Инструмент II — 3 000 ₽ за задание</option>
                <option value="3">Инструмент III — 4 000 ₽ за задание</option>
                <option value="4">Инструмент IV — 5 000 ₽ за задание</option>
              </select>
              <button type="button" className="admin-add-button admin-asset-button" onClick={() => grantAdminAssets('tool')} disabled={grantBusy}>
                <PlusCircle size={17} /> {grantBusy ? 'ОБРАБОТКА…' : 'ВЫДАТЬ ИНСТРУМЕНТ'}
              </button>
              <label className="admin-field-label">ВЫДАТЬ БОЕВОЙ ПРОПУСК PRO ВЫБРАННОМУ ИГРОКУ</label>
              <button type="button" className="admin-add-button admin-asset-button" onClick={grantBattlePass} disabled={grantBusy}>
                <Crown size={17} /> {grantBusy ? 'ОБРАБОТКА…' : 'ВЫДАТЬ ПРОПУСК PRO'}
              </button>
              <button type="button" className="admin-remove-button admin-asset-button" onClick={revokeBattlePass} disabled={grantBusy}>
                <Shield size={17} /> {grantBusy ? 'ОБРАБОТКА…' : 'ЗАБРАТЬ ПРОПУСК PRO'}
              </button>
            </div>
          </section>


          <div className="admin-warning">
            <Shield size={16} />
            <span>Все операции доступны только администратору и проверяются сервером.</span>
          </div>
        </main>
      )}

     {tab === 'work' && (
        <main className="work-screen">
          <section className="work-hero">
            <div className="work-hero-icon">👆</div>
            <small>ПОДРАБОТКА · NUMBER HUNTER</small>
            <h1>КЛИКЕР</h1>
            <p>Кликай по кнопке 10 секунд. Каждый засчитанный клик приносит 1 000 ₽.</p>
            <div className="work-reward"><b>+1 000 ₽</b><span>за каждый клик</span></div>
          </section>
          <section className="work-game-card">
            <div className="work-game-heading"><b>👆 КЛИКАЙ КАК МОЖНО БЫСТРЕЕ</b><span>{workChallenge ? `${workTimeLeft} сек.` : '10 секунд'}</span></div>
            {workChallenge ? (
              <>
                <div className="reaction-score">
                  <span>ТВОИ КЛИКИ</span><b>{workHitIds.length}</b>
                </div>
                <div className="reaction-arena">
                  <button className="reaction-target clicker-target" aria-label="Клик — заработать 1 000 рублей"
                    onClick={hitWorkTarget} disabled={workTimeLeft <= 0}>КЛИК!<small>+1 000 ₽</small></button>
                  <div className="reaction-arena-hint">Каждый клик = 1 000 ₽</div>
                </div>
                <p className="work-instruction">Нажимай на большую кнопку как можно чаще. Раунд завершится автоматически через 10 секунд.</p>
              </>
            ) : (
              <>
                <div className="work-empty-symbol">👆</div>
                <p className="work-instruction">У тебя есть 10 секунд. Каждый засчитанный клик принесёт 1 000 ₽.</p>
                <button className="work-primary" disabled={workBusy} onClick={startWorkChallenge}>
                  {workBusy?'ЗАГРУЗКА…':'НАЧАТЬ ИГРУ'}
                </button>
              </>
            )}
            {workMessage && <div className="work-message">{workMessage}</div>}
          </section>
          <section className="work-stats">
            <div><small>ЗАРАБОТАНО НА РАБОТЕ</small><b>{money(game.work_earned || 0)}</b></div>
            <div><small>ВЫПОЛНЕНО РАУНДОВ</small><b>{Number(game.work_actions || 0).toLocaleString('ru-RU')}</b></div>
          </section>
          <p className="work-security">Каждый клик проверяется сервером. Раунд длится 10 секунд; за каждый клик начисляется 1 000 ₽.</p>
        </main>
      )}

      {tab === 'battlepass' && (
        <main className="battle-pass-screen">
          <section className="battle-pass-hero">
            <div className="battle-pass-kicker">SEASON 01 · NUMBER HUNTER</div><div className="battle-pass-emblem">🏆</div>
            <h1>ОХОТА ЗА ЛЕГЕНДОЙ</h1><p>Выполняй ежедневные задания, собирай XP и забирай награды каждого уровня.</p>
            <div className="battle-pass-level-line"><b>УРОВЕНЬ {battlePass?.level || 0} / 100</b><strong>{Number(battlePass?.xp || 0).toLocaleString('ru-RU')} XP</strong></div>
            <div className="battle-pass-track"><i style={{width:Math.min(100,Number(battlePass?.xp_into_level || 0)/Number(battlePass?.xp_for_next || 1)*100)+'%'}}/></div>
            <small>{Number(battlePass?.xp_to_next || 0).toLocaleString('ru-RU')} XP до следующего уровня</small>
            <div className={battlePass?.premium?'battle-pass-pro-owned':'battle-pass-pro-lock'}>{battlePass?.premium?'⭐ PRO АКТИВИРОВАН — премиальные награды открыты':'🔒 PRO закрыт — открой премиальную дорожку за 800 ⭐ в магазине'}</div>
          </section>
          <section className="battle-pass-panel">
            <div className="battle-pass-section-title"><h2>ЕЖЕДНЕВНЫЕ ЗАДАНИЯ</h2><span>ОБНОВЛЯЮТСЯ КАЖДЫЙ ДЕНЬ</span></div>
            {(battlePass?.tasks || []).map(task => <div className={`battle-pass-task ${task.premium?'battle-pass-task-pro':''}`} key={task.id}>
              <div className="battle-pass-task-icon">{task.premium?'💎':task.id==='login'?'📅':task.id.includes('spins')?'🎰':task.id.includes('work')?'💼':'👆'}</div>
              <div className="battle-pass-task-info"><b>{task.title} {task.premium&&<span className="battle-pass-task-pro-label">PRO</span>}</b><small>{task.description}</small><div className="battle-pass-task-meter"><i style={{width:Math.min(100,task.progress/task.goal*100)+'%'}}/></div><em>{task.progress} / {task.goal}</em></div>
              <div className="battle-pass-task-action"><strong>+{task.xp} XP</strong><button disabled={(task.premium&&!battlePass?.premium)||task.claimed||task.progress<task.goal||!!battlePassBusy} onClick={()=>claimBattlePassTask(task.id)}>{task.claimed?'ГОТОВО':task.premium&&!battlePass?.premium?'🔒 PRO':task.progress>=task.goal?'ЗАБРАТЬ':'В ПРОЦЕССЕ'}</button></div>
            </div>)}
            {battlePassError && <p className="battle-pass-error">{battlePassError}</p>}
          </section>
          <section className="battle-pass-panel">
            <div className="battle-pass-section-title"><h2>НАГРАДЫ СЕЗОНА</h2><span>100 УРОВНЕЙ</span></div>
            <div className="battle-pass-reward-head"><span>УРОВЕНЬ</span><span>БЕСПЛАТНО</span><span>PRO</span></div>
            {(battlePass?.rewards || []).map(item=><div className="battle-pass-reward-row" key={item.level}>
              <div className="battle-pass-level-number" title={Number(item.xp_required).toLocaleString('ru-RU')+' XP'}>{item.level}</div>
              <div className="battle-pass-reward-cell">{item.free.type==='car'&&<CarVisual car={{brand:item.free.brand,model:item.free.model}} compact />}<b>{item.free.type==='car'?item.free.icon+' '+item.free.brand+' '+item.free.model:'💵 '+money(item.free.money)}</b><small>{item.free.type==='car'?'Автомобиль · '+money(item.free.car_price):'Награда уровня'}</small><button disabled={item.free_claimed||(battlePass?.level||0)<item.level||!!battlePassBusy} onClick={()=>claimBattlePassLevel(item.level,'free')}>{item.free_claimed?'✓':'ЗАБРАТЬ'}</button></div>
              <div className="battle-pass-reward-cell premium">{item.premium.type==='car'&&<CarVisual car={{brand:item.premium.brand,model:item.premium.model}} compact />}<b>{item.premium.type==='car'?item.premium.icon+' '+item.premium.brand+' '+item.premium.model:'💎 '+money(item.premium.money)}</b><small>{item.premium.type==='car'?'Эксклюзивное авто · '+money(item.premium.car_price):'PRO-награда'}</small><button disabled={!battlePass?.premium||item.premium_claimed||(battlePass?.level||0)<item.level||!!battlePassBusy} onClick={()=>claimBattlePassLevel(item.level,'premium')}>{item.premium_claimed?'✓':battlePass?.premium?'ЗАБРАТЬ':'🔒'}</button></div>
            </div>)}
          </section>
          <p className="battle-pass-footnote">XP за задания можно получить один раз в день. Награды уровней забираются отдельно. Премиальная дорожка даёт значительно больше игровой валюты.</p>
        </main>
      )}

      {tab === 'shop' && (
        <main className="shop-screen">
          <section className="shop-hero">
            <div className="shop-hero-icon">✨</div>
            <small>NUMBER HUNTER PREMIUM</small>
            <h1>МАГАЗИН</h1>
            <p>Улучши работу и получи преимущество в охоте за редкими номерами.</p>
            <div className="shop-currency">Оплата только Telegram Stars ⭐</div>
          </section>
          <section className="shop-products battle-pass-shop-card">
            <h2>🏆 Боевой пропуск PRO</h2>
            <div className="shop-product"><div className="shop-product-icon">💎</div><div className="shop-product-info"><b>Охота за легендой — PRO</b><small>Открывает все 100 премиальных наград, включая 20 эксклюзивных суперкаров.</small><strong>800 ⭐</strong></div><button disabled={!!shopBusy||!!game.battle_pass?.premium} onClick={()=>buyShopProduct('battle_pass_pro')}>{game.battle_pass?.premium?'АКТИВЕН':shopBusy==='battle_pass_pro'?'…':'КУПИТЬ'}</button></div>
          </section>
          <section className="shop-products">
            <h2>Инструменты работы</h2>
            {[
              {id:'tool_1',icon:'🔧',name:'Инструмент I — новичок',desc:'2 000 ₽ за задание · интервал 26 сек.',price:100},
              {id:'tool_2',icon:'🛠️',name:'Инструмент II — мастер',desc:'3 000 ₽ за задание · интервал 22 сек.',price:150},
              {id:'tool_3',icon:'⚙️',name:'Инструмент III — профи',desc:'4 000 ₽ за задание · интервал 18 сек.',price:250},
              {id:'tool_4',icon:'🏆',name:'Инструмент IV — эксперт',desc:'5 000 ₽ за задание · интервал 14 сек.',price:350}
            ].map(item=>(
              <div className="shop-product" key={item.id}>
                <div className="shop-product-icon">{item.icon}</div>
                <div className="shop-product-info"><b>{item.name}</b><small>{item.desc}</small><strong>{item.price} ⭐</strong></div>
                <button disabled={!!shopBusy || Number(game.shop?.tool_level||0)!==Number(item.id.slice(-1))-1} onClick={()=>buyShopProduct(item.id)}>
                  {shopBusy===item.id?'…':Number(game.shop?.tool_level||0)>=Number(item.id.slice(-1))?'КУПЛЕНО':Number(game.shop?.tool_level||0)<Number(item.id.slice(-1))-1?'СНАЧАЛА I/II':'КУПИТЬ'}
                </button>
              </div>
            ))}
            <h2>Зелья и усиления</h2>
            {[
              {id:'luck_2',icon:'🍀',name:'Зелье удачи ×2',desc:'Удваивает шансы редких номеров на 1 час',price:150},
              {id:'luck_3',icon:'🌟',name:'Зелье удачи ×3',desc:'Утраивает шансы редких номеров на 1 час',price:250},
              {id:'mining_2',icon:'⛏️',name:'Зелье добычи ×2',desc:'Удваивает награду за работу на 1 час',price:350}
            ].map(item=>(
              <div className="shop-product" key={item.id}>
                <div className="shop-product-icon">{item.icon}</div>
                <div className="shop-product-info"><b>{item.name}</b><small>{item.desc}</small><strong>{item.price} ⭐</strong></div>
                <button disabled={!!shopBusy} onClick={()=>buyShopProduct(item.id)}>{shopBusy===item.id?'ОЖИДАНИЕ…':'КУПИТЬ'}</button>
              </div>
            ))}
          </section>
          <section className="shop-active">
            <h2>Активные улучшения</h2>
            <p>Инструмент: уровень {Number(game.shop?.tool_level||0)}</p>
            <p>Удача: {Number(game.shop?.luck_until||0)>Date.now()/1000?'×'+Number(game.shop?.luck_multiplier||1)+' активна':'не активна'}</p>
            <p>Добыча: {Number(game.shop?.mining_until||0)>Date.now()/1000?'×2 активна':'не активна'}</p>
          </section>
          <p className="shop-security">Оплата проходит через официальный счёт Telegram Stars. Предмет активируется только после подтверждения платежа сервером.</p>
        </main>
      )}

     {tab === 'profile' && (
        <section className="profile-screen">
          <div className="profile-hero">
            <div className="profile-avatar"><Users size={30}/></div>
            <div className="eyebrow">PLAYER PROFILE</div>
            <h1>ТВОЙ ПРОФИЛЬ</h1>
            <div className="profile-level-line"><span>УРОВЕНЬ {profileLevel}</span><b>{totalXp.toLocaleString('ru-RU')} XP</b></div>
            <div className="profile-xp-track"><i style={{width:(profileLevel===1000?100:Math.min(100,xpIntoLevel/xpForNextLevel*100))+'%'}}/></div>
            <small>{profileLevel===1000?'МАКСИМАЛЬНЫЙ УРОВЕНЬ':(xpIntoLevel.toLocaleString('ru-RU')+' / '+xpForNextLevel.toLocaleString('ru-RU')+' XP до следующего уровня')}</small>
          </div>
          <div className="profile-donation-card">
            <div className="profile-donation-icon">⭐</div>
            <div><small>ДОНАТ-БАЛАНС</small><strong>{Number(game.donation_balance || 0).toLocaleString('ru-RU')} ⭐</strong><em>Всего потрачено в магазине: {Number(game.shop?.total_stars_spent || 0).toLocaleString('ru-RU')} ⭐</em></div>
          </div>
          <div className="profile-stat-grid">
            <div className="profile-stat"><span>🎰</span><small>ПРОКРУЧЕНО НОМЕРОВ</small><strong>{spins.toLocaleString('ru-RU')}</strong></div>
            <div className="profile-stat"><span>🏆</span><small>ЛУЧШИЙ НОМЕР</small><strong className="profile-best">{bestPlate?.code || '—'}</strong><em>{bestPlate?money(bestPlate.price || 0):'Пока нет'}</em></div>
            <div className="profile-stat"><span>🎟️</span><small>КОЛЛЕКЦИЯ НОМЕРОВ</small><strong>{plates.length.toLocaleString('ru-RU')}</strong></div>
            <div className="profile-stat"><span>🚘</span><small>АВТОМОБИЛИ</small><strong>{cars.length.toLocaleString('ru-RU')}</strong></div>
            <div className="profile-stat profile-stat-wide"><span>💸</span><small>ПОТРАЧЕНО НА ПРОКРУТКИ</small><strong>{money(game.spin_money_spent || spins * SPIN_COST)}</strong></div>
          </div>
          <div className="profile-xp-note">За каждую прокрутку номера начисляется <b>100 XP</b>. Всего доступно 1000 уровней.</div>
        </section>
      )}
     {tab === 'home' && (
        <>
          <section className="hero">
            <div className="eyebrow">SEASON 01 · THE HUNT</div>
            <h1>ТВОЯ ОХОТА<br />НАЧИНАЕТСЯ <em>ЗДЕСЬ</em></h1>
            <p>Собирай редкие номера. Создавай коллекцию. Строй автомобильную империю.</p>
          </section>

          <section className="spin-card">
            <div className="section-head">
              <div><small className="eyebrow">ГЛАВНАЯ МЕХАНИКА</small><h2>Охота за номером</h2></div>
              <span className="tag">{money(SPIN_RARITY_COSTS[selectedRarityLevel])} / ПРОКРУТКА</span>
            </div>
            <p>Испытай удачу — найди номер, который станет украшением твоего гаража.</p>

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
                  <span className="country-picker-flag">{activeCountry.flag}</span>
                  <span className="country-picker-info">
                    <b>{activeCountry.name}</b><small>{activeCountry.format}</small>
                  </span>
                  <ChevronRight className={countryOpen ? 'country-picker-arrow open' : 'country-picker-arrow'} size={20} />
                </button>

                {countryOpen && (
                  <div className="country-picker-list">
                    {COUNTRIES.map(country => (
                      <button
                        type="button"
                        key={country.code}
                        className={selectedCountry === country.code ? 'country-picker-option selected' : 'country-picker-option'}
                        onClick={() => {
                          setSelectedCountry(country.code);
                          setCountryOpen(false);
                        }}
                      >
                        <span className="country-picker-flag">{country.flag}</span>
                        <span className="country-picker-info">
                          <b>{country.name}</b><small>{country.format}</small>
                        </span>
                        {selectedCountry === country.code && <CheckCircle size={18} className="country-picker-check" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="rarity-selector">
              <label>РЕДКОСТЬ НОМЕРА</label>
              <div className="country-picker rarity-picker">
                <button
                  type="button"
                  className="country-picker-trigger"
                  onClick={() => setRarityOpen(prev => !prev)}
                  disabled={spinning || !!spinResult}
                  aria-expanded={rarityOpen}
                >
                  <span className="country-picker-flag">{SPIN_RARITIES[selectedRarityLevel].icon}</span>
                  <span className="country-picker-info">
                    <b>{SPIN_RARITIES[selectedRarityLevel].name}</b>
                    <small>{money(SPIN_RARITY_COSTS[selectedRarityLevel])} · {SPIN_RARITIES[selectedRarityLevel].chance}</small>
                  </span>
                  <ChevronRight className={rarityOpen ? 'country-picker-arrow open' : 'country-picker-arrow'} size={20} />
                </button>

                {rarityOpen && (
                  <div className="country-picker-list">
                    {SPIN_RARITIES.map((rarity,index) => (
                      <button
                        type="button"
                        key={rarity.name}
                        className={selectedRarityLevel === index ? 'country-picker-option selected' : 'country-picker-option'}
                        onClick={() => {
                          setSelectedRarityLevel(index);
                          setRarityOpen(false);
                        }}
                      >
                        <span className="country-picker-flag">{rarity.icon}</span>
                        <span className="country-picker-info">
                          <b>{rarity.name}</b>
                          <small>{money(SPIN_RARITY_COSTS[index])} · {rarity.chance}</small>
                        </span>
                        {selectedRarityLevel === index && <CheckCircle size={18} className="country-picker-check" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <small className="rarity-hint">{SPIN_RARITIES[selectedRarityLevel].desc}. Повышение шанса небольшое; стоимость указана за одну прокрутку.</small>
            </div>

            <div className={`spin-machine ${spinning ? 'is-spinning' : ''}`}>
              <div className="spin-machine-label">
                {spinning ? 'ПОИСК НОМЕРА...' : spinResult ? 'ВЫБЕРИ СУДЬБУ НОМЕРА' : 'ГОТОВ К ОХОТЕ'}
              </div>
              <div className="spin-machine-window">
                <LicensePlate code={spinPreview || generatePlateCode(selectedCountry)} country={selectedCountry} large />
              </div>
              {spinning && <div className="spin-machine-light"><Sparkles size={18} /> УДАЧА УЖЕ БЛИЗКО</div>}
              {showWin && spinResult && <div className="spin-win"><Sparkles size={18} />{spinResult.rarity} · {money(spinResult.price)}</div>}
            </div>

            {spinResult && !spinning ? (
              <div className="prize-choice">
                <div className="prize-heading">
                  <Sparkles size={22} />
                  <div><div className="prize-overline">ТВОЯ НАГРАДА</div><div className="prize-choice-title">НОМЕР ВЫПАЛ!</div></div>
                  <Sparkles size={22} />
                </div>
                <div className="prize-number-info">
                  <div className="prize-code">{spinResult.code}</div>
                  <div className="prize-rarity">{spinResult.rarity.toUpperCase()}</div>
                  <small>{getCountryName(spinResult.country)}</small>
                </div>
                <div className="prize-choice-value"><span>ПОЛНАЯ СТОИМОСТЬ</span><b>{money(spinResult.price)}</b></div>
                <button className="primary" onClick={keepWonPlate}><Ticket size={18} /> ОСТАВИТЬ В ИНВЕНТАРЕ</button>
                <button className="secondary" onClick={sellWonPlate}><Coins size={18} /> ПРОДАТЬ ГОСУДАРСТВУ · {money(spinResult.price)}</button>
                <small className="prize-choice-note">При продаже начисляется 100% стоимости номера.</small>
              </div>
            ) : (
              <>
                <button className="primary" onClick={spin} disabled={spinning || balance < SPIN_RARITY_COSTS[selectedRarityLevel]}>
                  <Ticket size={18} />
                  {spinning ? 'ИДЁТ ПРОКРУТКА...' : `ПРОКРУТИТЬ НОМЕР · ${money(SPIN_RARITY_COSTS[selectedRarityLevel])}`}
                  <ChevronRight size={18} />
                </button>
                {balance < SPIN_RARITY_COSTS[selectedRarityLevel] && !spinning && <small className="prize-choice-note">Недостаточно средств для выбранного режима.</small>}
                <small className="prize-choice-note">Стоимость выбранного режима: {money(SPIN_RARITY_COSTS[selectedRarityLevel])}. Деньги списываются сервером при запуске.</small>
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
            <div><small>С НОМЕРАМИ</small><b>{cars.filter(car => car.plateId).length}</b></div>
          </div>
          {pendingPlateId !== null && <div className="starter-note"><Ticket size={17} />Выбери автомобиль для установки номера</div>}
          {cars.length === 0 && <div className="empty"><Car size={36} /><b>Гараж пуст</b><p>Отправляйся в автосалон за автомобилем.</p></div>}
          {cars.map(car => {
            const carPlate = getPlateForCar(car);
            return (
              <div className="car-card" key={car.id} onClick={() => openCar(car.id)} role="button" tabIndex={0}>
                <CarVisual car={car} plate={carPlate} />
                <div className="car-card-info">
                  <div className="eyebrow">{car.category || car.brand}</div>
                  <h2>{getCarName(car)}</h2>
                  <p>{car.year} · {car.color}</p>
                  {carPlate ? <div className="car-plate"><CheckCircle size={14} /> {carPlate.code}</div> : <div className="car-no-plate">Номер не установлен</div>}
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
            <div><small>ВСЕГО НОМЕРОВ</small><b>{plates.length}</b></div>
            <div><small>УСТАНОВЛЕНО</small><b>{plates.filter(plate => getCarForPlate(plate.id)).length}</b></div>
          </div>
          <div className="sell-all-panel">
            <button className="primary" onClick={() => sellMultiplePlates(true)} disabled={!plates.some(plate => !getCarForPlate(plate.id))}>
              <Coins size={17} /> ПРОДАТЬ ВСЕ НОМЕРА
            </button>
            <button className="secondary" onClick={() => sellMultiplePlates(false)} disabled={selectedPlateIds.length === 0}>
              <CheckCircle size={17} /> ПРОДАТЬ ВЫБРАННЫЕ ({selectedPlateIds.length})
            </button>
          </div>

          {plates.length === 0 ? (
            <div className="empty"><Ticket size={36} /><b>Номеров пока нет</b><p>Отправляйся на охоту за первым номером.</p></div>
          ) : (
            <div className="plate-list">
              {[...plates].reverse().map(plate => {
                const car = getCarForPlate(plate.id);
                const payout = Number(plate.price) || 0;
                return (
                  <div className="inventory" key={plate.id}>
                    {!car && (
                      <label className="plate-select">
                        <input type="checkbox" checked={selectedPlateIds.includes(plate.id)} onChange={() => togglePlateSelection(plate.id)} onClick={event => event.stopPropagation()} />
                        <span>Выбрать для продажи</span>
                      </label>
                    )}
                    <div onClick={() => openPlate(plate.id)}>
                      <LicensePlate code={plate.code} country={plate.country || 'RU'} />
                      <b>{getCountryName(plate.country || 'RU')} · {plate.rarity}</b>
                      <p>{car ? `Установлен на ${getCarName(car)}` : 'В инвентаре'}</p>
                      <div className="detail-row"><span>Стоимость</span><b>{money(plate.price)}</b></div>
                    </div>
                    <button className="secondary" disabled={!!car} onClick={() => sellPlate(plate)}>
                      <Coins size={16} />{car ? 'СНАЧАЛА СНЯТЬ' : `ПРОДАТЬ ЗА ${money(payout)}`}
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
            <div><small>АВТОМОБИЛЕЙ В КАТАЛОГЕ</small><b>{catalog.length || 100}</b></div>
            <div><small>ТВОЙ ГАРАЖ</small><b>{cars.length}</b></div>
          </div>
          <div className="showroom-search">
            <Search size={18} />
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Поиск автомобиля..." />
          </div>
          <div className="category-list">
            {categories.map(item => (
              <button key={item} className={category === item ? 'category-active' : ''} onClick={() => setCategory(item)}>{item}</button>
            ))}
          </div>
          {catalogLoading && <div className="empty">Загружаем автомобили...</div>}
          {!catalogLoading && catalogError && (
            <div className="empty">
              <b>Не удалось загрузить автосалон</b><p>{catalogError}</p>
              <button className="secondary" onClick={() => window.location.reload()}>ПОВТОРИТЬ</button>
            </div>
          )}
          {!catalogLoading && !catalogError && (
            <div className="showroom-list">
              {filteredCatalog.map(car => {
                const owned = cars.some(item => String(item.catalogId) === String(car.id));
                return (
                  <div className="showroom-card" key={car.id}>
                    <div className="showroom-car-image"><CarVisual car={car} /></div>
                    <div className="showroom-car-info">
                      <small>{car.category}</small><h3>{car.name}</h3><b>{money(car.price)}</b>
                      {owned ? (
                        <button className="secondary" disabled><CheckCircle size={15} /> УЖЕ КУПЛЕН</button>
                      ) : (
                        <button className="primary" onClick={() => buyCar(car)}>КУПИТЬ</button>
                      )}
                    </div>
                  </div>
                );
              })}
              {filteredCatalog.length === 0 && <div className="empty">Автомобили не найдены.</div>}
            </div>
          )}
        </section>
      )}

      {tab === 'market' && (
        <section className="page market-page">
          <div className="market-hero">
            <div className="market-hero-top">
              <div>
                <div className="eyebrow">NUMBER HUNTER · EXCHANGE</div>
                <h1>АВТО<span>МАРКЕТ</span></h1>
                <p>Торговая площадка автомобилей и эксклюзивных госномеров.</p>
              </div>
              <div className="market-hero-symbol"><Store size={34} /></div>
            </div>
            <div className="market-stats">
              <div><small>ВАШ БАЛАНС</small><b>{money(balance)}</b></div>
              <div><small>ОБЪЯВЛЕНИЯ</small><b>{marketListings.length}</b></div>
              <div><small>КОМИССИЯ / ЧАС</small><b>{money(LISTING_FEE)}</b></div>
            </div>
          </div>

          <div className="market-tabs">
            <button className={marketCategory === 'car' ? 'market-tab active' : 'market-tab'} onClick={() => { setMarketCategory('car'); setMarketItemId(''); }}>
              <Car size={19} /><span>Автомобили</span>
            </button>
            <button className={marketCategory === 'plate' ? 'market-tab active' : 'market-tab'} onClick={() => { setMarketCategory('plate'); setMarketItemId(''); }}>
              <Ticket size={19} /><span>Госномера</span>
            </button>
          </div>

          <div className="market-create-card">
            <div className="market-card-heading">
              <div className="market-heading-icon"><PlusCircle size={21} /></div>
              <div><div className="eyebrow">ВАШЕ ПРЕДЛОЖЕНИЕ</div><h2>Выставить на продажу</h2></div>
            </div>
            <p className="market-description">Выбери предмет из своего инвентаря и назначь собственную цену.</p>

            {marketInventory.length === 0 ? (
              <div className="market-empty">
                <div className="market-empty-icon">{marketCategory === 'car' ? <Car size={29} /> : <Ticket size={29} />}</div>
                <b>Пока нечего выставлять</b>
                <span>{marketCategory === 'car' ? 'Твои автомобили появятся здесь.' : 'Свободные номера появятся здесь.'}</span>
              </div>
            ) : (
              <div className="market-form">
                <label className="market-label">ВЫБЕРИ ПРЕДМЕТ</label>
                <select className="market-input" value={marketItemId} onChange={event => setMarketItemId(event.target.value)}>
                  <option value="">Выбери из инвентаря...</option>
                  {marketInventory.map(item => (
                    <option key={item.id} value={item.id}>
                      {marketCategory === 'car' ? getCarName(item) : `${item.code} · ${item.rarity}`}
                    </option>
                  ))}
                </select>

                <label className="market-label">ТВОЯ ЦЕНА, ₽</label>
                <div className="market-price-wrap">
                  <Coins size={19} />
                  <input className="market-input" type="number" min="1" value={marketPrice} onChange={event => setMarketPrice(event.target.value)} placeholder="Например: 500000" />
                  <span>₽</span>
                </div>

                <label className="market-label">СРОК РАЗМЕЩЕНИЯ</label>
                <select className="market-input" value={marketHours} onChange={event => setMarketHours(event.target.value)}>
                  <option value="1">1 час</option>
                  <option value="3">3 часа</option>
                  <option value="6">6 часов</option>
                  <option value="12">12 часов</option>
                  <option value="24">24 часа</option>
                  <option value="48">48 часов</option>
                  <option value="72">3 дня</option>
                  <option value="168">7 дней</option>
                  <option value="336">14 дней</option>
                  <option value="720">30 дней</option>
                </select>

                <div className="market-calculation">
                  <div><span>Комиссия за размещение</span><small>{marketHours} ч. × {money(LISTING_FEE)}</small></div>
                  <b>{money(Number(marketHours) * LISTING_FEE)}</b>
                </div>
                <div className="market-calculation">
                  <div><span>Доступный баланс</span><small>Твои средства</small></div>
                  <b>{money(balance)}</b>
                </div>

                <button className="market-publish-button" onClick={createListing} disabled={marketBusy}>
                  <PlusCircle size={19} />
                  {marketBusy ? 'ПУБЛИКАЦИЯ...' : 'ОПУБЛИКОВАТЬ ОБЪЯВЛЕНИЕ'}
                  <ChevronRight size={19} />
                </button>
                <div className="market-safe-note"><Shield size={14} /> Сделка проводится через игровой сервер.</div>
              </div>
            )}
          </div>

          <div className="market-listings-heading">
            <div><div className="eyebrow">PLAYER MARKETPLACE</div><h2>Объявления игроков</h2></div>
            <button className="market-refresh" onClick={() => loadMarket(marketCategory)} disabled={marketLoading} title="Обновить рынок">
              <RefreshCw size={18} />
            </button>
          </div>

          {marketLoading && <div className="market-empty"><RefreshCw size={27} /><b>Загружаем рынок...</b><span>Ищем актуальные предложения игроков.</span></div>}

          {!marketLoading && marketError && (
            <div className="market-empty market-error">
              <Shield size={28} /><b>Не удалось загрузить рынок</b><span>{marketError}</span>
              <button className="market-publish-button" onClick={() => loadMarket(marketCategory)}>ПОВТОРИТЬ</button>
            </div>
          )}

          {!marketLoading && !marketError && marketListings.length === 0 && (
            <div className="market-empty">
              <div className="market-empty-icon"><Store size={30} /></div>
              <b>Пока нет объявлений</b><span>Будь первым — выстави свой предмет на продажу.</span>
            </div>
          )}

          {!marketLoading && !marketError && myListings.length > 0 && (
            <>
              <div className="market-subheading"><span />МОИ ОБЪЯВЛЕНИЯ</div>
              <div className="market-list">
                {myListings.map(listing => (
                  <div className="market-listing-card own" key={listing.id}>
                    <div className="market-listing-visual">
                      {listing.item_type === 'car'
                        ? <CarVisual car={listing.item} />
                        : <LicensePlate code={listing.item.code} country={listing.item.country || 'RU'} large />}
                    </div>
                    <div className="market-listing-info">
                      <small>ВАШЕ ОБЪЯВЛЕНИЕ</small>
                      <h3>{listing.item_type === 'car' ? getCarName(listing.item) : listing.item.code}</h3>
                      <span className="market-seller-name">Продавец: {getListingSellerName(listing)}</span>
                      {listing.item_type === 'plate' && <span className="market-rarity">{getCountryName(listing.item.country)} · {listing.item.rarity}</span>}
                      <b className="market-listing-price">{money(listing.price)}</b>
                      <span className="market-time"><Clock size={14} /> Осталось: {formatRemaining(listing.expires_at)}</span>
                      <button className="market-cancel" onClick={() => cancelListing(listing)} disabled={marketBusy}>СНЯТЬ С ПРОДАЖИ</button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {!marketLoading && !marketError && otherListings.length > 0 && (
            <>
              <div className="market-subheading"><span />ПРЕДЛОЖЕНИЯ ИГРОКОВ</div>
              <div className="market-list">
                {otherListings.map(listing => (
                  <div className="market-listing-card" key={listing.id}>
                    <div className="market-listing-visual">
                      {listing.item_type === 'car'
                        ? <CarVisual car={listing.item} />
                        : <LicensePlate code={listing.item.code} country={listing.item.country || 'RU'} large />}
                    </div>
                    <div className="market-listing-info">
                      <small>{listing.item_type === 'car' ? 'АВТОМОБИЛЬ' : 'ГОСУДАРСТВЕННЫЙ НОМЕР'}</small>
                      <h3>{listing.item_type === 'car' ? getCarName(listing.item) : listing.item.code}</h3>
                      <span className="market-seller-name">Продавец: {getListingSellerName(listing)}</span>
                      {listing.item_type === 'plate' && <span className="market-rarity">{getCountryName(listing.item.country)} · {listing.item.rarity}</span>}
                      <b className="market-listing-price">{money(listing.price)}</b>
                      <span className="market-time"><Clock size={14} /> Осталось: {formatRemaining(listing.expires_at)}</span>
                      <button className="market-buy" onClick={() => buyListing(listing)} disabled={marketBusy || balance < listing.price}>
                        <Coins size={17} />{marketBusy ? 'ОБРАБОТКА...' : 'КУПИТЬ'}<span>{money(listing.price)}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {tab === 'leaderboard' && (
        <section className="page leaderboard-page">
          <div className="leaderboard-hero">
            <div className="eyebrow">NUMBER HUNTER · CHAMPIONS</div>
            <div className="leaderboard-title-row">
              <div>
                <h1>ЗАЛ СЛАВЫ</h1>
                <p>Самые богатые охотники NUMBER HUNTER.</p>
              </div>
              <div className="leaderboard-trophy">
                <Trophy size={38} />
              </div>
            </div>
            <div className="leaderboard-total">
              <span>ВСЕГО ИГРОКОВ</span>
              <b>{leaderboard?.total_players ?? '—'}</b>
            </div>
          </div>

          {leaderboardLoading && (
            <div className="empty">
              <RefreshCw size={28} />
              <b>Загружаем рейтинг...</b>
              <p>Собираем результаты игроков.</p>
            </div>
          )}

          {!leaderboardLoading && leaderboardError && (
            <div className="empty">
              <Shield size={30} />
              <b>Не удалось загрузить рейтинг</b>
              <p>{leaderboardError}</p>
              <button className="primary" onClick={loadLeaderboard}>
                <RefreshCw size={17} /> ПОВТОРИТЬ
              </button>
            </div>
          )}

          {!leaderboardLoading && !leaderboardError && leaderboard && (
            <>
              {leaderboard.my_position && (
                <div className="leaderboard-my-position">
                  <div className="leaderboard-my-icon"><Crown size={24} /></div>
                  <div className="leaderboard-my-info">
                    <small>ТВОЁ МЕСТО В РЕЙТИНГЕ</small>
                    <b>#{leaderboard.my_position.rank}</b>
                  </div>
                  <div className="leaderboard-my-balance">
                    <small>ТВОЙ БАЛАНС</small>
                    <b>{money(leaderboard.my_position.balance)}</b>
                  </div>
                </div>
              )}

              {leaderboard.players?.length >= 1 && (
                <div className="leaderboard-podium">
                  <div className="leaderboard-section-title">
                    <Trophy size={20} /> ТОП ИГРОКОВ
                  </div>
                  <div className="leaderboard-top-three">
                    {leaderboard.players.slice(0, 3).map((player, index) => {
                      const placeClass = ['first', 'second', 'third'][index];
                      const PlaceIcon = index === 0 ? Crown : Medal;

                      return (
                        <div className={`leaderboard-podium-card ${placeClass}`} key={player.rank}>
                          <div className="leaderboard-place-icon">
                            <PlaceIcon size={index === 0 ? 27 : 23} />
                          </div>
                          <div className="leaderboard-place-number">#{player.rank}</div>
                          <b>{player.player}</b>
                          <strong>{money(player.balance)}</strong>
                          <small>{player.cars_count} авто · {player.plates_count} ном.</small>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="leaderboard-list-heading">
                <div>
                  <div className="eyebrow">GLOBAL RANKING</div>
                  <h2>Рейтинг игроков</h2>
                </div>
                <button
                  className="market-refresh"
                  onClick={loadLeaderboard}
                  disabled={leaderboardLoading}
                  title="Обновить рейтинг"
                >
                  <RefreshCw size={18} />
                </button>
              </div>

              {leaderboard.players?.length > 0 ? (
                <div className="leaderboard-list">
                  {leaderboard.players.map(player => (
                    <div
                      className={`leaderboard-player ${player.is_me ? 'is-me' : ''}`}
                      key={player.rank}
                    >
                      <div className={`leaderboard-rank ${player.rank <= 3 ? `rank-${player.rank}` : ''}`}>
                        {player.rank <= 3
                          ? player.rank === 1
                            ? <Crown size={19} />
                            : <Medal size={19} />
                          : player.rank}
                      </div>

                      <div className="leaderboard-player-info">
                        <b>
                          {player.player}
                          {player.is_me && <span className="leaderboard-you">ВЫ</span>}
                        </b>
                        <small>
                          <Car size={13} /> {player.cars_count}
                          <Ticket size={13} /> {player.plates_count}
                          <Sparkles size={13} /> {player.spins}
                        </small>
                      </div>

                      <div className="leaderboard-player-balance">
                        <b>{money(player.balance)}</b>
                        <small>БАЛАНС</small>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty">
                  <Trophy size={30} />
                  <b>Пока нет игроков</b>
                  <p>Рейтинг появится, когда игроки начнут играть.</p>
                </div>
              )}

              {leaderboard.total_players > leaderboard.players.length && (
                <div className="leaderboard-more">
                  Показаны первые {leaderboard.players.length} из {leaderboard.total_players} игроков.
                </div>
              )}
            </>
          )}
        </section>
      )}

{tab === 'family' && (
  <section className="page family-page">
    <div className="eyebrow">NUMBER HUNTER · FAMILY SYSTEM</div>
    <h1>Семьи</h1>

    {familyError && (
      <div className="starter-note">
        <Shield size={17} />
        <span>{familyError}</span>
        <button
          className="modal-close"
          onClick={() => setFamilyError('')}
          aria-label="Закрыть"
        >
          <X size={16} />
        </button>
      </div>
    )}

    {familyLoading ? (
      <div className="empty">
        <RefreshCw size={30} />
        <b>Загружаем семейные данные...</b>
      </div>
    ) : !family ? (
      <>
        <div className="feature family-feature">
          <Shield size={34} />
          <b>Создай свою семью</b>
          <p>
            Объединяй игроков, собирай общую казну, развивай семью
            и приглашай друзей.
          </p>
          <div className="family-price">
            Стоимость создания: <b>100 000 000 ₽</b>
          </div>
        </div>

        <div className="family-panel">
          <div className="eyebrow">NEW FAMILY</div>
          <h2>Создать семью</h2>
          <input
            className="market-input"
            value={familyName}
            onChange={event => setFamilyName(event.target.value)}
            placeholder="Название семьи"
            maxLength={32}
          />
          <button
            className="primary"
            onClick={createFamily}
            disabled={familyBusy || !familyName.trim()}
          >
            <PlusCircle size={18} />
            {familyBusy ? 'СОЗДАНИЕ...' : 'СОЗДАТЬ СЕМЬЮ'}
          </button>
        </div>

        <div className="family-panel">
          <div className="eyebrow">JOIN FAMILY</div>
          <h2>Вступить в семью</h2>
          <input
            className="market-input"
            value={familyInvite}
            onChange={event => setFamilyInvite(event.target.value.toUpperCase())}
            placeholder="Код приглашения"
            maxLength={8}
          />
          <button
            className="secondary"
            onClick={joinFamily}
            disabled={familyBusy || !familyInvite.trim()}
          >
            <Users size={18} />
            {familyBusy ? 'ПОДКЛЮЧЕНИЕ...' : 'ВСТУПИТЬ'}
          </button>
        </div>
      </>
    ) : (
      <>
        <div className="family-hero">
          <div className="family-emblem">
            <Shield size={38} />
          </div>
          <div className="eyebrow">YOUR FAMILY</div>
          <h2>{family.name}</h2>
          <span className="family-role">
            {family.role === 'leader'
              ? '👑 Глава семьи'
              : family.role === 'deputy'
                ? '⭐ Заместитель'
                : 'Участник'}
          </span>
          <div className="family-member-count">
            <Users size={16} />
            {family.member_count} / {family.max_members} участников
          </div>
        </div>

        <div className="family-stats">
          <div className="family-stat">
            <small>КАЗНА СЕМЬИ</small>
            <b>{money(family.treasury)}</b>
          </div>
          <div className="family-stat">
            <small>ОБЩИЙ БАЛАНС</small>
            <b>{money(family.aggregate_balance)}</b>
          </div>
          <div className="family-stat">
            <small>УРОВЕНЬ</small>
            <b>{family.upgrade_level}</b>
          </div>
        </div>

        <div className="family-panel">
          <div className="eyebrow">INVITATION</div>
          <h2>Приглашение в семью</h2>
          <div className="family-invite-code">
            <b>{family.invite_code}</b>
            <button
              className="secondary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(family.invite_code);
                  setNotice('Код приглашения скопирован!');
                } catch {
                  window.prompt('Скопируй код приглашения:', family.invite_code);
                }
              }}
            >
              <CheckCircle size={16} /> КОПИРОВАТЬ
            </button>
          </div>

          {(family.role === 'leader' || family.role === 'deputy') && (
            <button
              className="secondary"
              onClick={refreshFamilyInvite}
              disabled={familyBusy}
            >
              <RefreshCw size={16} /> ОБНОВИТЬ КОД
            </button>
          )}
        </div>

        <div className="family-panel">
          <div className="eyebrow">FAMILY TREASURY</div>
          <h2>Пополнить казну</h2>
          <p>Переведи часть личного баланса в общую казну семьи.</p>
          <input
            className="market-input"
            type="number"
            min="1"
            value={familyDeposit}
            onChange={event => setFamilyDeposit(event.target.value)}
            placeholder="Сумма пополнения"
          />
          <button
            className="primary"
            onClick={depositToFamily}
            disabled={familyBusy || !familyDeposit}
          >
            <Wallet size={18} />
            {familyBusy ? 'ПЕРЕВОД...' : 'ПОПОЛНИТЬ КАЗНУ'}
          </button>
        </div>

        <div className="family-panel">
          <div className="eyebrow">FAMILY DEVELOPMENT</div>
          <h2>Улучшения семьи</h2>
          <div className="family-upgrade">
            <div>
              <small>ТЕКУЩИЙ УРОВЕНЬ</small>
              <b>{family.upgrade_level}</b>
            </div>
            <div>
              <small>СЛЕДУЮЩЕЕ УЛУЧШЕНИЕ</small>
              <b>
                {family.next_upgrade_cost
                  ? money(family.next_upgrade_cost)
                  : 'МАКСИМУМ'}
              </b>
            </div>
          </div>

          {family.role === 'leader' && family.next_upgrade_cost && (
            <button
              className="primary"
              onClick={upgradeFamily}
              disabled={familyBusy || family.treasury < family.next_upgrade_cost}
            >
              <Sparkles size={18} />
              {familyBusy ? 'УЛУЧШЕНИЕ...' : 'УЛУЧШИТЬ СЕМЬЮ'}
            </button>
          )}

          {family.role === 'leader' &&
            family.next_upgrade_cost &&
            family.treasury < family.next_upgrade_cost && (
              <small className="prize-choice-note">
                В казне недостаточно средств.
              </small>
            )}
        </div>

        <div className="family-panel">
          <div className="eyebrow">YOUR CREW</div>
          <h2>Участники семьи</h2>

          <div className="family-members">
            {(family.members || []).map(member => {
              const isMe =
                String(member.telegram_id) === String(telegramId);

              const canKick =
                !isMe &&
                (
                  family.role === 'leader' ||
                  (
                    family.role === 'deputy' &&
                    member.role === 'member'
                  )
                );

              return (
                <div
                  className="family-member"
                  key={member.telegram_id}
                >
                  <div className="family-member-avatar">
                    {member.role === 'leader'
                      ? <Crown size={20} />
                      : member.role === 'deputy'
                        ? <Medal size={20} />
                        : <Users size={20} />}
                  </div>

                  <div className="family-member-info">
                    <b>
                      {member.name || member.username || 'Игрок'}
                      {isMe ? ' (Вы)' : ''}
                    </b>
                    <small>
                      {member.username
                        ? `@${String(member.username).replace(/^@/, '')}`
                        : `ID: ${member.telegram_id}`}
                    </small>
                    <small>
                      {member.role === 'leader'
                        ? 'Глава семьи'
                        : member.role === 'deputy'
                          ? 'Заместитель'
                          : 'Участник'}
                    </small>
                  </div>

                  <div className="family-member-balance">
                    {money(member.balance)}
                  </div>

                  {!isMe && family.role === 'leader' &&
                    member.role !== 'leader' && (
                      <div className="family-member-actions">
                        <button
                          className="secondary"
                          disabled={familyBusy}
                          onClick={() =>
                            changeFamilyRole(
                              member.telegram_id,
                              member.role === 'deputy'
                                ? 'member'
                                : 'deputy'
                            )
                          }
                        >
                          {member.role === 'deputy'
                            ? 'СНЯТЬ РАНГ'
                            : 'ЗАМЕСТИТЕЛЬ'}
                        </button>

                        <button
                          className="secondary"
                          disabled={familyBusy}
                          onClick={() =>
                            transferFamilyLeadership(member.telegram_id)
                          }
                        >
                          ПЕРЕДАТЬ ГЛАВЕНСТВО
                        </button>
                      </div>
                    )}

                  {canKick && (
                    <button
                      className="family-kick"
                      disabled={familyBusy}
                      onClick={() =>
                        kickFamilyMember(member.telegram_id)
                      }
                    >
                      ИСКЛЮЧИТЬ
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="family-panel">
          <div className="eyebrow">FAMILY HISTORY</div>
          <h2>История семьи</h2>

          {family.history?.length ? (
            <div className="family-history">
              {family.history.map(item => (
                <div className="family-history-item" key={item.id}>
                  <b>{item.actor || 'Система'}</b>
                  <span>{item.action}</span>
                  {item.details && <small>{item.details}</small>}
                </div>
              ))}
            </div>
          ) : (
            <p>История семьи пока пуста.</p>
          )}
        </div>

        <div className="family-danger-zone">
          <div className="eyebrow">FAMILY MANAGEMENT</div>

          <button
            className="secondary"
            onClick={leaveFamily}
            disabled={familyBusy}
          >
            ПОКИНУТЬ СЕМЬЮ
          </button>

          {family.role === 'leader' && (
            <button
              className="family-disband"
              onClick={disbandFamily}
              disabled={familyBusy}
            >
              РАСПУСТИТЬ СЕМЬЮ
            </button>
          )}
        </div>
      </>
    )}
  </section>
)}
      {tab === 'family' && (
        <div className="family-panel">
  <div className="eyebrow">FAMILY COMPETITION</div>
  <h2>🏆 Рейтинг семей</h2>

  {familyMyRank && (
    <p>Место твоей семьи: <b>№ {familyMyRank}</b></p>
  )}

  {familyLeaderboardLoading ? (
    <p>Загружаем рейтинг...</p>
  ) : familyLeaderboard.length ? (
    <div className="family-history">
      {familyLeaderboard.map(item => (
        <div className="family-history-item" key={item.id}>
          <b>{item.rank}. {item.name} {item.is_my_family ? '(Ваша семья)' : ''}</b>
          <span>💰 {money(item.treasury)}</span>
          <small>Участников: {item.members_count}</small>
        </div>
      ))}
    </div>
  ) : (
    <p>Пока нет семей в рейтинге.</p>
  )}
</div>
      )}
      {tab === 'business' && (
        <section className="page business-page">
          <div className="eyebrow">NUMBER HUNTER · BUSINESS EMPIRE</div><h1>Автомобильный бизнес</h1>
          <p className="business-intro">Покупай предприятия, проходи 3 ежедневные мини-игры и получай доход.</p>
          <div className="business-map-heading"><b>КАРТА ГОРОДА · KARTA</b><span>Нажми на значок предприятия, чтобы открыть его карточку</span></div>
          <div className="business-map-viewport" aria-label="Прокручиваемая карта города">
            <div className="business-map">
              <img className="business-map-image" src="/businesses/karta.jpeg" alt="Карта города KARTA"/>
              <div className="business-map-vignette"/>
              {BUSINESS_ITEMS.map(item => {
                const owned=businessData.owned.find(x=>x.id===item.id);
                const [x,y]=BUSINESS_MAP_POSITIONS[item.id-1];
                return <button key={item.id} className={`business-map-pin ${owned?'owned':''}`} style={{left:x+'%',top:y+'%'}} title={item.name} aria-label={item.name} onClick={()=>setSelectedBusiness({...item,owned})}>
                  <span className="business-map-pin-icon"><img src={`/businesses/${item.image}`} alt=""/></span>
                  <span className="business-map-pin-label">{item.name}</span>
                  {owned && <span className="business-map-pin-owned">ТВОЙ</span>}
                </button>;
              })}
            </div>
          </div>
          <div className="business-map-legend"><span><i className="map-legend-state"/> Государственные</span><span><i className="map-legend-owned"/> Твои предприятия</span></div>
          {businessError && <div className="starter-note">{businessError}</div>}
          {businessLoading ? <div className="empty"><RefreshCw/><b>Загружаем бизнесы...</b></div> : <>
            <div className="business-summary"><b>Твои предприятия: {businessData.owned.length}</b><span>Каждый день нужно выполнить все 3 задания для каждого бизнеса.</span></div>

          </>}
          {selectedBusiness && <div className="business-detail-overlay" onClick={()=>setSelectedBusiness(null)}>
            <div className="business-detail" onClick={e=>e.stopPropagation()}>
              <button className="modal-close" onClick={()=>setSelectedBusiness(null)}><X size={20}/></button>
              <img src={`/businesses/${selectedBusiness.image}`} alt=""/><div className="eyebrow">BUSINESS №{selectedBusiness.id}</div><h2>{selectedBusiness.name}</h2>
              <div className="business-detail-row"><span>Стоимость</span><b>{money(selectedBusiness.price)}</b></div>
              <div className="business-detail-row"><span>Дневной доход</span><b>{money(selectedBusiness.income)}</b></div>
              {selectedBusiness.owned && <>
                <div className="business-wallet"><div className="business-wallet-top"><span className="business-wallet-icon">₽</span><span className="business-wallet-label">СЧЁТ ПРЕДПРИЯТИЯ</span><span className="business-wallet-status">АКТИВЕН</span></div><strong>{money(selectedBusiness.owned.business_balance || 0)}</strong><small>Накопленный доход этого бизнеса</small></div>
                <div className="business-finance-panel">
                  <b>Перевод средств</b>
                  <input type="number" min="1" value={businessAccountAmount} onChange={e=>setBusinessAccountAmount(e.target.value)} placeholder="Сумма перевода"/>
                  <div className="business-finance-actions">
                    <button disabled={businessBusy} onClick={()=>runBusinessFinance('deposit')}>＋ Пополнить</button>
                    <button disabled={businessBusy} onClick={()=>runBusinessFinance('withdraw')}>↗ Снять</button>
                  </div>
                  <small>Пополнение — с основного счёта. Снятие — на основной счёт.</small>
                </div>
                <div className="business-upgrade-panel">
                  <div className="business-upgrade-heading"><b>УЛУЧШЕНИЯ ПРЕДПРИЯТИЯ</b><span>{selectedBusiness.owned.upgrade_level || 0}/3</span></div>
                  <div className="business-upgrade-meter"><i style={{width:((selectedBusiness.owned.bonus_percent || 0)/40*100)+'%'}}/></div>
                  <div className="business-upgrade-bonus">+{selectedBusiness.owned.bonus_percent || 0}% к ежедневному доходу</div>
                  {['I. Развитие','II. Модернизация','III. Премиум-уровень'].map((name,index)=><div className="business-upgrade-row" key={name}><span>{name}</span><b>{index < (selectedBusiness.owned.upgrade_level || 0) ? 'УСТАНОВЛЕНО' : index === (selectedBusiness.owned.upgrade_level || 0) ? money(selectedBusiness.owned.next_upgrade_cost || 0) : 'ЗАКРЫТО'}</b></div>)}
                  {(selectedBusiness.owned.upgrade_level || 0) < 3 ? <button className="business-upgrade-button" disabled={businessBusy || (selectedBusiness.owned.business_balance || 0) < (selectedBusiness.owned.next_upgrade_cost || 0)} onClick={upgradeBusiness}>{businessBusy?'ОБРАБОТКА...':'УЛУЧШИТЬ · +'.concat(selectedBusiness.owned.next_upgrade_bonus,'%')}</button> : <div className="business-upgrade-max">МАКСИМАЛЬНЫЙ УРОВЕНЬ · +40%</div>}
                  <small>Улучшения оплачиваются со счёта бизнеса. Максимум 3 уровня и +40% к доходу.</small>
                </div>
              </>}
              {selectedBusiness.owned ? <>
                <div className="business-task"><b>Задания на сегодня · {selectedBusiness.owned.completed_count}/3</b><p>Выполни все три до конца дня. Иначе государство заберёт бизнес без возврата денег.</p></div>
                <div className="business-owned-tasks">{selectedBusiness.owned.tasks.map(task=><div className="business-task-row" key={task.id}>
                  <div><b>{task.title}</b><small>{task.completed?'Выполнено':task.description}</small></div>
                  {task.completed?<span className="business-done">ГОТОВО</span>:<button className="secondary" onClick={()=>{setActiveBusinessTask({businessId:selectedBusiness.id,task});setBusinessTaskAnswer([]);}}>ИГРАТЬ</button>}
                </div>)}</div>
              </>:<>
                <div className="business-task"><b>Правила владения</b><p>После покупки каждый день проходи 3 мини-игры. Если пропустить задания до смены дня, бизнес вернётся государству, а стоимость не возвращается.</p></div>
                <button className="primary business-buy-button" disabled={businessBusy||balance<selectedBusiness.price} onClick={()=>buyBusiness(selectedBusiness)}>{businessBusy?'ПОКУПКА...':balance<selectedBusiness.price?'НЕДОСТАТОЧНО СРЕДСТВ':`КУПИТЬ ЗА ${money(selectedBusiness.price)}`}</button>
              </>}
              <button className="secondary modal-secondary" onClick={()=>setSelectedBusiness(null)}>ЗАКРЫТЬ</button>
            </div>
          </div>}
          {activeBusinessTask && <div className="business-detail-overlay" onClick={()=>{setActiveBusinessTask(null);setBusinessTaskAnswer([]);}}>
            <div className="business-detail business-game-modal" onClick={e=>e.stopPropagation()}>
              <button className="modal-close" onClick={()=>{setActiveBusinessTask(null);setBusinessTaskAnswer([]);}}><X size={20}/></button>
              <div className="eyebrow">DAILY MINI GAME</div><h2>{activeBusinessTask.task.title}</h2><p>{activeBusinessTask.task.description}</p>
              <div className="business-game-progress">Выбрано: {businessTaskAnswer.length}/{activeBusinessTask.task.answer_count}</div>
              <div className="business-game-options">{activeBusinessTask.task.options.map((option,index)=><button key={index} className={businessTaskAnswer.includes(index)?'business-game-option selected':'business-game-option'} onClick={()=>setBusinessTaskAnswer(current=>{
                if(activeBusinessTask.task.answer_count===1)return [index];
                if(current.includes(index))return current.filter(x=>x!==index);
                if(current.length>=activeBusinessTask.task.answer_count)return current;
                return [...current,index];
              })}><span>{index+1}</span>{option}</button>)}</div>
              <p className="business-game-hint">{activeBusinessTask.task.answer_count>1?'Нажимай элементы в правильной последовательности.':'Выбери один подходящий инструмент.'}</p>
              <button className="primary" disabled={businessBusy||businessTaskAnswer.length!==activeBusinessTask.task.answer_count} onClick={completeBusinessTask}>{businessBusy?'ПРОВЕРКА...':'ПРОВЕРИТЬ РЕШЕНИЕ'}</button>
              <button className="secondary modal-secondary" onClick={()=>setBusinessTaskAnswer([])}>СБРОСИТЬ ВЫБОР</button>
            </div>
          </div>}
        </section>
      )}
      {plateModal && selectedPlate && (
        <div className="plate-modal-overlay" onClick={closeModals}>
          <div className="plate-modal" onClick={event => event.stopPropagation()}>
            <div className="plate-modal-header">
              <div><div className="eyebrow">PLATE DETAILS</div><h2>Подробности номера</h2></div>
              <button className="modal-close" onClick={closeModals}><X size={20} /></button>
            </div>
            <div className="modal-plate">
              <LicensePlate code={selectedPlate.code} country={selectedPlate.country || 'RU'} large />
            </div>
            <div className="plate-details">
              <div className="detail-row"><span>Страна</span><b>{getCountryName(selectedPlate.country || 'RU')}</b></div>
              <div className="detail-row"><span>Регион</span><b>{getPlateParts(selectedPlate.code, selectedPlate.country || 'RU').region || '—'}</b></div>
              <div className="detail-row"><span>Редкость</span><b>{selectedPlate.rarity}</b></div>
              <div className="detail-row"><span>Стоимость</span><b>{money(selectedPlate.price)}</b></div>
              <div className="detail-row"><span>Продажа государству (100%)</span><b>{money(selectedPlate.price)}</b></div>
              <div className="detail-row"><span>Статус</span><b>{getCarForPlate(selectedPlate.id) ? 'Установлен' : 'В инвентаре'}</b></div>
            </div>
            {!getCarForPlate(selectedPlate.id) && (
              <button className="primary install-button" onClick={chooseCar}><Car size={18} /> ВЫБРАТЬ АВТОМОБИЛЬ</button>
            )}
            {!getCarForPlate(selectedPlate.id) && (
              <button className="secondary modal-secondary" onClick={() => sellPlate(selectedPlate)}>
                <Coins size={16} /> ПРОДАТЬ ГОСУДАРСТВУ · {money(selectedPlate.price)}
              </button>
            )}
            <button className="secondary modal-secondary" onClick={closeModals}>ЗАКРЫТЬ</button>
          </div>
        </div>
      )}

      {carModal && selectedCar && (
        <div className="plate-modal-overlay" onClick={closeModals}>
          <div className="plate-modal car-modal" onClick={event => event.stopPropagation()}>
            <div className="plate-modal-header">
              <div><div className="eyebrow">VEHICLE DETAILS</div><h2>{getCarName(selectedCar)}</h2></div>
              <button className="modal-close" onClick={closeModals}><X size={20} /></button>
            </div>
            <CarVisual car={selectedCar} plate={getPlateForCar(selectedCar)} large />
            <div className="plate-details">
              <div className="detail-row"><span>Автомобиль</span><b>{getCarName(selectedCar)}</b></div>
              <div className="detail-row"><span>Категория</span><b>{selectedCar.category || 'Стартовый'}</b></div>
              <div className="detail-row"><span>Год</span><b>{selectedCar.year}</b></div>
              <div className="detail-row"><span>Цвет</span><b>{selectedCar.color}</b></div>
              <div className="detail-row"><span>Мощность</span><b>{selectedCar.power || '—'} л.с.</b></div>
              <div className="detail-row"><span>Номер</span><b>{getPlateForCar(selectedCar)?.code || 'Не установлен'}</b></div>
              <div className="detail-row"><span>Стоимость</span><b>{money(selectedCar.price || 1000000)}</b></div>
              <div className="detail-row"><span>Продажа государству</span><b>{money(Math.floor((selectedCar.price || 1000000) * 0.5))}</b></div>
            </div>
            {getPlateForCar(selectedCar) && (
              <button className="secondary" onClick={() => removePlate(selectedCar.id)}>СНЯТЬ НОМЕР</button>
            )}
            <button className="secondary modal-secondary" onClick={() => sellCar(selectedCar)}>
              <Coins size={17} /> ПРОДАТЬ ГОСУДАРСТВУ · {money(Math.floor((selectedCar.price || 1000000) * 0.5))}
            </button>
            <button className="secondary modal-secondary" onClick={closeModals}>ЗАКРЫТЬ</button>
          </div>
        </div>
      )}

      <nav className="bottom-tab-scroller">
        {tabs.filter(([id]) => id !== 'admin' || String(telegramId) === ADMIN_ID).map(([id, label]) => (
          <button
            className={tab === id ? 'active' : ''}
            onClick={() => { setTab(id); setPendingPlateId(null); }}
            key={id}
          >
            {({
              home: <Menu />,
              profile: <Users />,
              garage: <Car />,
              numbers: <Ticket />,
              showroom: <Store />,
              market: <Store />,
              leaderboard: <Trophy />,
              family: <Users />,
              business: <Briefcase />,
              work: <Briefcase />,
              battlepass: <Trophy />,
              shop: <Store />,
              admin: <Shield />
            })[id]}
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <footer>NUMBER HUNTER <span>· TELEGRAM BUILD 0.9.5</span></footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
