// Whole runs by a simple player, from fixed seeds. The recording pins down every event, so any
// change to the rules shows up. Meant it? Run `npm run record`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import * as D from '../src/rules.js';
import { play } from '../testlib/helpers.js';

function run(n) {
  D.resume({ foes: [] }); // counts foes from 1 again
  D.newRun(n % 4, n % 3, n + 1);
  if (n > 5) D.g.max = D.g.hp = 40; // tough enough to see the lower floors
  const hash = createHash('sha256');
  const marks = [];
  for (let k = 0; !D.g.over && k < 90; k++) {
    hash.update(JSON.stringify([play(k), D.g]));
    if (k % 20 === 0) marks.push(hash.copy().digest('hex').slice(0, 8));
    const { hero } = D.g;
    assert.ok(D.open(hero.x, hero.y) && !D.foeAt(hero.x, hero.y) && D.g.hp <= D.g.max, 'the hero stands on open floor');
    assert.equal(new Set(D.g.foes.map(f => `${f.x},${f.y}`)).size, D.g.foes.length, 'no two foes share a square');
  }
  return `${D.g.over} floor ${D.g.floor} score ${D.g.score} ${marks.join(' ')}`;
}

const file = new URL('./recorded.json', import.meta.url);
const COUNT = 8;
if (process.env.RECORD)
  fs.writeFileSync(
    file,
    JSON.stringify(
      Array.from({ length: COUNT }, (_, n) => run(n)),
      null,
      1,
    ) + '\n',
  );
test('the recorded runs go as they did', () => {
  for (const [n, was] of JSON.parse(fs.readFileSync(file, 'utf8')).entries()) assert.equal(run(n), was, `run ${n}`);
});
