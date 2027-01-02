import { test, assert } from '../testlib/soft.js';
import { bossBelow, humOf, noticed, relicsAtWork } from '../src/hark.js';
import { RELICS } from '../src/rules.js';

test('a boss is heard from the floor above its own', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9].map(bossBelow), [null, 'grendel', null, null, 'cyclops', null, null, 'fafnir', null]);
});

test('struck squares hum louder the nearer they are, and higher under your feet', () => {
  const at = (...cells) => humOf(new Set(cells.map(([x, y]) => y * 13 + x)), { x: 4, y: 3 }, 13);
  assert.deepEqual(at(), { loud: 0, high: false });
  assert.deepEqual(at([4, 3]), { loud: 1, high: true });
  const near = (a, b) => assert.ok(!a.high && Math.abs(a.loud - b) < 1e-9, `${a.loud} is not ${b}`);
  near(at([5, 3]), 0.7);
  near(at([3, 5]), 0.5);
  near(at([12, 8], [3, 5]), 0.5);
  near(at([12, 8]), 0.3);
  assert.equal(at([9, 1], [4, 3]).high, true);
});

test('each enemy notices the hero once', () => {
  const known = new Set();
  const a = { id: 1, plan: { dx: 1 } };
  const b = { id: 2, plan: null };
  assert.deepEqual(noticed(known, [a, b]), [a]);
  assert.deepEqual(noticed(known, [a, b]), []);
  b.plan = { slam: true };
  assert.deepEqual(noticed(known, [a, b]), [b]);
  assert.deepEqual([...known], [1, 2]);
});

// A throw with that first power, length, number of bounces and hits as [id, dealt].
const thrown = (power, length, bounces, hits, twin = false) => ({
  type: 'throw',
  twin,
  flight: {
    length,
    points: [{ power }, ...Array.from({ length: bounces }, () => ({ kind: 'wall' })), { power }],
    hits: hits.map(([id, dealt]) => ({ id, dealt })),
  },
});

const WAS = new Map([
  [1, { kind: 'shield' }],
  [2, { kind: 'wolf' }],
]);

const works = (events, more = {}, relics = RELICS) => {
  const map = relicsAtWork(events, relics, { was: WAS, by: { bite: 1, bounce: 4, reach: 15.1 }, sped: false, left: 1, ...more });
  return events.map(e => (map.get(e) ?? []).join(' '));
};

test('a throw: a second one, a charged one, and one that goes further or bounces more than it could', () => {
  assert.deepEqual(works([thrown(1, 15, 4, []), thrown(1, 15, 4, [], true)]), ['', 'draupnir']);
  assert.deepEqual(works([thrown(2, 15, 4, [])]), ['mjolnir']);
  assert.deepEqual(works([thrown(1, 15.2, 4, [])]), ['gungnir']);
  assert.deepEqual(works([thrown(1, 15.1, 5, [])]), ['gungnir']);
  assert.deepEqual(works([thrown(1, 15.1, 4, [])]), ['']);
  assert.deepEqual(works([thrown(2, 20, 4, [])]), ['mjolnir gungnir']);
  assert.deepEqual(works([thrown(2, 20, 4, [])], {}, ['gungnir', 'belt']), ['gungnir']);
});

test('a hit: a shield that no longer helps, and an enemy turned to stone', () => {
  const t = thrown(1, 9, 0, [[1, 1]]);
  const hurt = (id, power, left) => ({ type: 'hurt', id, power, left });
  assert.deepEqual(works([t, hurt(1, 1, 2)]), ['', 'aegis']);
  assert.deepEqual(works([t, hurt(1, 2, 1), hurt(2, 1, 0), hurt(9, 1, 1)]), ['', '', '', '']);
  for (const type of ['land', 'catch', 'arc']) assert.equal(works([t, { type }, hurt(1, 1, 2)])[2], '');
  assert.deepEqual(works([hurt(1, 1, 2)]), ['']);
  assert.deepEqual(works([t, hurt(2, 4, 1), hurt(2, 4, 0), hurt(2, 3, 1)]), ['', 'medusa', '', '']);
});

test('a catch: after two different enemies, and a turn that costs nothing', () => {
  const caught = { type: 'catch' };
  const ravens = (...throws) => works([...throws, caught]).at(-1);
  assert.equal(
    ravens(
      thrown(1, 9, 1, [
        [1, 1],
        [2, 1],
      ]),
    ),
    'ravens',
  );
  assert.equal(
    ravens(
      thrown(1, 9, 1, [
        [1, 1],
        [1, 1],
      ]),
    ),
    '',
  );
  assert.equal(
    ravens(
      thrown(1, 9, 1, [
        [1, 1],
        [2, 0],
      ]),
    ),
    '',
  );
  const both = [
    [1, 1],
    [2, 1],
  ];
  assert.equal(ravens(thrown(1, 9, 1, [[1, 1]]), thrown(1, 9, 1, both, true)), '');
  assert.equal(works([caught])[0], '');
  assert.equal(works([thrown(1, 9, 1, [[1, 1]]), caught], { sped: true })[1], 'hermes');
  assert.deepEqual(works([{ type: 'land' }], { sped: true }), ['']);
});

test('fire bursts only when it swallows somebody', () => {
  const burn = { type: 'burn' };
  assert.deepEqual(works([burn, { type: 'hurt', left: 0, power: 2 }]), ['ember', '']);
  assert.deepEqual(works([burn, { type: 'hurt', left: 4, power: 2 }]), ['', '']);
});

test('the rest: a shove, a spark, a blow that does nothing, a floor that heals, two in one turn', () => {
  const each = ['shove', 'arc', 'ward', 'clear', 'walk'].map(type => ({ type }));
  assert.deepEqual(works(each), ['belt', 'storm', 'awe', 'grail', '']);
  const die = [{ type: 'die' }, { type: 'die' }, { type: 'die' }];
  assert.deepEqual(works(die), ['', 'sleipnir', '']);
  assert.deepEqual(works(die, { left: 0 }), ['', '', '']);
  assert.deepEqual(works(die.slice(1)), ['', 'sleipnir']);
  assert.deepEqual(works([{ type: 'strike', power: 5, left: 2 }, ...die.slice(1)]), ['', '', 'sleipnir']);
  assert.deepEqual(works(die.slice(2)), ['']);
  assert.deepEqual(works(each, {}, []), ['', '', '', '', '']);
});
