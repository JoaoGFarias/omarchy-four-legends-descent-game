# How it is built

`npm run build` puts the parts named in `src/page.html` together into one `index.html`, without `import` lines and the word `export`. The page loads three.js from the folder above. All names share one scope, and the build fails if two parts use the same one.

## The parts

| File | What it does |
| --- | --- |
| `src/rules.js` | Floors, the flight of the weapon, turns, enemies, Fafnir, relics, the run of the day |
| `src/look.js` | The hall without seeing it: square names, and what matters from the last turn |
| `src/scene.js` | The hall, the figures and the weapons in 3D |
| `src/play.js` | Input, aiming, acting out a turn, the panels, saving |
| `src/words.js` | All texts of this game |
| `src/page.html` | The page and its styles |

`rules.js` and `look.js` draw nothing and are tested.

## The shared frame

`src/shared/` holds what the Game Vibes games by this author have in common.

| File | What it does |
| --- | --- |
| `kit.js` | What can be tested without a page: picking the language, joining sentences, colour contrast, the log book, lowering sharpness on a slow computer, lines for a screen reader, the gamepad |
| `binds.js` | Changing keys and gamepad buttons |
| `base.js` | The 3D renderer and camera, theme colours, saves, language, keys, gamepad, pointer and sound |
| `aid.js` | Options, the controls screen, screen readers, and what happens when something breaks |
| `effects.js` | Glow, music and slow motion |
| `loop.js` | Screens, rounds and the loop: keys, then the game's steps, then the picture |
| `log.js`, `words.js` | The log, and the texts every game shares |

## State and saves

A run is one plain object, `g` in `rules.js`. `act(order)` changes it and returns what happened. `flight` works out a throw without changing anything, and the aiming line uses it too. Chance comes from the run's seed, dealt anew for each floor, so a seed is always the same descent. `fatal` tries an order on a copy. `spared` is the health below which a boss can't be taken yet.

Saves are in the browser's storage under `omarchy-game:four-legends-descent:`. `state` is the run, removed when it ends. `hero` and `level` keep the choices, `daily` the best of today's run, `best` the best score. The shared frame keeps language, comfort, sound, keys and a log.

## Adding content

- **A relic**: add it to `RELICS`, give it its effect in `rules.js`, and add `r_<name>` and `r_<name>2` in six languages.
- **An enemy**: an entry in `KIND`, its place in `PACKS`, its blow in `threat` and `prepare`, a shape in `scene.js` and a `k_` text.

A change to these changes the recorded runs.

## Tests

- `npm test`: checks that `index.html` is up to date, then unit tests. Recorded runs and halls must match; `npm run record` makes new ones.
- `npm run coverage`: 100% of lines, branches and functions of `rules.js`, `look.js` and two shared files.
- `npm run mutation`: fails if a change to them goes unnoticed. Needs Node 24 or newer.
- `npm run browser`: plays in a headless browser. Needs `playwright-cli`.

## Known limits

- The translations were made by an AI and no native speaker has checked them.
- Screen reader support has been checked only by automated tests.
