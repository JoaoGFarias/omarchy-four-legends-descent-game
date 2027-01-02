// When something is heard, worked out from the run. No sound is made in here, so all of it can be tested.
// build.mjs puts this file into index.html without the word `export`.
import { KIND, PACKS } from './rules.js';

// The boss of the floor below, heard through the ground, or null.
export const bossBelow = floor => PACKS[floor]?.[0].find(kind => KIND[kind].boss) ?? null;

// The hum of squares that are about to be struck: nothing without any, soft far from the hero, loud and higher under their feet.
// struck: a set of squares, numbered along the rows of a hall that is `wide` squares wide.
export function humOf(struck, hero, wide) {
  const far = Math.min(...[...struck].map(i => Math.abs((i % wide) - hero.x) + Math.abs(Math.floor(i / wide) - hero.y)));
  return far ? { loud: struck.size ? Math.max(0.3, 0.8 - 0.1 * far) : 0, high: false } : { loud: 1, high: true };
}

// Enemies that make ready to strike for the first time: they have just noticed the hero. known: the ids of those that did before.
export function noticed(known, foes) {
  const now = foes.filter(f => f.plan && !known.has(f.id));
  for (const foe of now) known.add(foe.id);
  return now;
}

// Which relics did their work in a turn, as a map from each event to their names. was: the enemies before it, by id. by: the hero's
// own { bite, reach, bounce }, without relics. sped: whether the turn was free. left: how many enemies still stand.
export function relicsAtWork(events, relics, { was, by, sped, left }) {
  const work = new Map();
  const does = (relic, event, really) => {
    if (really && relics.includes(relic)) work.set(event, [...(work.get(event) ?? []), relic]);
  };
  let struck = 0; // how many enemies the last throw hurt, not counting a second one
  let fallen = 0;
  let flying = false;
  events.forEach((event, n) => {
    const { type } = event;
    if (type === 'throw') {
      const { points, length } = event.flight;
      flying = true;
      if (!event.twin) struck = new Set(event.flight.hits.filter(h => h.dealt).map(h => h.id)).size;
      does('draupnir', event, event.twin);
      does('mjolnir', event, points[0].power > by.bite);
      does('gungnir', event, length > by.reach || points.filter(p => p.kind).length > by.bounce);
    }
    if (type === 'arc') does('storm', event, true);
    if (['arc', 'land', 'catch'].includes(type)) flying = false;
    if (type === 'hurt') {
      does('aegis', event, flying && event.power < 2 && was.get(event.id)?.kind === 'shield');
      does('medusa', event, event.power > 3 && event.left);
    }
    if (type === 'burn') does('ember', event, events[n + 1].left === 0);
    if (type === 'catch') {
      does('ravens', event, struck > 1);
      does('hermes', event, sped);
    }
    if (type === 'shove') does('belt', event, true);
    if (type === 'ward') does('awe', event, true);
    if (type === 'clear') does('grail', event, true);
    if (type === 'die') does('sleipnir', event, ++fallen === 2 && left);
  });
  return work;
}
