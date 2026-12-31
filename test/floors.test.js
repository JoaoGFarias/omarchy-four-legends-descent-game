import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/rules.js';
import { hall } from '../testlib/helpers.js';

test('there is something of everything', () => {
  assert.deepEqual([D.PACKS.length, D.HEROES.length, D.RELICS.length, new Set(D.RELICS).size], [9, 4, 16, 16]);
  for (const k of Object.values(D.KIND)) assert.ok(k.hp > 0 && k.hit > 0 && k.worth > 0);
  for (const packs of D.PACKS) assert.ok(packs.length > 1 && packs.every(pack => pack.length > 1 && pack.every(kind => D.KIND[kind])));
  for (const h of D.HEROES) assert.ok(h.weapon && h.bounce > 0);
  const boss = (floor, kind) => D.PACKS[floor - 1].every(pack => pack[0] === kind);
  assert.ok(boss(3, 'grendel') && boss(6, 'cyclops') && boss(9, 'fafnir'));
});

test('a run starts at the top with full hearts', () => {
  D.newRun(3, 1, 4);
  const { tiles, foes, dice, ...rest } = D.g;
  assert.deepEqual(rest, {
    who: 3,
    level: 1,
    seed: 4,
    daily: null,
    felled: null,
    floor: 1,
    score: 0,
    hp: 8,
    max: 8,
    relics: [],
    hero: { x: 6, y: 7 },
    axe: null,
    throws: 0,
    charged: false,
    guard: false,
    picks: null,
    over: null,
    kills: 0,
    bestHit: 0,
  });
  D.newRun(1, 0, 1);
  assert.equal(D.g.hp, 8);
  D.newRun(1, 2, 1);
  assert.equal(D.g.max, 5);
});

test('every floor can be walked all over, looks the same both ways, and starts fair', () => {
  const met = new Set();
  for (let n = 1; n < 25; n++)
    for (let floor = 1; floor <= 9; floor++) {
      hall([], { floor: floor - 1, level: n % 3, seed: n * 977 });
      D.nextFloor();
      const { tiles, foes, level } = D.g;
      const count = kind => tiles.filter(t => t === kind).length;
      assert.equal(tiles.length, D.W * D.H);
      for (let y = 0; y < D.H; y++) for (let x = 0; x < D.W; x++) assert.equal(tiles[y * D.W + x], tiles[y * D.W + D.W - 1 - x]);
      assert.ok(
        [
          [6, 7],
          [6, 6],
          [5, 7],
          [7, 7],
          [6, 8],
        ].every(([x, y]) => D.open(x, y)),
      );
      assert.equal(D.steps().size, count('floor'), 'nowhere is shut off');
      assert.ok(count('pillar') + count('bumper') <= 11 && count('fire') <= 2 * (1 + Math.floor(floor / 3)));
      const kinds = foes.map(f => f.kind).join();
      const more = level === 2 ? [floor % 2 ? 'draugr' : 'archer'] : [];
      assert.ok(
        D.PACKS[floor - 1].some(pack => [...pack, ...more].join() === kinds),
        kinds,
      );
      met.add(`${floor} ${kinds}`);
      assert.equal(new Set(foes.map(f => `${f.x},${f.y}`)).size, foes.length);
      for (const f of foes) {
        if (f.kind === 'fafnir') {
          assert.deepEqual([f.x, f.y], [6, 0]);
          continue;
        }
        assert.ok(D.open(f.x, f.y) && f.y < 6 && Math.abs(f.x - 6) + Math.abs(f.y - 7) >= 5);
        assert.deepEqual([f.hp, f.plan, f.stun], [D.KIND[f.kind].hp + (level === 2 && !D.KIND[f.kind].boss ? 1 : 0), null, 0]);
      }
      if (floor === 9) for (let y = 0; y < 3; y++) for (let x = 4; x < 9; x++) assert.ok(D.open(x, y), 'Fafnir has room');
    }
  for (const [i, packs] of D.PACKS.entries())
    for (const pack of packs) assert.ok(met.has(`${i + 1} ${pack.join()}`), `${pack} is met on floor ${i + 1}`);
});

test('one seed is always the same descent, whatever happens on the way', () => {
  const floors = (seed, fight) => {
    D.newRun(0, 1, seed);
    const seen = [];
    for (let k = 0; k < 4; k++) {
      if (fight) D.act({ throw: k });
      D.g.over = D.g.picks = null;
      seen.push(D.g.tiles.join(), D.g.foes.map(f => f.kind).join());
      D.nextFloor();
    }
    return seen.filter((_, i) => i % 2 === 0);
  };
  assert.deepEqual(floors(5), floors(5, true));
  assert.notDeepEqual(floors(5), floors(6));
  assert.equal(new Set(floors(5)).size, 4);
  D.newRun(0, 1, 77);
  assert.deepEqual([D.g.dice > 0 && D.g.dice < 2147483647, D.g.seed], [true, 77]);
});

test('the run of the day', () => {
  D.newDaily(20817);
  const first = structuredClone(D.g);
  D.newDaily(20817);
  assert.deepEqual(D.g, first);
  assert.deepEqual(
    [first.daily, first.floor, first.level, first.who, first.relics.length, first.seed, first.foes[0].id],
    [20817, 1, 1, 1, 1, 20817 * 9973, 1],
  );
  assert.equal(first.relics[0], D.RELICS[(20817 * 9973) % 16]);
  D.newDaily(20818);
  assert.notDeepEqual([D.g.tiles, D.g.who], [first.tiles, first.who]);
  const lucky = Array.from({ length: 16 }, (_, k) => k).find(k => D.RELICS[(k * 9973) % 16] === 'apple');
  D.newDaily(lucky);
  assert.equal(D.g.max, D.HEROES[lucky % 4].hp + 2);
  D.newDaily((D.RELICS.indexOf('horn') * 13) % 16);
  assert.deepEqual([D.g.relics, D.g.foes[0].stun], [['horn'], 2], 'the relic counts from the first floor');
  assert.deepEqual([D.dayOf(new Date(1970, 0, 2, 23, 59)), D.dayOf(new Date(2026, 11, 30, 0, 1))], [1, 20817]);
});

test('Gjallarhorn stuns a new floor for two turns, and foes are counted up', () => {
  hall([], { relics: ['horn'] });
  D.nextFloor();
  assert.ok(D.g.foes.length > 1 && D.g.foes.every(f => f.stun === 2));
  assert.equal(new Set(D.g.foes.map(f => f.id)).size, D.g.foes.length);
});

test('what is where', () => {
  hall(
    [
      { kind: 'fafnir', x: 6, y: 0 },
      { kind: 'wolf', x: 2, y: 2 },
    ],
    {},
    { fire: [[3, 3]] },
  );
  const id = (x, y) => D.foeAt(x, y)?.id;
  assert.deepEqual(
    [id(5, 0), id(7, 1), id(6, 1), id(8, 0), id(4, 1), id(6, 2), id(2, 2), id(2, 3), id(3, 2)],
    [50, 50, 50, undefined, undefined, undefined, 51, undefined, undefined],
  );
  assert.deepEqual(
    [D.tileAt(3, 3), D.tileAt(0, 0), D.tileAt(12, 8), D.tileAt(-1, 0), D.tileAt(13, 0), D.tileAt(0, -1), D.tileAt(0, 9)],
    ['fire', 'floor', 'floor', 'wall', 'wall', 'wall', 'wall'],
  );
  assert.deepEqual([D.isHero(6, 7), D.isHero(6, 6), D.isHero(5, 7)], [true, false, false]);
});

test('a saved run comes back, unless it is damaged or over', () => {
  D.newRun(2, 1, 9);
  const save = JSON.parse(JSON.stringify(D.g));
  assert.equal(D.restore(save), save);
  for (const more of [
    { who: 7 },
    { foes: null },
    { tiles: [] },
    { tiles: undefined },
    { hero: null },
    { over: 'lost' },
    { foes: [save.foes[0], { kind: 'ghost' }] },
    { relics: undefined },
    { relics: ['belt', 'spoon'] },
    { seed: undefined },
    { seed: -1 },
  ])
    assert.equal(D.restore({ ...save, ...more }), null, JSON.stringify(more));
  assert.equal(D.restore({ ...save, seed: 0, relics: ['belt'] }).relics.length, 1);
  assert.deepEqual([D.restore(null), D.restore(undefined)], [null, null]);
});

test('a run picked up again gives new foes numbers of their own', () => {
  hall([
    { kind: 'wolf', x: 1, y: 1, id: 7 },
    { kind: 'wolf', x: 2, y: 1, id: 3 },
  ]);
  D.resume(D.g);
  D.nextFloor();
  assert.deepEqual(
    D.g.foes.map(f => f.id),
    [8, 9, 10],
  );
  D.resume({ ...D.g, foes: [] });
  D.nextFloor();
  assert.equal(D.g.foes[0].id, 1);
});

test('a length is under another only when it is shorter', () =>
  assert.deepEqual([D.under(1, 2), D.under(2, 2), D.under(3, 2)], [true, false, false]));
