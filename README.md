# Starlight Survey

![Starlight Survey](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)
![Starlight Survey](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)
![Starlight Survey](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)

**Bounty:** [Make the best space exploration game — best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200) ($175, 50 paid places)

## The game

You pilot the survey ship **SS Wayfinder** through the Vela Drift sector.
Survey all **10 named worlds** — Aurelia, Brine, Cinder, Duskfall, Ember Reef,
Farlight, Glimmerdeep, Holloway, Iridia and Juno's Rest — collect Helium-3,
titanium and xenocrystal, dodge the asteroid belts, manage your fuel, and
return to the **Waypoint Anchor** before the tank runs dry.

- **Win:** all 10 worlds surveyed, then dock back at the Anchor.
- **Lose:** fuel runs out adrift, or the hull is smashed to zero.
- **Thrust costs fuel**, so every route is a decision; far worlds pay more.
- **Scan** (SPACE, costs 2 fuel) reveals what a world holds and what it pays.
- **Survey** by holding position, slow and close, for a few seconds.
- **Dock** at the Anchor to refuel, repair, sell cargo and buy upgrades
  (bigger tank, longer-range scanner, stronger engine).

## Controls

| Input | Action |
|---|---|
| WASD / arrow keys | Thrust (with real drift) |
| SPACE or SCAN button | Scan nearby worlds |
| P | Pause |
| M | Sound on/off |
| R | Restart after win/lose |
| Mouse | Click SCAN and the dock-panel buttons |

## Play it

Static files under `game/` — no build step, no network request. Serve the
folder with any static server and open `game/index.html` in desktop Chrome,
or run `node serve.ts` if present. All art is drawn in code and all sound
is synthesized with WebAudio.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tuning + the ten named worlds
- `game/src/random.js` — seeded RNG, starfield, nebulae
- `game/src/world.js` — sector state, survey/dock/cargo/upgrade rules
- `game/src/input.js` — keyboard, mouse and on-screen buttons
- `game/src/sound.js` — synthesized WebAudio sounds
- `game/src/render.js` — all canvas drawing: sector, ship, HUD, screens
- `game/src/shots.js` — `?shot=start|play|end&seed=1` staging for screenshots
- `game/src/main.js` — the game loop
- `screenshots/` — 3 real renders of the game's own code
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes `dossier.json`)

Screenshots support `?shot=start|play|end&seed=1` for the title, mid-game
and victory states.
