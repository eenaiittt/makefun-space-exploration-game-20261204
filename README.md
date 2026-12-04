# Starlight Cartographer

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/eenaiittt/makefun-space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/eenaiittt/makefun-space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Starlight Cartographer is a complete, original space exploration game that
plays offline in a desktop browser from its own files. You are the survey
pilot of the Wayfarer, first ship into the Aurelia Reach. Chart all six
worlds — Vess, Talune, Kestrel, Mirelle, Ostran and Pyrrhos — gather at
least 100 survey points, and bring the charts home to Wayfarer Station.
Thrust burns fuel, asteroids and the sun damage the hull, and docking at
the station refuels and repairs the ship.

## How to play

- **WASD / arrow keys** — thrust (the ship drifts with inertia)
- **Space** — scan a planet or anomaly when close
- **Click a planet** — target it (and scan it when in range)
- **P** — pause, **R** — restart, **Enter** — launch

Win by charting all six worlds and returning to Wayfarer Station with at
least 100 survey points. Lose by running out of fuel adrift, or by losing
the hull.

## Run it

```sh
cd game && python3 -m http.server 8080
```

Then open http://localhost:8080 in a desktop browser. No network, no
build step, no libraries: plain canvas JavaScript under `game/`.

## Files

- `game/index.html` — the page; `game/src/` holds one file per job:
  `config.js` (worlds, tuning, colours), `random.js` (seeded random),
  `world.js` (physics, scanning, docking, win/lose), `input.js`
  (keyboard and mouse), `render.js` (canvas painting and HUD),
  `shots.js` (screenshot scenes), `main.js` (boot and the game loop).
- `screenshots/` — 1-start, 2-play, 3-scan and 4-end, real renders of the
  game taken with `?shot=start|play|scan|end&seed=1`.
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `/output/dossier.json` with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?ref=2xgw4n16&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
