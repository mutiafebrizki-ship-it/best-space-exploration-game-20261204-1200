// Starlight Survey — main.ts (Node 22, standard library only)
// Hands the entry in: copies this repository's game/ and screenshots/ to
// /output (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
//
// Run it locally before submitting:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// What this program adds over a bare copy: a pre-flight pass that fails
// fast with one clear line when the entry is incomplete (a missing
// game/index.html or an empty screenshots/ folder), and a run summary
// after the dossier is written so a local run shows what was handed in.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const GAME_DIR = join(here, 'game');
const SHOTS_DIR = join(here, 'screenshots');

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// ---- pre-flight: fail fast, one clear line per missing piece ----
const preflight: string[] = [];
if (!existsSync(join(GAME_DIR, 'index.html'))) {
  preflight.push('game/index.html is missing — the page a browser opens must sit at game/\'s root');
}
if (!existsSync(join(here, 'vendor', 'makefun-game.ts'))) {
  preflight.push('vendor/makefun-game.ts is missing — copy it unchanged from the kit');
}
if (!existsSync(SHOTS_DIR)) {
  preflight.push('screenshots/ is missing — it holds the 3 screenshots of the game');
} else {
  const shots = readdirSync(SHOTS_DIR).filter((n) => !n.startsWith('.'));
  if (shots.length < 3) preflight.push(`screenshots/ holds ${shots.length} image(s) — at least 3 are required`);
  if (shots.length > 4) preflight.push(`screenshots/ holds ${shots.length} images — at most 4 are allowed`);
  for (const name of shots) {
    const size = statSync(join(SHOTS_DIR, name)).size;
    if (size > 262144) preflight.push(`screenshots/${name} is ${size} bytes — over the 256 KiB cap`);
  }
}
if (preflight.length > 0) {
  for (const line of preflight) console.error(`main.ts pre-flight: ${line}`);
  process.exit(1);
}

// ---- hand-in: copy the game and the screenshots, then write the dossier ----
mkdirSync(out, { recursive: true });
cpSync(GAME_DIR, join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(SHOTS_DIR, join(out, 'screenshots'), { recursive: true });

let dossierBytes: number;
try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  dossierBytes = Buffer.byteLength(dossier);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written — buildDossier refuses this entry: ${err.message}`);
    process.exit(1);
  }
  throw err;
}

// ---- run summary: what this run handed in ----
function treeSize(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const d = stack.pop()!;
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) stack.push(p);
      else if (e.isFile()) { files++; bytes += statSync(p).size; }
    }
  }
  return { files, bytes };
}
const gameTree = treeSize(join(out, 'game'));
const shotNames = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
console.log(`Starlight Survey handed in: game/ ${gameTree.files} files, ${gameTree.bytes} bytes; ` +
  `screenshots/ ${shotNames.join(', ')}; dossier.json ${dossierBytes} bytes.`);
