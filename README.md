# Four Legends: Descent

A turn-based roguelike for [Omarchy](https://omarchy.org) Game Vibes. Take Sigurd, King Arthur, Perseus or Beowulf down nine floors to Fafnir with a single thrown weapon that bounces off walls, bumpers and enemies, and hits harder with every bounce. It follows your desktop theme, saves your run as you play, and keeps your best score.

A companion to [Four Legends Pinball](https://github.com/lantern-row-games/omarchy-four-legends-pinball-game) and [War of the Relics](https://github.com/lantern-row-games/omarchy-war-of-the-relics-game).

![Perseus lining up a shot that bounces five times](screenshot.png)

The [story](docs/STORY.md) and the [walkthrough](docs/WALKTHROUGH.md) give everything away. [TECHNICAL.md](docs/TECHNICAL.md) says how it is built.

**[Play in the browser](https://lantern-row-games.github.io/four-legends-descent/)**, with nothing to install. It needs a keyboard, a mouse or a gamepad.

## Install

```bash
omarchy games vibes install https://github.com/lantern-row-games/omarchy-four-legends-descent-game.git
```

It then appears in Game Vibes as **Four Legends: Descent**.

## How to play

- The dotted line shows exactly where your weapon will go, bounces included.
- Catch your weapon on its way back, or walk over it to pick it up.
- Striped squares are struck after your next move. Step off, or shove someone else on.
- Shoves spoil a blow, and send enemies into walls, bumpers, fire and each other.
- Choose one of three relics after each floor, from sixteen that combine.
- Grendel waits on floor three, the Cyclops on six and Fafnir on nine. There are three difficulty levels.
- The run of the day has the same floors for everyone, with a hero and a relic that change daily.
- A move that would surely be your last is asked for twice.

| Key | Action |
| --- | --- |
| Arrows / WASD | Move, or shove the enemy in the way |
| Space | Aim, then throw |
| ← → while aiming | Turn; hold ↑ or Shift for fine aim, ↓ to cancel |
| Mouse | Click throws, right click steps |
| Z | Wait a turn |
| T | The run of the day, on the title |
| G | Give up, when paused (press twice) |
| L | Look around: the arrows go over the hall without spending a turn, and every square shows its name, such as E6. Space aims there |
| K | Look at the next enemy, nearest first |
| I | Read out where things stand |
| O | Options, when paused or on the title |
| Esc / P | Pause |
| M | Sound on or off |
| ? | Help, from the title or pause screen |

Every key and every gamepad button can be changed, in the options (`O`) under Controls: two keys and one button for each action. If something else already had the key, the two swap. Button names follow the gamepad: PlayStation, Xbox, Nintendo, or numbers for any other. `Esc` always pauses.

With a gamepad, the stick or the cross stands for the arrows. A aims and throws, B cancels, X waits a turn, Y reads out, the right bumper is for fine aim, pressing the left stick looks around, the right trigger looks at the next enemy, Start pauses. On the title, pause, end and options screens the stick or the cross goes from button to button, A presses and B goes back.

## For everyone

- English, Portuguese, Spanish, French, German and Chinese (Simplified). It follows your system, or choose in the options. The translations were made by an AI and no native speaker has checked them yet, so corrections are welcome.
- Volumes in the options, each down to off: everything, effects, surroundings, voices, music. What you hear you can also see or have read out.
- Playable by keyboard alone, with a gamepad, or with a mouse. The hall, the turns and the results are also there for screen readers: squares have names, and after each turn you hear who is hurt, where your weapon lies, which enemy is nearest, and, if a blow is about to land on you, where you would be safe. This has been checked only by automated tests so far.
- Options (O) for less movement and no glow. Less movement is the default if your system asks for it. Text colours are adjusted where a theme would make them hard to read.
- If something goes wrong, the options have a log to look at or save. It stays on your computer, and leaves out file paths.

## Remove

```bash
omarchy games vibes remove four-legends-descent
```

## Working on it

Change the parts in `src/`, then run `npm run build` to put them together into `index.html`. There is nothing to install.

- `npm test` runs the unit tests and checks that `index.html` is up to date.
- `npm run coverage` and `npm run mutation` hold the rules in `src/rules.js`, what is read out in `src/look.js`, and what all these games share in `src/shared/kit.js`, to 100% coverage and a 100% mutation score.
- All texts are in `src/words.js` and `src/shared/words.js`, one block for each language.
- `npm run browser` plays the game in a headless browser.

## Notes

One HTML file, using the three.js that Game Vibes supplies. It makes no network requests. Built with Claude Code.

Help is welcome, also without writing code: see [CONTRIBUTING.md](CONTRIBUTING.md).

Licensed under the [MIT licence](LICENSE). The frame around the game (menus, input, loop) grew out of Omarchy's game template, also under the MIT licence, with its own notice in `LICENSE-omarchy`.
