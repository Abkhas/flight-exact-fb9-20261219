# EMBER WAKE

[![make.fun competition](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![make.fun rank](https://make.fun/badge/best-flight-game-20261219-1200/Abkhas/flight-exact-fb9-20261219/rank.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![make.fun reward](https://make.fun/badge/best-flight-game-20261219-1200/Abkhas/flight-exact-fb9-20261219/reward.svg)](https://make.fun/c/best-flight-game-20261219-1200)

**EMBER WAKE: 9 sorties, 18 stages, 3 storm fronts, 18 refits, 20 feats - fly a rescue flying boat through Ha Long Bay before Typhoon No. 9, threading gust cells ahead of a closing storm wall**

You are the pilot of **Hai Au 07**, a rescue flying boat working Ha Long Bay while Typhoon No. 9 closes in. Fly nine sorties, thread rings on speed, read gust cells, pick one of three turnaround cards between sorties, and get everyone home before the storm wall reaches the bay.

Built for the [make.fun](https://make.fun) bounty [`best-flight-game-20261219-1200`](https://make.fun/bounty/best-flight-game-20261219-1200).

## Play

The game is static files under `game/`. Serve `game/` with any static HTTP server and open `index.html` in desktop Chrome. No build step, no network request, no external assets.

```sh
node serve.ts --port 8123
# open http://localhost:8123/
```

`main.ts` is the entrypoint: it copies `game/` and `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the kit's `buildDossier`.

## Controls

| Input | Action |
| --- | --- |
| `W` / `S` | Pitch up / down |
| `A` / `D` | Roll left / right |
| `R` / `F` | Throttle up / down, or drag the lever with the mouse |
| `Space` / `Enter` | Thread the nearest ring, drop a crate, flare, or confirm |
| `1` / `2` | Answer a mid-flight decision (`GO AROUND?`, `BINGO FUEL`) |
| `1` / `2` / `3` | Pick a turnaround card (`REFUEL` / `REPAIR` / `REFIT`) |
| `R` | Reroll the refit offer at turnaround, or fly again from debrief |
| `S` | Fly the same seed again from debrief |
| `C` / `V` | Toggle chase / cockpit view |
| `G` | Gear down / up |
| `L` | Cycle flaps |
| `B` | Brakes on the ground |
| `N` | Chart overlay and front forecast |
| `P` | Pause |
| `M` | Mute |
| `Esc` | Back to the hangar |

## What is in the run

- **9 sorties / 18 stages / 3 storm fronts / 18 refits / 20 feats.** Every count on the title screen is derived from the data arrays, not typed into the layout.
- **LEAP A storm fronts.** Each front is a moving system with a wall distance, closing rate, gust spectrum, rain, lightning, downdraught field and boundary shear that flips the runway crosswind. The chart card carries a front-forecast ETA strip, and the radio calls gust cells about 20 seconds ahead.
- **Gust cells and downdraught columns.** Cells sit ahead of the aircraft as rain shafts. Bank into the gust core on speed to thread it cleanly for points; stay wings-level and slow and the cell punishes you. Downdraught columns under the cores sink the hull.
- **Rings, speed gates and the discipline ladder.** Thread rings on speed for `STEADY x1` -> `SMOOTH x2` -> `IN THE GROOVE x4` -> `ON RAILS x8` and `+6000` at `ON RAILS`.
- **Priced decisions.** `GO AROUND?` on an unstable approach and `BINGO FUEL` when the tanks run low both change fuel, time, score and the rest of the sortie.
- **Turnaround economy.** After each sortie pick one of three cards: `REFUEL`, `REPAIR`, or `REFIT`. Every card costs storm minutes that move the wall closer, and the refit offer can be rerolled for 2 minutes.
- **Debrief.** Flight-recorder graph, touchdown plan, landing grade, score by sortie, fronts outrun, feats grid and incident log. A local save slot keeps a run in progress between visits.

## Screenshots

- `screenshots/01-cover.jpg` - cover: chase view, Sortie 9/9 `LAST LIGHT`, `ON RAILS! x8`, `BINGO FUEL`.
- `screenshots/02-cockpit.jpg` - cockpit view, Sortie 4/9 `MEDEVAC AT CUA VAN`, `FINAL APPROACH`, `GO AROUND?`, `DOWNDRAUGHT -276 FPM`.
- `screenshots/03-turnaround.jpg` - `PICK 1 OF 3` turnaround with the sortie board, airframe card and priced `REFUEL` / `REPAIR` / `REFIT` cards.
- `screenshots/04-debrief.jpg` - `EVERYONE HOME` debrief with recorder, `GREASER`, `S` grade, `250304`, score bars, fronts outrun and `FEATS 7/20`.

All four are real renders of `game/` at 1024x640, staged from the game's own data and renderers with `?shot=cover|cockpit|turnaround|debrief&seed=9`.

## Layout

- `game/index.html` - page shell and canvas.
- `game/src/` - 50+ single-purpose modules: flight model, storm fronts, gust cells, downdraught columns, refits, feats, scoring, save slot, renderers, input, audio and the shot director.
- `tools/tune_recorder.mjs` - tunes the staged Sortie 9 approach to the exact `GREASER` numbers.
- `tools/autopilot_test.mjs` - flies all nine sorties through the real session and flight model to check the run can reach the debrief.

## License

MIT. See `LICENSE`.
