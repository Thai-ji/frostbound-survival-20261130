# FROSTBOUND — Survive the Long Night

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Thai-ji/frostbound-survival-20261130/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Thai-ji/frostbound-survival-20261130/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A top-down survival game about holding one small circle of light through five
nights on a frozen waste. Carve the dark back a little each day, eat, mend the
fire, and be awake when the cold brings the wolves.

## Play

```bash
node serve.ts            # serves game/ and opens a local page
```

Open the printed address in a desktop browser. Node.js 22.18 or later.

**WASD** move · **Shift** sprint · **LMB** gather / strike · **B** build ·
**C** craft · **1–8** hotbar · **F** eat · **Esc** pause

## What is in it

- A cold snowfield with day and night, snow, tracks and a light that shrinks as you run.
- Health, hunger, warmth and stamina, each at the top left, each with its own colour.
- Six pack slots and eight hotbar slots; wood, stone, berry, kindling and what you make of them.
- Eight recipes at a workbench, five structures you place out in the world.
- Wolves that circle the fire and come in when it burns low; an elite that shows up on the fifth night.
- A tally of five nights, seven objectives, a title card, a pause, and a death or dawn you can read at a glance.

## Layout

```
main.ts              entrypoint: copies game/ and screenshots/ into a dossier
serve.ts             small static server for local play
game/index.html      the page: canvas, HUD, panels, screens
game/src/            one module per job: world, player, entities, hud, build, shots…
vendor/makefun-game.ts  the kit's dossier builder, unchanged
screenshots/         four shots of the running game, cover first
```

The game is original work: its art is drawn in code, its sounds are made with a
few oscillators, and it shares no asset or name with a commercial game.

## Licence

MIT — see [LICENSE](LICENSE).