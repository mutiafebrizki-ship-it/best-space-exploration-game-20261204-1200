// Starlight Survey — shots.js
// One job: stage the game for a screenshot. ?shot=start|play|end&seed=N
// puts the ship, the log and the HUD into a readable, honest state —
// the same states a player reaches by playing, set up directly so a
// headless browser can capture them without input.

import { ANCHOR } from './config.js';
import { completeSurvey, logLine, sellCargo } from './world.js';

function surveySome(state, ids) {
  for (const id of ids) {
    const w = state.worlds.find((x) => x.id === id);
    if (w && !w.surveyed) completeSurvey(state, w);
  }
}

export function stageShot(state, kind) {
  const s = state.ship;
  if (kind === 'start') {
    state.phase = 'title';
    return;
  }
  if (kind === 'play') {
    // Mid-expedition: four worlds surveyed, the ship holding a survey on
    // a fifth, cargo in the hold, fuel spent, log full of discoveries.
    state.phase = 'playing';
    surveySome(state, ['aurelia', 'emberreef', 'brine', 'glimmerdeep']);
    const target = state.worlds.find((w) => w.id === 'cinder');
    s.x = target.x - target.r - 70;
    s.y = target.y - 40;
    s.vx = 12; s.vy = 6;
    s.angle = Math.atan2(target.y - s.y, target.x - s.x);
    s.fuel = 62;
    s.hull = 88;
    s.credits = 96;
    target.scanned = true;
    target.surveyProgress = 0.62;
    state.surveyTarget = target;
    state.scanPing = { x: s.x, y: s.y, t: 0.35 };
    logLine(state, 'SCAN — CINDER: titanium, hasil 15 unit');
    logLine(state, 'SURVEI — GLIMMERDEEP: +13 Xenocrystal');
    logLine(state, 'DOCK — Waypoint Anchor: tangki diisi 40 fuel');
    logLine(state, 'SCAN — BRINE: Helium-3, hasil 14 unit');
    logLine(state, 'SURVEI — AURELIA: +16 Helium-3');
    return;
  }
  if (kind === 'end') {
    // Expedition complete: all ten surveyed, cargo sold, ship home at the
    // Anchor with the victory screen up.
    state.phase = 'won';
    surveySome(state, state.worlds.map((w) => w.id));
    sellCargo(state);
    s.x = ANCHOR.x + 90;
    s.y = ANCHOR.y + 60;
    s.vx = 0; s.vy = 0;
    s.fuel = 34;
    s.hull = 91;
    state.time = 612;
    logLine(state, 'SURVEI SELESAI — JUNO\'S REST: +15 Titanium');
    logLine(state, 'SEMUA DUNIA TERSURVEI — kembali ke Waypoint Anchor!');
    logLine(state, 'DOCK — Waypoint Anchor: kargo terjual +214 cr');
    return;
  }
  state.phase = 'title';
}
