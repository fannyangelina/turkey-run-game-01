# turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/fannyangelina/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/fannyangelina/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Turkey Run — Escape the Farm: a top-down stealth-escape arcade game. You are the turkey, Thanksgiving dinner is in three days, and the farmer is coming. Collect the corn, dodge the farmer and his dogs, hide in the haystacks, slip past the oven and the carving knife, and escape through the gate — across three stages, Farmyard, Barn and Kitchen.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser and play with keyboard and mouse. No build step, no network: the game is plain static files under `game/`.

Controls: WASD / Arrows to move, SPACE to dash, P to pause, M for sound. Collect all the corn to open the gate, then reach it to escape the stage. You have 3 hearts — the farmer, his dogs, the oven and the knife each cost one.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` there.

---

<sub>Entered on [make.fun](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
