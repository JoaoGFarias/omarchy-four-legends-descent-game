# Four Legends: Descent

A turn-based roguelike for [Omarchy](https://omarchy.org) Game Vibes. Take Sigurd down nine floors to Fafnir with a single axe that bounces off walls, bumpers and enemies, and hits harder with every bounce. It follows your desktop theme, saves your run as you play, and keeps your best score.

A companion to [Four Legends Pinball](https://github.com/JoaoGFarias/omarchy-four-legends-pinball-game) and [War of the Relics](https://github.com/JoaoGFarias/omarchy-war-of-the-relics-game).

![Fafnir about to breathe fire down two columns](screenshot.png)

## Install

```bash
omarchy games vibes install https://github.com/JoaoGFarias/omarchy-four-legends-descent-game.git
```

It then appears in Game Vibes as **Four Legends: Descent**.

## How to play

- The dotted line shows exactly where the axe will go, bounces included.
- Catch the axe on its way back, or walk over it to pick it up.
- Striped red squares are struck after your next move. Step off, or shove someone else on.
- Shoves spoil a blow, and send enemies into walls, bumpers, fire and each other.
- Choose one of three relics after each floor.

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

This is a first version with one hero and one boss. One HTML file, using the three.js that Game Vibes supplies. It makes no network requests. Built with Claude Code.

Licensed under the [WTFPL](LICENSE).
