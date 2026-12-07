// Starlight Survey — world.js
// One job: build the sector state — the ship, the ten named worlds, the
// asteroid belts, the Anchor station — and the rules that change it
// (survey progress, docking, cargo, upgrades).

import {
  ANCHOR, ASTEROID_COUNT, ASTEROID_DAMAGE, DOCK, RESOURCE_VALUE,
  SHIP, SURVEY, UPGRADES, WORLDS,
} from './config.js';
import { makeRng, range } from './random.js';

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function yieldFor(world) {
  // Farther from the Anchor pays more: the rim is worth the fuel.
  const d = distance(world.x, world.y, ANCHOR.x, ANCHOR.y);
  const bonus = Math.round(d / 900);
  return world.baseYield + bonus;
}

export function createWorld(seed) {
  const rng = makeRng(seed * 31 + 5);
  const worlds = WORLDS.map((w) => ({
    ...w,
    yield: yieldFor(w),
    scanned: false,
    surveyed: false,
    surveyProgress: 0,
  }));
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i++) {
    // Belts arc between the Anchor and the outer worlds, never on top of one.
    const angle = rng() * Math.PI * 2;
    const dist = range(rng, 520, 1750);
    const x = ANCHOR.x + Math.cos(angle) * dist;
    const y = ANCHOR.y + Math.sin(angle) * dist * 0.8;
    if (worlds.some((w) => distance(x, y, w.x, w.y) < w.r + 90)) continue;
    if (distance(x, y, ANCHOR.x, ANCHOR.y) < 260) continue;
    asteroids.push({
      x, y,
      r: range(rng, 9, 26),
      vx: range(rng, -14, 14),
      vy: range(rng, -14, 14),
      rot: rng() * Math.PI * 2,
      spin: range(rng, -0.4, 0.4),
      jag: Array.from({ length: 9 }, () => range(rng, 0.75, 1.15)),
    });
  }
  return {
    seed,
    time: 0,
    ship: {
      x: SHIP.startX, y: SHIP.startY,
      vx: 0, vy: 0, angle: -Math.PI / 2,
      fuel: SHIP.fuelStart, fuelMax: SHIP.fuelStart,
      hull: SHIP.hullStart, hullMax: SHIP.hullStart,
      credits: SHIP.creditsStart,
      cargo: { helium3: 0, titanium: 0, xenocrystal: 0 },
      scanRange: 430,
      thrustMul: 1,
      upgrades: [],
      invuln: 0,
      thrusting: false,
    },
    worlds,
    asteroids,
    scanPing: null, // {x, y, t} expanding ring after a scan
    popups: [], // floating "+12 Helium-3" texts {x, y, text, color, t}
    log: [],
    surveyedCount: 0,
    earned: 0, // credits earned from selling, for the end screen
    phase: 'title', // title | playing | paused | docked | won | lost
    loseReason: '',
    dockedAt: 0,
    surveyTarget: null,
  };
}

export function logLine(state, text) {
  state.log.unshift(text);
  if (state.log.length > 9) state.log.length = 9;
}

export function cargoValue(state) {
  const c = state.ship.cargo;
  return c.helium3 * RESOURCE_VALUE.helium3
    + c.titanium * RESOURCE_VALUE.titanium
    + c.xenocrystal * RESOURCE_VALUE.xenocrystal;
}

export function nearestWorldInSurveyRange(state) {
  const s = state.ship;
  for (const w of state.worlds) {
    if (w.surveyed) continue;
    const d = distance(s.x, s.y, w.x, w.y);
    if (d < w.r + SURVEY.holdRadius && Math.hypot(s.vx, s.vy) < SURVEY.maxSpeed) return w;
  }
  return null;
}

export function canDock(state) {
  const s = state.ship;
  return distance(s.x, s.y, ANCHOR.x, ANCHOR.y) < DOCK.radius
    && Math.hypot(s.vx, s.vy) < DOCK.maxSpeed;
}

export function completeSurvey(state, world) {
  const s = state.ship;
  world.surveyed = true;
  world.surveyProgress = 0;
  s.cargo[world.resource] += world.yield;
  state.surveyedCount++;
  state.popups.push({
    x: world.x, y: world.y - world.r - 18,
    text: `+${world.yield} ${world.resource === 'helium3' ? 'Helium-3' : world.resource === 'titanium' ? 'Titanium' : 'Xenocrystal'}`,
    color: '#7dffa8', t: 0,
  });
  logLine(state, `SURVEI SELESAI — ${world.name}: +${world.yield} ${world.resource === 'helium3' ? 'He-3' : world.resource === 'titanium' ? 'Ti' : 'Xeno'}`);
  if (state.surveyedCount === state.worlds.length) {
    logLine(state, 'SEMUA DUNIA TERSURVEI — kembali ke Waypoint Anchor!');
  }
  return world;
}

export function sellCargo(state) {
  const value = cargoValue(state);
  if (value <= 0) return 0;
  state.ship.credits += value;
  state.earned += value;
  state.ship.cargo = { helium3: 0, titanium: 0, xenocrystal: 0 };
  logLine(state, `KARGO TERJUAL — +${value} cr`);
  return value;
}

export function buyUpgrade(state, id) {
  const up = UPGRADES.find((u) => u.id === id);
  const s = state.ship;
  if (!up || s.upgrades.includes(id) || s.credits < up.cost) return false;
  s.credits -= up.cost;
  s.upgrades.push(id);
  up.apply(s);
  if (id === 'tank') s.fuel = s.fuelMax;
  logLine(state, `UPGRADE — ${up.name} terpasang (-${up.cost} cr)`);
  return true;
}

export function refuel(state) {
  const s = state.ship;
  const missing = s.fuelMax - s.fuel;
  if (missing <= 0.5) return 0;
  const afford = Math.floor(s.credits / DOCK.refuelRateCrPerFuel);
  const amount = Math.min(missing, afford);
  if (amount <= 0) return 0;
  s.fuel += amount;
  s.credits -= Math.ceil(amount * DOCK.refuelRateCrPerFuel);
  return amount;
}

export function repair(state) {
  const s = state.ship;
  const missing = s.hullMax - s.hull;
  if (missing <= 0.5) return 0;
  const afford = Math.floor(s.credits / DOCK.repairRateCrPerHull);
  const amount = Math.min(missing, afford);
  if (amount <= 0) return 0;
  s.hull += amount;
  s.credits -= Math.ceil(amount * DOCK.repairRateCrPerHull);
  return amount;
}

export function hitAsteroid(state, rock) {
  const s = state.ship;
  if (s.invuln > 0) return;
  s.hull -= ASTEROID_DAMAGE;
  s.invuln = 1.2;
  // Bounce away from the rock.
  const d = distance(s.x, s.y, rock.x, rock.y) || 1;
  s.vx = ((s.x - rock.x) / d) * 160;
  s.vy = ((s.y - rock.y) / d) * 160;
  logLine(state, `TABRAKAN ASTEROID — hull -${ASTEROID_DAMAGE}`);
  if (s.hull <= 0) {
    s.hull = 0;
    state.phase = 'lost';
    state.loseReason = 'Hull SS Wayfinder hancur di sabuk asteroid.';
  }
}
