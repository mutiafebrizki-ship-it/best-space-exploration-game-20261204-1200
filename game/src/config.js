// Starlight Survey — config.js
// One job: every tunable number and every named world in the sector.
// Nothing here is read from anywhere else; the sector is fixed by design,
// the random parts (stars, asteroids) are seeded in random.js.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const WORLD_W = 4200;
export const WORLD_H = 3000;

// Waypoint Anchor — the survey station at the heart of Vela Drift.
export const ANCHOR = { x: 2100, y: 1500, r: 46 };

export const SHIP = {
  startX: ANCHOR.x,
  startY: ANCHOR.y + 260, // outside the dock ring (150) so a fresh run never auto-docks
  radius: 14,
  thrustAccel: 300, // px per second squared while a thrust key is held
  turnRate: 5.2, // radians per second (ship steers toward thrust direction)
  drag: 0.22, // velocity retained per second is exp(-drag * dt)
  maxSpeed: 460,
  thrustFuelPerSec: 3.0,
  scanFuelCost: 2,
  fuelStart: 100,
  hullStart: 100,
  creditsStart: 40,
};

export const SCAN = {
  baseRange: 430,
  upgradedRange: 640,
  pingDurationSec: 1.1,
};

export const SURVEY = {
  holdSeconds: 3.5,
  holdRadius: 96, // extra px beyond a world's radius where surveying works
  maxSpeed: 70, // must be drifting slower than this to hold a survey
};

export const DOCK = {
  radius: 150,
  maxSpeed: 90,
  refuelRateCrPerFuel: 0.5, // 1 credit buys 2 fuel
  repairRateCrPerHull: 0.5, // 1 credit buys 2 hull
};

export const UPGRADES = [
  { id: 'tank', name: 'TANK BESAR', desc: '+60 max fuel', cost: 120, apply: (s) => { s.fuelMax += 60; } },
  { id: 'scanner', name: 'SCANNER JAUH', desc: 'scan +50% range', cost: 100, apply: (s) => { s.scanRange = SCAN.upgradedRange; } },
  { id: 'engine', name: 'ENGINE MK-II', desc: '+35% thrust', cost: 140, apply: (s) => { s.thrustMul = 1.35; } },
];

// Credit value of one cargo unit, by resource.
export const RESOURCE_VALUE = { helium3: 6, titanium: 9, xenocrystal: 16 };
export const RESOURCE_LABEL = { helium3: 'Helium-3', titanium: 'Titanium', xenocrystal: 'Xenocrystal' };
export const RESOURCE_COLOR = { helium3: '#7fe7ff', titanium: '#c9d4e6', xenocrystal: '#d98cff' };

// The ten named worlds of Vela Drift. Yield grows with distance from the
// Anchor, so the far rim pays for the fuel it costs to reach.
export const WORLDS = [
  { id: 'aurelia', name: 'AURELIA', kind: 'gas', x: 700, y: 620, r: 66, c1: '#e8b34b', c2: '#8a5a1d', resource: 'helium3', baseYield: 14, desc: 'Raksasa gas berawan emas — Helium-3 melimpah di lapisan atasnya.' },
  { id: 'brine', name: 'BRINE', kind: 'ocean', x: 3350, y: 520, r: 52, c1: '#2e86d8', c2: '#0b3d66', resource: 'helium3', baseYield: 12, desc: 'Dunia samudra biru dalam; gelembung Helium-3 naik dari palungnya.' },
  { id: 'cinder', name: 'CINDER', kind: 'volcanic', x: 880, y: 2450, r: 46, c1: '#e2572b', c2: '#4a1206', resource: 'titanium', baseYield: 13, desc: 'Bola lava retak — lempeng titanium murni membeku di alirannya.' },
  { id: 'duskfall', name: 'DUSKFALL', kind: 'ice', x: 3520, y: 2520, r: 50, c1: '#bfe6f2', c2: '#4d7d99', resource: 'xenocrystal', baseYield: 10, desc: 'Gletser abadi; kristal xeno tumbuh di gua es bawah permukaan.' },
  { id: 'emberreef', name: 'EMBER REEF', kind: 'belt', x: 1950, y: 380, r: 40, c1: '#b0723a', c2: '#5e3a17', resource: 'titanium', baseYield: 11, desc: 'Sisa planet yang hancur — sabuk puing kaya titanium.' },
  { id: 'farlight', name: 'FARLIGHT', kind: 'desert', x: 3920, y: 1520, r: 48, c1: '#d8a05e', c2: '#7a4a22', resource: 'helium3', baseYield: 13, desc: 'Gurun jingga di tepi sektor; cadangan Helium-3 di bawah bukit pasir.' },
  { id: 'glimmerdeep', name: 'GLIMMERDEEP', kind: 'crystal', x: 300, y: 1520, r: 44, c1: '#9a6ee8', c2: '#3c1f78', resource: 'xenocrystal', baseYield: 11, desc: 'Kawah kristal ungu yang berpendar dalam gelap.' },
  { id: 'holloway', name: 'HOLLOWAY', kind: 'ringed', x: 2620, y: 2720, r: 58, c1: '#c9b458', c2: '#6e5c1c', resource: 'helium3', baseYield: 12, desc: 'Planet bercincin debu emas; Helium-3 terperangkap di cincinnya.' },
  { id: 'iridia', name: 'IRIDIA', kind: 'storm', x: 1480, y: 1950, r: 42, c1: '#5ec9a7', c2: '#144d3c', resource: 'xenocrystal', baseYield: 10, desc: 'Badai hijau zamrud tanpa henti; kristal xeno di mata badai.' },
  { id: 'junosrest', name: "JUNO'S REST", kind: 'verdant', x: 3150, y: 1180, r: 54, c1: '#58b368', c2: '#1d5c2e', resource: 'titanium', baseYield: 12, desc: 'Satu-satunya dunia hijau di sektor ini — hutan titanium di lembahnya.' },
];

export const ASTEROID_COUNT = 26;
export const ASTEROID_DAMAGE = 12;

// Colours for the interface fiction (survey-ship console).
export const UI = {
  panel: 'rgba(8, 18, 34, 0.82)',
  panelBorder: 'rgba(126, 231, 255, 0.35)',
  text: '#d8ecff',
  dim: '#8fb0c9',
  accent: '#7fe7ff',
  gold: '#ffd166',
  danger: '#ff6b6b',
  good: '#7dffa8',
};
