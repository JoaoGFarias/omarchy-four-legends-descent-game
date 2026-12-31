// Hundreds of halls dealt by chance, with every kind of foe, floor and relic, and a few random turns in each.
// The recording pins down every event, so any change to the rules shows up. Meant it? Run `npm run record`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import * as D from '../src/rules.js';
import { hall } from '../testlib/helpers.js';

const sorted = value =>
  JSON.stringify(value, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v,
  );
const short = value => createHash('sha256').update(sorted(value)).digest('hex').slice(0, 6);
const KINDS = Object.keys(D.KIND);
const TILES = ['pillar', 'bumper', 'fire'];
function dealt(n) {
  let dice = ((n * 7919) % 2147483646) + 1;
  const roll = k => {
    dice = (dice * 48271) % 2147483647;
    return dice % k;
  };
  const taken = new Set(['6,7']);
  const spot = () => {
    for (;;) {
      const x = roll(D.W);
      const y = roll(D.H);
      const key = `${x},${y}`;
      if (!taken.has(key)) {
        taken.add(key);
        return [x, y];
      }
    }
  };
  const boss = n % 5 === 0;
  const foes = [];
  const tiles = { pillar: [], bumper: [], fire: [] };
  if (boss) {
    for (const x of [5, 6, 7]) for (const y of [0, 1]) taken.add(`${x},${y}`);
    foes.push({ kind: 'fafnir', x: 6, y: 0, hp: 2 + roll(12), turn: roll(12) });
  }
  for (let i = 0; i < 2 + roll(4); i++) {
    const kind = KINDS.filter(k => k !== 'fafnir')[roll(KINDS.length - 1)];
    const [x, y] = spot();
    foes.push({ kind, x, y, hp: 1 + roll(D.KIND[kind].hp + 1), stun: roll(4) ? 0 : 1 });
  }
  for (let i = 0; i < 6 + roll(16); i++) tiles[TILES[roll(3)]].push(spot());
  D.resume({ foes: [] }); // counts foes from 1 again
  hall(
    foes,
    {
      who: roll(4),
      level: roll(3),
      seed: n,
      floor: boss ? 9 : 1 + roll(8),
      relics: D.RELICS.filter(() => roll(4) === 0),
      guard: roll(4) === 0,
      hp: 1 + roll(8),
    },
    tiles,
  );
  const seen = [];
  for (let k = 0; k < 7 && !D.g.over && !D.g.picks; k++) {
    const order =
      roll(5) < 2 && !D.g.axe ? { throw: roll(3) ? roll(6283) / 1000 : (roll(8) * Math.PI) / 4 } : roll(9) ? { go: D.DIRS[roll(4)] } : {};
    seen.push(
      D.fatal(order),
      D.act(order),
      D.g.foes.map(f => D.threat(f)),
      D.g,
    );
    for (let i = 0; i < 3; i++) seen.push(D.flight(roll(6283) / 1000, roll(2)));
  }
  return short(seen);
}

function floors(n) {
  const seen = [];
  D.resume({ foes: [] });
  D.newRun(n % 4, n % 3, n + 1);
  for (let f = 1; f < 9; f++) {
    seen.push(D.g.tiles, D.g.foes);
    D.nextFloor();
  }
  return short([seen, D.g.tiles, D.g.foes]);
}

const file = new URL('./halls.json', import.meta.url);
const HALLS = 300;
const FLOORS = 30;
if (process.env.RECORD)
  fs.writeFileSync(
    file,
    JSON.stringify({
      halls: Array.from({ length: HALLS }, (_, n) => dealt(n)),
      floors: Array.from({ length: FLOORS }, (_, n) => floors(n)),
    }) + '\n',
  );
const was = JSON.parse(fs.readFileSync(file, 'utf8'));
test('the floors of a run are dealt as they were', () => {
  for (let n = 0; n < FLOORS; n++) assert.equal(floors(n), was.floors[n], `run ${n}`);
});

test('the dealt halls go as they did', () => {
  for (let n = 0; n < HALLS; n++) assert.equal(dealt(n), was.halls[n], `hall ${n}`);
});
