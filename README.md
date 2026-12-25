# Haiya

A Japanese fantasy idle tower defence game for phone and PC browsers. One pagoda stands in a cherry blossom clearing, yokai never stop coming, and each run leaves jade that makes the next pagoda stronger.

The twist is the **charm ring**: bolts take their element from five slots in order, and two different elements landing on one foe set off a reaction, so the order you put your charms in matters.

## Run it

There is no build step and nothing to install.

```
npm start        # then open http://localhost:8080
npm test         # rules, saving and rewards
npm run balance  # a bot plays 25 runs and prints how progress feels
```

## How the code is laid out

| Where | What |
| --- | --- |
| `src/data.js` | Every number to tune: upgrades, enemies, boons, wave scaling |
| `src/battle/` | The rules, with no screen code. `Battle` is one run and owns a `Pagoda`, `CharmRing`, `Waves`, `Enemy` and `Bolt` objects |
| `src/battle/Element.js`, `Reaction.js` | One small subclass per element and per reaction |
| `src/Shrine.js` | What lasts between runs: jade and permanent upgrades |
| `src/Game.js` | The clock, saving, and moving between runs |
| `src/ui/` | `Renderer` (canvas), `Hud` (overlays), `Panel` (upgrades and ring) |

Classes are one level deep. Enemies and upgrades are rows of data, so a new one usually needs no new class.

Progress is saved in the browser it was played in.
