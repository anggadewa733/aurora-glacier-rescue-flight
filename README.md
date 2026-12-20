# ✚ AURORA RESCUE — Glacier Medevac Flight

## Every soul you winch aboard makes her heavier.

[![make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/c/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/anggadewa733/aurora-glacier-rescue-flight/rank.svg)](https://make.fun/c/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/anggadewa733/aurora-glacier-rescue-flight/reward.svg)](https://make.fun/c/best-flight-game-20261220-1200)

A chase-view medevac flight game over an aurora-lit glacier fjord, built for
the [make.fun flight-game bounty](https://make.fun/bounty/best-flight-game-20261220-1200)
([competition page](https://make.fun/c/best-flight-game-20261220-1200)). You fly a twin-prop
rescue plane — red cross on the spine, skis underneath, instruments lit — and
**every survivor you winch off the ice is +70 kg that stays aboard for the
rest of the campaign**. The cabin holds **6 souls = +420 kg**, and she feels
every one:

| Load | Stall speed | Pitch/roll response | Climb | Fuel burn |
| --- | --- | --- | --- | --- |
| 0 souls · +0 kg | 64 kt | 100% | 100% | 100% |
| 3 souls · +210 kg | 76 kt | 79% | 76%, −270 ft/min sink | 136% |
| 6 souls · +420 kg | 88 kt | 58% | 52%, −540 ft/min sink | 172% |

Cabin windows light gold soul by soul, the airframe rides lower, the HUD
always shows **LOAD n/6 SOULS · +kg · STALL kt**, and the final ice-runway
landing is flown heavy — sink tolerance tightens 80 ft/min per soul. Rescue
everyone and the last landing is the hardest flying of the game; leave
someone behind and she stays light. Eight souls are stranded across the
campaign; the cabin only holds six.

## 120 sorties = 4 missions × 6 storm seeds × 5 aurora skies

1. **Aurora Fjord** — thread 8 huge gold rings over the water, winch 2 souls.
2. **Crevasse Slalom** — 9 gates between ice towers, winch 2 more.
3. **Storm Rescue** — drop medkits on 6 lit orange pads (SPACE), winch 3
   survivors low and slow in 30 kt gusts and driving snow.
4. **Night Ice-Runway** — one last soul, then follow the approach-light
   sequencer and PAPI lights down to RWY 09, heavy: aligned, under 120 kt,
   gentle sink.

**Q / E** cycles the **6 storm seeds** (CALM DAWN → POLAR VORTEX): each seed
deterministically re-lays every course — rings, gates, pads, survivors,
towers and birds all move — and scales wind (×0.55–×1.6) and fog.
**Z / X** cycles the **5 aurora skies** (AURORA GREEN, VIOLET VEIL, POLAR
DAWN, MIDNIGHT BLUE, EMBER DUSK): palette, aurora ribbon colours and stars
re-light the fjord. 4 × 6 × 5 = **120 numbered sorties** (HUD shows
SORTIE n/120); replaying auto-advances to the next storm seed.

The HUD never leaves: big **ALTITUDE ft**, **AIRSPEED kt** and **HEADING°**
numbers, compass tape, artificial horizon, throttle, fuel and hull bars,
LOAD slots, score, combo, mission timer and next-objective guidance. Stall
her under the load-raised stall speed and she drops her nose; scrape the
ice, clip a tower or take a bird and the hull pays. Fuel cans float on the
course; grades run S/A/B/C per mission.

## Controls

| Input | Action |
| --- | --- |
| ↑ / ↓ | pitch (climb / descend) |
| ← → or A / D | bank left / right |
| W / S | throttle up / down |
| Q / E | storm seed − / + (title & brief: re-lays the course) |
| Z / X | aurora sky − / + (title & brief: re-lights the fjord) |
| Mouse | steer (move) · drop medkit (click) |
| SPACE | drop medkit |
| P / M / R | pause / mute / restart mission (cabin rewinds) |
| ENTER | start · next mission (souls stay aboard) |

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
- `game/src/main.js` — flight model (weight physics), missions, input, screens
- `game/src/world.js` — 4 missions × 6 storm seeds × 5 skies = 120 sorties
- `game/src/render.js` — fjord, aurora skies, course objects, the aircraft
- `game/src/hud.js` — compass tape, horizon ball, LOAD slots, big instruments
- `game/src/audio.js` — WebAudio engine hum and effects
- `screenshots/` — four real renders, one per mission (cover first)
- `main.ts` — dossier hand-in · `serve.ts` — local play-test server

MIT licensed. Original idea, art, sounds and names.
