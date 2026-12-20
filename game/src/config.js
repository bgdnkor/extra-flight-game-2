export const GAME_TITLE = 'CINDERWING';
export const GAME_SUBTITLE = 'FIREBOMBER';

export const BIOMES = [
  {
    id: 'amber-canyon',
    name: 'Amber Pine Canyon',
    short: 'CANYON',
    skyTop: '#24344d',
    skyMid: '#7d4d52',
    skyLow: '#e88b48',
    skyHorizon: '#ffd28c',
    sunColor: '#fff1c7',
    sunGlow: 'rgba(255, 198, 108, 0.55)',
    sunAzimuth: 0.16,
    sunElevation: 0.25,
    hazeColor: 'rgba(246, 174, 104, 0.34)',
    ridgeLayers: ['#594658', '#463b4b', '#333b3b', '#22312d', '#1c241e'],
    canyonWall: '#3b2b25',
    canyonLit: '#8d5636',
    waterTop: '#315463',
    waterMid: '#1f3e4c',
    waterDeep: '#132833',
    waterHighlight: '#ffcf86',
    smokeLit: '#e9ad7c',
    smokeShade: '#4a3d42',
    ambientGlow: 'rgba(255, 134, 58, 0.28)',
    crosswind: 6,
    isNight: false,
  },
  {
    id: 'ashen-nightfront',
    name: 'Ashen Nightfront',
    short: 'NIGHTFRONT',
    skyTop: '#0b1020',
    skyMid: '#1c192b',
    skyLow: '#5e231e',
    skyHorizon: '#e85e24',
    sunColor: '#ff7a33',
    sunGlow: 'rgba(255, 102, 36, 0.42)',
    sunAzimuth: 0.0,
    sunElevation: 0.08,
    hazeColor: 'rgba(214, 78, 32, 0.26)',
    ridgeLayers: ['#291d2b', '#221824', '#1a151e', '#141218', '#0f0d12'],
    canyonWall: '#1b1519',
    canyonLit: '#6b2c1d',
    waterTop: '#201e2b',
    waterMid: '#141520',
    waterDeep: '#0b0c14',
    waterHighlight: '#ff7a36',
    smokeLit: '#d85f32',
    smokeShade: '#211b22',
    ambientGlow: 'rgba(255, 86, 28, 0.38)',
    crosswind: 10,
    isNight: true,
  },
  {
    id: 'glacier-basin',
    name: 'Glacier Basin',
    short: 'GLACIER',
    skyTop: '#162c47',
    skyMid: '#3a5d7c',
    skyLow: '#b59d82',
    skyHorizon: '#f5d9a8',
    sunColor: '#fff5d6',
    sunGlow: 'rgba(248, 224, 168, 0.48)',
    sunAzimuth: -0.14,
    sunElevation: 0.22,
    hazeColor: 'rgba(182, 206, 224, 0.28)',
    ridgeLayers: ['#4f657d', '#3e5369', '#2f4558', '#223644', '#182732'],
    canyonWall: '#314452',
    canyonLit: '#8ba8b8',
    waterTop: '#294c61',
    waterMid: '#1a384b',
    waterDeep: '#102433',
    waterHighlight: '#f7dfad',
    smokeLit: '#d4dce3',
    smokeShade: '#425363',
    ambientGlow: 'rgba(130, 198, 232, 0.2)',
    crosswind: 12,
    isNight: false,
  },
];

export const AIRFRAMES = [
  {
    id: 'cl-415-crimson',
    name: 'Cinderwing Mk.IV',
    short: 'MK.IV CRIMSON',
    fuselage: '#c92e28',
    trim: '#f4e7cf',
    accent: '#2c2524',
    wingTip: '#f2b84b',
    maxSpeed: 215,
    cruiseSpeed: 138,
    turnRate: 1.55,
    hullMax: 100,
    tankMax: 100,
    missilesMax: 8,
  },
  {
    id: 'albatross-gold',
    name: 'Suncrest Tanker',
    short: 'SUNCREST',
    fuselage: '#d97224',
    trim: '#fbf3e0',
    accent: '#232830',
    wingTip: '#d93829',
    maxSpeed: 205,
    cruiseSpeed: 132,
    turnRate: 1.45,
    hullMax: 120,
    tankMax: 125,
    missilesMax: 6,
  },
  {
    id: 'pelican-cobalt',
    name: 'Glacier Scout',
    short: 'GLACIER SCOUT',
    fuselage: '#245d8a',
    trim: '#f5efe6',
    accent: '#1b232b',
    wingTip: '#f08c2e',
    maxSpeed: 230,
    cruiseSpeed: 148,
    turnRate: 1.72,
    hullMax: 90,
    tankMax: 95,
    missilesMax: 10,
  },
  {
    id: 'nightjar-slate',
    name: 'Nightjar Heavy',
    short: 'NIGHTJAR',
    fuselage: '#444b54',
    trim: '#e6b85c',
    accent: '#181a1f',
    wingTip: '#e0452b',
    maxSpeed: 220,
    cruiseSpeed: 142,
    turnRate: 1.5,
    hullMax: 115,
    tankMax: 110,
    missilesMax: 10,
  },
];

export const DIFFICULTIES = [
  { id: 'cadet', name: 'Rookie', enemyDamage: 0.72, fireSpread: 0.8, scoreMult: 0.85 },
  { id: 'veteran', name: 'Veteran', enemyDamage: 1.0, fireSpread: 1.0, scoreMult: 1.0 },
  { id: 'ace', name: 'Smokejumper', enemyDamage: 1.35, fireSpread: 1.25, scoreMult: 1.35 },
];

export const REFITS = [
  { id: 'turbo-props', name: 'Twin-Stage Props', desc: '+12% top speed & climb', stat: 'speed', bonus: 0.12 },
  { id: 'foam-inject', name: 'Foam Injector', desc: '+25% retardant douse power', stat: 'waterPower', bonus: 0.25 },
  { id: 'wide-scoop', name: 'Hydro-Ram Scoops', desc: '+40% lake refill rate', stat: 'scoopRate', bonus: 0.4 },
  { id: 'ceramic-hull', name: 'Ceramic Belly', desc: '+25 max hull integrity', stat: 'hull', bonus: 25 },
  { id: 'heat-sink', name: 'Thermal Radiators', desc: '+30% boost cooling', stat: 'cooling', bonus: 0.3 },
  { id: 'seeker-rack', name: 'Cryo-Rocket Rack', desc: '+4 homing rockets', stat: 'missiles', bonus: 4 },
  { id: 'aileron-trim', name: 'Sport Ailerons', desc: '+15% roll authority', stat: 'turn', bonus: 0.15 },
  { id: 'flare-screen', name: 'Mist Deflector', desc: '+25 max heat-shield', stat: 'shield', bonus: 25 },
  { id: 'ils-optics', name: 'ILS Beacon Optics', desc: 'Wider dock landing margin', stat: 'landing', bonus: 0.3 },
];

export const SORTIES = [
  { id: 0, title: 'Amber Ridge Containment', biomeIndex: 0, fireCount: 5, droneCount: 4, hasBoss: false, freeFlight: false },
  { id: 1, title: 'Canyon Smoke Sweep', biomeIndex: 0, fireCount: 6, droneCount: 6, hasBoss: false, freeFlight: false },
  { id: 2, title: 'Nightfront Intercept', biomeIndex: 1, fireCount: 5, droneCount: 7, hasBoss: false, freeFlight: false },
  { id: 3, title: 'Ember Rig Assault', biomeIndex: 1, fireCount: 4, droneCount: 5, hasBoss: true, freeFlight: false },
  { id: 4, title: 'Glacier Crosswind Drop', biomeIndex: 2, fireCount: 6, droneCount: 6, hasBoss: false, freeFlight: false },
  { id: 5, title: 'Fjord Final Approach', biomeIndex: 2, fireCount: 5, droneCount: 6, hasBoss: true, freeFlight: false },
  { id: 6, title: 'Free Flight Patrol', biomeIndex: 0, fireCount: 4, droneCount: 3, hasBoss: false, freeFlight: true },
];

export function createSeededRng(seed = 42) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
