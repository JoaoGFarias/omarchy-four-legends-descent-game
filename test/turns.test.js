import { test, assert } from '../testlib/soft.js';
import * as D from '../src/rules.js';
import { DOWN, UP, hall, types } from '../testlib/helpers.js';

const FOE = (kind, x, y, more) => ({ kind, x, y, ...more });
const AWAY = FOE('draugr', 0, 0, { stun: 99, id: 99 }); // someone left, so the floor isn't cleared
const shove = (dx = 0, dy = -1) => D.act({ go: [dx, dy] });
const still = { stun: 99 };
const spot = f => [f.x, f.y];

test('the hero walks on open floor only', () => {
  hall([AWAY], {}, { pillar: [[6, 6]], fire: [[5, 7]], bumper: [[7, 7]] });
  for (const way of [
    [0, -1],
    [-1, 0],
    [1, 0],
  ])
    assert.equal(D.act({ go: way }), null);
  assert.deepEqual(D.act({ go: [0, 1] }), [{ type: 'walk', from: [6, 7], to: [6, 8] }]);
  assert.deepEqual([D.g.hero, D.act({ go: [0, 1] })], [{ x: 6, y: 8 }, null]);
});

test('waiting only lets the others move', () => {
  hall([AWAY]);
  assert.deepEqual([D.act({}), D.g.foes[0].stun], [[], 98]);
});

test('a throw that is caught scores for its hits; one that lands must be fetched', () => {
  const [d] = hall([FOE('draugr', 6, 3, still)]);
  const said = D.act({ throw: UP });
  assert.deepEqual(types(said), ['throw', 'hurt', 'catch']);
  assert.ok(Math.abs(said[1].d - 3.5) < 0.1);
  assert.deepEqual([d.hp, said[2].gain, D.g.score, D.g.axe, D.g.throws, D.g.bestHit], [1, 25, 25, null, 1, 1]);
  assert.deepEqual([D.act({ throw: DOWN }).at(-1), D.g.score], [{ type: 'catch', gain: 0 }, 25]);
  const land = D.act({ throw: 0.7 }).at(-1);
  assert.deepEqual([land.type, { x: land.x, y: land.y }], ['land', D.g.axe]);
  assert.equal(D.act({ throw: UP }), null);
  D.g.axe = { x: 6, y: 6 };
  assert.deepEqual([types(D.act({ go: [0, -1] })), D.g.axe], [['walk', 'take'], null]);
});

test('felling a foe scores its worth times the power of the blow', () => {
  hall([FOE('wolf', 6, 3, still), AWAY]);
  const said = D.act({ throw: UP });
  assert.ok(said[2].d > 3);
  delete said[2].d;
  assert.deepEqual(said[2], { type: 'die', id: 50, points: 60, x: 6, y: 3, power: 1, last: false });
  assert.deepEqual([D.g.kills, D.g.score, D.g.foes.length], [1, 60 + 25, 1]);
  hall([FOE('draugr', 6, 3, still), AWAY], { charged: true });
  D.act({ throw: UP });
  assert.deepEqual([D.g.score, D.g.kills, D.g.charged], [2 * 50 + 25, 1, false]);
});

test('a blocked throw clangs, and earns nothing', () => {
  hall([FOE('shield', 6, 3, still)]);
  const said = D.act({ throw: UP });
  assert.deepEqual(
    said.slice(1).map(({ d, ...e }) => e),
    [
      { type: 'clang', id: 50 },
      { type: 'catch', gain: 0 },
    ],
  );
  assert.equal(D.g.score, 0);
});

test('a shove hurts, spoils the blow, and slides a foe three squares', () => {
  const [t] = hall([FOE('shield', 6, 6, { plan: { dx: 0, dy: 1 }, stun: 9 })]);
  assert.deepEqual(shove(), [
    { type: 'shove', dx: 0, dy: -1 },
    { type: 'hurt', id: 50, dealt: 1, left: 2, power: 1 },
    {
      type: 'slide',
      id: 50,
      path: [
        [6, 6],
        [6, 5],
        [6, 4],
        [6, 3],
      ],
    },
  ]);
  assert.deepEqual([spot(t), t.plan, D.g.hero], [[6, 3], null, { x: 6, y: 7 }]);
});

test('Beowulf and the belt shove harder and further', () => {
  const far = more => {
    const [t] = hall([FOE('shield', 6, 6, { ...still, hp: 20 })], more);
    shove();
    return [20 - t.hp, 6 - t.y];
  };
  assert.deepEqual(
    [far({}), far({ who: 3 }), far({ relics: ['belt'] }), far({ who: 3, relics: ['belt'], hero: { x: 6, y: 7 } })],
    [
      [1, 3],
      [2, 5],
      [2, 5],
      [4, 6],
    ],
  );
});

test('trolls and bosses move one square at most, and Fafnir not at all', () => {
  const far = kind => {
    const [t] = hall([FOE(kind, 6, 6, still)]);
    shove();
    return 6 - t.y;
  };
  assert.deepEqual(['troll', 'grendel', 'cyclops', 'draugr'].map(far), [1, 1, 1, 3]);
  const plan = { cells: [] };
  const [f] = hall([FOE('fafnir', 6, 0, { plan, ...still })], { hero: { x: 6, y: 2 } });
  assert.deepEqual([types(shove()), spot(f), f.plan], [['shove', 'hurt'], [6, 0], plan]);
});

test('walls and pillars hurt whoever is knocked into them', () => {
  const [t] = hall([FOE('shield', 6, 6, still)], {}, { pillar: [[6, 4]] });
  assert.deepEqual(types(shove()), ['shove', 'hurt', 'slide', 'hurt']);
  assert.deepEqual([spot(t), t.hp], [[6, 5], 1]);
  const [w] = hall([FOE('shield', 12, 5, still)], { hero: { x: 11, y: 5 } });
  assert.deepEqual([types(shove(1, 0)), w.hp], [['shove', 'hurt', 'hurt'], 1]);
});

test('a bumper flings a foe back, over and over, but not for ever', () => {
  const [t] = hall([FOE('shield', 6, 6, { ...still, hp: 9 })], {}, { bumper: [[6, 5]] });
  shove();
  assert.deepEqual([spot(t), t.hp], [[6, 6], 7]); // the hero is in the way
  const [u] = hall([FOE('shield', 5, 3, { ...still, hp: 40 })], { hero: { x: 4, y: 3 } }, { bumper: [[6, 3]] });
  D.g.hero = { x: 5, y: 4 };
  D.slide(u, 1, 0, 3);
  assert.deepEqual([spot(u), 40 - u.hp], [[2, 3], 1]);
  const [v] = hall(
    [FOE('shield', 5, 3, { ...still, hp: 40 })],
    {},
    {
      bumper: [
        [4, 3],
        [6, 3],
      ],
    },
  );
  D.slide(v, 1, 0, 1);
  assert.deepEqual([spot(v), 40 - v.hp], [[5, 3], 1 + 2 + 3 + 4 + 5]);
  const [w] = hall(
    [FOE('shield', 5, 3, { ...still, hp: 2 })],
    {},
    {
      bumper: [
        [4, 3],
        [6, 3],
      ],
    },
  );
  D.slide(w, 1, 0, 1);
  assert.deepEqual(D.g.foes, []);
  assert.equal(w.hp, 0);
});

test('one foe knocked into another sends it on, and both are hurt', () => {
  const [a, b] = hall([FOE('shield', 6, 6, still), FOE('shield', 6, 4, still)]);
  shove();
  assert.deepEqual([spot(a), a.hp, spot(b), b.hp], [[6, 5], 1, [6, 2], 2]);
  const [, c, d] = hall([FOE('shield', 6, 6, still), FOE('shield', 6, 5, still), FOE('shield', 6, 4, still)]);
  shove();
  assert.deepEqual([c.hp, spot(c), d.hp, spot(d)], [0, [6, 5], 1, [6, 1]]);
  const [, e] = hall([FOE('shield', 6, 6, still), FOE('wolf', 6, 5, still)]);
  shove();
  assert.deepEqual([spot(e), e.hp], [[6, 5], 0]);
});

test('fire swallows small foes, and burns bosses', () => {
  hall([FOE('shield', 6, 6, still), AWAY], {}, { fire: [[6, 4]] });
  const said = shove();
  assert.deepEqual(said.slice(2), [
    {
      type: 'slide',
      id: 50,
      path: [
        [6, 6],
        [6, 5],
        [6, 4],
      ],
    },
    { type: 'burn', x: 6, y: 4 },
    { type: 'hurt', id: 50, dealt: 2, left: 0, power: 2 },
    { type: 'die', id: 50, points: 200, x: 6, y: 4, power: 2, last: false },
  ]);
  const [b] = hall([FOE('grendel', 6, 6, still)], {}, { fire: [[6, 5]] });
  assert.deepEqual(types(shove()), ['shove', 'hurt', 'slide', 'burn', 'hurt', 'wake', 'slide']);
  assert.deepEqual([spot(b), b.hp], [[6, 6], 4]);
  hall([FOE('grendel', 6, 6, { ...still, hp: 4, acted: true }), AWAY], {}, { fire: [[6, 5]] });
  assert.deepEqual(types(shove()), ['shove', 'hurt', 'slide', 'burn', 'hurt', 'die']);
});

test('a boss goes no lower than half its health until it has had a turn', () => {
  const left = more => D.spared(FOE(more.kind ?? 'fafnir', 6, 0, more));
  assert.deepEqual(
    [{}, { hp: 7 }, { hp: 6 }, { acted: true }, { kind: 'cyclops' }, { kind: 'grendel' }, { kind: 'troll' }].map(more =>
      left({ hp: D.KIND[more.kind ?? 'fafnir'].hp, ...more }),
    ),
    [7, 7, 0, 0, 5, 4, 0],
  );
});

test('a blow wakes a boss at half its health, out of stone too, and the next ones are blocked', () => {
  let told;
  const hurt = (foe, dealt, power) => {
    told.length = 0;
    D.hurtFoe(foe, dealt, power);
    return [types(told), foe.hp, foe.stun];
  };
  const [f] = hall([FOE('fafnir', 6, 0, { stun: 3 })], { floor: 9, relics: ['medusa'] });
  told = D.act({}); // what happens next is told here too
  assert.deepEqual(hurt(f, 6, 6), [['hurt'], 8, 2]);
  assert.deepEqual(hurt(f, 9, 9), [['hurt', 'wake'], 7, 0]);
  assert.deepEqual(hurt(f, 9, 9), [['clang'], 7, 0]);
  f.acted = true;
  assert.deepEqual(hurt(f, 3, 3), [['hurt'], 4, 0]);
  assert.deepEqual(hurt(f, 9, 9), [['hurt', 'die'], 0, 0]);
  const [weak] = hall([FOE('fafnir', 6, 0, { hp: 6, stun: 1 })], { floor: 9 });
  told = D.act({}); // from a run saved before this rule
  assert.deepEqual(hurt(weak, 9, 9), [['hurt', 'die'], 0, 0]);
});

test('the aiming line knows that a boss holds out', () => {
  const [f] = hall([FOE('fafnir', 6, 0, { ...still, hp: 8 })], { floor: 9 });
  const dealt = () => D.flight(UP, 5).hits[0];
  assert.deepEqual([dealt().dealt, dealt().left], [1, 7]);
  f.hp = 7;
  assert.deepEqual([dealt().dealt, dealt().left], [0, 7]);
  f.acted = true;
  assert.deepEqual([dealt().dealt, dealt().left], [6, 1]);
});

test('a strike or a step is a turn, and making ready is none', () => {
  const [f] = hall([FOE('fafnir', 6, 0)], { floor: 9, hp: 9 });
  D.act({});
  assert.deepEqual([!!f.plan, f.acted], [true, undefined]);
  D.act({});
  assert.equal(f.acted, true);
  const [c] = hall([FOE('cyclops', 3, 2)]);
  D.act({});
  assert.deepEqual([spot(c).join() !== '3,2', c.acted], [true, true]);
});

test('embers burst over everyone beside the fire', () => {
  const others = [FOE('shield', 7, 5, still), FOE('shield', 5, 3, still), FOE('shield', 8, 4, still), FOE('shield', 6, 2, still)];
  const burst = relics => {
    const [, ...rest] = hall([FOE('shield', 6, 6, still), ...others], { relics }, { fire: [[6, 4]] });
    shove();
    return rest.map(f => f.hp);
  };
  assert.deepEqual(
    [burst(['ember']), burst([])],
    [
      [1, 1, 3, 3],
      [3, 3, 3, 3],
    ],
  );
});

test('Medusa turns to stone whoever takes a hit of four or more', () => {
  const hit = (power, relics, hp = 9) => {
    const [t] = hall([FOE('troll', 6, 3, { hp, plan: { slam: true } })], { relics });
    D.hurtFoe(t, 1, power);
    return [t.stun, t.plan];
  };
  assert.deepEqual(
    [hit(4, ['medusa']), hit(3, ['medusa']), hit(4, []), hit(4, ['medusa'], 1)],
    [
      [2, null],
      [0, { slam: true }],
      [0, { slam: true }],
      [0, { slam: true }],
    ],
  );
});

test('the Helm of Awe takes one blow, and hearts run out', () => {
  hall([FOE('draugr', 6, 6, { plan: { dx: 0, dy: 1 } })], { guard: true, relics: ['awe'] });
  assert.deepEqual([types(D.act({})), D.g.hp, D.g.guard], [['strike', 'ward'], 6, false]);
  D.act({}); // it makes ready again
  D.act({});
  assert.equal(D.g.hp, 5);
  D.g.hp = 1;
  D.act({});
  const said = D.act({});
  assert.deepEqual(
    [said.find(e => e.type === 'ouch'), D.g.hp, D.g.over, D.act({})],
    [{ type: 'ouch', dealt: 1, left: 0 }, 0, 'lost', null],
  );
  hall([FOE('troll', 6, 6, { plan: { slam: true } })], { hp: 1 });
  assert.equal(D.act({}).find(e => e.type === 'ouch').left, 0);
});

test('foes strike where they aimed, whoever stands there now', () => {
  const [a, b] = hall([FOE('draugr', 5, 6, { plan: { dx: 1, dy: 0 } }), FOE('shield', 6, 6, still)]);
  const said = D.act({});
  assert.deepEqual(said.slice(0, 2), [
    { type: 'strike', id: 50, cells: [[6, 6]], kind: 'draugr' },
    { type: 'hurt', id: 51, dealt: 1, left: 2, power: 2 },
  ]);
  assert.deepEqual([D.g.hp, a.hp, b.hp], [6, 2, 2]);
  hall([FOE('troll', 5, 6, { plan: { slam: true } }), FOE('wolf', 4, 6), FOE('wolf', 7, 6, still)]);
  D.act({});
  assert.deepEqual([D.g.foes.length, D.g.hp], [2, 4]);
});

test('what each foe threatens', () => {
  const cells = (f, tiles, more = {}) => {
    const [t] = hall([f, ...(more.others ?? [])], { hero: { x: 6, y: 7 } }, tiles);
    return D.threat(t);
  };
  assert.deepEqual(cells(FOE('draugr', 3, 3)), []);
  assert.deepEqual(cells(FOE('draugr', 3, 3, { plan: { dx: 1, dy: 0 } })), [[4, 3]]);
  assert.deepEqual(cells(FOE('wolf', 3, 3, { plan: { dx: 1, dy: 0 } })), [
    [4, 3],
    [5, 3],
  ]);
  assert.deepEqual(cells(FOE('wolf', 3, 3, { plan: { dx: 1, dy: 0 } }), { fire: [[4, 3]], bumper: [[5, 3]] }), [[4, 3]]);
  assert.deepEqual(cells(FOE('wolf', 3, 3, { plan: { dx: 1, dy: 0 } }), { pillar: [[4, 3]] }), []);
  assert.deepEqual(cells(FOE('archer', 6, 0, { plan: { dx: 0, dy: 1 } })).length, 7);
  assert.deepEqual(cells(FOE('cyclops', 6, 0, { plan: { dx: 0, dy: 1 } })).length, 8);
  assert.deepEqual(cells(FOE('archer', 6, 0, { plan: { dx: 0, dy: 1 } }), {}, { others: [FOE('draugr', 6, 2)] }), [
    [6, 1],
    [6, 2],
  ]);
  assert.deepEqual(cells(FOE('cyclops', 6, 0, { plan: { dx: 0, dy: 1 } }), {}, { others: [FOE('draugr', 6, 2)] }).length, 8);
  assert.deepEqual(cells(FOE('troll', 0, 0, { plan: { slam: true } }), { pillar: [[1, 1]] }), [
    [1, 0],
    [0, 1],
  ]);
  assert.equal(cells(FOE('grendel', 3, 3, { plan: { slam: true } })).length, 8);
  assert.deepEqual(cells(FOE('fafnir', 6, 0, { plan: { cells: [[1, 2]] } })), [[1, 2]]);
});

test('when foes make ready to strike', () => {
  const plan = (kind, x, y, tiles) => {
    const [t] = hall([FOE(kind, x, y)], {}, tiles);
    return D.prepare(t);
  };
  assert.deepEqual(plan('draugr', 6, 6), { dx: 0, dy: 1 });
  assert.deepEqual(plan('draugr', 7, 7), { dx: -1, dy: 0 });
  assert.deepEqual([plan('draugr', 6, 5), plan('draugr', 5, 6), plan('troll', 6, 5), plan('grendel', 4, 7)], [null, null, null, null]);
  assert.deepEqual([plan('wolf', 6, 5), plan('wolf', 6, 4)], [{ dx: 0, dy: 1 }, null]);
  assert.deepEqual([plan('troll', 5, 6), plan('grendel', 6, 8)], [{ slam: true }, { slam: true }]);
  assert.deepEqual(
    [plan('archer', 6, 0), plan('archer', 6, 0, { pillar: [[6, 3]] }), plan('cyclops', 0, 7)],
    [{ dx: 0, dy: 1 }, null, { dx: 1, dy: 0 }],
  );
});

test('foes come closer by the shortest open way, then make ready', () => {
  const [d] = hall([FOE('draugr', 6, 3)]);
  assert.deepEqual(D.act({}), [
    {
      type: 'slide',
      id: 50,
      path: [
        [6, 3],
        [6, 4],
      ],
      walk: true,
    },
  ]);
  D.act({});
  D.act({});
  assert.deepEqual([spot(d), d.plan, D.g.hp], [[6, 6], { dx: 0, dy: 1 }, 6]);
  const [w] = hall([FOE('wolf', 6, 2)]);
  D.act({});
  assert.deepEqual([spot(w), w.plan], [[6, 4], null]);
  const [e] = hall([FOE('draugr', 6, 5)], {}, { pillar: [[6, 6]], fire: [[5, 5]] });
  D.act({});
  assert.deepEqual(spot(e), [7, 5]);
});

test('foes do not walk through each other, and wait when shut in', () => {
  const [a] = hall([FOE('draugr', 0, 0), AWAY, FOE('draugr', 0, 1, still)].map((f, i) => (i === 1 ? { ...f, x: 1, y: 0 } : f)));
  assert.deepEqual([D.act({}), spot(a)], [[], [0, 0]]);
  const [b] = hall(
    [FOE('draugr', 0, 0)],
    {},
    {
      pillar: [
        [1, 0],
        [0, 1],
      ],
    },
  );
  assert.deepEqual([D.act({}), spot(b)], [[], [0, 0]]);
});

test('a foe shut in a corner paces up and down', () => {
  const [a] = hall(
    [FOE('draugr', 0, 0)],
    {},
    {
      pillar: [
        [2, 0],
        [0, 1],
        [1, 1],
      ],
    },
  );
  D.act({});
  assert.deepEqual(spot(a), [1, 0]);
  D.act({});
  assert.deepEqual(spot(a), [0, 0]);
});

test('an archer looks for a line, and stays where it has one', () => {
  const [a] = hall([FOE('archer', 5, 3)]);
  D.act({});
  assert.deepEqual([spot(a), a.plan], [[6, 3], { dx: 0, dy: 1 }]);
  const [b] = hall([FOE('archer', 6, 3)]);
  D.act({});
  assert.deepEqual([spot(b), b.plan], [[6, 3], { dx: 0, dy: 1 }]);
});

test('Fafnir breathes down the hall, then across it, then calls for help', () => {
  const [f] = hall([FOE('fafnir', 6, 0)], { floor: 9, hero: { x: 3, y: 7 } });
  D.act({});
  assert.deepEqual([f.turn, f.plan.cells.length, new Set(f.plan.cells.map(c => c[0]))], [1, 18, new Set([3, 4])]);
  D.g.hero = { x: 9, y: 7 };
  D.act({});
  assert.deepEqual([D.g.hp, f.turn, f.plan.cells.length, new Set(f.plan.cells.map(c => c[1]))], [6, 2, 26, new Set([7, 6])]);
  const said = D.act({});
  assert.deepEqual(
    [D.g.hp, types(said), D.g.foes.slice(1).map(o => [o.kind, o.x, o.y, o.stun, o.hp])],
    [
      4,
      ['strike', 'ouch', 'rise', 'rise'],
      [
        ['draugr', 1, 2, 1, 2],
        ['draugr', 11, 2, 1, 2],
      ],
    ],
  );
  assert.equal(f.plan, null);
});

test('where he breathes', () => {
  const cells = (turn, x, y, tiles, level = 1) => {
    const [f] = hall([FOE('fafnir', 6, 0, { turn })], { floor: 9, level, hero: { x, y } }, tiles);
    return D.dragonPlan(f)?.cells ?? null;
  };
  const cols = c => [...new Set(c.map(([x]) => x))].sort((a, b) => a - b);
  const rows = c => [...new Set(c.map(([, y]) => y))].sort((a, b) => a - b);
  assert.deepEqual(
    [cols(cells(1, 6, 7)), cols(cells(1, 7, 7)), cols(cells(1, 0, 7)), cols(cells(1, 12, 7))],
    [
      [6, 7],
      [6, 7],
      [0, 1],
      [11, 12],
    ],
  );
  assert.deepEqual(
    [
      cells(1, 6, 7).length,
      cells(1, 6, 7, {
        pillar: [
          [6, 4],
          [7, 5],
        ],
      }).length,
    ],
    [14, 12],
  );
  assert.deepEqual([rows(cells(2, 6, 5)), rows(cells(2, 6, 6)), rows(cells(2, 6, 1)), cells(2, 6, 0)], [[5, 6], [5, 6], [2], []]);
  assert.equal(cells(2, 6, 5, { pillar: [[3, 5]] }).length, 25);
  assert.deepEqual([cells(4, 6, 7).length, cells(3, 6, 7), cells(6, 6, 5).length], [14, null, 26]);
});

test('whom he calls, and when the hall is full', () => {
  const calls = (foes, level, hp = 14, tiles, hero = { x: 6, y: 7 }) => {
    const [f] = hall([FOE('fafnir', 6, 0, { turn: 3, hp }), ...foes], { floor: 9, level, hero }, tiles);
    const plan = D.dragonPlan(f);
    return [plan === null, D.g.foes.slice(1 + foes.length).map(o => [o.kind, o.x, o.y])];
  };
  const one = FOE('wolf', 3, 3);
  assert.deepEqual(calls([], 0), [
    true,
    [
      ['draugr', 1, 2],
      ['draugr', 11, 2],
    ],
  ]);
  assert.deepEqual([calls([one], 0)[0], calls([one], 1)[0], calls([one, one], 1)[0], calls([one, one], 2)[0]], [false, true, false, true]);
  assert.deepEqual([calls([], 1, 7)[1][0][0], calls([], 1, 8)[1][0][0]], ['archer', 'draugr']);
  assert.deepEqual(
    calls(
      [FOE('wolf', 1, 2)],
      1,
      14,
      {
        pillar: [
          [1, 3],
          [11, 2],
        ],
      },
      { x: 11, y: 3 },
    )[1],
    [
      ['draugr', 1, 1],
      ['draugr', 11, 1],
    ],
  );
  assert.deepEqual(
    calls([], 1, 14, {
      pillar: [
        [1, 1],
        [1, 2],
        [1, 3],
        [1, 4],
        [11, 1],
        [11, 2],
        [11, 3],
      ],
    })[1],
    [['draugr', 11, 4]],
  );
  assert.deepEqual([D.g.foes[1].id > 0, D.g.foes[1].stun], [true, 1]);
});

test('he draws breath now and then, more often when the game is gentle', () => {
  const rests = level => {
    const [f] = hall([FOE('fafnir', 6, 0)], { floor: 9, level, max: 999, hp: 999, hero: { x: 6, y: 7 } });
    const out = [];
    for (let n = 1; n <= 10; n++) {
      D.g.foes.splice(1);
      D.act({});
      if (!f.plan) out.push(f.turn);
    }
    return out;
  };
  assert.deepEqual(
    [rests(0), rests(1), rests(2)],
    [
      [2, 3, 4, 6, 7, 8, 10],
      [3, 5, 7, 10],
      [3, 5, 7, 10],
    ],
  );
});

test('clearing a floor heals, scores and offers three relics', () => {
  const clear = more => {
    hall([FOE('wolf', 6, 6)], { hp: 3, floor: 2, ...more });
    shove();
    return [D.g.score - 60, D.g.hp];
  };
  assert.deepEqual(
    [clear({}), clear({ level: 0 }), clear({ level: 2 }), clear({ relics: ['grail'] }), clear({ hp: 6 })],
    [
      [400, 4],
      [200, 4],
      [600, 4],
      [400, 5],
      [400, 6],
    ],
  );
  assert.deepEqual([D.g.picks.length, new Set(D.g.picks).size, D.g.over, D.act({})], [3, 3, null, null]);
  const all = [...D.RELICS];
  clear({ relics: all.slice(2) });
  assert.deepEqual([...D.g.picks].sort(), all.slice(0, 2).sort());
});

test('the last floor wins the run, with points for hearts left', () => {
  hall([FOE('wolf', 6, 6)], { floor: 9, hp: 3 });
  const said = shove();
  assert.deepEqual(
    [D.g.over, D.g.score, D.g.picks, said.at(-1).type, said.find(e => e.type === 'die').last],
    ['won', 60 + 1800 + 4 * 200, null, 'clear', true],
  );
});

test('a relic is taken, and the next floor begins', () => {
  hall([], { picks: ['belt', 'apple'], hp: 2, axe: { x: 1, y: 1 }, charged: true, hero: { x: 1, y: 1 } });
  assert.deepEqual(
    [D.takeRelic(2), D.g.floor, D.takeRelic(1), D.g.floor, D.g.relics, D.g.max, D.g.hp],
    [false, 1, true, 2, ['apple'], 8, 8],
  );
  assert.deepEqual(
    [D.g.hero, D.g.axe, D.g.picks, D.g.charged, D.g.guard, D.takeRelic(0)],
    [{ x: 6, y: 7 }, null, null, false, false, false],
  );
  D.g.picks = ['awe'];
  D.g.hp = 3;
  D.takeRelic(0);
  assert.deepEqual([D.g.guard, D.g.hp], [true, 3]);
});

test('Mjolnir charges the next throw after a catch', () => {
  const [t] = hall([FOE('troll', 6, 3, still)], { relics: ['mjolnir'] });
  D.act({ throw: UP });
  assert.deepEqual([t.hp, D.g.charged], [4, true]);
  D.act({ throw: UP });
  assert.deepEqual([t.hp, D.g.charged], [2, true]);
  D.act({ throw: 0.7 });
  assert.equal(D.g.charged, false);
});

test('Draupnir sends a second one with every third throw', () => {
  const thrown = relics => {
    hall([AWAY], { relics });
    return [1, 2, 3, 4].map(() => {
      D.g.axe = null;
      return D.act({ throw: DOWN })
        .filter(e => e.type === 'throw')
        .map(e => e.twin);
    });
  };
  assert.deepEqual(
    [thrown(['draupnir']), thrown([])],
    [
      [[false], [false], [false, true], [false]],
      [[false], [false], [false], [false]],
    ],
  );
});

test('Hermes makes a catch after a hit free, and only that', () => {
  const [t, other] = hall([FOE('troll', 6, 3, still), AWAY], { relics: ['hermes'] });
  D.act({ throw: DOWN });
  assert.equal(other.stun, 98);
  D.act({ throw: UP });
  assert.deepEqual([t.hp, other.stun], [4, 98]);
  D.act({});
  D.g.relics = [];
  D.act({ throw: UP });
  assert.equal(other.stun, 96);
});

test('Hermes gives one free turn, and the next only after the foes have had theirs', () => {
  const [dragon] = hall([{ kind: 'fafnir', x: 6, y: 0 }], { floor: 9, relics: ['hermes'] });
  const turns = [];
  for (let n = 0; n < 5; n++) {
    D.g.hp = 5;
    D.act({ throw: UP });
    turns.push([dragon.hp, dragon.turn ?? 0]);
  }
  assert.deepEqual(turns, [
    [13, 0],
    [12, 1],
    [11, 1],
    [10, 2],
    [9, 2],
  ]);
  D.act({});
  assert.equal(D.g.sped, false);
});

test('a turn that Sleipnir takes from the foes does not give Hermes a new one', () => {
  const foes = hall([FOE('wolf', 6, 3, still), FOE('wolf', 6, 1, still), FOE('troll', 6, 0, still), AWAY], {
    relics: ['hermes', 'sleipnir'],
    sped: true,
  });
  D.act({ throw: UP });
  assert.deepEqual([foes[3].stun, D.g.sped], [99, true]);
});

test('Hermes starts every floor afresh, and a run saved before this rule goes on', () => {
  hall([AWAY], { relics: ['hermes'], sped: true });
  D.nextFloor();
  assert.equal(D.g.sped, false);
  const old = hall([FOE('troll', 6, 3, still), AWAY], { relics: ['hermes'] });
  delete D.g.sped;
  D.resume(D.restore(JSON.parse(JSON.stringify(D.g))));
  D.act({ throw: UP });
  assert.deepEqual([D.g.foes.map(f => f.stun), D.g.sped], [old.map(f => f.stun), true]);
});

test('Sleipnir skips the foes after two fall in one turn', () => {
  const left = (relics, second) => {
    const list = hall([FOE('wolf', 6, 3, still), FOE('wolf', second, 1, still), AWAY], { relics });
    D.act({ throw: UP });
    return list[2].stun;
  };
  assert.deepEqual([left(['sleipnir'], 6), left(['sleipnir'], 2), left([], 6)], [99, 98, 98]);
});

test('the storm jumps to another foe within two squares', () => {
  const jumps = (x, y, relics = ['storm']) => {
    const [, b] = hall([FOE('troll', 6, 3, still), FOE('troll', x, y, still)], { relics });
    const said = D.act({ throw: UP });
    return [5 - b.hp, said.filter(e => e.type === 'arc')];
  };
  assert.deepEqual(
    [jumps(8, 1), jumps(4, 5)[0], jumps(9, 3), jumps(6, 0), jumps(8, 1, [])],
    [[1, [{ type: 'arc', from: [6, 3], to: [8, 1] }]], 1, [0, []], [0, []], [0, []]],
  );
});

test('the run remembers what felled the hero', () => {
  hall([FOE('troll', 6, 6, { plan: { slam: true } }), AWAY], { hp: 3 });
  D.act({});
  assert.deepEqual([D.g.hp, D.g.felled], [1, null]);
  D.g.foes[0].plan = { slam: true };
  D.act({});
  assert.deepEqual([D.g.over, D.g.felled], ['lost', 'troll']);
});

test('a move that is surely the last is known beforehand, and trying it changes nothing', () => {
  const foes = hall([FOE('troll', 5, 6, { plan: { slam: true } }), AWAY], { hp: 2 });
  const before = structuredClone(D.g);
  const run = D.g;
  assert.deepEqual([D.fatal({}), D.fatal({ go: [0, 1] }), D.fatal({ go: [1, 0] })], [true, false, false]);
  assert.deepEqual([D.g, D.g === run, D.g.foes[0] === foes[0]], [before, true, true]);
  D.g.hp = 3;
  assert.equal(D.fatal({}), false);
  D.g.floor = 9;
  D.g.foes = [{ id: 1, kind: 'fafnir', x: 6, y: 0, hp: 14, plan: null, stun: 0, turn: 2 }];
  D.fatal({});
  D.act({});
  const [, one, two] = D.g.foes.map(f => f.id);
  assert.equal(two, one + 1);
});

const hurts = said => said.filter(e => e.type === 'hurt').map(e => [e.id - 50, e.dealt, e.power]);
test('a knock grows as it is passed on, into the next foe and the wall behind', () => {
  hall([FOE('draugr', 9, 7, { ...still, hp: 9 }), FOE('draugr', 10, 7, { ...still, hp: 9 }), FOE('draugr', 11, 7, { ...still, hp: 9 })], {
    hero: { x: 8, y: 7 },
  });
  assert.deepEqual(hurts(shove(1, 0)).slice(1), [
    [0, 1, 1],
    [1, 1, 1],
    [1, 2, 2],
    [2, 2, 2],
    [2, 3, 3],
  ]);
});

test('a boss knocked sideways into fire by another foe is burnt harder, and steps back out', () => {
  const [, boss] = hall([FOE('draugr', 7, 7, { ...still, hp: 9 }), FOE('grendel', 8, 7, { ...still, hp: 9 })], {}, { fire: [[9, 7]] });
  const said = shove(1, 0);
  assert.deepEqual(hurts(said).at(-1), [1, 3, 3]);
  assert.deepEqual(
    [spot(boss), said.at(-1)],
    [
      [8, 7],
      {
        type: 'slide',
        id: 51,
        path: [
          [9, 7],
          [8, 7],
        ],
      },
    ],
  );
});

test('a foe flung back by a bumper is seen to slide from there', () => {
  hall([FOE('draugr', 6, 6, { ...still, hp: 9 })], {}, { bumper: [[6, 3]] });
  assert.deepEqual(
    shove()
      .filter(e => e.type === 'slide')
      .map(e => e.path),
    [
      [
        [6, 6],
        [6, 5],
        [6, 4],
      ],
      [
        [6, 4],
        [6, 5],
        [6, 6],
      ],
    ],
  );
});

test('an archer with no line walks to the nearest square that has one, rather than stand about', () => {
  const [archer] = hall([FOE('archer', 6, 4)], { hero: { x: 5, y: 1 } });
  D.act({});
  assert.ok(archer.plan && archer.x === 5, `${archer.x},${archer.y}`);
  const [far] = hall(
    [FOE('archer', 2, 2)],
    { hero: { x: 10, y: 7 } },
    {
      pillar: [
        [10, 2],
        [2, 7],
        [3, 7],
      ],
    },
  );
  for (let k = 0; k < 9 && !far.plan; k++) D.act({});
  assert.ok(far.plan, 'it gets there in the end, round what is in the way');
});

test('an archer who is walled in stays where it is', () => {
  const [archer] = hall(
    [FOE('archer', 0, 0)],
    { hero: { x: 6, y: 7 } },
    {
      pillar: [
        [1, 0],
        [0, 1],
      ],
    },
  );
  D.act({});
  assert.deepEqual([archer.x, archer.y, archer.plan], [0, 0, null]);
});
