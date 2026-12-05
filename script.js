'use strict';

/* ============================================================
   Plants vs. Zombies · Reversed
   Plants march, zombies defend. Everything is drawn as inline SVG.
   ============================================================ */

const ROWS = 5;
const COLS = 9;
const CELL = 80;
const BOARD_W = COLS * CELL;          // 720 logical px
const MOWER_X = BOARD_W - 26;         // plants crossing this launch the mower
const HOUSE_X = BOARD_W - 4;
const START_BRAINS = 175;

/* ---------------- Config ---------------- */

let fishNukeChance = 0.01;
let doomShroomChance = 0.15;

const SEED_SLOTS = 6;
const DEFAULT_SEEDS = ['brainbloom', 'pult', 'wall', 'slinger', 'frostpult', 'cherry'];
const DEFENDER_ORDER = [
  'brainbloom', 'twinbloom', 'pult', 'slinger', 'frostpult', 'gatling',
  'wall', 'ironwall', 'chomper', 'torch', 'spike', 'gargantuar', 'cherry',
];

const DEFENDERS = {
  brainbloom: {
    name: 'Brainbloom', cost: 50, recharge: 7.5, hp: 320,
    kind: 'producer', art: 'brainbloom',
    produce: { interval: 9, first: 4, value: 25 },
  },
  pult: {
    name: 'Cabbage Pult', cost: 100, recharge: 7.5, hp: 320,
    kind: 'pult', art: 'pult',
    attack: { interval: 1.4, dmg: 22, lob: true },
  },
  wall: {
    name: 'Bucketblock', cost: 50, recharge: 20, hp: 1400,
    kind: 'wall', art: 'wall',
  },
  slinger: {
    name: 'Fish Cannon', cost: 100, recharge: 7.5, hp: 320,
    kind: 'shooter', art: 'slinger',
    attack: { interval: 1.2, dmg: 90, shots: 2, fish: true, speed: 300 },
  },
  frostpult: {
    name: 'Frost Pult', cost: 175, recharge: 7.5, hp: 320,
    kind: 'pult', art: 'frostpult',
    attack: { interval: 1.5, dmg: 16, lob: true, slow: 0.45, slowDur: 4 },
  },
  cherry: {
    name: 'Cherry Bomb Zombie', cost: 150, recharge: 30, hp: 9999,
    kind: 'bomb', art: 'cherry', fuse: 1.2, blast: 120, blastDmg: 1800,
  },
  gatling: {
    name: 'Gatling Ghoul', cost: 250, recharge: 12, hp: 320,
    kind: 'shooter', art: 'gatling',
    attack: { interval: 1.5, dmg: 55, shots: 4, fish: true, speed: 300 },
  },
  ironwall: {
    name: 'Iron Bucketblock', cost: 125, recharge: 25, hp: 2600,
    kind: 'wall', art: 'ironwall',
  },
  twinbloom: {
    name: 'Twin Brainbloom', cost: 125, recharge: 12, hp: 320,
    kind: 'producer', art: 'twinbloom',
    produce: { interval: 9, first: 5, value: 25, count: 2 },
  },
  chomper: {
    name: 'Chomper Ghoul', cost: 150, recharge: 20, hp: 320,
    kind: 'chomper', art: 'chomper',
    chomp: { reach: 46, chew: 12 },
  },
  torch: {
    name: 'Torch Ghoul', cost: 100, recharge: 15, hp: 320,
    kind: 'torch', art: 'torch',
    torch: { mult: 1.8 },
  },
  spike: {
    name: 'Spike Zombie', cost: 100, recharge: 15, hp: 300,
    kind: 'spike', art: 'spike',
    spikes: { radius: 34, dps: 24 },
  },
  gargantuar: {
    name: 'Gargantuar Zombie', cost: 450, recharge: 35, hp: 3200,
    kind: 'gargantuar', art: 'gargantuar', giantDef: true,
    smashDef: { interval: 3.4, reach: 100, giantDmg: 700 },
  },
};

const ENEMIES = {
  pea: {
    name: 'Browncoat Peashooter', art: 'pea', hp: 200, speed: 15, eatDps: 50, scale: 1,
    ranged: { range: 250, interval: 2.4, dmg: 7 },
  },
  cone: {
    name: 'Conehead Peashooter', art: 'cone', hp: 480, speed: 15, eatDps: 50, scale: 1.05,
    ranged: { range: 250, interval: 2.3, dmg: 9 },
  },
  bucket: {
    name: 'Buckethead Peashooter', art: 'bucket', hp: 1150, speed: 14, eatDps: 50, scale: 1.08,
    ranged: { range: 270, interval: 2.2, dmg: 11 },
  },
  flag: {
    name: 'Brain-Flag Peashooter', art: 'flag', hp: 220, speed: 23, eatDps: 50, scale: 1,
    ranged: { range: 230, interval: 2.6, dmg: 6 },
  },
  commando: {
    name: 'Commando Peashooter', art: 'commando', hp: 360, speed: 16, eatDps: 50, scale: 1.1,
    ranged: { range: 235, interval: 1.3, dmg: 9, hold: true },
  },
  boss: {
    name: 'Gargantua Sunflower', art: 'boss', hp: 2600, speed: 8, eatDps: 0, scale: 2.3,
    giant: true, smash: { interval: 3.2 },
  },
  doom: {
    name: 'Doom Shroom', art: 'doom', hp: 700, speed: 12, eatDps: 0,
    doom: { fuse: 4 },
  },
};

const WAVES = [
  {
    label: 'Wave 1', duration: 45,
    spawns: [
      { t: 4, type: 'pea', row: 0 }, { t: 8, type: 'pea', row: 2 },
      { t: 12, type: 'pea', row: 4 }, { t: 17, type: 'pea', row: 1 },
      { t: 21, type: 'pea', row: 3 }, { t: 27, type: 'cone', row: 2 },
      { t: 32, type: 'pea', row: 0 },
    ],
  },
  {
    label: 'Wave 2', duration: 50,
    spawns: [
      { t: 3, type: 'flag', row: 1 }, { t: 4, type: 'pea', row: 0 },
      { t: 5, type: 'pea', row: 2 }, { t: 6, type: 'pea', row: 4 },
      { t: 12, type: 'cone', row: 0 }, { t: 13, type: 'pea', row: 3 },
      { t: 18, type: 'cone', row: 4 }, { t: 19, type: 'pea', row: 2 },
      { t: 25, type: 'cone', row: 1 }, { t: 26, type: 'cone', row: 3 },
      { t: 32, type: 'pea', row: 0 },
    ],
  },
  {
    label: 'Wave 3', duration: 55,
    spawns: [
      { t: 3, type: 'flag', row: 3 }, { t: 5, type: 'bucket', row: 1 },
      { t: 7, type: 'commando', row: 4 }, { t: 11, type: 'cone', row: 0 },
      { t: 13, type: 'commando', row: 2 }, { t: 18, type: 'bucket', row: 3 },
      { t: 21, type: 'pea', row: 1 }, { t: 25, type: 'commando', row: 0 },
      { t: 29, type: 'bucket', row: 4 }, { t: 33, type: 'cone', row: 2 },
    ],
  },
  {
    label: 'Final Wave', duration: 65,
    spawns: [
      { t: 3, type: 'flag', row: 2 }, { t: 4, type: 'pea', row: 0 },
      { t: 5, type: 'pea', row: 1 }, { t: 6, type: 'pea', row: 3 },
      { t: 7, type: 'pea', row: 4 }, { t: 13, type: 'bucket', row: 0 },
      { t: 14, type: 'commando', row: 1 }, { t: 15, type: 'bucket', row: 2 },
      { t: 16, type: 'commando', row: 3 }, { t: 17, type: 'bucket', row: 4 },
      { t: 26, type: 'boss', row: 2 }, { t: 28, type: 'cone', row: 0 },
      { t: 29, type: 'cone', row: 4 },
    ],
  },
];

/* ============================================================
   Art (inline SVG, no external assets)
   ============================================================ */

function svgArt(inner, vb = '0 0 120 150') {
  return '<svg viewBox="' + vb + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + inner + '</svg>';
}

/* Shared peashooter-in-a-browncoat enemy body, drawn facing right. */
function walkerArt(extra) {
  return svgArt(
    '<ellipse cx="60" cy="144" rx="31" ry="5" fill="rgba(0,0,0,.28)"/>' +
    '<g class="leg-l">' +
      '<rect x="45" y="103" width="14" height="32" rx="6" fill="#3f4d68"/>' +
      '<path d="M43 134 h18 q6 0 6 5 v3 H41 q-3 0 -3 -3 z" fill="#2b2114"/>' +
    '</g>' +
    '<g class="leg-r">' +
      '<rect x="63" y="103" width="14" height="30" rx="6" fill="#35415a"/>' +
      '<path d="M61 132 h17 q7 0 7 5 v3 H60 q-3 0 -3 -3 z" fill="#241c10"/>' +
    '</g>' +
    '<path d="M35 76 q25 -9 51 0 l5 38 q-30 9 -61 0 z" fill="#6b4a32" stroke="#4a3018" stroke-width="2"/>' +
    '<path d="M47 76 l12 13 12 -13 6 34 -34 0 z" fill="#ded7c4"/>' +
    '<path d="M57 88 l4 5 -1 17 -3 -16 z" fill="#9c3131"/>' +
    '<path d="M36 80 l10 10 -9 6 z" fill="#5b3d28"/>' +
    '<path d="M85 80 l-10 10 9 6 z" fill="#5b3d28"/>' +
    '<g class="arm-l">' +
      '<path d="M40 84 q-8 12 -6 24" stroke="#7aa845" stroke-width="9" stroke-linecap="round" fill="none"/>' +
      '<circle cx="33" cy="110" r="5.5" fill="#8fbf58"/>' +
    '</g>' +
    '<g class="arm-r">' +
      '<path d="M82 84 q9 12 7 24" stroke="#7aa845" stroke-width="9" stroke-linecap="round" fill="none"/>' +
      '<circle cx="90" cy="110" r="5.5" fill="#8fbf58"/>' +
    '</g>' +
    '<ellipse cx="60" cy="54" rx="29" ry="27" fill="#8fc34c" stroke="#5b7f2c" stroke-width="2"/>' +
    '<path d="M78 38 q22 -3 24 11 q1 13 -22 14 z" fill="#8fc34c" stroke="#5b7f2c" stroke-width="2"/>' +
    '<ellipse cx="99" cy="50" rx="6" ry="9" fill="#2f4a17"/>' +
    '<path d="M81 36 q21 0 21 14 q0 14 -21 14" fill="none" stroke="#5b7f2c" stroke-width="3"/>' +
    '<ellipse cx="46" cy="36" rx="8" ry="4" fill="#aad66a" opacity=".8"/>' +
    '<circle cx="65" cy="44" r="5.2" fill="#f7f7ea"/>' +
    '<circle cx="67" cy="45" r="2.7" fill="#1d2412"/>' +
    '<path d="M45 66 q7 4 14 0" stroke="#5b7f2c" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M56 24 q-1 -12 9 -16 q5 9 -3 16 z" fill="#5d9330" stroke="#426b1f" stroke-width="1.5"/>' +
    (extra || '')
  );
}

const CONE_EXTRA =
  '<g transform="rotate(-6 60 30)">' +
    '<path d="M42 34 L60 -4 L79 34 Z" fill="#e08028" stroke="#a85a14" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<path d="M49 18 L71 18" stroke="#f7e6c8" stroke-width="5"/>' +
    '<path d="M45 28 L75 28" stroke="#f7e6c8" stroke-width="5"/>' +
  '</g>';

const BUCKET_EXTRA =
  '<g>' +
    '<path d="M35 22 L86 22 L80 54 L41 54 Z" fill="#b9c2c6" stroke="#78858b" stroke-width="2.5"/>' +
    '<rect x="31" y="16" width="59" height="9" rx="3" fill="#d3dbde" stroke="#78858b" stroke-width="2"/>' +
    '<path d="M47 28 l-3 20 M62 26 l-2 24" stroke="#eef4f5" stroke-width="2.5" stroke-linecap="round"/>' +
    '<circle cx="72" cy="38" r="3" fill="#98a4a9"/>' +
  '</g>';

const FLAG_EXTRA =
  '<g>' +
    '<rect x="94" y="10" width="4" height="106" rx="2" fill="#7a5a34"/>' +
    '<g class="flag-cloth">' +
      '<path d="M94 14 q-26 -5 -42 3 q22 5 4 12 q24 6 38 -2 z" fill="#c5313a" stroke="#8f1f26" stroke-width="1.5"/>' +
      '<path d="M76 21 q6 -5 12 -1 q-3 6 -11 5 q-4 -1 -1 -4 z" fill="#ffd0dc"/>' +
    '</g>' +
  '</g>';

const COMMANDO_EXTRA =
  '<g>' +
    '<path d="M30 34 a30 22 0 0 1 60 0 z" fill="#6f7d47" stroke="#4a542c" stroke-width="2"/>' +
    '<rect x="25" y="31" width="62" height="7" rx="3.5" fill="#849457" stroke="#4a542c" stroke-width="1.5"/>' +
    '<rect x="52" y="72" width="54" height="13" rx="4" fill="#4d565e" stroke="#2f363b" stroke-width="2"/>' +
    '<rect x="96" y="68" width="18" height="22" rx="3" fill="#5d6870" stroke="#2f363b" stroke-width="2"/>' +
    '<circle cx="113" cy="73" r="4.5" fill="#262c30"/>' +
    '<circle cx="113" cy="82" r="4.5" fill="#262c30"/>' +
    '<circle cx="113" cy="91" r="4.5" fill="#262c30"/>' +
    '<rect x="50" y="83" width="22" height="9" rx="3" fill="#6b4a32" stroke="#4a3018" stroke-width="1.5"/>' +
    '<circle cx="62" cy="87" r="5.5" fill="#8fbf58"/>' +
    '<circle cx="88" cy="87" r="5.5" fill="#8fbf58"/>' +
    '<circle cx="118" cy="82" r="8" fill="#ffe27a" opacity="0" class="gun-flash"/>' +
  '</g>';

function pultArt(frost) {
  const wood = frost ? '#6d5b49' : '#7a5028';
  const woodDark = frost ? '#4a3d31' : '#5b3a1c';
  const woodLight = frost ? '#8b7a66' : '#9a6a37';
  const ball = frost ? '#a9e2f4' : '#b9e08d';
  const ballDark = frost ? '#5ba7c4' : '#6f9c3f';
  const snow = frost
    ? '<path d="M22 112 q10 -9 22 -3 q8 4 18 0 q9 -5 18 2 l5 7 h-68 z" fill="#e8f8ff" opacity=".92"/>' +
      '<path d="M18 66 l-3 13 M27 68 l-2 9 M104 96 l-3 12" stroke="#cdeffc" stroke-width="3" stroke-linecap="round"/>'
    : '';
  return svgArt(
    '<ellipse cx="70" cy="146" rx="52" ry="5" fill="rgba(0,0,0,.28)"/>' +
    '<g>' +
      '<path d="M104 108 h26 l-5 22 h-17 z" fill="' + woodDark + '"/>' +
      '<circle cx="111" cy="107" r="8" fill="' + ball + '" stroke="' + ballDark + '" stroke-width="2"/>' +
      '<circle cx="123" cy="104" r="8" fill="' + ball + '" stroke="' + ballDark + '" stroke-width="2"/>' +
      '<circle cx="117" cy="114" r="8" fill="' + ball + '" stroke="' + ballDark + '" stroke-width="2"/>' +
    '</g>' +
    '<circle cx="49" cy="132" r="15" fill="' + woodDark + '" stroke="#3d2812" stroke-width="3"/>' +
    '<circle cx="49" cy="132" r="5" fill="' + woodLight + '"/>' +
    '<circle cx="100" cy="132" r="15" fill="' + woodDark + '" stroke="#3d2812" stroke-width="3"/>' +
    '<circle cx="100" cy="132" r="5" fill="' + woodLight + '"/>' +
    '<rect x="24" y="112" width="100" height="15" rx="7" fill="' + wood + '" stroke="' + woodDark + '" stroke-width="2"/>' +
    '<path d="M46 114 L64 72 M96 114 L76 72" stroke="' + woodLight + '" stroke-width="8" stroke-linecap="round"/>' +
    '<g>' +
      '<path d="M103 76 a13 13 0 0 1 0 22" fill="#93a67c" stroke="#66784f" stroke-width="1.5"/>' +
      '<circle cx="112" cy="86" r="11" fill="#93a67c" stroke="#66784f" stroke-width="2"/>' +
      '<circle cx="117" cy="83" r="3.4" fill="#f4f6e8"/><circle cx="118" cy="83" r="1.8" fill="#20240f"/>' +
      '<circle cx="124" cy="93" r="3.6" fill="#8fbf58"/>' +
    '</g>' +
    '<path d="M70 92 L36 52" stroke="' + woodLight + '" stroke-width="9" stroke-linecap="round"/>' +
    '<g transform="rotate(-8 32 50)">' +
      '<path d="M32 50 q-16 -2 -18 9 q-2 10 14 10 z" fill="#b07f45" stroke="' + woodDark + '" stroke-width="2"/>' +
      '<circle cx="20" cy="60" r="13" fill="' + ball + '" stroke="' + ballDark + '" stroke-width="2"/>' +
      '<path d="M14 57 q6 -4 11 0 M15 64 q6 3 11 -1" stroke="' + ballDark + '" stroke-width="1.6" fill="none"/>' +
    '</g>' +
    '<path d="M54 68 q14 20 20 40" stroke="#d9c49a" stroke-width="2" fill="none"/>' +
    snow
  );
}

function bossArt() {
  let petals = '';
  for (let i = 0; i < 14; i++) {
    const a = (i * 360) / 14;
    petals += '<ellipse cx="110" cy="58" rx="17" ry="32" transform="rotate(' + a + ' 110 92)" fill="#f0b23c" stroke="#b98418" stroke-width="2"/>';
  }
  return svgArt(
    '<ellipse cx="110" cy="232" rx="76" ry="8" fill="rgba(0,0,0,.3)"/>' +
    '<path d="M96 140 q-8 44 -4 84 h36 q5 -40 -3 -84 z" fill="#5b8f2e" stroke="#3f6a1d" stroke-width="2"/>' +
    '<path d="M92 170 q-34 12 -30 38 q4 16 22 8 q-8 -22 14 -34 z" fill="#5b8f2e" stroke="#3f6a1d" stroke-width="2"/>' +
    '<path d="M128 170 q34 12 30 38 q-4 16 -22 8 q8 -22 -14 -34 z" fill="#5b8f2e" stroke="#3f6a1d" stroke-width="2"/>' +
    '<circle cx="70" cy="206" r="13" fill="#6fa33a" stroke="#3f6a1d" stroke-width="2"/>' +
    '<circle cx="150" cy="206" r="13" fill="#6fa33a" stroke="#3f6a1d" stroke-width="2"/>' +
    '<path d="M84 222 q-16 8 -22 4 q10 10 26 2 z" fill="#4c7d27" stroke="#3f6a1d" stroke-width="2"/>' +
    '<path d="M136 222 q16 8 22 4 q-10 10 -26 2 z" fill="#4c7d27" stroke="#3f6a1d" stroke-width="2"/>' +
    petals +
    '<circle cx="110" cy="92" r="56" fill="#f7c948" stroke="#b98418" stroke-width="3"/>' +
    '<path d="M62 78 q22 -18 44 -4" fill="none" stroke="#7a4a0c" stroke-width="7" stroke-linecap="round"/>' +
    '<path d="M158 78 q-22 -18 -44 -4" fill="none" stroke="#7a4a0c" stroke-width="7" stroke-linecap="round"/>' +
    '<circle cx="88" cy="92" r="13" fill="#fffdf2" stroke="#7a4a0c" stroke-width="2"/>' +
    '<circle cx="132" cy="92" r="13" fill="#fffdf2" stroke="#7a4a0c" stroke-width="2"/>' +
    '<circle cx="92" cy="95" r="6" fill="#241808"/>' +
    '<circle cx="128" cy="95" r="6" fill="#241808"/>' +
    '<path d="M84 118 q26 22 52 0 q-4 30 -26 30 q-22 0 -26 -30 z" fill="#5a2410"/>' +
    '<path d="M94 122 l6 10 6 -10 z M120 122 l6 10 6 -10 z" fill="#f4ecd4"/>' +
    '<path d="M88 58 q10 -8 22 -6" stroke="#7a4a0c" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<path d="M132 58 q-10 -8 -22 -6" stroke="#7a4a0c" stroke-width="3" fill="none" stroke-linecap="round"/>'
  , '0 0 220 240');
}

const ART = {
  /* ---- enemy plants ---- */
  pea: walkerArt(''),
  cone: walkerArt(CONE_EXTRA),
  bucket: walkerArt(BUCKET_EXTRA),
  flag: walkerArt(FLAG_EXTRA),
  commando: walkerArt(COMMANDO_EXTRA),
  boss: bossArt(),
  doom: svgArt(
    '<ellipse cx="60" cy="144" rx="30" ry="5" fill="rgba(0,0,0,.28)"/>' +
    '<rect x="51" y="96" width="18" height="44" rx="8" fill="#ded6bd" stroke="#9f9478" stroke-width="2"/>' +
    '<ellipse cx="60" cy="74" rx="46" ry="32" fill="#4c2360"/>' +
    '<path d="M14 74 q10 -36 46 -36 q36 0 46 36 q-46 16 -92 0z" fill="#6f3487"/>' +
    '<circle cx="34" cy="58" r="7" fill="#efe7d2" opacity=".9"/>' +
    '<circle cx="84" cy="52" r="5" fill="#efe7d2" opacity=".9"/>' +
    '<circle cx="65" cy="42" r="4" fill="#efe7d2" opacity=".8"/>' +
    '<ellipse cx="45" cy="74" rx="9" ry="10" fill="#f8f4e8"/>' +
    '<ellipse cx="75" cy="74" rx="9" ry="10" fill="#f8f4e8"/>' +
    '<circle cx="47" cy="76" r="4" fill="#1a0d22"/>' +
    '<circle cx="77" cy="76" r="4" fill="#1a0d22"/>' +
    '<path d="M34 62l16 5M86 62l-16 5" stroke="#2a1236" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M46 92q14 10 28 0" stroke="#2a1236" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<path d="M54 94l3 5 3-5 3 5 3-5" stroke="#2a1236" stroke-width="2" fill="none"/>'
  ),

  /* ---- zombie defenders ---- */
  brainbloom: svgArt(
    '<ellipse cx="60" cy="146" rx="31" ry="5" fill="rgba(0,0,0,.28)"/>' +
    (function () {
      let petals = '';
      for (let i = 0; i < 12; i++) {
        const a = (i * 360) / 12;
        petals += '<ellipse cx="58" cy="32" rx="8" ry="17" transform="rotate(' + a + ' 58 52)" fill="#f0b23c" stroke="#bd8a16" stroke-width="1.5"/>';
      }
      return petals;
    })() +
    '<rect x="47" y="104" width="13" height="30" rx="5" fill="#3f4d68"/>' +
    '<rect x="62" y="104" width="13" height="30" rx="5" fill="#35415a"/>' +
    '<path d="M40 138 h17 q5 0 5 4 v3 H39 q-3 0 -3 -3 z" fill="#2b2114"/>' +
    '<path d="M62 138 h17 q5 0 5 4 v3 H61 q-3 0 -3 -3 z" fill="#241c10"/>' +
    '<path d="M35 78 q25 -9 50 0 l6 34 q-31 9 -62 0 z" fill="#6b4a32" stroke="#4a3018" stroke-width="2"/>' +
    '<path d="M47 78 l11 12 11 -12 6 30 -34 0 z" fill="#ded7c4"/>' +
    '<path d="M56 89 l4 5 -1 15 -3 -14 z" fill="#9c3131"/>' +
    '<path d="M39 82 q-9 12 -6 26" stroke="#7aa845" stroke-width="9" stroke-linecap="round" fill="none"/>' +
    '<path d="M81 82 q9 12 6 26" stroke="#7aa845" stroke-width="9" stroke-linecap="round" fill="none"/>' +
    '<circle cx="33" cy="112" r="5.5" fill="#8fbf58"/>' +
    '<circle cx="87" cy="112" r="5.5" fill="#8fbf58"/>' +
    '<circle cx="58" cy="52" r="27" fill="#93a67c" stroke="#66784f" stroke-width="2"/>' +
    '<circle cx="48" cy="46" r="5.5" fill="#f4f6e8"/><circle cx="48" cy="47" r="2.7" fill="#20240f"/>' +
    '<circle cx="69" cy="46" r="5.5" fill="#f4f6e8"/><circle cx="70" cy="47" r="2.7" fill="#20240f"/>' +
    '<path d="M45 62 q13 8 26 0" stroke="#4e5c3a" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
    '<path d="M54 61 l2 6 M64 61 l-2 6" stroke="#4e5c3a" stroke-width="1.6" stroke-linecap="round"/>' +
    '<path d="M76 34 q8 -2 10 4" stroke="#66784f" stroke-width="2" fill="none" stroke-linecap="round"/>'
  ),

  pult: pultArt(false),
  frostpult: pultArt(true),

  wall: svgArt(
    '<ellipse cx="65" cy="156" rx="46" ry="5" fill="rgba(0,0,0,.28)"/>' +
    '<rect x="84" y="112" width="15" height="36" rx="6" fill="#3f4d68"/>' +
    '<rect x="103" y="112" width="15" height="36" rx="6" fill="#35415a"/>' +
    '<path d="M82 144 h18 q5 0 5 5 v3 H80 q-3 0 -3 -3 z" fill="#2b2114"/>' +
    '<path d="M103 144 h18 q5 0 5 5 v3 H101 q-3 0 -3 -3 z" fill="#241c10"/>' +
    '<path d="M82 70 q22 -8 38 0 l6 44 q-25 8 -50 0 z" fill="#6b4a32" stroke="#4a3018" stroke-width="2"/>' +
    '<path d="M88 72 l8 10 8 -10 5 30 -26 0 z" fill="#ded7c4"/>' +
    '<circle cx="100" cy="50" r="20" fill="#93a67c" stroke="#66784f" stroke-width="2"/>' +
    '<circle cx="94" cy="46" r="4.6" fill="#f4f6e8"/><circle cx="94" cy="47" r="2.2" fill="#20240f"/>' +
    '<circle cx="110" cy="46" r="4.6" fill="#f4f6e8"/><circle cx="111" cy="47" r="2.2" fill="#20240f"/>' +
    '<path d="M91 60 q9 5 18 0" stroke="#4e5c3a" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M30 28 h44 l-6 92 q-16 7 -32 0 z" fill="#b3bcc0" stroke="#6f7c82" stroke-width="3"/>' +
    '<rect x="24" y="20" width="56" height="11" rx="4" fill="#d3dbde" stroke="#6f7c82" stroke-width="2.5"/>' +
    '<path d="M40 44 l-3 62 M55 40 l-2 72" stroke="#eef4f5" stroke-width="2.5" stroke-linecap="round"/>' +
    '<path d="M66 52 q8 10 4 26" stroke="#8b979c" stroke-width="2.5" fill="none"/>' +
    '<circle cx="33" cy="44" r="3" fill="#8b979c"/><circle cx="66" cy="96" r="3" fill="#8b979c"/>' +
    '<path d="M52 98 q14 0 16 10" stroke="#93a67c" stroke-width="8" stroke-linecap="round" fill="none"/>' +
    '<circle cx="69" cy="109" r="5.5" fill="#93a67c" stroke="#66784f" stroke-width="1.5"/>'
  ),

  slinger: svgArt(
    '<ellipse cx="66" cy="146" rx="37" ry="5" fill="rgba(0,0,0,.28)"/>' +
    '<rect x="76" y="104" width="14" height="32" rx="6" fill="#3f4d68"/>' +
    '<rect x="95" y="104" width="14" height="30" rx="6" fill="#35415a"/>' +
    '<path d="M74 136 h18 q6 0 6 5 v3 H72 q-3 0 -3 -3 z" fill="#2b2114"/>' +
    '<path d="M94 134 h17 q7 0 7 5 v3 H93 q-3 0 -3 -3 z" fill="#241c10"/>' +
    '<path d="M72 74 q22 -8 40 0 l5 40 q-25 8 -50 0 z" fill="#6b4a32" stroke="#4a3018" stroke-width="2"/>' +
    '<path d="M82 76 l10 11 10 -11 4 32 -28 0 z" fill="#ded7c4"/>' +
    '<path d="M92 86 l3 5 -1 14 -2 -13 z" fill="#9c3131"/>' +
    '<circle cx="97" cy="52" r="22" fill="#93a67c" stroke="#66784f" stroke-width="2"/>' +
    '<path d="M78 34 a22 14 0 0 1 40 2 l-4 5 h-32 z" fill="#3f5f86" stroke="#2a415c" stroke-width="2"/>' +
    '<path d="M96 34 h18 q4 0 4 -4" fill="none" stroke="#2a415c" stroke-width="2"/>' +
    '<circle cx="91" cy="52" r="4.8" fill="#f4f6e8"/><circle cx="91" cy="53" r="2.4" fill="#20240f"/>' +
    '<circle cx="107" cy="52" r="4.8" fill="#f4f6e8"/><circle cx="108" cy="53" r="2.4" fill="#20240f"/>' +
    '<path d="M88 64 q10 6 19 0" stroke="#4e5c3a" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M60 70 L94 76" stroke="#6b4a32" stroke-width="6" stroke-linecap="round"/>' +
    '<g>' +
      '<ellipse cx="30" cy="78" rx="19" ry="18" fill="#8fc34c" stroke="#5b7f2c" stroke-width="2"/>' +
      '<ellipse cx="11" cy="78" rx="7" ry="11" fill="#2f4a17"/>' +
      '<path d="M24 62 q-2 -12 8 -15 q4 8 -3 14 z" fill="#5d9330" stroke="#426b1f" stroke-width="1.5"/>' +
      '<circle cx="36" cy="70" r="4.6" fill="#f7f7ea"/><circle cx="37" cy="71" r="2.3" fill="#1d2412"/>' +
      '<rect x="44" y="70" width="34" height="15" rx="5" fill="#6f9c3f" stroke="#4c7a28" stroke-width="2"/>' +
      '<rect x="70" y="82" width="14" height="8" rx="3" fill="#5b3d28"/>' +
    '</g>' +
    '<circle cx="58" cy="80" r="6" fill="#93a67c" stroke="#66784f" stroke-width="1.5"/>' +
    '<circle cx="80" cy="78" r="5.5" fill="#93a67c" stroke="#66784f" stroke-width="1.5"/>'
  ),

  cherry: svgArt(
    '<ellipse cx="64" cy="142" rx="40" ry="5" fill="rgba(0,0,0,.28)"/>' +
    '<rect x="66" y="102" width="14" height="34" rx="6" fill="#3f4d68"/>' +
    '<rect x="84" y="102" width="14" height="34" rx="6" fill="#35415a"/>' +
    '<path d="M64 134 h17 q6 0 6 5 v3 H63 q-3 0 -3 -3 z" fill="#2b2114"/>' +
    '<path d="M84 134 h17 q6 0 6 5 v3 H83 q-3 0 -3 -3 z" fill="#241c10"/>' +
    '<path d="M60 74 q24 -9 44 0 l6 38 q-28 8 -56 0 z" fill="#6b4a32" stroke="#4a3018" stroke-width="2"/>' +
    '<path d="M72 76 l9 10 9 -10 4 30 -27 0 z" fill="#ded7c4"/>' +
    '<circle cx="84" cy="50" r="19" fill="#93a67c" stroke="#66784f" stroke-width="2"/>' +
    '<circle cx="78" cy="46" r="5.6" fill="#f4f6e8"/><circle cx="78" cy="47" r="2.8" fill="#20240f"/>' +
    '<circle cx="93" cy="46" r="5.6" fill="#f4f6e8"/><circle cx="94" cy="47" r="2.8" fill="#20240f"/>' +
    '<ellipse cx="86" cy="60" rx="5" ry="6" fill="#3d2a18"/>' +
    '<path d="M60 82 q-16 8 -18 22" stroke="#7aa845" stroke-width="9" stroke-linecap="round" fill="none"/>' +
    '<path d="M100 82 q16 8 14 22" stroke="#7aa845" stroke-width="9" stroke-linecap="round" fill="none"/>' +
    '<circle cx="40" cy="102" r="26" fill="#d23234" stroke="#8f1a1d" stroke-width="2.5"/>' +
    '<ellipse cx="31" cy="93" rx="7" ry="5" fill="#ff8d84" opacity=".7"/>' +
    '<circle cx="80" cy="114" r="21" fill="#c22a2d" stroke="#8f1a1d" stroke-width="2.5"/>' +
    '<ellipse cx="72" cy="106" rx="6" ry="4" fill="#ff8d84" opacity=".65"/>' +
    '<path d="M40 76 q10 -22 34 -38 M80 93 q6 -26 20 -38" stroke="#4c7a28" stroke-width="4" fill="none" stroke-linecap="round"/>' +
    '<path d="M70 44 q14 -8 22 2 q-12 8 -22 -2 z" fill="#6fa33a" stroke="#4c7a28" stroke-width="1.5"/>' +
    '<path d="M58 38 q4 -12 14 -16" stroke="#6a4a22" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<g class="fuse-spark">' +
      '<circle cx="74" cy="20" r="7" fill="#ffd24a"/>' +
      '<path d="M74 8 v-6 M86 20 h6 M62 20 h-6 M82 12 l4 -4 M66 12 l-4 -4" stroke="#ffb03a" stroke-width="2.5" stroke-linecap="round"/>' +
    '</g>' +
    '<circle cx="45" cy="100" r="6" fill="#93a67c" stroke="#66784f" stroke-width="1.5"/>' +
    '<circle cx="70" cy="112" r="6" fill="#93a67c" stroke="#66784f" stroke-width="1.5"/>'
  ),

  gatling: svgArt(
    '<ellipse cx="66" cy="146" rx="39" ry="5" fill="rgba(0,0,0,.28)"/>' +
    '<rect x="76" y="104" width="14" height="32" rx="6" fill="#3f4d68"/>' +
    '<rect x="95" y="104" width="14" height="30" rx="6" fill="#35415a"/>' +
    '<path d="M74 136 h18 q6 0 6 5 v3 H72 q-3 0 -3 -3 z" fill="#2b2114"/>' +
    '<path d="M94 134 h17 q7 0 7 5 v3 H93 q-3 0 -3 -3 z" fill="#241c10"/>' +
    '<path d="M72 74 q22 -8 40 0 l5 40 q-25 8 -50 0 z" fill="#6b4a32" stroke="#4a3018" stroke-width="2"/>' +
    '<path d="M82 76 l10 11 10 -11 4 32 -28 0 z" fill="#ded7c4"/>' +
    '<path d="M92 86 l3 5 -1 14 -2 -13 z" fill="#9c3131"/>' +
    '<circle cx="97" cy="52" r="22" fill="#93a67c" stroke="#66784f" stroke-width="2"/>' +
    '<path d="M76 34 a22 15 0 0 1 42 2 l-5 6 h-33 z" fill="#3f5f86" stroke="#2a415c" stroke-width="2"/>' +
    '<path d="M96 36 h20 q4 0 4 -4" fill="none" stroke="#2a415c" stroke-width="2"/>' +
    '<circle cx="91" cy="52" r="4.8" fill="#f4f6e8"/><circle cx="91" cy="53" r="2.4" fill="#20240f"/>' +
    '<circle cx="107" cy="52" r="4.8" fill="#f4f6e8"/><circle cx="108" cy="53" r="2.4" fill="#20240f"/>' +
    '<path d="M88 64 q10 6 19 0" stroke="#4e5c3a" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M60 70 L88 78" stroke="#6b4a32" stroke-width="6" stroke-linecap="round"/>' +
    '<g>' +
      '<circle cx="52" cy="78" r="10" fill="#55703f" stroke="#3a5028" stroke-width="2"/>' +
      '<circle cx="52" cy="78" r="3.4" fill="#243318"/>' +
      '<rect x="58" y="62" width="34" height="7" rx="3.5" fill="#6f9c3f" stroke="#4c7a28" stroke-width="2"/>' +
      '<rect x="58" y="74" width="42" height="7" rx="3.5" fill="#6f9c3f" stroke="#4c7a28" stroke-width="2"/>' +
      '<rect x="58" y="86" width="34" height="7" rx="3.5" fill="#6f9c3f" stroke="#4c7a28" stroke-width="2"/>' +
      '<circle cx="96" cy="65" r="4.4" fill="#9ccc55" stroke="#4c7a28" stroke-width="1.5"/>' +
      '<circle cx="105" cy="77" r="4.4" fill="#9ccc55" stroke="#4c7a28" stroke-width="1.5"/>' +
      '<circle cx="96" cy="89" r="4.4" fill="#9ccc55" stroke="#4c7a28" stroke-width="1.5"/>' +
    '</g>' +
    '<circle cx="58" cy="82" r="6" fill="#93a67c" stroke="#66784f" stroke-width="1.5"/>' +
    '<circle cx="82" cy="80" r="5.5" fill="#93a67c" stroke="#66784f" stroke-width="1.5"/>'
  ),

  ironwall: svgArt(
    '<ellipse cx="65" cy="156" rx="46" ry="5" fill="rgba(0,0,0,.28)"/>' +
    '<rect x="84" y="112" width="15" height="36" rx="6" fill="#3f4d68"/>' +
    '<rect x="103" y="112" width="15" height="36" rx="6" fill="#35415a"/>' +
    '<path d="M82 144 h18 q5 0 5 5 v3 H80 q-3 0 -3 -3 z" fill="#2b2114"/>' +
    '<path d="M103 144 h18 q5 0 5 5 v3 H101 q-3 0 -3 -3 z" fill="#241c10"/>' +
    '<path d="M82 70 q22 -8 38 0 l6 44 q-25 8 -50 0 z" fill="#6b4a32" stroke="#4a3018" stroke-width="2"/>' +
    '<path d="M88 72 l8 10 8 -10 5 30 -26 0 z" fill="#ded7c4"/>' +
    '<circle cx="100" cy="50" r="20" fill="#93a67c" stroke="#66784f" stroke-width="2"/>' +
    '<circle cx="94" cy="46" r="4.6" fill="#f4f6e8"/><circle cx="94" cy="47" r="2.2" fill="#20240f"/>' +
    '<circle cx="110" cy="46" r="4.6" fill="#f4f6e8"/><circle cx="111" cy="47" r="2.2" fill="#20240f"/>' +
    '<path d="M91 60 q9 5 18 0" stroke="#4e5c3a" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M30 28 h44 l-6 92 q-16 7 -32 0 z" fill="#8a97a0" stroke="#4f5a61" stroke-width="3"/>' +
    '<rect x="24" y="20" width="56" height="12" rx="4" fill="#abb7bd" stroke="#4f5a61" stroke-width="2.5"/>' +
    '<path d="M40 44 l-3 62 M55 40 l-2 72" stroke="#c6d1d6" stroke-width="2.5" stroke-linecap="round"/>' +
    '<path d="M66 52 q8 10 4 26" stroke="#5e6a71" stroke-width="2.5" fill="none"/>' +
    '<circle cx="33" cy="44" r="3" fill="#3d474d"/><circle cx="66" cy="96" r="3" fill="#3d474d"/>' +
    '<circle cx="36" cy="68" r="2.4" fill="#3d474d"/><circle cx="58" cy="58" r="2.4" fill="#3d474d"/>' +
    '<circle cx="40" cy="106" r="2.4" fill="#3d474d"/><circle cx="56" cy="112" r="2.4" fill="#3d474d"/>' +
    '<path d="M52 98 q14 0 16 10" stroke="#93a67c" stroke-width="8" stroke-linecap="round" fill="none"/>' +
    '<circle cx="69" cy="109" r="5.5" fill="#93a67c" stroke="#66784f" stroke-width="1.5"/>'
  ),

  twinbloom: svgArt(
    '<ellipse cx="60" cy="146" rx="32" ry="5" fill="rgba(0,0,0,.28)"/>' +
    (function () {
      var petals = '';
      [[40, 42], [78, 50]].forEach(function (h) {
        for (var i = 0; i < 10; i++) {
          var a = i * 36;
          petals += '<ellipse cx="' + h[0] + '" cy="' + (h[1] - 15) + '" rx="6" ry="12" transform="rotate(' + a + ' ' + h[0] + ' ' + h[1] + ')" fill="#f0b23c" stroke="#bd8a16" stroke-width="1.2"/>';
        }
      });
      return petals;
    })() +
    '<rect x="47" y="102" width="13" height="34" rx="5" fill="#3f4d68"/>' +
    '<rect x="62" y="102" width="13" height="34" rx="5" fill="#35415a"/>' +
    '<path d="M40 138 h17 q5 0 5 4 v3 H39 q-3 0 -3 -3 z" fill="#2b2114"/>' +
    '<path d="M62 138 h17 q5 0 5 4 v3 H61 q-3 0 -3 -3 z" fill="#241c10"/>' +
    '<path d="M34 78 q26 -9 52 0 l6 32 q-32 9 -64 0 z" fill="#6b4a32" stroke="#4a3018" stroke-width="2"/>' +
    '<path d="M47 78 l12 12 12 -12 6 28 -37 0 z" fill="#ded7c4"/>' +
    '<path d="M57 89 l4 5 -1 13 -3 -12 z" fill="#9c3131"/>' +
    '<path d="M40 82 q-10 10 -7 24" stroke="#7aa845" stroke-width="8" stroke-linecap="round" fill="none"/>' +
    '<path d="M82 82 q10 10 7 24" stroke="#7aa845" stroke-width="8" stroke-linecap="round" fill="none"/>' +
    '<circle cx="33" cy="109" r="5" fill="#8fbf58"/>' +
    '<circle cx="90" cy="112" r="5" fill="#8fbf58"/>' +
    '<circle cx="40" cy="42" r="16" fill="#93a67c" stroke="#66784f" stroke-width="2"/>' +
    '<circle cx="34" cy="39" r="3.6" fill="#f4f6e8"/><circle cx="34" cy="40" r="1.8" fill="#20240f"/>' +
    '<circle cx="47" cy="39" r="3.6" fill="#f4f6e8"/><circle cx="47" cy="40" r="1.8" fill="#20240f"/>' +
    '<path d="M33 49 q7 5 15 0" stroke="#4e5c3a" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
    '<circle cx="78" cy="50" r="15" fill="#93a67c" stroke="#66784f" stroke-width="2"/>' +
    '<circle cx="73" cy="47" r="3.4" fill="#f4f6e8"/><circle cx="73" cy="48" r="1.7" fill="#20240f"/>' +
    '<circle cx="85" cy="47" r="3.4" fill="#f4f6e8"/><circle cx="85" cy="48" r="1.7" fill="#20240f"/>' +
    '<path d="M72 57 q6 4 13 0" stroke="#4e5c3a" stroke-width="1.8" fill="none" stroke-linecap="round"/>'
  ),

  chomper: svgArt(
    '<ellipse cx="62" cy="146" rx="36" ry="5" fill="rgba(0,0,0,.28)"/>' +
    '<rect x="76" y="104" width="14" height="32" rx="6" fill="#3f4d68"/>' +
    '<rect x="95" y="104" width="14" height="30" rx="6" fill="#35415a"/>' +
    '<path d="M74 136 h18 q6 0 6 5 v3 H72 q-3 0 -3 -3 z" fill="#2b2114"/>' +
    '<path d="M94 134 h17 q7 0 7 5 v3 H93 q-3 0 -3 -3 z" fill="#241c10"/>' +
    '<path d="M72 74 q22 -8 40 0 l5 40 q-25 8 -50 0 z" fill="#6b4a32" stroke="#4a3018" stroke-width="2"/>' +
    '<path d="M82 76 l10 11 10 -11 4 32 -28 0 z" fill="#ded7c4"/>' +
    '<path d="M92 86 l3 5 -1 14 -2 -13 z" fill="#9c3131"/>' +
    '<circle cx="97" cy="52" r="22" fill="#93a67c" stroke="#66784f" stroke-width="2"/>' +
    '<path d="M78 34 a22 14 0 0 1 40 2 l-4 5 h-32 z" fill="#3f5f86" stroke="#2a415c" stroke-width="2"/>' +
    '<circle cx="91" cy="52" r="4.8" fill="#f4f6e8"/><circle cx="91" cy="53" r="2.4" fill="#20240f"/>' +
    '<circle cx="107" cy="52" r="4.8" fill="#f4f6e8"/><circle cx="108" cy="53" r="2.4" fill="#20240f"/>' +
    '<path d="M60 74 q-4 -18 8 -24" stroke="#5d9330" stroke-width="7" fill="none" stroke-linecap="round"/>' +
    '<path d="M52 40 q-16 -8 -22 4 q-6 12 6 18 q10 6 18 -2 z" fill="#8a4aa0" stroke="#5c2c6e" stroke-width="2.5"/>' +
    '<path d="M36 48 q-4 -10 8 -12 q14 -2 20 8 q6 10 -4 16 q-12 6 -20 -2 q-6 -6 -4 -10 z" fill="#9d5cb4" stroke="#5c2c6e" stroke-width="2"/>' +
    '<path d="M32 54 q14 -6 30 0 q-8 14 -30 0 z" fill="#3c1230"/>' +
    '<path d="M36 54 l4 5 4 -5 4 5 4 -5 4 5 4 -5" fill="#f4f0dc" stroke="#c9c2a6" stroke-width="1"/>' +
    '<path d="M58 44 q8 -6 4 -12 q-6 -6 -10 2" fill="none" stroke="#6d3482" stroke-width="2" stroke-linecap="round"/>' +
    '<circle cx="56" cy="26" r="4" fill="#8fbf58" stroke="#5d9330" stroke-width="1.5"/>' +
    '<path d="M64 92 q14 -2 18 8" stroke="#93a67c" stroke-width="8" stroke-linecap="round" fill="none"/>' +
    '<circle cx="84" cy="101" r="5.5" fill="#93a67c" stroke="#66784f" stroke-width="1.5"/>'
  ),

  torch: svgArt(
    '<ellipse cx="66" cy="146" rx="36" ry="5" fill="rgba(0,0,0,.28)"/>' +
    '<rect x="76" y="104" width="14" height="32" rx="6" fill="#3f4d68"/>' +
    '<rect x="95" y="104" width="14" height="30" rx="6" fill="#35415a"/>' +
    '<path d="M74 136 h18 q6 0 6 5 v3 H72 q-3 0 -3 -3 z" fill="#2b2114"/>' +
    '<path d="M94 134 h17 q7 0 7 5 v3 H93 q-3 0 -3 -3 z" fill="#241c10"/>' +
    '<path d="M72 74 q22 -8 40 0 l5 40 q-25 8 -50 0 z" fill="#6b4a32" stroke="#4a3018" stroke-width="2"/>' +
    '<path d="M82 76 l10 11 10 -11 4 32 -28 0 z" fill="#ded7c4"/>' +
    '<path d="M92 86 l3 5 -1 14 -2 -13 z" fill="#9c3131"/>' +
    '<circle cx="97" cy="52" r="22" fill="#93a67c" stroke="#66784f" stroke-width="2"/>' +
    '<path d="M78 34 a22 14 0 0 1 40 2 l-4 5 h-32 z" fill="#3f5f86" stroke="#2a415c" stroke-width="2"/>' +
    '<circle cx="91" cy="52" r="4.8" fill="#f4f6e8"/><circle cx="91" cy="53" r="2.4" fill="#20240f"/>' +
    '<circle cx="107" cy="52" r="4.8" fill="#f4f6e8"/><circle cx="108" cy="53" r="2.4" fill="#20240f"/>' +
    '<path d="M88 64 q10 6 19 0" stroke="#4e5c3a" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M64 82 q-14 2 -20 -10" stroke="#93a67c" stroke-width="8" stroke-linecap="round" fill="none"/>' +
    '<circle cx="43" cy="70" r="6" fill="#93a67c" stroke="#66784f" stroke-width="1.5"/>' +
    '<path d="M30 78 L18 30" stroke="#7a5230" stroke-width="7" stroke-linecap="round"/>' +
    '<rect x="10" y="20" width="16" height="10" rx="3" fill="#4a3018"/>' +
    '<g class="flame">' +
      '<path d="M18 6 q-12 10 -6 18 q3 5 7 2 q-4 -6 2 -10 q7 6 6 12 q1 5 6 3 q7 -6 1 -15 q-5 -7 -16 -10 z" fill="#ff9f2e" stroke="#e2661a" stroke-width="1.5"/>' +
      '<path d="M18 14 q-5 5 -2 10 q4 3 6 -2 q4 -5 2 -8 q-3 2 -4 4 q1 -3 -2 -4 z" fill="#ffe066"/>' +
    '</g>'
  ),

  spike: svgArt(
    '<ellipse cx="60" cy="146" rx="44" ry="5" fill="rgba(0,0,0,.28)"/>' +
    '<g>' +
      '<circle cx="34" cy="128" r="17" fill="#6f9c3f" stroke="#4c7a28" stroke-width="2"/>' +
      '<path d="M34 100 l6 14 -12 0 z" fill="#8fbf58" stroke="#4c7a28" stroke-width="1.5"/>' +
      '<path d="M12 118 l12 4 -10 8 z" fill="#8fbf58" stroke="#4c7a28" stroke-width="1.5"/>' +
      '<path d="M56 118 l-12 4 10 8 z" fill="#8fbf58" stroke="#4c7a28" stroke-width="1.5"/>' +
      '<path d="M20 138 l8 10 -14 0 z" fill="#8fbf58" stroke="#4c7a28" stroke-width="1.5"/>' +
      '<path d="M48 138 l8 10 -14 0 z" fill="#8fbf58" stroke="#4c7a28" stroke-width="1.5"/>' +
      '<circle cx="76" cy="132" r="13" fill="#6f9c3f" stroke="#4c7a28" stroke-width="2"/>' +
      '<path d="M76 110 l5 12 -10 0 z" fill="#8fbf58" stroke="#4c7a28" stroke-width="1.5"/>' +
      '<path d="M60 128 l10 3 -8 7 z" fill="#8fbf58" stroke="#4c7a28" stroke-width="1.5"/>' +
      '<path d="M90 128 l10 3 -8 7 z" fill="#8fbf58" stroke="#4c7a28" stroke-width="1.5"/>' +
    '</g>' +
    '<rect x="80" y="96" width="13" height="30" rx="6" fill="#3f4d68"/>' +
    '<rect x="97" y="96" width="13" height="28" rx="6" fill="#35415a"/>' +
    '<path d="M78 124 h17 q6 0 6 5 v3 H77 q-3 0 -3 -3 z" fill="#2b2114"/>' +
    '<path d="M96 122 h16 q7 0 7 5 v3 H95 q-3 0 -3 -3 z" fill="#241c10"/>' +
    '<path d="M78 66 q20 -8 34 0 l5 38 q-22 8 -44 0 z" fill="#6b4a32" stroke="#4a3018" stroke-width="2"/>' +
    '<path d="M88 68 l8 9 8 -9 4 28 -24 0 z" fill="#ded7c4"/>' +
    '<circle cx="98" cy="46" r="18" fill="#93a67c" stroke="#66784f" stroke-width="2"/>' +
    '<circle cx="92" cy="43" r="4.2" fill="#f4f6e8"/><circle cx="92" cy="44" r="2.1" fill="#20240f"/>' +
    '<circle cx="106" cy="43" r="4.2" fill="#f4f6e8"/><circle cx="107" cy="44" r="2.1" fill="#20240f"/>' +
    '<path d="M91 56 q8 5 16 0" stroke="#4e5c3a" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M80 72 q-12 8 -16 22" stroke="#93a67c" stroke-width="7" stroke-linecap="round" fill="none"/>' +
    '<circle cx="63" cy="96" r="5" fill="#93a67c" stroke="#66784f" stroke-width="1.5"/>'
  ),

  gargantuar: svgArt(
    '<ellipse cx="62" cy="147" rx="48" ry="6" fill="rgba(0,0,0,.32)"/>' +
    '<rect x="98" y="8" width="9" height="132" rx="4" fill="#6a4a2a" stroke="#4a3018" stroke-width="2"/>' +
    '<rect x="86" y="14" width="34" height="6" rx="3" fill="#7d5a35" stroke="#4a3018" stroke-width="1.5"/>' +
    '<path d="M88 17 q-12 6 -18 14 M118 17 q10 8 6 18" stroke="#4a3018" stroke-width="2" fill="none"/>' +
    '<rect x="46" y="96" width="19" height="46" rx="5" fill="#3f4d68"/>' +
    '<rect x="68" y="96" width="19" height="44" rx="5" fill="#35415a"/>' +
    '<path d="M42 140 h21 q6 0 6 5 v3 H40 q-4 0 -4 -4 z" fill="#2b2114"/>' +
    '<path d="M66 138 h21 q6 0 6 5 v3 H64 q-4 0 -4 -4 z" fill="#241c10"/>' +
    '<path d="M26 44 q36 -14 68 0 l8 54 q-42 12 -84 0 z" fill="#6b4a32" stroke="#4a3018" stroke-width="2.5"/>' +
    '<path d="M44 46 l16 18 16 -18 8 46 -48 0 z" fill="#ded7c4"/>' +
    '<path d="M56 64 l5 6 -1 20 -4 -19 z" fill="#9c3131"/>' +
    '<path d="M28 52 q-12 14 -8 34" stroke="#7aa845" stroke-width="13" stroke-linecap="round" fill="none"/>' +
    '<path d="M92 50 q14 10 12 26" stroke="#7aa845" stroke-width="13" stroke-linecap="round" fill="none"/>' +
    '<circle cx="20" cy="90" r="9" fill="#8fbf58" stroke="#5d9330" stroke-width="2"/>' +
    '<circle cx="103" cy="78" r="9" fill="#8fbf58" stroke="#5d9330" stroke-width="2"/>' +
    '<ellipse cx="60" cy="27" rx="27" ry="24" fill="#93a67c" stroke="#66784f" stroke-width="2.5"/>' +
    '<path d="M38 18 q10 -7 20 -2 q10 -6 20 2" stroke="#5e6b4a" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<circle cx="49" cy="29" r="6" fill="#f4f6e8"/><circle cx="50" cy="30" r="3.2" fill="#b83030"/>' +
    '<circle cx="71" cy="29" r="6" fill="#f4f6e8"/><circle cx="70" cy="30" r="3.2" fill="#b83030"/>' +
    '<path d="M40 22 l14 4 M80 22 l-14 4" stroke="#4e5c3a" stroke-width="2.5" stroke-linecap="round"/>' +
    '<path d="M44 40 q16 9 32 0" stroke="#3d2a18" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<path d="M50 39 v7 M60 41 v7 M70 39 v6" stroke="#ded7c4" stroke-width="2.5" stroke-linecap="round"/>' +
    '<path d="M54 10 q6 -8 12 0 q4 5 -6 6 q-9 0 -6 -6 z" fill="#f0a6c4" stroke="#a83a6b" stroke-width="1.5"/>'
  ),

  /* ---- misc ---- */
  peaProj: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#8fd14d" stroke="#547f27" stroke-width="2"/><ellipse cx="8.5" cy="8.5" rx="3.5" ry="2.4" fill="#cdf09a" opacity=".85"/></svg>',
  enemyPea: '<svg viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="#a6d94e" stroke="#547f27" stroke-width="2"/><circle cx="8" cy="8" r="2.6" fill="#e4f7bb"/></svg>',
  firePea: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#ff8b2e" stroke="#c94a12" stroke-width="2"/><path d="M12 2 q6 6 4 12 q-3 6 -9 4 q-4 -6 1 -10 q2 3 3 1 q2 -3 1 -7 z" fill="#ffd34d"/><circle cx="10" cy="9" r="2.2" fill="#fff3c4"/></svg>',
  fish: '<svg viewBox="0 0 40 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M16 10q4 -7 10 -6q-2 5 -6 6z" fill="#3f8fa0" stroke="#22505b" stroke-width="1.4"/><path d="M33 17l7-7v14z" fill="#3f8fa0" stroke="#22505b" stroke-width="1.6"/><ellipse cx="19" cy="17" rx="13" ry="8.5" fill="#63bccd" stroke="#22505b" stroke-width="1.8"/><path d="M6 17l-4-3v6z" fill="#63bccd" stroke="#22505b" stroke-width="1.4"/><circle cx="11" cy="15" r="2.6" fill="#f7f7ea" stroke="#22505b" stroke-width="1"/><circle cx="10.4" cy="15" r="1.2" fill="#17262b"/><path d="M6 20q4 3 8 1" stroke="#22505b" stroke-width="1.6" fill="none" stroke-linecap="round"/><rect x="20" y="9" width="8" height="13" rx="3.5" fill="#d94b3f" stroke="#7d1f16" stroke-width="1.4"/><rect x="20" y="13" width="8" height="3" fill="#ffd34d"/><path d="M28 10q4-4 7-2" stroke="#6b4a14" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="36" cy="7.5" r="2" fill="#ffd34d"/><circle cx="36" cy="7.5" r="1" fill="#fff6c9"/></svg>',
  fireFish: '<svg viewBox="0 0 40 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="20" cy="16" r="15" fill="#ff8b2e" opacity=".4"/><path d="M18 0q4 5 1 8q-3 2-4-1q0-4 3-7z" fill="#ffd34d"/><path d="M16 10q4-7 10-6q-2 5-6 6z" fill="#b55a28" stroke="#5b2208" stroke-width="1.4"/><path d="M33 17l7-7v14z" fill="#b55a28" stroke="#5b2208" stroke-width="1.6"/><ellipse cx="19" cy="17" rx="13" ry="8.5" fill="#d9823f" stroke="#5b2208" stroke-width="1.8"/><path d="M6 17l-4-3v6z" fill="#d9823f" stroke="#5b2208" stroke-width="1.4"/><circle cx="11" cy="15" r="2.6" fill="#fff3c4" stroke="#5b2208" stroke-width="1"/><circle cx="10.4" cy="15" r="1.2" fill="#3a1405"/><rect x="20" y="9" width="8" height="13" rx="3.5" fill="#a33024" stroke="#4d0f08" stroke-width="1.4"/><rect x="20" y="13" width="8" height="3" fill="#ffb347"/><path d="M28 10q4-4 7-2" stroke="#3a1405" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="36" cy="7.5" r="2" fill="#ffd34d"/></svg>',
  cabbage: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="#b9e08d" stroke="#6f9c3f" stroke-width="2"/><path d="M16 4 q-9 6 -8 14 q1 8 8 10 M16 4 q9 6 8 14 q-1 8 -8 10 M8 14 q8 4 16 0 M10 23 q6 2 12 -1" fill="none" stroke="#7fae4c" stroke-width="1.8"/></svg>',
  frostCabbage: '<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="#b6e8f8" stroke="#5ba7c4" stroke-width="2"/><path d="M16 4 q-9 6 -8 14 q1 8 8 10 M16 4 q9 6 8 14 q-1 8 -8 10" fill="none" stroke="#7ec4dc" stroke-width="1.8"/><path d="M10 21 l12 -10 M11 12 l3 1 M20 22 l2 -3" stroke="#eafaff" stroke-width="2" stroke-linecap="round"/></svg>',
  brain: '<svg viewBox="0 0 60 52" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g stroke="#a83a6b" stroke-width="2.5" fill="#f6a6c8"><path d="M12 34 q-8 -14 4 -22 q6 -10 16 -6 q10 -8 18 2 q10 6 6 18 q2 12 -10 14 q-6 8 -16 4 q-12 4 -18 -10 z"/><path d="M20 12 q6 4 2 10 q-2 6 4 8 M32 8 q-4 6 2 10 q6 4 0 10 M42 14 q-5 5 0 9 q5 4 0 8" fill="none"/></g></svg>',
  mower: '<svg viewBox="0 0 100 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M26 30 L8 6" stroke="#5c5148" stroke-width="5" stroke-linecap="round"/><rect x="6" y="2" width="14" height="6" rx="3" fill="#3a332c"/><rect x="24" y="30" width="52" height="26" rx="7" fill="#b23a2c" stroke="#7a2218" stroke-width="2.5"/><rect x="34" y="22" width="24" height="12" rx="4" fill="#8f2a1f" stroke="#6d1d15" stroke-width="2"/><circle cx="38" cy="62" r="12" fill="#2f2a25" stroke="#17130f" stroke-width="2"/><circle cx="38" cy="62" r="4" fill="#8a7f72"/><circle cx="76" cy="62" r="14" fill="#2f2a25" stroke="#17130f" stroke-width="2"/><g class="blade"><path d="M76 62 l12 -9 M76 62 l-12 -9 M76 62 l12 9 M76 62 l-12 9" stroke="#8a7f72" stroke-width="3" stroke-linecap="round"/></g><circle cx="76" cy="62" r="4" fill="#8a7f72"/><path d="M24 48 h14 v8 H24 z" fill="#d8cec0" opacity=".8"/><path d="M60 20 q6 -10 14 -6" stroke="#3a332c" stroke-width="3" fill="none"/></svg>',
};

/* ============================================================
   Utilities / DOM
   ============================================================ */

function $(id) { return document.getElementById(id); }

function divEl(cls, html) {
  const el = document.createElement('div');
  el.className = cls;
  if (html) el.innerHTML = html;
  return el;
}

function rand(min, max) { return min + Math.random() * (max - min); }
function randInt(min, max) { return Math.floor(rand(min, max + 1)); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function setPos(el, x, row, yOff) {
  if (!el || !el.style) return;
  el.style.left = ((x / BOARD_W) * 100) + '%';
  el.style.top = (((row + 0.5) / ROWS) * 100) + '%';
  if (yOff !== undefined && el.style.setProperty) el.style.setProperty('--oy', yOff + 'px');
}

/* ---------------- Sound (tiny WebAudio synth) ---------------- */

let audioCtx = null;
let soundOn = true;

function audio() {
  if (audioCtx) return audioCtx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try { audioCtx = new AC(); } catch (e) { audioCtx = null; }
  return audioCtx;
}

function tone(f1, f2, dur, type, vol) {
  if (!soundOn) return;
  const ac = audio();
  if (!ac) return;
  try {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f1, ac.currentTime);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), ac.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.045, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    o.connect(g);
    g.connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + dur);
  } catch (e) { /* audio is optional */ }
}

function sfx(name) {
  switch (name) {
    case 'shoot': tone(220, 110, 0.08, 'square', 0.03); break;
    case 'lob': tone(150, 90, 0.11, 'triangle', 0.05); break;
    case 'collect': tone(540, 980, 0.14, 'triangle', 0.05); break;
    case 'hit': tone(120, 70, 0.05, 'square', 0.02); break;
    case 'boom': tone(90, 28, 0.45, 'sawtooth', 0.09); break;
    case 'mower': tone(90, 55, 0.6, 'sawtooth', 0.06); break;
    case 'wave': tone(320, 420, 0.2, 'triangle', 0.05); tone(420, 620, 0.25, 'triangle', 0.04); break;
    case 'lose': tone(300, 90, 0.7, 'sawtooth', 0.07); break;
    case 'win': tone(420, 520, 0.2, 'triangle', 0.05); setTimeout(function () { tone(520, 700, 0.3, 'triangle', 0.05); }, 180); break;
    default: break;
  }
}

/* ============================================================
   Game state
   ============================================================ */

let state = null;
let paused = false;
let gameSpeed = 1;
let cardRefs = {};
let loadoutRefs = {};
let lastFrame = 0;
let bannerTimer = 0;
let toastTimer = 0;
let chosenSeeds = DEFAULT_SEEDS.slice();

function blankGrid() {
  return Array.from({ length: ROWS }, function () { return Array(COLS).fill(null); });
}

function resetGame() {
  paused = false;
  const pauseBtn = $('pause-btn');
  if (pauseBtn) {
    pauseBtn.textContent = 'Pause';
    pauseBtn.classList.remove('paused');
  }
  if ($('entities')) $('entities').innerHTML = '';
  if ($('mowers')) $('mowers').innerHTML = '';
  if ($('banner')) { $('banner').classList.add('hidden'); $('banner').innerHTML = ''; }
  if ($('toast')) $('toast').classList.add('hidden');

  state = {
    phase: 'ready',                  // ready | playing | won | lost
    brains: START_BRAINS,
    grid: blankGrid(),
    seeds: chosenSeeds.slice(),
    defenders: [],
    enemies: [],
    projectiles: [],
    tokens: [],
    mowers: [],
    selected: null,
    shovel: false,
    cd: {},
    wave: -1,
    waveTime: 0,
    spawned: 0,
    breakT: 0,
    ambientT: 6,
    totalWaves: WAVES.length,
    defeated: 0,
  };

  state.seeds.forEach(function (t) { state.cd[t] = 0; });
  buildCards();

  for (let r = 0; r < ROWS; r++) {
    const m = { row: r, x: BOARD_W - 26, used: false, active: false, el: null };
    m.el = divEl('mower', ART.mower);
    if ($('mowers')) $('mowers').appendChild(m.el);
    setPos(m.el, m.x, r);
    state.mowers.push(m);
  }

  clearSelection();
  updateHud();
  updateCards();
}

function updateHud() {
  if (!state) return;
  if ($('brains-amount')) $('brains-amount').textContent = state.brains;
  const label = $('wave-label');
  if (!label) return;
  if (state.phase === 'ready') label.textContent = 'Ready';
  else if (state.phase === 'won') label.textContent = 'Lawn reclaimed';
  else if (state.phase === 'lost') label.textContent = 'Brains eaten';
  else if (state.breakT > 0) label.textContent = 'Next wave in ' + Math.ceil(state.breakT) + 's';
  else label.textContent = 'Wave ' + Math.min(state.wave + 1, state.totalWaves) + ' / ' + state.totalWaves;
}

function showBanner(text, sub) {
  const b = $('banner');
  if (!b) return;
  b.innerHTML = text + (sub ? '<small>' + sub + '</small>' : '');
  b.classList.remove('hidden');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(function () { b.classList.add('hidden'); }, 2400);
}

function showToast(msg) {
  const t = $('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.classList.add('hidden'); }, 1700);
}

function shakeStage() {
  const lawn = $('lawn');
  if (!lawn) return;
  lawn.classList.remove('shake');
  lawn.classList.add('shake');
  setTimeout(function () { lawn.classList.remove('shake'); }, 380);
}

function fitBoard() {
  const lawn = $('lawn');
  const game = $('game');
  if (!lawn || !game || !lawn.clientWidth) return;
  game.style.setProperty('--cell', (lawn.clientWidth / COLS) + 'px');
}

/* ============================================================
   Cards
   ============================================================ */

function buildCards() {
  const bar = $('cards');
  if (!bar) return;
  bar.innerHTML = '';
  cardRefs = {};

  const seeds = (state && state.seeds) || chosenSeeds;
  bar.style.gridTemplateColumns = 'repeat(' + (seeds.length + 1) + ', minmax(0, 1fr))';
  seeds.forEach(function (type, i) {
    const cfg = DEFENDERS[type];
    const btn = document.createElement('button');
    btn.className = 'card';
    btn.type = 'button';
    btn.dataset.type = type;
    btn.innerHTML =
      '<span class="key-hint">' + (i + 1) + '</span>' +
      '<span class="card-cost">' + cfg.cost + '</span>' +
      '<span class="card-art">' + ART[cfg.art] + '</span>' +
      '<span class="card-name">' + cfg.name + '</span>' +
      '<span class="cd"></span>';
    btn.addEventListener('click', function () { selectSeed(type); });
    bar.appendChild(btn);
    cardRefs[type] = { el: btn, veil: btn.querySelector('.cd') };
  });

  const shovel = document.createElement('button');
  shovel.className = 'card shovel';
  shovel.type = 'button';
  shovel.innerHTML =
    '<span class="key-hint">' + (seeds.length + 1) + '</span>' +
    '<span class="card-art">🪏</span>' +
    '<span class="card-name">Shovel</span>';
  shovel.addEventListener('click', toggleShovel);
  bar.appendChild(shovel);
  cardRefs.shovel = { el: shovel, veil: null };
}

function updateCards() {
  if (!state) return;
  const playing = state.phase === 'playing';
  state.seeds.forEach(function (type) {
    const ref = cardRefs[type];
    if (!ref) return;
    const cfg = DEFENDERS[type];
    const cd = state.cd[type] || 0;
    const affordable = state.brains >= cfg.cost;
    const ready = playing && affordable && cd <= 0;
    ref.el.classList.toggle('locked', !ready);
    ref.el.classList.toggle('selected', state.selected === type && !state.shovel);
    if (ref.veil) ref.veil.style.height = (clamp(cd / cfg.recharge, 0, 1) * 100) + '%';
  });
  if (cardRefs.shovel) {
    cardRefs.shovel.el.classList.toggle('selected', state.shovel);
    cardRefs.shovel.el.classList.toggle('locked', !playing);
  }
}

function selectSeed(type) {
  if (!state || state.phase !== 'playing') return;
  const cfg = DEFENDERS[type];
  if (!cfg) return;
  if ((state.cd[type] || 0) > 0) { showToast('Recharging…'); return; }
  if (state.brains < cfg.cost) { showToast('Not enough brains'); return; }
  state.shovel = false;
  state.selected = (state.selected === type) ? null : type;
  refreshPlacing();
  updateCards();
}

function toggleShovel() {
  if (!state || state.phase !== 'playing') return;
  state.shovel = !state.shovel;
  state.selected = null;
  refreshPlacing();
  updateCards();
}

function clearSelection() {
  if (!state) return;
  state.selected = null;
  state.shovel = false;
  refreshPlacing();
  updateCards();
}

function refreshPlacing() {
  const lawn = $('lawn');
  if (lawn) lawn.classList.toggle('placing', !!(state && (state.selected || state.shovel)));
}

/* ============================================================
   Placement
   ============================================================ */

function onCellClick(row, col) {
  if (!state || state.phase !== 'playing' || paused) return;
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return;

  if (state.shovel) {
    const d = state.grid[row][col];
    if (d) {
      d.die();
      showToast('Dug up — no refund');
      state.shovel = false;
      refreshPlacing();
    }
    return;
  }

  const type = state.selected;
  if (!type) return;
  const cfg = DEFENDERS[type];

  if (state.grid[row][col]) { showToast('Tile occupied'); return; }
  if ((state.cd[type] || 0) > 0) { showToast('Still recharging'); return; }
  if (state.brains < cfg.cost) { showToast('Not enough brains'); return; }

  state.brains -= cfg.cost;
  state.cd[type] = cfg.recharge;

  const d = new Defender(type, row, col);
  state.defenders.push(d);
  state.grid[row][col] = d;

  state.selected = null;
  refreshPlacing();
  updateHud();
  updateCards();
}

/* ============================================================
   Entities
   ============================================================ */

class Defender {
  constructor(type, row, col) {
    this.type = type;
    this.cfg = DEFENDERS[type];
    this.row = row;
    this.col = col;
    this.x = (col + 0.5) * CELL;
    this.hp = this.cfg.hp;
    this.maxHp = this.cfg.hp;
    this.dead = false;
    this.timer = this.cfg.produce ? this.cfg.produce.first : 0;
    this.shotCd = 0.35;
    this.fuse = this.cfg.fuse || 0;
    this.chewT = 0;
    this.smashCd = 1.2;

    const cls = 'unit defender defender-' + type + (type === 'cherry' ? ' defender-bomb' : '');
    this.el = divEl(cls, ART[this.cfg.art]);
    if ($('entities')) $('entities').appendChild(this.el);
    setPos(this.el, this.x, this.row);
  }

  update(dt) {
    if (this.dead) return;

    if (this.cfg.kind === 'bomb') {
      this.fuse -= dt;
      if (this.fuse <= 0) this.explode();
      return;
    }

    if (this.cfg.kind === 'chomper') {
      if (this.chewT > 0) {
        this.chewT -= dt;
        if (this.chewT <= 0 && this.el) this.el.classList.remove('chewing');
        return;
      }
      const prey = this.findChompTarget();
      if (prey) {
        prey.takeDamage(prey.cfg.giant ? 300 : 999999);
        this.chewT = this.cfg.chomp.chew;
        if (this.el) this.el.classList.add('chewing');
        shakeStage();
        sfx('boom');
      }
      return;
    }

    if (this.cfg.kind === 'gargantuar') {
      this.smashCd -= dt;
      if (this.smashCd <= 0) {
        const prey = this.findSmashTarget();
        if (prey) {
          this.smashCd = this.cfg.smashDef.interval;
          prey.takeDamage(prey.cfg.giant ? this.cfg.smashDef.giantDmg : 999999);
          if (this.el) {
            this.el.classList.add('smashing');
            const el = this.el;
            setTimeout(function () { if (el.classList) el.classList.remove('smashing'); }, 320);
          }
          shakeStage();
          sfx('boom');
        }
      }
      return;
    }

    if (this.cfg.produce) {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.timer = this.cfg.produce.interval;
        const n = this.cfg.produce.count || 1;
        for (let k = 0; k < n; k++) {
          spawnBrainToken(this.x + rand(-10, 10), this.row, this.cfg.produce.value);
        }
      }
    }

    if (this.cfg.spikes) {
      for (let i = 0; i < state.enemies.length; i++) {
        const e = state.enemies[i];
        if (e.dead || e.row !== this.row) continue;
        if (Math.abs(e.x - this.x) <= this.cfg.spikes.radius) e.takeDamage(this.cfg.spikes.dps * dt);
      }
    }

    if (this.cfg.attack) {
      this.shotCd -= dt;
      const target = this.findTarget();
      if (target && this.shotCd <= 0) {
        this.shotCd = this.cfg.attack.interval;
        this.fire(target);
      }
    }
  }

  findChompTarget() {
    let best = null;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.dead || e.row !== this.row) continue;
      const gap = e.x - this.x;
      if (gap > -12 && gap <= this.cfg.chomp.reach && (!best || gap < best.gap)) best = { e: e, gap: gap };
    }
    return best && best.e;
  }

  findSmashTarget() {
    let best = null;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.dead || e.row !== this.row) continue;
      const gap = e.x - this.x;
      if (gap > -24 && gap <= this.cfg.smashDef.reach && (!best || gap < best.gap)) best = { e: e, gap: gap };
    }
    return best && best.e;
  }

  findTarget() {
    let best = null;
    // Catapults can pivot a little behind themselves; rifles only face forward.
    const rear = this.cfg.kind === 'pult' ? 130 : -6;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.dead || e.row !== this.row) continue;
      if (e.x < this.x + rear && e.x > -60 && (!best || e.x > best.x)) best = e;
    }
    return best;
  }

  fire(target) {
    const atk = this.cfg.attack;
    if (atk.lob) {
      const dist = Math.abs(this.x - 22 - target.x);
      state.projectiles.push(new Projectile('lob', {
        row: this.row,
        x: this.x - 22,
        x0: this.x - 22,
        x1: target.x,
        duration: Math.max(0.35, dist / 300),
        dmg: atk.dmg,
        slow: atk.slow || 0,
        slowDur: atk.slowDur || 0,
        art: this.type === 'frostpult' ? 'frostCabbage' : 'cabbage',
      }));
      sfx('lob');
    } else if (atk.fish) {
      const shots = atk.shots || 1;
      for (let i = 0; i < shots; i++) {
        state.projectiles.push(new Projectile('fish', {
          row: this.row,
          x: this.x - 22 - i * 20,
          dmg: atk.dmg,
          speed: atk.speed || 300,
          art: 'fish',
        }));
      }
      sfx('shoot');
    } else {
      const shots = atk.shots || 1;
      for (let i = 0; i < shots; i++) {
        state.projectiles.push(new Projectile('pea', {
          row: this.row,
          x: this.x - 20 - i * 14,
          dmg: atk.dmg,
          speed: 340,
          art: 'peaProj',
        }));
      }
      sfx('shoot');
    }
  }

  explode() {
    if (this.dead) return;
    const bx = this.x;
    const by = this.row;
    state.enemies.forEach(function (e) {
      if (e.dead) return;
      if (Math.abs(e.row - by) <= 1 && Math.abs(e.x - bx) <= this.cfg.blast) e.takeDamage(this.cfg.blastDmg);
    }, this);
    const boom = divEl('boom');
    if ($('entities')) $('entities').appendChild(boom);
    setPos(boom, bx, by);
    if (typeof boom.remove === 'function') setTimeout(function () { boom.remove(); }, 620);
    shakeStage();
    sfx('boom');
    this.die();
  }

  takeDamage(dmg) {
    if (this.dead) return;
    this.hp -= dmg;
    if (this.el) {
      this.el.classList.add('hit');
      setTimeout(function (el) { return function () { el.classList.remove('hit'); }; }(this.el), 90);
    }
    if (this.hp <= 0) this.die();
  }

  die() {
    if (this.dead) return;
    this.dead = true;
    if (state.grid[this.row] && state.grid[this.row][this.col] === this) state.grid[this.row][this.col] = null;
    if (this.el) {
      this.el.classList.add('dying');
      const el = this.el;
      setTimeout(function () { if (el.remove) el.remove(); }, 460);
    }
    updateCards();
  }
}

class Enemy {
  constructor(type, row) {
    this.type = type;
    this.cfg = ENEMIES[type];
    this.row = row;
    this.hp = this.cfg.hp;
    this.maxHp = this.cfg.hp;
    this.dead = false;
    this.x = -18 - Math.random() * 12;
    this.slowT = 0;
    this.eatT = 0;
    this.atkCd = 0.8;
    this.smashCd = 1.6;
    this.doomT = this.cfg.doom ? this.cfg.doom.fuse : 0;

    let cls = 'unit enemy enemy-' + type;
    if (this.cfg.giant) cls += ' enemy-boss';
    this.el = divEl(cls, ART[this.cfg.art]);
    if ($('entities')) $('entities').appendChild(this.el);
    setPos(this.el, this.x, this.row);
  }

  update(dt) {
    if (this.dead) return;
    if (this.slowT > 0) {
      this.slowT -= dt;
      if (this.slowT <= 0 && this.el) this.el.classList.remove('slowed');
    }

    if (this.cfg.doom) {
      this.doomT -= dt;
      if (this.doomT <= 1.5 && this.el) this.el.classList.add('dooming');
      if (this.doomT <= 0) { this.detonate(); return; }
    }

    const half = this.cfg.giant ? 34 : 16;
    const speed = this.cfg.speed * (this.slowT > 0 ? 0.45 : 1);

    // Closest defender in the lane that we are about to bump into.
    let blocker = null;
    for (let i = 0; i < state.defenders.length; i++) {
      const d = state.defenders[i];
      if (d.dead || d.row !== this.row) continue;
      const gap = d.x - this.x;
      if (gap > -20 && gap < 26 + half + 10 && (!blocker || gap < blocker.gap)) {
        blocker = { d: d, gap: gap };
      }
    }

    if (blocker) {
      const d = blocker.d;
      // A plant in the porch column is already at the house: no free soft-lock.
      if (d.col >= COLS - 1) { breach(this); return; }
      if (this.el) this.el.classList.add('chomping');
      if (this.cfg.smash) {
        this.smashCd -= dt;
        if (this.smashCd <= 0) {
          this.smashCd = this.cfg.smash.interval;
          // Even a Gargantuar can't shrug off the boss's tree-sized arm.
          d.takeDamage(d.cfg.giantDef ? 1200 : 999999);
          shakeStage();
          sfx('boom');
        }
      } else {
        d.takeDamage(this.cfg.eatDps * dt);
      }
      return;
    }

    if (this.el) this.el.classList.remove('chomping');

    if (this.cfg.ranged) {
      let target = null;
      for (let i = 0; i < state.defenders.length; i++) {
        const d = state.defenders[i];
        if (d.dead || d.row !== this.row) continue;
        const gap = d.x - this.x;
        if (this.x > 16 && gap > 0 && gap < this.cfg.ranged.range && (!target || d.x < target.x)) target = d;
      }
      if (target) {
        this.atkCd -= dt;
        if (this.atkCd <= 0) {
          this.atkCd = this.cfg.ranged.interval;
          state.projectiles.push(new Projectile('pea', {
            row: this.row,
            x: this.x + 26,
            dmg: this.cfg.ranged.dmg,
            speed: 300,
            source: 'enemy',
            art: 'enemyPea',
          }));
          if (this.el) {
            this.el.classList.add('firing');
            const el = this.el;
            setTimeout(function () { if (el.classList) el.classList.remove('firing'); }, 150);
          }
          sfx('shoot');
        }
        // Walkers keep marching while they spit peas; the Commando plants itself.
        if (this.cfg.ranged.hold) return;
      }
    }

    this.x += speed * dt;
    setPos(this.el, this.x, this.row);

    if (this.x >= MOWER_X) breach(this);
  }

  takeDamage(dmg) {
    if (this.dead) return;
    this.hp -= dmg;
    if (this.el) {
      this.el.classList.add('hit');
      const el = this.el;
      setTimeout(function () { if (el.classList) el.classList.remove('hit'); }, 80);
    }
    if (this.hp <= 0) this.die();
  }

  detonate() {
    for (let i = 0; i < state.defenders.length; i++) {
      if (!state.defenders[i].dead) state.defenders[i].takeDamage(999999);
    }
    const flash = divEl('boom nuke-boom');
    if ($('entities')) $('entities').appendChild(flash);
    setPos(flash, BOARD_W / 2, 2);
    if (typeof flash.remove === 'function') setTimeout(function () { flash.remove(); }, 700);
    showBanner('DOOM SHROOM!', 'Every zombie on the lawn is gone');
    shakeStage();
    sfx('boom');
    this.die();
  }

  applySlow(factor, dur) {
    if (this.dead || this.cfg.giant) return;
    this.slowT = Math.max(this.slowT, dur);
    if (this.el) this.el.classList.add('slowed');
  }

  die() {
    if (this.dead) return;
    this.dead = true;
    state.defeated++;
    if (this.el) {
      this.el.classList.add('dying');
      const el = this.el;
      setTimeout(function () { if (el.remove) el.remove(); }, 480);
    }
  }
}

class Projectile {
  constructor(kind, opts) {
    this.kind = kind;
    this.row = opts.row;
    this.x = opts.x;
    this.dmg = opts.dmg || 0;
    this.slow = opts.slow || 0;
    this.slowDur = opts.slowDur || 0;
    this.source = opts.source || 'defender';
    this.done = false;
    this.boosted = false;

    this.x0 = opts.x0 !== undefined ? opts.x0 : opts.x;
    this.x1 = opts.x1 !== undefined ? opts.x1 : opts.x;
    this.duration = opts.duration || 0.5;
    this.t = 0;

    this.speed = opts.speed || 340;

    let cls = 'proj ' + kind;
    if (kind === 'lob') cls += ' lob';
    if (this.source === 'enemy') cls += ' small';
    this.el = divEl(cls, ART[opts.art] || ART.peaProj);
    if ($('entities')) $('entities').appendChild(this.el);
    setPos(this.el, this.x, this.row, 0);
  }

  update(dt) {
    if (this.done) return;

    if (this.kind === 'lob') {
      this.t += dt;
      const f = Math.min(1, this.t / this.duration);
      this.x = this.x0 + (this.x1 - this.x0) * f;
      const arc = -Math.sin(Math.PI * f) * (40 + Math.abs(this.x1 - this.x0) * 0.08);
      setPos(this.el, this.x, this.row, arc);
      if (f >= 1) this.land();
      return;
    }

    // Shots that pass through a Torch Ghoul come out burning.
    if ((this.kind === 'pea' || this.kind === 'fish') && this.source !== 'enemy' && !this.boosted) {
      for (let i = 0; i < state.defenders.length; i++) {
        const d = state.defenders[i];
        if (d.dead || d.row !== this.row || d.type !== 'torch') continue;
        if (this.x <= d.x + 8 && this.x >= d.x - 30) {
          this.boosted = true;
          this.dmg = Math.round(this.dmg * (d.cfg.torch.mult || 1.8));
          if (this.el) {
            this.el.innerHTML = this.kind === 'fish' ? ART.fireFish : ART.firePea;
            this.el.classList.add('fire');
          }
          break;
        }
      }
    }

    const dir = this.source === 'enemy' ? 1 : -1;
    this.x += dir * this.speed * dt;
    setPos(this.el, this.x, this.row);

    if (this.source === 'enemy') this.hitDefenders();
    else this.hitEnemies();

    if (this.x < -40 || this.x > BOARD_W + 40) this.finish();
  }

  hitEnemies() {
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.dead || e.row !== this.row) continue;
      const reach = (e.cfg.giant ? 46 : 22) + 6;
      if (Math.abs(e.x - this.x) < reach) {
        if (this.kind === 'fish') { this.blowUp(); return; }
        e.takeDamage(this.dmg);
        if (this.slow) e.applySlow(this.slow, this.slowDur);
        sfx('hit');
        this.finish();
        return;
      }
    }
  }

  blowUp() {
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.dead || e.row !== this.row) continue;
      if (Math.abs(e.x - this.x) <= 62) {
        e.takeDamage(this.dmg);
        if (this.slow) e.applySlow(this.slow, this.slowDur);
      }
    }
    const boom = divEl('boom fish-boom');
    if ($('entities')) $('entities').appendChild(boom);
    setPos(boom, this.x, this.row);
    if (typeof boom.remove === 'function') setTimeout(function () { boom.remove(); }, 380);
    shakeStage();
    sfx('boom');

    // Sometimes the fish is carrying something much bigger.
    if (Math.random() < fishNukeChance) {
      for (let j = 0; j < state.enemies.length; j++) {
        if (!state.enemies[j].dead) state.enemies[j].takeDamage(999999);
      }
      const flash = divEl('boom nuke-boom');
      if ($('entities')) $('entities').appendChild(flash);
      setPos(flash, BOARD_W / 2, 2);
      if (typeof flash.remove === 'function') setTimeout(function () { flash.remove(); }, 700);
      showBanner('NUKE FISH!', 'Every plant on the lawn is gone');
      shakeStage();
      sfx('boom');
    }

    this.finish();
  }

  hitDefenders() {
    for (let i = 0; i < state.defenders.length; i++) {
      const d = state.defenders[i];
      if (d.dead || d.row !== this.row) continue;
      if (Math.abs(d.x - this.x) < 26) {
        d.takeDamage(this.dmg);
        sfx('hit');
        this.finish();
        return;
      }
    }
  }

  land() {
    const at = this.x1;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.dead || e.row !== this.row) continue;
      if (Math.abs(e.x - at) <= 36) {
        e.takeDamage(this.dmg);
        if (this.slow) e.applySlow(this.slow, this.slowDur);
      }
    }
    this.finish();
  }

  finish() {
    if (this.done) return;
    this.done = true;
    if (this.el && this.el.remove) this.el.remove();
  }
}

/* ---------------- Brains tokens ---------------- */

function spawnBrainToken(x, row, value) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'brain-token';
  el.innerHTML = ART.brain;
  el.setAttribute('aria-label', 'Collect ' + (value || 25) + ' brains');

  const token = { x: x, row: row, value: value || 25, collected: false, el: el };
  el.addEventListener('click', function () { collectToken(token); });
  if ($('entities')) $('entities').appendChild(el);
  setPos(el, x, row);

  state.tokens.push(token);
  return token;
}

function collectToken(token) {
  if (!token || token.collected) return;
  token.collected = true;
  state.brains += token.value;
  if (token.el && token.el.remove) token.el.remove();
  const i = state.tokens.indexOf(token);
  if (i >= 0) state.tokens.splice(i, 1);
  sfx('collect');
  updateHud();
  updateCards();
}

/* ---------------- Mowers ---------------- */

function launchMower(mower) {
  if (mower.used) return;
  mower.used = true;
  mower.active = true;
  if (mower.el) {
    mower.el.classList.remove('gone');
    mower.el.classList.add('running');
  }
  // Anything already past the porch gets flattened immediately.
  state.enemies.forEach(function (e) {
    if (!e.dead && e.row === mower.row && e.x > BOARD_W * 0.35) e.die();
  });
  sfx('mower');
  shakeStage();
  showToast('Lawnmower! Lane saved — once per lane');
}

function updateMowers(dt) {
  for (let i = 0; i < state.mowers.length; i++) {
    const m = state.mowers[i];
    if (!m.active) continue;
    m.x -= 620 * dt;
    setPos(m.el, m.x, m.row);
    state.enemies.forEach(function (e) {
      if (!e.dead && e.row === m.row && e.x <= m.x + 34 && e.x >= m.x - 60) e.die();
    });
    if (m.x < -70) {
      m.active = false;
      if (m.el) m.el.classList.add('gone');
    }
  }
}

function breach(enemy) {
  const mower = state.mowers[enemy.row];
  if (mower && !mower.used) {
    launchMower(mower);
    return;
  }
  loseGame();
}

/* ============================================================
   Spawning / waves
   ============================================================ */

function spawnEnemy(type, row) {
  // Now and then the nursery sends a Doom Shroom instead.
  if (type !== 'boss' && Math.random() < doomShroomChance) {
    const doom = new Enemy('doom', row);
    state.enemies.push(doom);
    return doom;
  }
  // Every other plant the nursery sends out is a Gargantua Sunflower, and they come in pairs.
  let first = null;
  for (let k = 0; k < 2; k++) {
    const e = new Enemy('boss', row);
    if (k > 0) {
      e.x -= rand(22, 44);
      setPos(e.el, e.x, row, 0);
    }
    state.enemies.push(e);
    if (!first) first = e;
  }
  return first;
}

function spawnAmbientToken() {
  const row = randInt(0, ROWS - 1);
  const x = rand(50, BOARD_W - 190);
  spawnBrainToken(x, row, 25);
}

function startWave(i) {
  state.wave = i;
  state.waveTime = 0;
  state.spawned = 0;
  state.breakT = 0;
  const w = WAVES[i];
  showBanner(w.label.toUpperCase() + ' / ' + WAVES.length, i === WAVES.length - 1 ? 'Something huge is growing…' : 'Plants incoming from the nursery');
  sfx('wave');
  updateHud();
}

function updateWaves(dt) {
  if (state.phase !== 'playing') return;

  if (state.wave < 0) { startWave(0); return; }

  if (state.breakT > 0) {
    state.breakT -= dt;
    if (state.breakT <= 0) startWave(state.wave + 1);
    return;
  }

  const w = WAVES[state.wave];
  if (!w) return;

  state.waveTime += dt;
  while (state.spawned < w.spawns.length && w.spawns[state.spawned].t <= state.waveTime) {
    const s = w.spawns[state.spawned++];
    spawnEnemy(s.type, s.row);
  }

  const lastWave = state.wave === WAVES.length - 1;
  const allSpawned = state.spawned >= w.spawns.length;
  const timedOut = state.waveTime >= (w.duration || 50);

  if (allSpawned && state.enemies.length === 0) {
    if (lastWave) { winGame(); return; }
    if (!state.breakT) {
      state.breakT = 10;
      showBanner('WAVE CLEARED', 'Rebuild — next wave in 10s');
    }
  } else if (allSpawned && timedOut && !lastWave) {
    // Stragglers carry over instead of freezing the wave cycle.
    if (!state.breakT) {
      state.breakT = 10;
      showBanner('WAVE OVER', 'Stragglers incoming — next wave in 10s');
    }
  }
}

function updateAmbient(dt) {
  state.ambientT -= dt;
  if (state.ambientT <= 0) {
    state.ambientT = rand(9, 13);
    spawnAmbientToken();
  }
}

/* ============================================================
   Main loop
   ============================================================ */

function update(dt) {
  if (!state) return;
  if (state.phase !== 'playing') { updateHud(); return; }

  for (const k in state.cd) {
    if (state.cd[k] > 0) state.cd[k] = Math.max(0, state.cd[k] - dt);
  }

  state.defenders.forEach(function (d) { d.update(dt); });
  state.enemies.forEach(function (e) { e.update(dt); });
  state.projectiles.forEach(function (p) { p.update(dt); });
  updateMowers(dt);
  updateAmbient(dt);

  state.defenders = state.defenders.filter(function (d) { return !d.dead; });
  state.enemies = state.enemies.filter(function (e) { return !e.dead; });
  state.projectiles = state.projectiles.filter(function (p) { return !p.done; });

  updateWaves(dt);
  updateHud();
  updateCards();
}

function frame(now) {
  const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.06) : 0;
  lastFrame = now;
  if (!paused && state && state.phase === 'playing') update(dt * gameSpeed);
  requestAnimationFrame(frame);
}

/* ============================================================
   Flow
   ============================================================ */

const INTRO_TITLE = 'Plants vs. Zombies<br><span>REVERSED</span>';
const INTRO_TEXT =
  'The plants are done being eaten. They\'ve put on the browncoats, ' +
  'raised the brain flag, and they\'re marching on <strong>your</strong> house. ' +
  'You\'re the zombie now — pick your defenders, then hold the brains.';
const INTRO_LIST =
  '<li>Click <strong>brain tokens</strong> to collect them.</li>' +
  '<li>Brainblooms fund everything. Cabbage Pults lob left.</li>' +
  '<li>Bucketblocks hold the line. Cherry Bomb Zombie clears a 3×3.</li>' +
  '<li>Survive all 4 waves — the last one brings a Gargantua Sunflower.</li>';

function saveSeeds() {
  try { localStorage.setItem('pvzr-seeds', JSON.stringify(chosenSeeds)); } catch (e) { /* storage may be blocked */ }
}

function loadSeeds() {
  try {
    const raw = JSON.parse(localStorage.getItem('pvzr-seeds'));
    if (!Array.isArray(raw)) return;
    const clean = raw.filter(function (t) { return DEFENDERS[t]; }).slice(0, SEED_SLOTS);
    if (clean.length) chosenSeeds = clean;
  } catch (e) { /* no saved picks */ }
}

function buildLoadout() {
  const grid = $('loadout-grid');
  if (!grid) return;
  grid.innerHTML = '';
  loadoutRefs = {};
  DEFENDER_ORDER.forEach(function (type) {
    const cfg = DEFENDERS[type];
    const btn = document.createElement('button');
    btn.className = 'card pick';
    btn.type = 'button';
    btn.dataset.type = type;
    btn.innerHTML =
      '<span class="card-cost">' + cfg.cost + '</span>' +
      '<span class="card-art">' + ART[cfg.art] + '</span>' +
      '<span class="card-name">' + cfg.name + '</span>';
    btn.addEventListener('click', function () { toggleSeedChoice(type); });
    grid.appendChild(btn);
    loadoutRefs[type] = btn;
  });
  paintLoadout();
}

function paintLoadout() {
  DEFENDER_ORDER.forEach(function (type) {
    const btn = loadoutRefs[type];
    if (!btn) return;
    btn.classList.toggle('selected', chosenSeeds.indexOf(type) >= 0);
  });
  const count = $('loadout-count');
  if (count) count.textContent = chosenSeeds.length + ' / ' + SEED_SLOTS;
  const note = $('loadout-note');
  if (note) {
    if (!note.dataset.sticky) note.textContent = 'Click any zombie to add it · click a gold one to drop it.';
    delete note.dataset.sticky;
  }
}

function setLoadoutNote(msg) {
  const note = $('loadout-note');
  if (!note) return;
  note.textContent = msg;
  note.dataset.sticky = '1';
}

function toggleSeedChoice(type) {
  const i = chosenSeeds.indexOf(type);
  if (i >= 0) {
    if (chosenSeeds.length <= 1) { setLoadoutNote('You need at least one zombie.'); return; }
    chosenSeeds.splice(i, 1);
  } else if (chosenSeeds.length >= SEED_SLOTS) {
    // Slots are full: swap the newest pick out so a click always works.
    const dropped = chosenSeeds.pop();
    chosenSeeds.push(type);
    setLoadoutNote('Swapped ' + DEFENDERS[dropped].name + ' for ' + DEFENDERS[type].name + '.');
  } else {
    chosenSeeds.push(type);
  }
  saveSeeds();
  paintLoadout();
}

function openLoadout() {
  resetGame();
  const overlay = $('overlay');
  if (!overlay) return;
  if ($('overlay-title')) $('overlay-title').innerHTML = INTRO_TITLE;
  if ($('overlay-text')) $('overlay-text').innerHTML = INTRO_TEXT;
  if ($('overlay-list')) {
    $('overlay-list').innerHTML = INTRO_LIST;
    $('overlay-list').classList.add('hidden');
  }
  if ($('loadout')) $('loadout').classList.remove('hidden');
  if ($('overlay-btn')) {
    $('overlay-btn').textContent = 'March on the Lawn';
    $('overlay-btn').disabled = false;
  }
  buildLoadout();
  overlay.classList.remove('hidden');
  updateHud();
}

function startGame() {
  ensureAudio();
  resetGame();
  state.phase = 'playing';
  if ($('overlay')) $('overlay').classList.add('hidden');
  if ($('loadout')) $('loadout').classList.add('hidden');
  if ($('overlay-list')) $('overlay-list').classList.add('hidden');
  startWave(0);
  fitBoard();
  updateHud();
  updateCards();
}

function winGame() {
  if (state.phase !== 'playing') return;
  state.phase = 'won';
  paused = false;
  sfx('win');
  showResult(true);
  updateHud();
}

function loseGame() {
  if (state.phase !== 'playing') return;
  state.phase = 'lost';
  paused = false;
  sfx('lose');
  showResult(false);
  updateHud();
}

function showResult(win) {
  const overlay = $('overlay');
  if (!overlay) return;
  if ($('overlay-title')) {
    $('overlay-title').innerHTML = win
      ? 'BRAINS<br><span>SECURED</span>'
      : 'THE PLANTS GOT<br><span>YOUR BRAINS</span>';
  }
  if ($('overlay-text')) {
    $('overlay-text').innerHTML = win
      ? 'The garden is compost. You flattened <strong>' + state.defeated + '</strong> plants and kept every last brain. The lawn is yours — for now.'
      : 'A peashooter made it to the porch and helped itself to the brain jar. The lawn belongs to the garden now.';
  }
  if ($('overlay-list')) $('overlay-list').classList.add('hidden');
  if ($('loadout')) $('loadout').classList.add('hidden');
  if ($('overlay-btn')) {
    $('overlay-btn').textContent = 'Play Again';
    $('overlay-btn').disabled = false;
  }
  overlay.classList.remove('hidden');
}

function togglePause() {
  if (!state || state.phase !== 'playing') return;
  paused = !paused;
  const btn = $('pause-btn');
  if (btn) {
    btn.textContent = paused ? 'Resume' : 'Pause';
    btn.classList.toggle('paused', paused);
  }
}

function ensureAudio() {
  const ac = audio();
  if (ac && ac.state === 'suspended') {
    try { ac.resume(); } catch (e) { /* ignore */ }
  }
}

/* ============================================================
   UI wiring
   ============================================================ */

function bindUI() {
  const cells = $('cells');
  if (cells) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell ' + ((r + c) % 2 === 0 ? 'light' : 'dark');
        cell.dataset.row = r;
        cell.dataset.col = c;
        cell.addEventListener('click', function () { onCellClick(r, c); });
        cells.appendChild(cell);
      }
    }
  }

  if ($('overlay-btn')) {
    $('overlay-btn').addEventListener('click', function () {
      if (state && (state.phase === 'won' || state.phase === 'lost')) openLoadout();
      else startGame();
    });
  }
  if ($('pause-btn')) $('pause-btn').addEventListener('click', togglePause);
  if ($('restart-btn')) $('restart-btn').addEventListener('click', function () { openLoadout(); });

  if ($('speed')) {
    $('speed').addEventListener('change', function (ev) {
      const v = parseFloat(ev.target.value);
      if (!isNaN(v)) gameSpeed = v;
    });
  }

  if ($('sound-btn')) {
    $('sound-btn').addEventListener('click', function () {
      soundOn = !soundOn;
      $('sound-btn').textContent = soundOn ? '🔊' : '🔇';
      if (soundOn) { ensureAudio(); sfx('collect'); }
    });
  }

  document.addEventListener('keydown', function (ev) {
    if (ev.key === ' ') {
      if (ev.preventDefault) ev.preventDefault();
      togglePause();
      return;
    }
    if (ev.key === 'Escape') { clearSelection(); return; }
    if (/^[1-9]$/.test(ev.key)) {
      const idx = parseInt(ev.key, 10) - 1;
      if (!state) return;
      if (idx < state.seeds.length) selectSeed(state.seeds[idx]);
      else if (idx === state.seeds.length) toggleShovel();
    }
  });

  window.addEventListener('resize', fitBoard);
}

/* ============================================================
   Boot
   ============================================================ */

if (typeof document !== 'undefined' && document.getElementById) {
  loadSeeds();
  bindUI();
  openLoadout();
  fitBoard();
  updateHud();
  requestAnimationFrame(frame);
}
