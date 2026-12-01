
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Orbitron:wght@500;600;700;800&display=swap');

:root {
  font-family: 'Manrope', sans-serif;
  color: #f3f5f8;
  background: #090c11;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
  --bg: #090c11;
  --panel: #121821;
  --panel-light: #192330;
  --border: #293443;
  --muted: #8995a5;
  --gold: #d7b36a;
  --gold-light: #f2d394;
  --green: #83d6a5;
  --red: #e37c7c;
}

* {
  box-sizing: border-box;
}

html {
  min-width: 320px;
  min-height: 100%;
  background: var(--bg);
}

body {
  margin: 0;
  min-width: 320px;
  min-height: 100vh;
  background:
    radial-gradient(ellipse at 50% 0%, #172331 0%, transparent 42%),
    var(--bg);
}

button,
input {
  font: inherit;
}

button {
  cursor: pointer;
}

button:disabled {
  cursor: not-allowed;
  opacity: .55;
}

.app {
  width: 100%;
  max-width: 760px;
  min-height: 100vh;
  margin: 0 auto;
  padding-bottom: 105px;
}

/* HEADER */

header {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  background: rgba(9, 12, 17, .92);
  border-bottom: 1px solid rgba(255,255,255,.07);
  backdrop-filter: blur(18px);
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brandmark {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: linear-gradient(145deg, #f1d08d, #9d7136);
  color: #17120a;
  font-family: 'Orbitron', sans-serif;
  font-weight: 900;
  font-size: 15px;
  box-shadow: 0 4px 20px #d7b36a30;
}

.brand b {
  display: block;
  font-family: 'Orbitron', sans-serif;
  font-size: 12px;
  letter-spacing: 1px;
}

.brand small {
  display: block;
  margin-top: 4px;
  color: var(--muted);
  font-size: 8px;
  letter-spacing: 1.5px;
}

.wallet {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 9px 11px;
  border: 1px solid #55472e;
  border-radius: 10px;
  background: #211d16;
  color: var(--gold-light);
  font-size: 12px;
  font-weight: 800;
  white-space: nowrap;
}

/* GENERAL */

.page {
  padding: 25px 18px;
}

.page h1,
.hero h1 {
  margin: 7px 0 20px;
  font-family: 'Orbitron', sans-serif;
  font-size: clamp(25px, 7vw, 36px);
  line-height: 1.2;
  letter-spacing: -1px;
}

.eyebrow {
  color: var(--gold);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 2px;
}

.page p {
  color: var(--muted);
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.section-head h2 {
  margin: 6px 0;
  font-size: 22px;
}

.tag {
  padding: 7px 10px;
  border: 1px solid #66522f;
  border-radius: 8px;
  color: var(--gold-light);
  font-size: 10px;
  font-weight: 800;
}

/* BUTTONS */

.primary,
.secondary {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  width: 100%;
  min-height: 46px;
  padding: 12px 15px;
  border-radius: 11px;
  font-size: 11px;
  font-weight: 900;
  letter-spacing: .8px;
  transition: .2s ease;
}

.primary {
  border: 1px solid #f0d08d;
  background: linear-gradient(135deg, #f0d18e, #b88a49);
  color: #1b160d;
  box-shadow: 0 5px 20px #d7b36a22;
}

.primary:hover:not(:disabled) {
  filter: brightness(1.1);
  transform: translateY(-1px);
}

.primary:active:not(:disabled) {
  transform: scale(.98);
}

.secondary {
  border: 1px solid var(--border);
  background: #1a2430;
  color: #e6ebf0;
}

.secondary:hover:not(:disabled) {
  background: #263545;
}

.secondary:disabled {
  color: #7e8997;
}

/* HERO */

.hero {
  position: relative;
  margin: 17px 15px;
  padding: 27px 20px 20px;
  overflow: hidden;
  border: 1px solid #354354;
  border-radius: 22px;
  background:
    radial-gradient(ellipse at 70% 55%, #3b4658 0%, transparent 50%),
    linear-gradient(145deg, #1d2b3a, #10151d 70%);
  box-shadow: 0 12px 40px #0005;
}

.hero h1 {
  position: relative;
  z-index: 2;
  margin-top: 13px;
  font-size: clamp(27px, 7vw, 39px);
}

.hero h1 em {
  color: var(--gold-light);
  font-style: normal;
}

.hero > p {
  position: relative;
  z-index: 2;
  max-width: 340px;
  color: #bdc7d3;
  font-size: 13px;
  line-height: 1.7;
}

.hero-stats {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-top: 22px;
}

.hero-stats div,
.garage-summary div {
  padding: 12px;
  border: 1px solid #ffffff14;
  border-radius: 10px;
  background: #ffffff08;
}

.hero-stats small,
.garage-summary small {
  display: block;
  color: var(--muted);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 1px;
}

.hero-stats b,
.garage-summary b {
  display: block;
  margin-top: 6px;
  font-family: 'Orbitron', sans-serif;
  font-size: 20px;
}

/* COUNTRY SELECTOR */

.country-panel {
  margin: 18px 15px;
  padding: 20px;
  border: 1px solid #354354;
  border-radius: 18px;
  background:
    radial-gradient(ellipse at 100% 0%, #29384955, transparent 55%),
    linear-gradient(145deg, #18222e, #111720);
  box-shadow: 0 10px 30px #0003;
}

.country-panel > p {
  margin: 10px 0 16px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

.country-panel .section-head > svg {
  color: var(--gold);
}

.country-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 15px;
}

.country-option {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  min-height: 112px;
  padding: 13px;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 13px;
  background: linear-gradient(145deg, #1b2633, #121922);
  color: #f3f5f8;
  text-align: left;
  transition: .2s ease;
}

.country-option:hover:not(:disabled) {
  border-color: #9c7d4d;
  background: #202c39;
  transform: translateY(-2px);
}

.country-option-active {
  border-color: var(--gold) !important;
  background:
    radial-gradient(ellipse at 100% 0%, #d7b36a22, transparent 65%),
    linear-gradient(145deg, #30291e, #171b20);
  box-shadow: inset 0 0 0 1px #d7b36a35, 0 5px 18px #d7b36a12;
}

.country-flag {
  display: block;
  margin-bottom: 7px;
  font-size: 25px;
  line-height: 1;
}

.country-name {
  display: block;
  font-size: 13px;
  font-weight: 800;
}

.country-format {
  display: block;
  margin-top: 5px;
  color: var(--muted);
  font-family: 'Orbitron', sans-serif;
  font-size: 9px;
  letter-spacing: .3px;
}

.country-selected {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 9px;
  color: var(--gold-light);
  font-size: 8px;
  font-weight: 900;
  letter-spacing: 1px;
}

.selected-country-info {
  display: flex;
  align-items: center;
  gap: 13px;
  margin-top: 15px;
  padding: 13px;
  border: 1px solid #66522f;
  border-radius: 12px;
  background: #2a241b;
}

.selected-country-info > span {
  font-size: 30px;
}

.selected-country-info > div {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.selected-country-info small {
  color: var(--gold);
  font-size: 8px;
  font-weight: 900;
  letter-spacing: 1.5px;
}

.selected-country-info b {
  color: var(--gold-light);
  font-size: 13px;
}

.selected-country-info div > span {
  color: #b6a98f;
  font-size: 10px;
}

/* SPIN CARD */

.spin-card {
  margin: 18px 15px;
  padding: 20px;
  border: 1px solid var(--border);
  border-radius: 18px;
  background: linear-gradient(145deg, #18212c, #111720);
}

.spin-card > p {
  color: var(--muted);
  font-size: 13px;
  line-height: 1.7;
}

/* GARAGE SUMMARY */

.garage-summary {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 18px;
}

.garage-summary div {
  background: var(--panel);
  border-color: var(--border);
}

/* STARTER NOTE */

.starter-note {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 15px;
  padding: 13px;
  border: 1px solid #816637;
  border-radius: 11px;
  background: #352a19;
  color: var(--gold-light);
  font-size: 12px;
  font-weight: 700;
}

/* CAR CARD */

.car-card {
  display: grid;
  grid-template-columns: minmax(125px, 42%) 1fr auto;
  align-items: center;
  gap: 12px;
  margin-bottom: 13px;
  padding: 11px;
  border: 1px solid var(--border);
  border-radius: 15px;
  background: linear-gradient(145deg, #18222d, #10161e);
  cursor: pointer;
  transition: .2s ease;
}

.car-card:hover {
  border-color: #9c7d4d;
  transform: translateY(-2px);
}

.car-card-info {
  min-width: 0;
}

.car-card-info h2 {
  margin: 6px 0;
  font-size: 17px;
  overflow-wrap: anywhere;
}

.car-card-info p {
  margin: 5px 0 10px;
  font-size: 11px;
}

.car-plate {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--green);
  font-size: 11px;
  font-weight: 700;
}

.car-no-plate {
  color: var(--muted);
  font-size: 11px;
}

/* PHYSICAL LICENSE PLATE */

.physical-plate {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 7px;
  min-width: 150px;
  padding: 6px 9px;
  border: 2px solid #252b33;
  border-radius: 5px;
  background: linear-gradient(180deg, #fff 0%, #e8edf1 100%);
  color: #101820;
  box-shadow: 0 3px 8px #0008, inset 0 1px 2px #fff;
  font-family: Arial, sans-serif;
  font-weight: 900;
}

.physical-plate-large {
  min-width: 220px;
  padding: 10px 13px;
  border-width: 3px;
  border-radius: 7px;
}

.physical-plate-flag {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 23px;
  align-self: stretch;
  border-right: 1px solid #c1cbd4;
  padding-right: 6px;
}

.physical-plate-flag span {
  font-size: 17px;
}

.physical-plate-main {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.physical-plate-code {
  text-align: center;
  font-size: 17px;
  letter-spacing: 1px;
  white-space: nowrap;
}

.physical-plate-large .physical-plate-code {
  font-size: 23px;
}

.physical-plate-region {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-left: 1px solid #aeb7c0;
  padding-left: 7px;
  font-size: 10px;
  line-height: 1.1;
}

.physical-plate-region b {
  font-size: 11px;
}

.physical-plate-region small {
  margin-top: 2px;
  font-size: 8px;
}

/* CSS CAR MODEL */

.car-visual {
  position: relative;
  min-height: 145px;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 14px;
  background:
    radial-gradient(ellipse at 50% 70%, #38414c 0%, #161b23 48%, #0c1016 100%);
}

.car-visual-large {
  min-height: 220px;
  margin: 15px 0;
}

.car-visual-glow {
  position: absolute;
  width: 75%;
  height: 45px;
  bottom: 30px;
  border-radius: 50%;
  background: #9db8d8;
  filter: blur(35px);
  opacity: .25;
}

.car-visual-top {
  position: relative;
  width: 43%;
  height: 48px;
  z-index: 1;
}

.car-visual-roof {
  position: absolute;
  width: 75%;
  height: 43px;
  left: 12%;
  top: 5px;
  border-radius: 55% 55% 8% 8%;
  background: linear-gradient(140deg, #bfc9d3, #596574 55%, #d7dce1);
  border: 1px solid #d4dbe3;
}

.car-visual-window {
  position: absolute;
  width: 58%;
  height: 27px;
  left: 21%;
  top: 12px;
  border-radius: 45% 45% 5% 5%;
  background: linear-gradient(130deg, #1d3448, #7890a3 50%, #182a3b);
}

.car-visual-body {
  position: relative;
  width: 78%;
  height: 62px;
  z-index: 2;
  border-radius: 42% 42% 18% 18%;
  background: linear-gradient(180deg, #dce2e8 0%, #8793a0 30%, #424d59 75%, #aeb8c2 100%);
  border: 1px solid #d6dce2;
  box-shadow: inset 0 8px 10px #fff5, 0 12px 15px #0008;
}

.car-visual-hood {
  position: absolute;
  top: 3px;
  left: 15%;
  width: 70%;
  height: 26px;
  border-radius: 50% 50% 15% 15%;
  border-top: 2px solid #fff8;
}

.car-visual-grille {
  position: absolute;
  bottom: 8px;
  left: 40%;
  width: 20%;
  height: 20px;
  display: flex;
  justify-content: space-evenly;
  padding: 3px;
  border: 1px solid #202831;
  background: #10151b;
}

.car-visual-grille span {
  height: 100%;
  width: 2px;
  background: #77828d;
}

.car-visual-lights {
  position: absolute;
  bottom: 19px;
  width: 100%;
  display: flex;
  justify-content: space-between;
  padding: 0 8%;
}

.car-visual-lights i {
  width: 22%;
  height: 8px;
  border-radius: 50%;
  background: #e8f4ff;
  box-shadow: 0 0 12px #c5e5ff;
}

.car-visual-mounted-plate {
  position: absolute;
  z-index: 5;
  bottom: 7px;
  left: 50%;
  transform: translateX(-50%);
}

.car-visual-mounted-plate .physical-plate {
  min-width: 86px;
  padding: 2px 4px;
  gap: 3px;
  border-width: 1px;
  border-radius: 2px;
}

.car-visual-mounted-plate .physical-plate-code {
  font-size: 9px;
  letter-spacing: 0;
}

.car-visual-mounted-plate .physical-plate-flag {
  min-width: 13px;
  padding-right: 2px;
}

.car-visual-mounted-plate .physical-plate-flag span {
  font-size: 8px;
}

.car-visual-mounted-plate .physical-plate-region {
  font-size: 6px;
  padding-left: 3px;
}

.car-visual-mounted-plate .physical-plate-region b {
  font-size: 6px;
}

.car-visual-mounted-plate .physical-plate-region small {
  font-size: 5px;
}

.car-visual-wheels {
  position: absolute;
  z-index: 1;
  bottom: 34px;
  width: 72%;
  display: flex;
  justify-content: space-between;
}

.car-visual-wheels i {
  width: 23px;
  height: 28px;
  border-radius: 7px;
  background: linear-gradient(90deg, #090b0e, #444b52, #090b0e);
  border: 2px solid #111;
}

.car-visual-caption {
  position: absolute;
  bottom: 7px;
  font-size: 10px;
  color: #c4ced9;
  opacity: .75;
  letter-spacing: 1px;
}

.car-card .car-visual {
  min-height: 125px;
}

.car-card .car-visual-top {
  height: 37px;
}

.car-card .car-visual-body {
  height: 49px;
}

.car-card .car-visual-mounted-plate {
  bottom: 5px;
}

.car-card .car-visual-wheels {
  bottom: 28px;
}

/* NUMBER INVENTORY */

.plate-list {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.inventory {
  padding: 15px;
  border: 1px solid var(--border);
  border-radius: 15px;
  background: linear-gradient(145deg, #19232f, #111720);
}

.inventory > div:first-child {
  cursor: pointer;
}

.inventory > div:first-child > b {
  display: block;
  margin-top: 9px;
  font-size: 13px;
}

.inventory p {
  margin: 7px 0;
  font-size: 12px;
}

.inventory .secondary {
  margin-top: 12px;
}

.inventory .physical-plate {
  margin-bottom: 12px;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 11px 0;
  border-bottom: 1px solid #ffffff10;
  font-size: 12px;
}

.detail-row:last-child {
  border-bottom: 0;
}

.detail-row span {
  color: var(--muted);
}

.detail-row b {
  text-align: right;
}

/* SHOWROOM */

.showroom-search {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 17px 0;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: 11px;
  background: var(--panel);
  color: var(--muted);
}

.showroom-search input {
  width: 100%;
  border: 0;
  outline: 0;
  background: transparent;
  color: white;
  font-size: 13px;
}

.showroom-search input::placeholder {
  color: #718093;
}

.category-list {
  display: flex;
  gap: 8px;
  padding: 2px 0 13px;
  overflow-x: auto;
  scrollbar-width: none;
}

.category-list::-webkit-scrollbar {
  display: none;
}

.category-list button {
  flex: 0 0 auto;
  padding: 9px 13px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: #151d27;
  color: #aeb9c7;
  font-size: 11px;
  font-weight: 700;
}

.category-list button.category-active {
  border-color: var(--gold);
  background: #392f20;
  color: var(--gold-light);
}

.showroom-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 10px;
}

.showroom-card {
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: linear-gradient(145deg, #1a2531, #111720);
}

.showroom-car-image {
  overflow: hidden;
  border-radius: 12px;
}

.showroom-car-image .car-visual {
  min-height: 160px;
  border-radius: 0;
}

.showroom-car-image .car-visual-caption {
  display: none;
}

.showroom-car-info {
  padding: 12px;
}

.showroom-car-info small {
  color: var(--gold);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1px;
}

.showroom-car-info h3 {
  min-height: 38px;
  margin: 7px 0;
  font-size: 14px;
  line-height: 1.4;
}

.showroom-car-info > b {
  display: block;
  margin-bottom: 12px;
  color: var(--gold-light);
  font-size: 13px;
}

.showroom-car-info .primary,
.showroom-car-info .secondary {
  min-height: 39px;
  padding: 9px;
  font-size: 10px;
}

/* SPIN MACHINE */

.spin-machine {
  margin: 20px 0;
  padding: 18px 12px;
  border-radius: 18px;
  text-align: center;
  background: linear-gradient(145deg, #242c38, #111720);
  border: 1px solid #46515e;
  box-shadow: inset 0 0 25px #0007, 0 10px 25px #0004;
}

.spin-machine-label {
  margin-bottom: 15px;
  color: #b7c5d5;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 2px;
}

.spin-machine-window {
  display: flex;
  justify-content: center;
  min-height: 55px;
}

.spin-machine-window .physical-plate {
  animation: plateReveal .45s ease both;
}

.is-spinning .spin-machine-window .physical-plate {
  animation: plateRoll .18s linear infinite;
}

.spin-machine-light,
.spin-win {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  margin-top: 15px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 1px;
  color: #e7c77d;
}

.spin-win {
  color: #8fe4ae;
  animation: winGlow .8s ease-in-out infinite alternate;
}

.spin-machine.is-spinning {
  animation: machineShake .35s ease-in-out infinite;
}

@keyframes plateRoll {
  0% {
    transform: translateY(-12px) rotateX(40deg);
    opacity: .45;
  }
  100% {
    transform: translateY(12px) rotateX(-40deg);
    opacity: 1;
  }
}

@keyframes plateReveal {
  0% {
    transform: scale(.65) rotateX(70deg);
    opacity: 0;
  }
  70% {
    transform: scale(1.08);
    opacity: 1;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

@keyframes machineShake {
  0%, 100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-2px);
  }
  75% {
    transform: translateX(2px);
  }
}

@keyframes winGlow {
  from {
    opacity: .7;
    transform: scale(1);
  }
  to {
    opacity: 1;
    transform: scale(1.04);
  }
}

/* PRIZE CHOICE */

.prize-choice {
  margin-top: 16px;
  padding: 16px;
  border: 1px solid #4b745b;
  border-radius: 13px;
  background: linear-gradient(145deg, #1c3028, #14221e);
}

.prize-choice-title {
  color: #9ce8b6;
  font-family: 'Orbitron', sans-serif;
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 1px;
  text-align: center;
}

.prize-choice > p {
  margin: 10px 0;
  color: #e8f3ec;
  font-size: 14px;
  font-weight: 800;
  text-align: center;
}

.prize-choice-value {
  margin-bottom: 14px;
  color: #b8cdbf;
  font-size: 11px;
  text-align: center;
}

.prize-choice .secondary {
  margin-top: 9px;
}

.prize-choice-note {
  display: block;
  margin-top: 12px;
  color: #9baea2;
  font-size: 10px;
  line-height: 1.5;
  text-align: center;
}

/* MODALS */

.plate-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 15px;
  background: rgba(0, 0, 0, .78);
  backdrop-filter: blur(8px);
  overflow-y: auto;
}

.plate-modal {
  width: 100%;
  max-width: 460px;
  max-height: 90vh;
  overflow-y: auto;
  padding: 20px;
  border: 1px solid #465363;
  border-radius: 20px;
  background: linear-gradient(145deg, #1b2734, #10161f);
  box-shadow: 0 20px 70px #000a;
  animation: modalAppear .25s ease both;
}

@keyframes modalAppear {
  from {
    opacity: 0;
    transform: translateY(15px) scale(.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.plate-modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.plate-modal-header h2 {
  margin: 7px 0 0;
  font-size: 20px;
}

.modal-close {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex: 0 0 auto;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: #25303d;
  color: white;
}

.modal-plate {
  display: flex;
  justify-content: center;
  padding: 15px 0;
}

.plate-details {
  margin: 15px 0;
  padding: 5px 14px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: #101720;
}

.install-button {
  margin-top: 14px;
}

.modal-secondary {
  margin-top: 10px;
}

.car-modal .car-visual {
  min-height: 205px;
}

/* EMPTY AND FEATURE */

.empty,
.feature {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin: 25px 0;
  padding: 35px 20px;
  border: 1px dashed #465363;
  border-radius: 16px;
  background: #121a24;
  text-align: center;
  color: var(--muted);
}

.empty b,
.feature b {
  color: #f1f4f8;
  font-size: 15px;
}

.empty p,
.feature p {
  max-width: 300px;
  margin: 0;
  font-size: 12px;
  line-height: 1.7;
}

.feature > svg,
.empty > svg {
  color: var(--gold);
}

.feature .secondary,
.empty .secondary {
  max-width: 220px;
}

/* NAVIGATION */

nav {
  position: fixed;
  z-index: 30;
  left: 50%;
  bottom: 0;
  transform: translateX(-50%);
  display: flex;
  justify-content: space-around;
  align-items: center;
  width: 100%;
  max-width: 760px;
  padding: 9px 5px calc(9px + env(safe-area-inset-bottom));
  border-top: 1px solid #ffffff12;
  background: rgba(10, 14, 20, .96);
  backdrop-filter: blur(18px);
}

nav button {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 0;
  padding: 5px 3px;
  border: 0;
  background: transparent;
  color: #768292;
  font-size: 9px;
  font-weight: 700;
}

nav button svg {
  width: 19px;
  height: 19px;
}

nav button.active {
  color: var(--gold-light);
}

nav button.active svg {
  filter: drop-shadow(0 0 6px #d7b36a77);
}

/* FOOTER */

footer {
  padding: 20px 12px 10px;
  text-align: center;
  color: #657181;
  font-family: 'Orbitron', sans-serif;
  font-size: 9px;
  letter-spacing: 2px;
}

footer span {
  color: #9a8159;
}

/* MOBILE */

@media (max-width: 420px) {
  header {
    padding: 12px;
  }

  .brand b {
    font-size: 10px;
  }

  .brand small {
    font-size: 7px;
  }

  .wallet {
    padding: 8px;
    font-size: 10px;
  }

  .page {
    padding: 22px 13px;
  }

  .hero {
    margin: 12px;
    padding: 22px 15px;
  }

  .country-panel,
  .spin-card {
    margin: 12px;
    padding: 16px;
  }

  .country-grid {
    gap: 8px;
  }

  .country-option {
    min-height: 105px;
    padding: 11px;
  }

  .country-name {
    font-size: 12px;
  }

  .country-format {
    font-size: 8px;
  }

  .car-card {
    grid-template-columns: minmax(110px, 40%) 1fr auto;
    gap: 8px;
    padding: 8px;
  }

  .car-card-info h2 {
    font-size: 14px;
  }

  .showroom-list {
    gap: 9px;
  }

  .showroom-car-info {
    padding: 9px;
  }

  .showroom-car-info h3 {
    font-size: 12px;
  }

  nav button {
    font-size: 8px;
  }

  nav button svg {
    width: 17px;
    height: 17px;
  }

  .physical-plate-large {
    min-width: 200px;
  }

  .physical-plate-large .physical-plate-code {
    font-size: 19px;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
    transition-duration: .01ms !important;
  }
}
