# best-roguelike-deckbuilder-game-20261212-1600

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/akbarrrputraa/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/akbarrrputraa/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Tidecall Spire** — a complete roguelike deckbuilder in the browser. The flood took the town; the light still burns at the top of a drowned lighthouse spire, 15 landings up. Pick one of three keepers, climb a branching map of battles, elites, rests, shops and mysteries, draft a card after every fight, read every enemy's telegraphed intent, gather rule-bending relics — and face the Lantern Leviathan, the thing that ate the first light. Win, and you may dive deeper into harder acts. Bounty: https://make.fun/competitions/best-roguelike-deckbuilder-game-20261212-1600

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no dependencies, no network: `game/index.html` plus its CSS and ES modules are the whole game, playable offline from any static server. `main.ts` is the make.fun hand-in program (copies `game/` and `screenshots/` to the output directory and writes `dossier.json`).

## How to play

- **Choose a keeper** — Maren the Lanternkeeper (balanced), Sella the Brinewitch (poison over time), Captain Rho the Wreck-Diver (Might and heavy anchors) — each with their own starting deck and relic. The seed fixes the map, drafts and fights; share it to climb the same spire.
- **Climb the map** — 15 landings, branching: ⚔️ battles draft a card, 💀 elites drop relics, 🔥 rests heal or upgrade a card, 🛒 shops sell cards/relics/potions and remove cards, ❓ mysteries gamble, 💎 treasure, 🐋 the boss.
- **Combat** — 3 Energy, draw 5. Click a card (or press 1–9), click a target when asked, Space ends the turn. Every enemy shows its exact next move in an intent bubble: block the slam, punish the buff, race the heal.
- **Build** — 40+ cards with real synergies (Brine stacking and doubling, Block-as-damage, Might doubling, X-cost Tempest, powers), upgrades, curses, 18 relics, 7 potions, 6 events, 13 sea-creatures with distinct intent patterns, and endless deeper acts after the boss.

## Structure

- `game/index.html` + `game/styles.css` — page shell and the deep-sea lantern theme (DOM cards, CSS motion)
- `game/src/cards.js` — the card pool as data: costs, rarities, upgrade values, effect lists
- `game/src/creatures.js` — keepers, enemies and their intents, encounters, relics, potions, events
- `game/src/engine.js` — run and combat rules: map generation, statuses, rewards, shops, rests
- `game/src/art.js` — every creature and keeper drawn in code as SVG shapes (no image files)
- `game/src/ui.js` — rendering and input: title, map, combat, draft, shop, overlays, damage floaters
- `game/src/audio.js` — synthesized WebAudio sound, no audio files
- `game/src/rng.js` — seeded randomness so runs are reproducible
- `game/src/main.js` — boot plus deterministic `?shot=` scenes used for the screenshots

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
