// Starlight Survey — render.js
// One job: everything the player sees — the sector, the ship, the worlds,
// the HUD (fuel / hull / cargo / log), the minimap and every screen
// (title, dock, pause, win, lose). All art is drawn in code.

import {
  ANCHOR, DOCK, RESOURCE_COLOR, RESOURCE_LABEL, RESOURCE_VALUE,
  UI, VIEW_H, VIEW_W, WORLD_H, WORLD_W,
} from './config.js';
import { cargoValue, distance } from './world.js';
import { hoverButton, registerButton } from './input.js';

function bar(ctx, x, y, w, h, frac, color, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 6, y + h / 2 + 0.5);
}

function drawNebulaAndStars(ctx, cam, stars, nebulae, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#050914');
  g.addColorStop(0.55, '#0a1026');
  g.addColorStop(1, '#120a24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  for (const n of nebulae) {
    const sx = n.x - cam.x;
    const sy = n.y - cam.y;
    if (sx < -n.r || sx > VIEW_W + n.r || sy < -n.r || sy > VIEW_H + n.r) continue;
    const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    rg.addColorStop(0, n.color + '00');
    ctx.globalAlpha = n.alpha;
    ctx.fillStyle = n.color;
    ctx.beginPath();
    ctx.arc(sx, sy, n.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  for (const st of stars) {
    const par = 1 - st.layer * 0.18;
    const sx = ((st.x * par - cam.x * par) % WORLD_W + WORLD_W) % WORLD_W - 40;
    const sy = ((st.y * par - cam.y * par) % WORLD_H + WORLD_H) % WORLD_H - 40;
    if (sx < -4 || sx > VIEW_W + 4 || sy < -4 || sy > VIEW_H + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.4 + st.tw);
    ctx.globalAlpha = tw * (0.5 + st.layer * 0.25);
    ctx.fillStyle = st.warm ? '#ffd9a0' : '#dfeaff';
    ctx.beginPath();
    ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawWorld(ctx, cam, w, time) {
  const x = w.x - cam.x;
  const y = w.y - cam.y;
  if (x < -w.r - 160 || x > VIEW_W + w.r + 160 || y < -w.r - 120 || y > VIEW_H + w.r + 120) return;

  // Atmosphere glow.
  const glow = ctx.createRadialGradient(x, y, w.r * 0.7, x, y, w.r * 1.7);
  glow.addColorStop(0, w.c1 + '33');
  glow.addColorStop(1, w.c1 + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, w.r * 1.7, 0, Math.PI * 2);
  ctx.fill();

  // Body.
  const body = ctx.createRadialGradient(x - w.r * 0.35, y - w.r * 0.4, w.r * 0.1, x, y, w.r);
  body.addColorStop(0, w.c1);
  body.addColorStop(1, w.c2);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, w.r, 0, Math.PI * 2);
  ctx.fill();

  // Surface character by kind.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, w.r, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 3;
  if (w.kind === 'gas' || w.kind === 'ringed') {
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(x, y + i * w.r * 0.32, w.r * 1.05, w.r * 0.16, 0.12, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (w.kind === 'ocean') {
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.ellipse(x - w.r * 0.3, y - w.r * 0.25, w.r * 0.4, w.r * 0.2, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + w.r * 0.35, y + w.r * 0.3, w.r * 0.3, w.r * 0.16, 0.4, 0, Math.PI * 2); ctx.fill();
  } else if (w.kind === 'volcanic' || w.kind === 'crystal' || w.kind === 'storm') {
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    for (let i = 0; i < 5; i++) {
      const a = i * 1.256 + 0.4;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * w.r * 0.5, y + Math.sin(a) * w.r * 0.45, w.r * (0.12 + (i % 2) * 0.07), 0, Math.PI * 2);
      ctx.fill();
    }
    if (w.kind === 'volcanic') {
      ctx.fillStyle = 'rgba(255,180,60,0.85)';
      ctx.beginPath(); ctx.arc(x - w.r * 0.2, y + w.r * 0.15, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + w.r * 0.3, y - w.r * 0.3, 3, 0, Math.PI * 2); ctx.fill();
    }
    if (w.kind === 'crystal') {
      ctx.fillStyle = 'rgba(230,200,255,0.8)';
      ctx.beginPath(); ctx.moveTo(x - 8, y + 6); ctx.lineTo(x - 2, y - 14); ctx.lineTo(x + 4, y + 6); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 10, y + 12); ctx.lineTo(x + 16, y - 4); ctx.lineTo(x + 22, y + 12); ctx.closePath(); ctx.fill();
    }
  } else if (w.kind === 'ice' || w.kind === 'desert') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x - w.r * 0.8, y - w.r * 0.5 + i * w.r * 0.5);
      ctx.lineTo(x + w.r * 0.8, y - w.r * 0.2 + i * w.r * 0.4);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Ring for the ringed world.
  if (w.kind === 'ringed') {
    ctx.strokeStyle = 'rgba(220,190,110,0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(x, y, w.r * 1.7, w.r * 0.42, -0.28, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (w.kind === 'belt') {
    ctx.fillStyle = '#8a6a44';
    for (let i = 0; i < 14; i++) {
      const a = i * 0.45;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * w.r * 1.35, y + Math.sin(a) * w.r * 1.35, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Survey ring while the ship holds a survey here.
  if (w.surveyProgress > 0 && !w.surveyed) {
    ctx.strokeStyle = 'rgba(125,255,168,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, w.r + 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * w.surveyProgress);
    ctx.stroke();
    ctx.fillStyle = '#7dffa8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`SURVEI ${Math.round(w.surveyProgress * 100)}%`, x, y - w.r - 26);
  }

  // Name + status.
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const label = w.surveyed ? `✓ ${w.name}` : w.scanned ? `${w.name} — ${RESOURCE_LABEL[w.resource]} ×${w.yield}` : `${w.name} — ???`;
  ctx.fillStyle = w.surveyed ? '#7dffa8' : w.scanned ? '#ffd166' : '#c7d8ea';
  ctx.fillText(label, x, y + w.r + 20);
  if (w.scanned && !w.surveyed) {
    ctx.fillStyle = 'rgba(255,209,102,0.75)';
    ctx.beginPath();
    ctx.arc(x, y + w.r + 34, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Survey radius hint when scanned.
  if (w.scanned && !w.surveyed) {
    ctx.strokeStyle = 'rgba(125,255,168,0.28)';
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, w.r + 96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawAnchorStation(ctx, cam, state, time) {
  const x = ANCHOR.x - cam.x;
  const y = ANCHOR.y - cam.y;
  const pulse = 0.5 + 0.5 * Math.sin(time * 2);
  const glow = ctx.createRadialGradient(x, y, 10, x, y, ANCHOR.r * 2.4);
  glow.addColorStop(0, `rgba(127,231,255,${0.20 + pulse * 0.12})`);
  glow.addColorStop(1, 'rgba(127,231,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, ANCHOR.r * 2.4, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = 'rgba(127,231,255,0.5)';
  ctx.setLineDash([4, 10]);
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y, DOCK.radius, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);

  // Rotating ring station.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.25);
  ctx.strokeStyle = '#9fc6de';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, ANCHOR.r * 0.72, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#c9d4e6';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * ANCHOR.r * 0.72, Math.sin(a) * ANCHOR.r * 0.72, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#e8f4ff';
  ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0a2036';
  ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();

  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7fe7ff';
  ctx.fillText('WAYPOINT ANCHOR — STASIUN', x, y + ANCHOR.r + 22);
  ctx.fillStyle = '#8fb0c9';
  ctx.font = '11px monospace';
  ctx.fillText('dock: terbang pelan ke dalam cincin', x, y + ANCHOR.r + 38);
}

function drawAsteroids(ctx, cam, state) {
  ctx.fillStyle = '#7d6a55';
  ctx.strokeStyle = '#4a3d2e';
  ctx.lineWidth = 1.5;
  for (const r of state.asteroids) {
    const x = r.x - cam.x;
    const y = r.y - cam.y;
    if (x < -40 || x > VIEW_W + 40 || y < -40 || y > VIEW_H + 40) continue;
    ctx.beginPath();
    for (let i = 0; i < r.jag.length; i++) {
      const a = (i / r.jag.length) * Math.PI * 2 + r.rot;
      const rr = r.r * r.jag[i];
      if (i === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawShip(ctx, cam, state, time) {
  const s = state.ship;
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(s.angle + Math.PI / 2);
  if (s.invuln > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  // Engine flame.
  if (s.thrusting) {
    const flick = 14 + Math.random() * 10;
    const fg = ctx.createLinearGradient(0, 10, 0, 10 + flick + 14);
    fg.addColorStop(0, 'rgba(255,220,120,0.95)');
    fg.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(0, 10 + flick + 12);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a survey skiff silhouette — dart nose, swept wings, tail fins.
  ctx.fillStyle = '#dfe9f5';
  ctx.strokeStyle = '#5d7a94';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(7, 6);
  ctx.lineTo(15, 12);
  ctx.lineTo(6, 10);
  ctx.lineTo(0, 6);
  ctx.lineTo(-6, 10);
  ctx.lineTo(-15, 12);
  ctx.lineTo(-7, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7fe7ff';
  ctx.beginPath();
  ctx.arc(0, -7, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Velocity drift line.
  const speed = Math.hypot(s.vx, s.vy);
  if (speed > 40) {
    ctx.strokeStyle = 'rgba(127,231,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - (s.vx / speed) * 22, y - (s.vy / speed) * 22);
    ctx.lineTo(x - (s.vx / speed) * (22 + speed * 0.12), y - (s.vy / speed) * (22 + speed * 0.12));
    ctx.stroke();
  }
}

function drawScanPing(ctx, cam, state) {
  const p = state.scanPing;
  if (!p) return;
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  const prog = p.t / 1.1;
  ctx.strokeStyle = `rgba(127,231,255,${0.9 * (1 - prog)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 30 + prog * state.ship.scanRange, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPopups(ctx, cam, state) {
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  for (const p of state.popups) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / 2.2);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x - cam.x, p.y - cam.y - p.t * 22);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state, input) {
  const s = state.ship;
  // Top-left resource panel.
  ctx.fillStyle = UI.panel;
  ctx.fillRect(14, 12, 300, 132);
  ctx.strokeStyle = UI.panelBorder;
  ctx.lineWidth = 1;
  ctx.strokeRect(14.5, 12.5, 300, 132);
  ctx.fillStyle = UI.accent;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('SS WAYFINDER — VELA DRIFT', 24, 30);
  bar(ctx, 24, 40, 280, 18, s.fuel / s.fuelMax, s.fuel < 25 ? UI.danger : '#ffb347', 'FUEL', `${Math.ceil(s.fuel)} / ${s.fuelMax}`);
  bar(ctx, 24, 62, 280, 18, s.hull / s.hullMax, s.hull < 30 ? UI.danger : '#7dffa8', 'HULL', `${Math.ceil(s.hull)} / ${s.hullMax}`);
  ctx.fillStyle = UI.text;
  ctx.font = '12px monospace';
  ctx.textAlign = 'left'; // bar() above leaves textAlign as 'right'
  const c = s.cargo;
  ctx.fillText(`KARGO  He-3 ${c.helium3}   Ti ${c.titanium}   Xeno ${c.xenocrystal}`, 24, 98);
  ctx.fillText(`KREDIT  ${s.credits} cr   ·   nilai kargo ${cargoValue(state)} cr`, 24, 116);
  ctx.fillStyle = s.surveyedCount === 10 ? UI.good : UI.gold;
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`SURVEI  ${state.surveyedCount} / 10 dunia`, 24, 136);

  // Scan button (bottom-right) — clickable, also SPACE.
  const bx = VIEW_W - 150;
  const by = VIEW_H - 64;
  registerButton(input, 'scan', bx, by, 128, 44);
  const hov = hoverButton(input, 'scan');
  ctx.fillStyle = hov ? 'rgba(127,231,255,0.35)' : 'rgba(127,231,255,0.16)';
  ctx.fillRect(bx, by, 128, 44);
  ctx.strokeStyle = UI.accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bx + 0.5, by + 0.5, 128, 44);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('◉ SCAN', bx + 64, by + 22);
  ctx.font = '10px monospace';
  ctx.fillStyle = UI.dim;
  ctx.fillText('[SPACE]  −2 fuel', bx + 64, by + 37);

  // Controls hint.
  ctx.fillStyle = 'rgba(8,18,34,0.7)';
  ctx.fillRect(14, VIEW_H - 34, 560, 22);
  ctx.fillStyle = UI.dim;
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('WASD / panah: thrust    SPACE: scan    P: jeda    M: suara    R: main lagi', 22, VIEW_H - 19);

  // Low-fuel warning.
  if (s.fuel < 25 && state.phase === 'playing') {
    ctx.fillStyle = Math.floor(state.time * 4) % 2 === 0 ? UI.danger : '#ff9a9a';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ FUEL RENDAH — kembali ke Anchor untuk refuel', VIEW_W / 2, 34);
  }
  if (state.surveyedCount === 10 && state.phase === 'playing') {
    ctx.fillStyle = UI.good;
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('★ SEMUA DUNIA TERSURVEI — kembali & dock di Waypoint Anchor ★', VIEW_W / 2, 34);
  }
}

function drawMinimap(ctx, state) {
  const mw = 168;
  const mh = Math.round((mw * WORLD_H) / WORLD_W);
  const mx = VIEW_W - mw - 14;
  const my = 12;
  ctx.fillStyle = 'rgba(8,18,34,0.82)';
  ctx.fillRect(mx, my, mw, mh + 18);
  ctx.strokeStyle = UI.panelBorder;
  ctx.strokeRect(mx + 0.5, my + 0.5, mw, mh + 18);
  const sx = (x) => mx + (x / WORLD_W) * mw;
  const sy = (y) => my + (y / WORLD_H) * mh;
  ctx.fillStyle = '#7fe7ff';
  ctx.beginPath(); ctx.arc(sx(ANCHOR.x), sy(ANCHOR.y), 3, 0, Math.PI * 2); ctx.fill();
  for (const w of state.worlds) {
    ctx.fillStyle = w.surveyed ? '#7dffa8' : w.scanned ? '#ffd166' : '#5f7d99';
    ctx.beginPath(); ctx.arc(sx(w.x), sy(w.y), w.surveyed ? 3.4 : 2.6, 0, Math.PI * 2); ctx.fill();
  }
  const s = state.ship;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), 6, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = UI.dim;
  ctx.font = '10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PETA SEKTOR', mx + mw / 2, my + mh + 13);
}

function drawLogPanel(ctx, state) {
  const lh = 22 + state.log.length * 17;
  const ly = VIEW_H - 34 - lh - 10;
  ctx.fillStyle = 'rgba(8,18,34,0.78)';
  ctx.fillRect(14, ly, 430, lh);
  ctx.strokeStyle = UI.panelBorder;
  ctx.strokeRect(14.5, ly + 0.5, 430, lh);
  ctx.fillStyle = UI.accent;
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('LOG PENEMUAN', 24, ly + 16);
  ctx.font = '11px monospace';
  state.log.forEach((line, i) => {
    ctx.fillStyle = i === 0 ? '#ffffff' : UI.dim;
    ctx.fillText(line.slice(0, 62), 24, ly + 36 + i * 17);
  });
  if (state.log.length === 0) {
    ctx.fillStyle = UI.dim;
    ctx.fillText('Belum ada penemuan — terbang & tekan SPACE untuk scan.', 24, ly + 36);
  }
}

function drawCenterPanel(ctx, title, lines, accent) {
  const w = 560;
  const h = 120 + lines.length * 26;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = 'rgba(5,12,24,0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = accent || UI.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = accent || UI.accent;
  ctx.font = 'bold 30px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW_W / 2, y + 52);
  ctx.font = '14px monospace';
  ctx.fillStyle = UI.text;
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, y + 92 + i * 26));
}

function drawTitleScreen(ctx, state) {
  ctx.fillStyle = 'rgba(3,7,16,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('— SEKTOR VELA DRIFT · TAHUN 2187 —', VIEW_W / 2, 128);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px monospace';
  ctx.fillText('STARLIGHT', VIEW_W / 2, 200);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 64px monospace';
  ctx.fillText('SURVEY', VIEW_W / 2, 268);
  ctx.fillStyle = UI.text;
  ctx.font = '16px monospace';
  ctx.fillText('Pilot kapal survei SS Wayfinder. Survei 10 dunia, kumpulkan', VIEW_W / 2, 312);
  ctx.fillText('Helium-3, titanium & xenocrystal — lalu pulang ke Anchor.', VIEW_W / 2, 336);
  ctx.fillStyle = UI.dim;
  ctx.font = '13px monospace';
  ctx.fillText('WASD / panah — thrust & drift   ·   SPACE — scan (bayar fuel)', VIEW_W / 2, 384);
  ctx.fillText('Tahan posisi dekat planet untuk survei   ·   Dock di Anchor: refuel, repair, upgrade', VIEW_W / 2, 406);
  ctx.fillText('Fuel habis atau hull hancur = ekspedisi gagal.', VIEW_W / 2, 428);
  const blink = Math.floor(state.time * 1.6) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#7dffa8';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('▶  TEKAN ENTER ATAU KLIK UNTUK MELUNCUR', VIEW_W / 2, 486);
  }
  ctx.fillStyle = UI.dim;
  ctx.font = '11px monospace';
  ctx.fillText('Game orisinal — art & suara digambar/disintesis di dalam kode.', VIEW_W / 2, VIEW_H - 24);
}

function drawDockPanel(ctx, state, input) {
  const s = state.ship;
  const w = 620;
  const h = 400;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = 'rgba(5,12,24,0.94)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = UI.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = UI.accent;
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('WAYPOINT ANCHOR — DOCKED', VIEW_W / 2, y + 40);
  ctx.fillStyle = UI.text;
  ctx.font = '13px monospace';
  ctx.fillText(`Fuel ${Math.ceil(s.fuel)}/${s.fuelMax}   ·   Hull ${Math.ceil(s.hull)}/${s.hullMax}   ·   Kredit ${s.credits} cr   ·   Nilai kargo ${cargoValue(state)} cr`, VIEW_W / 2, y + 66);

  const rows = [
    { id: 'refuel', key: '1', label: `ISI FUEL PENUH  —  ${Math.ceil((s.fuelMax - s.fuel) * 0.5)} cr`, enabled: s.fuel < s.fuelMax - 0.5 && s.credits >= 1 },
    { id: 'repair', key: '2', label: `REPAIR HULL PENUH  —  ${Math.ceil((s.hullMax - s.hull) * 0.5)} cr`, enabled: s.hull < s.hullMax - 0.5 && s.credits >= 1 },
    { id: 'sell', key: '3', label: `JUAL KARGO  —  +${cargoValue(state)} cr`, enabled: cargoValue(state) > 0 },
  ];
  let ry = y + 92;
  for (const row of rows) {
    registerButton(input, row.id, x + 30, ry, w - 60, 36);
    ctx.fillStyle = hoverButton(input, row.id) && row.enabled ? 'rgba(127,231,255,0.3)' : row.enabled ? 'rgba(127,231,255,0.12)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(x + 30, ry, w - 60, 36);
    ctx.strokeStyle = row.enabled ? UI.panelBorder : 'rgba(255,255,255,0.12)';
    ctx.strokeRect(x + 30.5, ry + 0.5, w - 60, 36);
    ctx.fillStyle = row.enabled ? '#eaf6ff' : '#5f7d99';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`[${row.key}]  ${row.label}`, x + 46, ry + 23);
    ry += 46;
  }
  ctx.fillStyle = UI.gold;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('UPGRADE:', x + 30, ry + 8);
  ry += 20;
  const ups = [
    { id: 'tank', key: '4' }, { id: 'scanner', key: '5' }, { id: 'engine', key: '6' },
  ];
  for (const u of ups) {
    const def = state.upgradesDef.find((d) => d.id === u.id);
    const owned = s.upgrades.includes(u.id);
    const afford = s.credits >= def.cost;
    registerButton(input, `up_${u.id}`, x + 30, ry, w - 60, 30);
    ctx.fillStyle = owned ? 'rgba(125,255,168,0.15)' : hoverButton(input, `up_${u.id}`) && afford ? 'rgba(127,231,255,0.3)' : 'rgba(127,231,255,0.08)';
    ctx.fillRect(x + 30, ry, w - 60, 30);
    ctx.strokeStyle = owned ? '#7dffa8' : UI.panelBorder;
    ctx.strokeRect(x + 30.5, ry + 0.5, w - 60, 30);
    ctx.fillStyle = owned ? '#7dffa8' : afford ? '#eaf6ff' : '#5f7d99';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`[${u.key}]  ${def.name} — ${def.desc}  ·  ${owned ? 'TERPASANG' : `${def.cost} cr`}`, x + 46, ry + 20);
    ry += 38;
  }
  ctx.fillStyle = UI.dim;
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ENTER / klik di luar panel — lepas dock & lanjut terbang', VIEW_W / 2, y + h - 16);
}

function drawEndScreen(ctx, state) {
  const s = state.ship;
  if (state.phase === 'won') {
    const mins = Math.floor(state.time / 60);
    const secs = Math.floor(state.time % 60);
    drawCenterPanel(ctx, '★ EKSPEDISI SELESAI ★', [
      `Semua 10 dunia tersurvei — SS Wayfinder pulang ke Anchor.`,
      `Waktu: ${mins}:${String(secs).padStart(2, '0')}   ·   Kredit hasil jualan: ${state.earned} cr`,
      `Fuel tersisa ${Math.ceil(s.fuel)}   ·   Hull ${Math.ceil(s.hull)}%`,
      '',
      'Tekan R untuk ekspedisi baru.',
    ], UI.good);
  } else {
    drawCenterPanel(ctx, 'EKSPEDISI GAGAL', [
      state.loseReason,
      `Dunia tersurvei: ${state.surveyedCount} / 10   ·   Kredit: ${s.credits} cr`,
      '',
      'Tekan R untuk mencoba lagi.',
    ], UI.danger);
  }
}

// The camera keeps the ship centred, clamped inside the sector.
export function computeCamera(state) {
  const s = state.ship;
  return {
    x: Math.max(0, Math.min(WORLD_W - VIEW_W, s.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(WORLD_H - VIEW_H, s.y - VIEW_H / 2)),
  };
}

export function render(ctx, state, input, background) {
  const cam = computeCamera(state);
  drawNebulaAndStars(ctx, cam, background.stars, background.nebulae, state.time);
  for (const w of state.worlds) drawWorld(ctx, cam, w, state.time);
  drawAnchorStation(ctx, cam, state, state.time);
  drawAsteroids(ctx, cam, state);
  drawShip(ctx, cam, state, state.time);
  drawScanPing(ctx, cam, state);
  drawPopups(ctx, cam, state);

  if (state.phase === 'playing' || state.phase === 'paused' || state.phase === 'docked') {
    drawHud(ctx, state, input);
    drawMinimap(ctx, state);
    drawLogPanel(ctx, state);
  }
  if (state.phase === 'title') drawTitleScreen(ctx, state);
  if (state.phase === 'paused') {
    drawCenterPanel(ctx, 'JEDA', ['Ekspedisi dijeda.', 'P — lanjut terbang', 'R — mulai dari awal'], UI.accent);
  }
  if (state.phase === 'docked') drawDockPanel(ctx, state, input);
  if (state.phase === 'won' || state.phase === 'lost') drawEndScreen(ctx, state);
}
