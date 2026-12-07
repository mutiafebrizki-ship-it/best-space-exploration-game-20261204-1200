# Starlight Survey

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/mutiafebrizki-ship-it/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/mutiafebrizki-ship-it/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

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

## Run it

```sh
python3 -m http.server --directory game
```

Then open http://localhost:8000 in desktop Chrome.

---

Entered on [make.fun](https://make.fun/?ref=yngr0441&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards
