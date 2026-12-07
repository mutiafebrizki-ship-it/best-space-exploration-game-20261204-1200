// Starlight Survey — main.js
// One job: the game loop — read input, move the ship, run scans and
// surveys, dock at the Anchor, decide win/lose, and hand each frame to
// the renderer. All drawing lives in render.js, all state in world.js.

import { ANCHOR, DOCK, RESOURCE_LABEL, SHIP, SURVEY, UPGRADES, VIEW_H, VIEW_W } from './config.js';
import { buildNebulae, buildStarfield } from './random.js';
import {
  buyUpgrade, canDock, completeSurvey, createWorld, distance, hitAsteroid,
  logLine, nearestWorldInSurveyRange, refuel, repair, sellCargo,
} from './world.js';
import { clickedButton, createInput, endFrame, keyDown, keyPressed } from './input.js';
import { createSound } from './sound.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shot = params.get('shot');

const input = createInput(canvas);
const sound = createSound();
const background = {
  stars: buildStarfield(seed, 4200, 3000),
  nebulae: buildNebulae(seed, 4200, 3000),
};

let state = createWorld(seed);
state.upgradesDef = UPGRADES;
if (shot) stageShot(state, shot);

function doScan() {
  const s = state.ship;
  if (s.fuel < 2) {
    logLine(state, 'SCAN GAGAL — fuel kurang dari 2');
    return;
  }
  s.fuel -= 2;
  state.scanPing = { x: s.x, y: s.y, t: 0 };
  sound.scanPing();
  const found = [];
  for (const w of state.worlds) {
    if (!w.scanned && distance(s.x, s.y, w.x, w.y) < s.scanRange + w.r) {
      w.scanned = true;
      found.push(w);
    }
  }
  if (found.length === 0) {
    logLine(state, 'SCAN — tidak ada dunia baru dalam jangkauan');
  } else {
    for (const w of found) {
      logLine(state, `SCAN — ${w.name}: ${RESOURCE_LABEL[w.resource]}, hasil ${w.yield} unit`);
    }
  }
}

function update(dt) {
  const s = state.ship;
  if (state.phase !== 'playing') return;
  state.time += dt;

  // Thrust: steer toward the held direction, burn fuel, drift with inertia.
  const up = keyDown(input, 'w', 'ArrowUp');
  const down = keyDown(input, 's', 'ArrowDown');
  const left = keyDown(input, 'a', 'ArrowLeft');
  const right = keyDown(input, 'd', 'ArrowRight');
  let tx = (right ? 1 : 0) - (left ? 1 : 0);
  let ty = (down ? 1 : 0) - (up ? 1 : 0);
  s.thrusting = false;
  if ((tx !== 0 || ty !== 0) && s.fuel > 0) {
    const len = Math.hypot(tx, ty);
    tx /= len; ty /= len;
    s.angle = Math.atan2(ty, tx);
    const accel = SHIP.thrustAccel * s.thrustMul;
    s.vx += tx * accel * dt;
    s.vy += ty * accel * dt;
    s.fuel = Math.max(0, s.fuel - SHIP.thrustFuelPerSec * dt);
    s.thrusting = true;
    sound.startThrust();
  } else {
    sound.stopThrust();
  }
  const dragF = Math.exp(-SHIP.drag * dt);
  s.vx *= dragF;
  s.vy *= dragF;
  const speed = Math.hypot(s.vx, s.vy);
  if (speed > SHIP.maxSpeed) {
    s.vx = (s.vx / speed) * SHIP.maxSpeed;
    s.vy = (s.vy / speed) * SHIP.maxSpeed;
  }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.x = Math.max(20, Math.min(4180, s.x));
  s.y = Math.max(20, Math.min(2980, s.y));
  if (s.invuln > 0) s.invuln -= dt;

  // Scan ping + popups age.
  if (state.scanPing) {
    state.scanPing.t += dt;
    if (state.scanPing.t > 1.1) state.scanPing = null;
  }
  for (const p of state.popups) p.t += dt;
  state.popups = state.popups.filter((p) => p.t < 2.2);

  // Asteroids drift and collide.
  for (const r of state.asteroids) {
    r.x += r.vx * dt;
    r.y += r.vy * dt;
    r.rot += r.spin * dt;
    if (r.x < 0 || r.x > 4200) r.vx *= -1;
    if (r.y < 0 || r.y > 3000) r.vy *= -1;
    if (distance(s.x, s.y, r.x, r.y) < r.r + SHIP.radius - 2) {
      hitAsteroid(state, r);
      if (state.phase === 'lost') { sound.stopThrust(); sound.crash(); sound.loseDrone(); }
    }
  }
  if (state.phase !== 'playing') return;

  // Survey: hold slow and close to an unscanned-surveyed world.
  const target = nearestWorldInSurveyRange(state);
  if (target) {
    if (state.surveyTarget !== target) {
      state.surveyTarget = target;
      logLine(state, `SURVEI DIMULAI — ${target.name}: tahan posisi…`);
    }
    target.surveyProgress += dt / SURVEY.holdSeconds;
    if (Math.floor(target.surveyProgress * 10) !== Math.floor((target.surveyProgress - dt / SURVEY.holdSeconds) * 10)) {
      sound.surveyTick();
    }
    if (target.surveyProgress >= 1) {
      completeSurvey(state, target);
      state.surveyTarget = null;
      sound.surveyDone();
    }
  } else {
    if (state.surveyTarget) {
      // A survey in progress was broken (drifted out of range or too fast):
      // say so, so the vanishing progress ring is not a mystery.
      if (state.surveyTarget.surveyProgress > 0.15) {
        logLine(state, `SURVEI BATAL — ${state.surveyTarget.name}: kapal menjauh / terlalu cepat, tahan posisi pelan`);
      }
      state.surveyTarget.surveyProgress = 0;
      state.surveyTarget = null;
    }
  }

  // Docking: slow inside the Anchor ring.
  if (canDock(state) && state.surveyedCount < 10) {
    state.phase = 'docked';
    state.dockedAt = state.time;
    s.vx = 0; s.vy = 0;
    sound.stopThrust();
    sound.dockClunk();
    logLine(state, 'DOCK — Waypoint Anchor: selamat datang, pilot.');
  } else if (canDock(state) && state.surveyedCount === 10) {
    state.phase = 'won';
    sound.stopThrust();
    sound.winFanfare();
    logLine(state, 'EKSPEDISI SELESAI — semua dunia tersurvei, Wayfinder pulang.');
  }

  // Stranded: fuel empty while adrift.
  if (s.fuel <= 0 && state.phase === 'playing') {
    state.phase = 'lost';
    state.loseReason = 'Tangki fuel kosong di tengah sektor — Wayfinder terdampar.';
    sound.stopThrust();
    sound.loseDrone();
  }
}

function handleActions() {
  const s = state.ship;
  const btn = clickedButton(input);

  if (state.phase === 'title') {
    if (keyPressed(input, 'Enter') || btn || input.mouse.clicked) {
      state = createWorld(seed);
      state.upgradesDef = UPGRADES;
      state.phase = 'playing';
      sound.unlock();
      logLine(state, 'EKSPEDISI DIMULAI — survei 10 dunia, lalu pulang ke Anchor.');
      logLine(state, 'TIP: scan dulu (SPACE) sebelum membakar fuel ke dunia jauh.');
    }
    return;
  }
  if (state.phase === 'playing') {
    if (keyPressed(input, 'p', 'P', 'Escape')) { state.phase = 'paused'; sound.stopThrust(); return; }
    if (keyPressed(input, 'm', 'M')) { const m = sound.toggleMute(); logLine(state, m ? 'SUARA — mati' : 'SUARA — hidup'); }
    if (keyPressed(input, ' ') || btn === 'scan') doScan();
    return;
  }
  if (state.phase === 'paused') {
    if (keyPressed(input, 'p', 'P', 'Escape', 'Enter')) state.phase = 'playing';
    if (keyPressed(input, 'r', 'R')) restart();
    return;
  }
  if (state.phase === 'docked') {
    if (keyPressed(input, '1')) { const n = refuel(state); if (n > 0) { sound.coin(); logLine(state, `REFUEL — +${Math.round(n)} fuel`); } }
    if (keyPressed(input, '2')) { const n = repair(state); if (n > 0) { sound.coin(); logLine(state, `REPAIR — +${Math.round(n)} hull`); } }
    if (keyPressed(input, '3')) { const v = sellCargo(state); if (v > 0) sound.coin(); }
    if (keyPressed(input, '4') || btn === 'up_tank') buyUpgrade(state, 'tank');
    if (keyPressed(input, '5') || btn === 'up_scanner') buyUpgrade(state, 'scanner');
    if (keyPressed(input, '6') || btn === 'up_engine') buyUpgrade(state, 'engine');
    if (btn === 'refuel') { const n = refuel(state); if (n > 0) { sound.coin(); logLine(state, `REFUEL — +${Math.round(n)} fuel`); } }
    if (btn === 'repair') { const n = repair(state); if (n > 0) { sound.coin(); logLine(state, `REPAIR — +${Math.round(n)} hull`); } }
    if (btn === 'sell') { const v = sellCargo(state); if (v > 0) sound.coin(); }
    if (keyPressed(input, 'Enter', 'Escape')) {
      state.phase = 'playing';
      // Clear of the dock ring on undock, at a fixed spot, so the ship
      // never re-docks on the next frame.
      s.x = ANCHOR.x;
      s.y = ANCHOR.y + 200;
      s.vx = 0; s.vy = 0;
      logLine(state, 'UNDOCK — Wayfinder kembali ke sektor.');
    }
    return;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    if (keyPressed(input, 'r', 'R', 'Enter')) restart();
  }
}

function restart() {
  state = createWorld(seed);
  state.upgradesDef = UPGRADES;
  state.phase = 'playing';
  sound.unlock();
  logLine(state, 'EKSPEDISI BARU — survei 10 dunia, lalu pulang ke Anchor.');
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleActions();
  update(dt);
  render(ctx, state, input, background);
  endFrame(input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Expose the live state for headless play-testing (CDP can drive it).
window.__starlight = {
  get state() { return state; },
  restart,
  doScan,
};
