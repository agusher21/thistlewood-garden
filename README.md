# thistlewood-garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/agusher21/thistlewood-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/agusher21/thistlewood-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A cozy twelve-bed garden that lives on a clock. Sow seed, carry the watering can between beds,
and read the almanac before you plant: eight crops with different payoffs, four seasons of eight
days, soil moisture that survives the night, and compost that builds with every harvest.

- **Twelve beds** in three rows, each with its own soil moisture strip and compost pips.
- **Eight crops** — Dawnwheat (1 day), Sunbell (2), Rootbeet (3), Moonpea (2, regrows),
  Emberpepper (4, summer only), Frostkale (3), Honeygourd (5), Glowcap (3) — with in-season
  growth and price bonuses, so planting now is always a trade against the calendar.
- **Water** comes from the can (six measures) and from rain; dry beds grow at a third of the pace.
- **A day** runs 6:00 to 21:00 in about two and a half minutes, ends with a summary of what grew,
  what stayed dry and what tomorrow's sky holds, then a new morning.
- **Market orders**: three standing requests each morning, paying above market — the reason to
  grow a crop the season does not favour. Delivering them raises your standing in the village.
- **Crop rotation**: a new plant family in a bed grows 20% faster (green arrow on the bed), the same
  family again tires the soil (amber arrow, 15% slower) — so beds are planned, not filled.
- **The Harvest Fair** closes every season on day 8: prices and orders pay more, and the almanac
  counts it down. A three-day weather forecast sits beside it, so the calendar is a plan.
- **Keyboard and mouse**: WASD/arrows to walk, E to sow, water or pick the bed you stand at,
  click a bed to walk over and act, 1–8 to choose a seed, R to fill the can at the well, B for the
  stall, F to sell the basket, N to end the day.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/game, out/screenshots, out/dossier.json
```

The game itself is plain static files in `game/` (`index.html` plus ES modules in `game/src/`), with
no library, no build step and no network request. Each module has one job:

| file | job |
| --- | --- |
| `game/src/main.js` | boot, the clock, verbs, draw order |
| `game/src/config.js` | canvas, beds, palette, day length |
| `game/src/crops.js` | the crop catalogue and its economics |
| `game/src/seasons.js` | calendar, weather, clock text |
| `game/src/garden.js` | beds, growth, plant/water/harvest, day close |
| `game/src/orders.js` | the village's market orders and their delivery |
| `game/src/control.js` | walking, collision, what E does at a bed |
| `game/src/world.js` | sky, lawn, cottage, well, stall, beds, props |
| `game/src/scenery.js` | cached lawn and soil tiles (60 fps) |
| `game/src/plants.js` | crop sprites at five stages |
| `game/src/character.js` | the gardener and the watering can |
| `game/src/hud.js` | purse, almanac, seed pouch, can, basket |
| `game/src/fx.js` | droplets, sparkles, butterflies, rain |
| `game/src/scenes.js` | deterministic `?shot=` poses for screenshots |
| `game/src/input.js` | keyboard and pointer |
| `game/src/audio.js` | oscillator sound effects |

Screenshots are real renders of the game's own code, taken in a posed scene that renders one frame:
`game/index.html?shot=cover`, `?shot=watering`, `?shot=harvest`, `?shot=dusk`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=w513bxaz&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
