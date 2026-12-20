# ✚ AURORA RESCUE — Glacier Medevac Flight

[![make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/c/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/anggadewa733/aurora-glacier-rescue-flight/rank.svg)](https://make.fun/c/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/anggadewa733/aurora-glacier-rescue-flight/reward.svg)](https://make.fun/c/best-flight-game-20261220-1200)

A chase-view medevac flight game over an aurora-lit glacier fjord, built for
the [make.fun flight-game bounty](https://make.fun/bounty/best-flight-game-20261220-1200)
([competition page](https://make.fun/c/best-flight-game-20261220-1200)). You fly a twin-prop
rescue plane — red cross on the spine, skis underneath, instruments lit — through
four missions:

1. **Aurora Fjord** — thread 8 huge gold rings over the water, dodge bird flocks.
2. **Crevasse Slalom** — 9 gates between ice towers with red warning beacons.
3. **Storm Rescue** — drop medkits on lit orange pads (SPACE), winch survivors
   off the ice by flying low and slow, fight 30 kt gusts and driving snow.
4. **Night Ice-Runway** — follow the approach-light sequencer and PAPI lights
   down to a landing on RWY 09: aligned, under 120 kt, gentle sink.

The HUD never leaves: big **ALTITUDE ft**, **AIRSPEED kt** and **HEADING°** numbers,
a compass tape, artificial horizon, throttle, fuel and hull bars, score, combo,
mission timer and next-objective guidance. Stall her under 64 kt and she drops her
nose; scrape the ice, clip a tower or take a bird and the hull pays. Fuel cans
float on the course; grades run S/A/B/C per mission.

## Controls

| Input | Action |
| --- | --- |
| ↑ / ↓ | pitch (climb / descend) |
| ← → or A / D | bank left / right |
| W / S | throttle up / down |
| Mouse | steer (move) · drop medkit (click) |
| SPACE | drop medkit |
| P / M / R | pause / mute / restart mission |
| ENTER | start · next mission |

## Run it

Static files, no build step, no network, no assets — sound is synthesised
with WebAudio and every sprite is canvas shapes.

```sh
node serve.ts          # http://localhost:8080  (serves game/)
# or any static server pointed at game/
```

Hand-in (Node 22): `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
copies `game/` + `screenshots/` to `out/` and writes `out/dossier.json`
via the vendored `vendor/makefun-game.ts`.

## Layout

- `game/index.html` — the page; loads `game/src/main.js`
- `game/src/main.js` — flight model, missions, input, screens
- `game/src/world.js` — the four seeded courses (rings, gates, pads, runway)
- `game/src/render.js` — fjord, aurora, course objects, the aircraft
- `game/src/hud.js` — compass tape, horizon ball, big-number instruments
- `game/src/audio.js` — WebAudio engine hum and effects
- `screenshots/` — four real renders, one per mission (cover first)
- `main.ts` — dossier hand-in · `serve.ts` — local play-test server

MIT licensed. Original idea, art, sounds and names.
