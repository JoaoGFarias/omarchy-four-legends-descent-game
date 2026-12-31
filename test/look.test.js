// What is read out: names of squares, and the few things of a turn that matter for the next.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/rules.js';
import * as L from '../src/look.js';
import { hall } from '../testlib/helpers.js';

const at = foe => foe && L.placeOf(foe.x, foe.y);
const all = list => list.map(at);
test('squares are named by a letter and a number, from the top left', () => {
  assert.deepEqual(
    [
      [0, 0],
      [4, 5],
      [12, 8],
    ].map(([x, y]) => L.placeOf(x, y)),
    ['A1', 'E6', 'M9'],
  );
});

test('a list goes round, from its start when nothing in it was chosen', () => {
  assert.deepEqual(
    [null, 7, 9, 4].map(i => L.nextOf([7, 9, 4], i)),
    [7, 9, 4, 7],
  );
});

test('enemies come nearest first, in steps', () => {
  hall([
    { kind: 'wolf', x: 1, y: 7 },
    { kind: 'wolf', x: 6, y: 3 },
    { kind: 'wolf', x: 8, y: 6 },
    { kind: 'wolf', x: 10, y: 8 },
    { kind: 'wolf', x: 3, y: 6 },
  ]); // the hero is at G8
  assert.deepEqual(all(L.nearestFirst()), ['I7', 'G4', 'D7', 'B8', 'K9']);
  assert.deepEqual(all(D.g.foes), ['B8', 'G4', 'I7', 'K9', 'D7'], 'the enemies themselves stay in their order');
});

test('who is about to strike the hero, and where beside the hero it is safe', () => {
  const foes = hall([
    { kind: 'archer', x: 2, y: 7, plan: { dx: 1, dy: 0 } },
    { kind: 'wolf', x: 7, y: 5, plan: { dx: 0, dy: 1 } },
    { kind: 'draugr', x: 6, y: 8 },
  ]);
  assert.deepEqual(
    [...L.struckNext()].sort((a, b) => a - b),
    [
      [7, 6],
      [3, 7],
      [4, 7],
      [5, 7],
      [6, 7],
      [7, 7],
    ].map(([x, y]) => y * D.W + x),
  );
  assert.deepEqual(L.strikers(), [foes[0]]);
  assert.deepEqual(
    L.safeSteps().map(([x, y]) => L.placeOf(x, y)),
    ['G7'],
    'not the struck ones to the sides, nor the one with an enemy',
  );
  D.g.tiles[6 * D.W + 6] = 'fire';
  assert.deepEqual(L.safeSteps(), []);
  D.g.hero = { x: 6, y: 1 };
  assert.deepEqual(L.safeSteps(), [
    [6, 0],
    [7, 1],
    [6, 2],
    [5, 1],
  ]);
  assert.deepEqual(L.strikers(), []);
});

test('a turn in short', () => {
  const [near, far] = hall([
    { kind: 'wolf', x: 6, y: 5 },
    { kind: 'troll', x: 0, y: 0 },
  ]);
  const gone = { kind: 'draugr', x: 1, y: 1 };
  const was = new Map([
    [9, gone],
    [near.id, near],
  ]);
  D.g.axe = { x: 3, y: 3 };
  assert.deepEqual(L.newsOf([], was), { fallen: [], hurt: [], risen: [], hit: false, dropped: null, nearest: null });
  assert.deepEqual(L.newsOf([{ type: 'slide', id: far.id }], was).nearest, near);
  assert.deepEqual(
    L.newsOf(
      [
        { type: 'slide', id: far.id },
        { type: 'hurt', id: far.id },
      ],
      was,
    ).nearest,
    near,
  );
  const news = L.newsOf(
    [
      { type: 'slide', id: near.id },
      { type: 'hurt', id: near.id },
      { type: 'hurt', id: 9 },
      { type: 'die', id: 9 },
      { type: 'die', id: 77 },
      { type: 'ouch' },
      { type: 'land' },
      { type: 'rise', id: far.id },
    ],
    was,
  );
  assert.deepEqual(news, { fallen: [gone], hurt: [near], risen: [far], hit: true, dropped: { x: 3, y: 3 }, nearest: null });
  D.g.foes = [];
  assert.equal(L.newsOf([{ type: 'slide', id: 9 }], was).nearest, null);
});
