// ---- The hall without seeing it: names for the squares, and what of a turn matters for the next one ----
import { g, W, DIRS, open, foeAt, isHero, threat } from './rules.js';

// A letter for the column and a number for the row, counted from the top left: A1. The same in War of the Relics.
export const placeOf = (x, y) => 'ABCDEFGHIJKLM'[x] + (y + 1);
// The one after `at` in a list that goes round, or the first if `at` isn't in it.
export const nextOf = (list, at) => list[(list.indexOf(at) + 1) % list.length];

const stepsTo = foe => Math.abs(foe.x - g.hero.x) + Math.abs(foe.y - g.hero.y);
export const nearestFirst = () => [...g.foes].sort((a, b) => stepsTo(a) - stepsTo(b));
// Every square about to be struck, who is about to strike the hero, and where beside the hero nothing will land.
export const struckNext = () => new Set(g.foes.flatMap(threat).map(([x, y]) => y * W + x));
export const strikers = () => g.foes.filter(f => threat(f).some(([x, y]) => isHero(x, y)));
export function safeSteps() {
  const struck = struckNext();
  return DIRS.map(([dx, dy]) => [g.hero.x + dx, g.hero.y + dy]).filter(([x, y]) => open(x, y) && !foeAt(x, y) && !struck.has(y * W + x));
}

// A turn in short. events: what act() told; was: the enemies before it, by id. Of all the steps taken only the
// nearest enemy is named, and not if it was hurt, since then it is named for that.
export function newsOf(events, was) {
  const [first] = nearestFirst();
  const ids = type => events.filter(e => e.type === type).map(e => e.id);
  const hurt = ids('hurt');
  const risen = ids('rise');
  return {
    fallen: ids('die')
      .map(id => was.get(id))
      .filter(Boolean),
    hurt: g.foes.filter(f => hurt.includes(f.id)),
    risen: g.foes.filter(f => risen.includes(f.id)),
    hit: ids('ouch').length > 0,
    dropped: ids('land').length ? g.axe : null,
    nearest: ids('slide').length && first && !hurt.includes(first.id) ? first : null,
  };
}
