# Velocity Vale GP

[![make.fun - best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/tachyon0215/muse-racing-20261203/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/tachyon0215/muse-racing-20261203/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

An original top-down circuit racer that runs entirely from static files in a desktop browser — no build step, no network requests.

The whole Vale circuit fits the screen: a closed loop with red-and-white kerbs, a checkered **START / FINISH** line on the bottom straight, trees and a grandstand. You drive the scarlet car (tagged **YOU**) against three AI rivals — **AZU**, **MIO** and **KEN**, each with their own pace and racing line — over **3 laps**. A lap only counts when a car crosses the finish line having run the full loop in order; progress is tracked along the circuit, so cutting across the infield never fakes a lap. Run wide onto the grass and the car slows hard until you are back on the asphalt. Cars can nudge each other, so defending your line into the hairpin matters.

## Screens

- **HUD, always visible:** lap counter (`LAP n/3`) top-left, your position (`POS n/4`), race time, last and best lap times, a live standings strip, and a large **speed readout in km/h** with a speed bar and an OFF TRACK warning, bottom-right.
- Title screen with the grid formed up on the start line, a 3-2-1 countdown, and a results screen at the flag showing the full finishing order, each finisher's total time, the still-running cars, and your best lap.

## Controls

| Action | Keys |
| --- | --- |
| Accelerate | ↑ / W, or hold the mouse button |
| Brake / reverse | ↓ / S |
| Steer | ← → / A D, or point the mouse where you want the nose to go |
| Pause | P |
| Restart race | R |
| Start / confirm | Enter / click |

## Play locally

```sh
node serve.ts            # serves game/ at http://localhost:8080
```

Then open the address in desktop Chrome. The game itself is `game/index.html` plus the ES modules under `game/src/` (config, random, input, audio, world, render, shots, main — one job each). Sound is WebAudio oscillators only (countdown beeps, lap chime, a simple engine hum); there are no external assets of any kind.

Deterministic screenshot scenes are built in: `game/index.html?shot=title|race|chase|finish&seed=1` renders a staged scene from the real game state, which is how the screenshots in `screenshots/` were taken (see `shots.json`).

## Hand-in

`node main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `$MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json` with the vendored `vendor/makefun-game.ts` library.

## License

MIT — see `LICENSE`.
