# STARLIGHT SURVEY — a space exploration game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/gc-cheng/space-game-01/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/gc-cheng/space-game-01/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Pilot the survey ship **SS Wayfinder** through the Aurelia system. Chart all six
bodies — five planets and one moon — by holding slow and steady in scan range,
collect a sample from each into your cargo, and dock home at Meridian Station
before the 240-second mission clock runs out. Fuel burns every second you
thrust, the sun scorches anything that flies too close, and the asteroid belt
punishes a fast crossing. The route is the puzzle: a slow, careful line through
the belt charts everything and brings you home; a fast, straight one strands
you or breaks the hull.

Every body is a place, not a dot: the rust-red ridges of Vesper, the ice-blue
craters of Nyx, the ocean swirls of Thalassa and its pale moon Lumen, the
ochre dunes of Kestrel, and Ionia, the ringed gas giant. The ship has real
inertia — thrust, drift, brake — and the scan, the dock and the discovery all
land with a sound and a line in the ship's log.

## Run it

Serve `game/` with any static server and open `index.html` in desktop Chrome —
no install, no network, no build step:

```sh
python3 -m http.server --directory game 8000
# open http://localhost:8000
```

Or open `game/index.html` straight from disk. Keyboard and mouse both work:
steer with ← → or A D, thrust with ↑ or W, brake with ↓ or S, Space to launch
and confirm, P or Esc to pause, M to mute; hold the pointer and the ship turns
toward it and thrusts.

## The mission in one line

Chart all 6 bodies, then dock home — 240 seconds, 100 fuel, 3 hull.

- **Scan:** hold still (under 90 px/s) inside a body's scan ring for 2.5 s.
  The sample goes into cargo (6 slots) and is worth credits when you dock.
- **Dock:** come in slow (under 70 px/s) at Meridian Station. Docking banks
  your cargo as credits, refuels the tank and repairs one hull.
- **Win:** all 6 charted, then dock home — the time left on the clock becomes
  a bonus. **Lose:** the clock hits zero, the tank runs dry, or the hull does.

## Files

- `game/index.html` — the page: a full-window canvas, nothing else.
- `game/src/config.js` — the tuning: field, ship, bodies, belt, station, sun.
- `game/src/random.js` — a small seeded PRNG, so a seed replays the same sky.
- `game/src/system.js` — builds the Aurelia system from a seed.
- `game/src/world.js` — the rules: physics, scanning, cargo, fuel, hull, clock.
- `game/src/render.js` — everything you see: nebulae, planets, ship, HUD, log.
- `game/src/input.js` — keyboard and pointer.
- `game/src/audio.js` — tiny WebAudio blips, off until you play.
- `game/src/shots.js` — the three screenshot scenes and the autopilot that
  plays them, so a screenshot is a real game, not a mock-up.
- `game/src/main.js` — boot and the one loop.
- `main.ts` — the hand-in: copies `game/` and `screenshots/` to `/output` and
  writes `/output/dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the dossier house's library, unchanged from the kit.

## Screenshots

The three screenshots are real renders of this code in a browser, taken with
`?shot=start|play|end&seed=1` at 1280×800:

- `1-start.jpg` — the title screen: the mission, the controls, the whole map.
- `2-play.jpg` — mid-survey: 2 of 6 charted, the ship near Vesper, the log
  telling the story so far.
- `3-end.jpg` — survey complete: all 6 charted, docked home, 1,288 credits.
