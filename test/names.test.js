// Everything the rules know by an id has a name, and what it does, in the words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as D from '../src/rules.js';

const WORDS = new Function(`${fs.readFileSync(new URL('../src/words.js', import.meta.url), 'utf8')}\nreturn WORDS;`)();
test('foes, relics, heroes and weapons have their words', () => {
  const keys = [
    ...Object.keys(D.KIND).map(k => `k_${k}`),
    ...D.RELICS.flatMap(r => [`r_${r}`, `r_${r}2`]),
    ...D.HEROES.flatMap((h, n) => [`h${n}`, `h${n}says`, `fetch_${h.weapon}`, `hold_${h.weapon}`]),
    ...['floor', 'pillar', 'bumper', 'fire', 'wall'].map(t => `t_${t}`),
    ...D.PACKS.map((_, n) => `w${n + 1}`),
  ];
  assert.deepEqual(
    keys.filter(key => !WORDS.en[key]),
    [],
  );
});
