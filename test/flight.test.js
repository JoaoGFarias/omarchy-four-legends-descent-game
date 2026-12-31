import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/rules.js';
import { DOWN, LEFT, RIGHT, UP, hall } from '../testlib/helpers.js';

const near = (a, b, by = 0.06) => assert.ok(Math.abs(a - b) <= by, `${a} is not about ${b}`);
const kinds = f => f.points.map(p => p.kind).filter(Boolean);
const powers = f => f.points.map(p => p.power);
const hits = f => f.hits.map(h => [h.id, h.dealt, h.left, h.power]);
const FOE = (kind, x, y, more) => ({ kind, x, y, ...more });

test('thrown straight at a wall, the weapon comes back to the hand', () => {
  for (const [way, wall] of [
    [UP, 7.37],
    [RIGHT, 6.37],
    [LEFT, 6.37],
  ]) {
    hall();
    const f = D.flight(way);
    assert.deepEqual([kinds(f), powers(f), f.hits, f.caught, f.land], [['wall'], [1, 2, 2], [], true, null]);
    near(f.points[1].d, wall);
    near(f.length, wall * 2 - 0.42, 0.12);
  }
  hall();
  const f = D.flight(DOWN);
  near(f.points[1].y, 8.37);
  near(f.points[1].x, 6);
  assert.deepEqual([f.caught, kinds(f)], [true, ['wall']]);
});

test('it lands on the nearest open square when it has flown its reach', () => {
  hall([], { hero: { x: 1, y: 7 } });
  const f = D.flight(RIGHT + 0.12);
  const end = f.points.at(-1);
  near(f.length, 15);
  assert.equal(f.caught, false);
  assert.deepEqual(f.land, { x: Math.round(end.x), y: Math.round(end.y) });
  D.g.tiles[f.land.y * D.W + f.land.x] = 'fire';
  const beside = D.flight(RIGHT + 0.12).land;
  assert.ok(Math.hypot(beside.x - end.x, beside.y - end.y) < 1.5 && D.open(beside.x, beside.y));
});

test('each hero throws differently, and Gungnir helps them all', () => {
  const far = (who, relics = [], way = 0.7) => {
    hall([], { who, relics });
    const f = D.flight(way);
    return [f.length, kinds(f).length];
  };
  assert.deepEqual(
    [0, 1, 2, 3].map(who => D.HEROES[who].bounce),
    [4, 2, 7, 3],
  );
  const near5 = v => Math.round(v * 20) / 20;
  assert.deepEqual(
    [far(0), far(2), far(2, ['gungnir'])].map(([d]) => near5(d)),
    [15, 20, 26],
  );
  const boxed = (who, relics = []) => {
    hall(
      [],
      { who, relics, hero: { x: 6, y: 4 } },
      {
        pillar: [
          [5, 3],
          [7, 3],
          [5, 5],
          [7, 5],
          [4, 4],
          [8, 4],
          [6, 2],
          [6, 6],
        ],
      },
    );
    let most = 0;
    for (let a = 0; a < 6.28; a += 0.03) most = Math.max(most, kinds(D.flight(a)).length);
    return most;
  };
  assert.deepEqual([boxed(1), boxed(3), boxed(0), boxed(1, ['gungnir'])], [3, 4, 5, 5]); // it stops at the bounce after its last
});

test('a hit bounces off, or flies on through whoever it fells, and hits harder each time', () => {
  hall([FOE('draugr', 6, 3)]);
  let f = D.flight(UP);
  assert.deepEqual([hits(f), kinds(f), powers(f), f.caught], [[[50, 1, 1, 1]], ['foe'], [1, 2, 2], true]);
  near(f.hits[0].d, 3.49);
  assert.deepEqual([f.hits[0].x, f.hits[0].y], [6, 3]);
  hall([FOE('draugr', 6, 3, { hp: 1 }), FOE('draugr', 6, 1)]);
  f = D.flight(UP);
  assert.deepEqual(
    [hits(f), kinds(f)],
    [
      [
        [50, 1, 0, 1],
        [51, 2, 0, 2],
      ],
      ['wall'],
    ],
  );
  assert.deepEqual(powers(f), [1, 4, 4]);
  assert.equal(D.g.foes[0].hp, 1); // nothing has happened yet
});

test('a bonus and a heavy weapon hit harder from the start', () => {
  hall([FOE('troll', 6, 3)]);
  assert.deepEqual(hits(D.flight(UP, 1)), [[50, 2, 3, 2]]);
  hall([FOE('troll', 6, 3)], { who: 1 });
  assert.deepEqual(hits(D.flight(UP)), [[50, 2, 3, 2]]);
});

test('big foes are easier to hit', () => {
  const grazes = kind => {
    hall([FOE(kind, 6, 3)], { hero: { x: 6, y: 7 } });
    const f = D.flight(UP + Math.asin(0.56 / 4));
    return f.hits.length > 0 && f.hits[0].d < 5;
  };
  assert.deepEqual(['draugr', 'wolf', 'archer', 'troll', 'grendel', 'cyclops'].map(grazes), [false, false, false, true, true, true]);
});

test('a shield-bearer shrugs off a straight throw, not one that has bounced', () => {
  hall([FOE('shield', 6, 3)]);
  assert.deepEqual(hits(D.flight(UP)), [[50, 0, 3, 1]]);
  assert.deepEqual(hits(D.flight(DOWN)), []); // caught before it gets there
  hall([FOE('shield', 6, 3)], { relics: ['aegis'] });
  assert.deepEqual(hits(D.flight(UP)), [[50, 1, 2, 1]]);
  hall([FOE('shield', 6, 3)], { who: 1 });
  assert.deepEqual(hits(D.flight(UP)), [[50, 2, 1, 2]]);
});

test('pillars and bumpers send it back, bumpers harder', () => {
  hall([], {}, { pillar: [[6, 3]] });
  let f = D.flight(UP);
  assert.deepEqual([kinds(f), powers(f), f.caught], [['wall'], [1, 2, 2], true]);
  near(f.points[1].y, 3.58);
  hall([], { hero: { x: 2, y: 4 } }, { pillar: [[6, 4]] });
  near(D.flight(RIGHT).points[1].x, 5.42);
  hall([], {}, { bumper: [[6, 3]] });
  f = D.flight(UP);
  assert.deepEqual([kinds(f), powers(f)], [['bumper'], [1, 3, 3]]);
  near(f.points[1].y, 3.53);
  hall([], { relics: ['thunder'] }, { bumper: [[6, 3]] });
  assert.deepEqual(powers(D.flight(UP)), [1, 4, 4]);
});

test('off a round bumper it leaves at an angle', () => {
  hall([], { hero: { x: 6, y: 7 } }, { bumper: [[6, 3]] });
  const f = D.flight(UP + Math.asin(0.3 / 4));
  const [, a, b] = f.points;
  assert.equal(a.kind, 'bumper');
  assert.ok(b.x - a.x > 2, 'thrown to its right, it goes off to the right');
});

test('the ravens bring it back after two foes, not after two hits on one', () => {
  const two = [FOE('draugr', 4, 3, { hp: 1 }), FOE('draugr', 4, 1, { hp: 1 })];
  const way = Math.atan2(-4, -2);
  hall(two, { relics: ['ravens'] });
  const f = D.flight(way);
  const g = [...f.hits];
  assert.ok(g.length >= 1);
  hall([FOE('draugr', 6, 3, { hp: 1 }), FOE('draugr', 6, 1, { hp: 1 })], { relics: ['ravens'], hero: { x: 6, y: 7 }, who: 1 });
  assert.deepEqual([D.flight(UP).caught, D.flight(UP).land], [true, null]);
});

test('Fafnir is hit across his whole chest', () => {
  for (const x of [5, 6, 7]) {
    hall([FOE('fafnir', 6, 0)], { floor: 9, hero: { x, y: 7 } });
    const [hit] = D.flight(UP).hits;
    assert.deepEqual([hit.id, hit.dealt, hit.left, hit.x, hit.y], [50, 1, 13, 6, 1]);
    near(hit.d, 7 - 0.1 - Math.sqrt(1.38 ** 2 - (x - 6) ** 2));
  }
  hall([FOE('fafnir', 6, 0)], { floor: 9, hero: { x: 4, y: 7 } });
  assert.deepEqual(D.flight(UP).hits, []);
});

test('it never lands under Fafnir', () => {
  const lands = foes => {
    hall(foes, { hero: { x: 6, y: 1 }, who: 0 });
    const seen = new Set();
    for (let a = 0; a < 6.28; a += 0.02) {
      const { land } = D.flight(a);
      if (land) seen.add(`${land.x},${land.y}`);
    }
    return ['5,0', '6,0', '7,0', '5,1', '6,1', '7,1'].filter(k => seen.has(k)).length;
  };
  assert.equal(lands([{ kind: 'fafnir', x: 6, y: 0, stun: 99 }]), 0);
  assert.ok(lands([]) > 0);
});
