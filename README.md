# Four Legends: Descent

A turn-based roguelike for [Omarchy](https://omarchy.org) Game Vibes. Take Sigurd, King Arthur, Perseus or Beowulf down nine floors to Fafnir with a single thrown weapon that bounces off walls, bumpers and enemies, and hits harder with every bounce. It follows your desktop theme, saves your run as you play, and keeps your best score.

A companion to [Four Legends Pinball](https://github.com/JoaoGFarias/omarchy-four-legends-pinball-game) and [War of the Relics](https://github.com/JoaoGFarias/omarchy-war-of-the-relics-game).

![Perseus lining up a shot that bounces five times](screenshot.png)

## Install

```bash
omarchy games vibes install https://github.com/JoaoGFarias/omarchy-four-legends-descent-game.git
```

It then appears in Game Vibes as **Four Legends: Descent**.

## How to play

- The dotted line shows exactly where your weapon will go, bounces included.
- Catch your weapon on its way back, or walk over it to pick it up.
- Striped red squares are struck after your next move. Step off, or shove someone else on.
- Shoves spoil a blow, and send enemies into walls, bumpers, fire and each other.
- Choose one of three relics after each floor, from sixteen that combine.
- Grendel waits on floor three, the Cyclops on six and Fafnir on nine. There are three difficulty levels.

| Key | Action |
| --- | --- |
| Arrows / WASD | Move, or shove the enemy in the way |
| Space | Aim, then throw |
| ← → while aiming | Turn; hold ↑ or Shift for fine aim, ↓ to cancel |
| Mouse | Click throws, right click steps |
| Z | Wait a turn |
| Esc / P | Pause |
| M | Sound on or off |
| ? | Help, from the title or pause screen |

## Remove

```bash
omarchy games vibes remove four-legends-descent
```

## Notes

One HTML file, using the three.js that Game Vibes supplies. It makes no network requests. Built with Claude Code.

Licensed under the [WTFPL](LICENSE).
