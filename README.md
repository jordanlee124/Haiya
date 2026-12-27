# Haiya

A Japanese fantasy idle tower defence game for phone and PC browsers. One pagoda stands in a cherry blossom clearing, yokai never stop coming, and each run leaves jade that makes the next pagoda stronger.

The only thing to tap during a run is upgrades. Gifts, the temple bell and the charms look after themselves, at up to 10× speed.

The twist is the **charm ring**: bolts take their element from five slots in order, and each charm links to the one before it. Two different elements make a reaction, two the same make a stronger bolt. The ring arranges itself to favour bosses, crowds or a balance, which you pick between runs.

**Guardian spirits** answer to that order. Each of the four is charged fastest by one link (Byakko by Shatter, Suzaku by Overload, Genbu by Stasis, Seiryu by Focus), so the ring you build also decides who comes to help, and how often. They come by themselves, so there is nothing to tap.

**Omamori** are lucky pouches worn on a run. Every boss passed leaves a coin (three the first time), and three coins offered between runs bring one of the ten. Copies raise its level, and up to four can be worn at once. Each does something no upgrade does, such as surviving a fatal blow once or making every so many upgrades free.

**Paths** give each run its own shape. Six of them are for sale with ki, and one run can walk two: paper cranes for crowds, a falling star for bosses, brambles that bite with the pagoda's health, a bronze bell, a treasure ship that rewards saving ki, and souls that leap from foe to foe.

**Four realms** get harder and pay more jade. Beating the boss at a set wave opens the next one: Blossom vale, Moonlit bamboo, Snow pass, Gates of Yomi. Each has its own yokai, boss and scenery, and you pick one between runs. Every realm's bosses leave their own relics, while scribes and away time go by the best wave in any realm.

**The yokai book** fills itself in as yokai fall: sixteen entries over four pages, each with three stamps to earn. Every realm also has a vow, which is to get far without buying from one upgrade tab. Stamps pay a little jade once, and whole pages bring new roofs for the pagoda, which only change how it looks.

**Daily trials** bring one of ten festivals each day, each with its own rule, such as a boss every third wave or no defence upgrades. The rule is the same for everyone on that date, there is one try a day, and everyone plays with the same lent pagoda, so what you own neither helps nor hurts. Waves 10, 20 and 30 each light a lantern. Lanterns bring keepsakes that decorate the clearing and a few minutes' worth of jade, and trials leave records, relics and coins alone.

**The recap** after each run shows which yokai broke through, what hurt the others, and what each upgrade did. It also plays the last four waves again with a quarter more ki in one upgrade at a time, to say which would have held longest.

## Run it

There is no build step and nothing to install.

```
npm start        # then open http://localhost:8080
npm test         # rules, saving and rewards
npm run balance  # a bot plays 40 runs, then compares charm orders and paths
npm run trials   # a bot plays every festival, to compare how hard they are
```

## How the code is laid out

| Where | What |
| --- | --- |
| `src/data.js` | Every number to tune: upgrades, enemies, realms, boons, wave scaling |
| `src/battle/` | The rules, with no screen code. `Battle` is one run and owns a `Pagoda`, `CharmRing`, `Waves`, `Enemy` and `Bolt` objects |
| `src/battle/Element.js`, `Link.js` | One small subclass per element and per link between charms |
| `src/battle/Spirit.js`, `SpiritCircle.js` | What each guardian does, and how a run charges them and calls them in |
| `src/battle/Path.js`, `PathBook.js` | What each path changes, step by step, and which ones a run has bought |
| `src/Shrine.js` | What lasts between runs: jade, permanent upgrades and boss relics |
| `src/SpiritGrove.js` | Which guardians are awake, their levels and prices |
| `src/Research.js` | Scroll shrine studies, which run on the real clock even while the game is closed |
| `src/yokai.js`, `src/YokaiBook.js` | What the yokai book says and asks for, and the record itself (`src/ui/BookView.js` shows it) |
| `src/OmamoriCase.js`, `src/battle/Sash.js` | The omamori collected between runs, and what the worn ones do during one |
| `src/festivals.js`, `src/Festival.js`, `src/battle/Trial.js` | The rules of every festival, which day has which and what trials have paid, and how a rule changes a run |
| `src/battle/Tally.js`, `src/Recap.js` | What a run counts for its recap, and what the recap makes of it |
| `src/Hindsight.js` | Replays the last waves with the real rules to find what would have helped |
| `src/Game.js` | The clock, saving, and moving between runs |
| `src/ui/` | `Renderer` (canvas), `Hud` (overlays), `Panel` (upgrades and ring), `Sound` (music and effects made in code), and one file for each feature's screen, such as `ScrollShrine`, `OmamoriShelf`, `PathPanel` and `SpiritPanel` |

Classes are one level deep. Enemies and upgrades are rows of data, so a new one usually needs no new class.

Progress is saved in the browser it was played in. **Move save** turns it into a code to paste on another device (`src/SaveCode.js`). Loading a code replaces the save there and keeps the old one, so it can be undone. New saved data goes in `Game.snapshot()`, which codes and syncing use too, and is read back in `Game.restore()`.

On claude.ai, devices signed in to the same account also share one save by themselves (`src/Sync.js`, stored by `src/CloudSave.js`). The whole save moves, never a mix of two. If two devices were both played before they could sync, the game asks which to keep and keeps the other as a backup. The artifact has to declare `db` and `user`; anywhere else the game saves in the browser only.

While you are away the pagoda gathers a fifth of your best run's jade rate, for 10 minutes per best wave, up to 8 hours (`Shrine.keepVigil`).
