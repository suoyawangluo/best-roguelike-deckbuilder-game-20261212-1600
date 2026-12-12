# Ashbound Reliquary

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/suoyawangluo/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/suoyawangluo/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder about climbing a drowned bell tower. You are the
Lantern Keeper. Build a deck from ember and iron, read what the dark intends
to do next, choose your road room by room, and silence the Mother of Bells
on the ninth floor — or the lantern goes out and the climb starts over.

![Combat: a hand of cards, the energy orb, and two enemies showing their intents](screenshots/1-combat.jpg)

## How to play

- **The road:** pick a glowing room on the branching map. Battles pay gold
  and a choice of three cards; elites guard relics; rests heal or upgrade a
  card; shops sell cards, relics and potions (and will forget a card for
  you); mystery rooms offer strange bargains. The Mother waits on floor 9.
- **Combat:** 3 Energy a turn. Click a card, then click its target — or
  press `1`–`9`. Cards that need no target play at once. `Enter` ends the
  turn, `D` views your deck, `M` mutes.
- **Intents:** the bubble over each enemy is exactly what it will do next —
  sword damage, shield block, a buff, a curse, a summon. Plan around it.
- **Keywords:** Vulnerable takes +50% damage, Weak deals −25%, Poison ticks
  down each turn, Block absorbs and expires, Thorns bite attackers, Exhaust
  leaves the fight, Retain stays in hand, Ethereal burns if unplayed.

## What's inside

- 38 cards (attacks, skills, powers; every one upgradeable), 12 relics,
  6 potions, 12 enemy kinds with readable intent patterns, 4 events.
- A seeded 9-floor branching map: every run deals a new road.
- All art drawn in code on a canvas; all sound synthesized with WebAudio
  (struck bells, card snaps, a slow two-bell drone). No assets, no network.
- Live damage previews on cards, damage numbers, particles, screen shake.

## Run it

Static files, no build step:

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

or any static server pointed at `game/`. Deterministic scenes for
screenshots: `game/index.html?shot=combat|map|reward|boss&seed=7`.

## Layout

- `game/src/cards.js` — card library, relics, potions (pure data + effect ops)
- `game/src/enemies.js` — enemy intent machines and encounter tables
- `game/src/combat.js` — the turn engine: energy, statuses, intents
- `game/src/run.js` — map generation, rooms, shop, events
- `game/src/render.js` — every screen, drawn on canvas
- `game/src/art.js` — procedural tower, hero, enemies, glyphs
- `game/src/audio.js` — synthesized bells and effects
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the vendored kit library

MIT licensed.
