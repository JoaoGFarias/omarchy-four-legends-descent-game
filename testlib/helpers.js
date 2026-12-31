import * as D from '../src/rules.js';

// The rules take their chances from the page's random(); here it runs from a seed.
// The top floor, emptied: only the foes, tiles and changes asked for. foes: { kind, x, y, ... }.
export function hall(foes = [], more = {}, tiles = {}) {
  D.newRun(more.who ?? 0, more.level ?? 1, more.seed ?? 1);
  D.g.tiles.fill('floor');
  for (const [kind, spots] of Object.entries(tiles)) for (const [x, y] of spots) D.g.tiles[y * D.W + x] = kind;
  D.g.foes = foes.map((f, id) => ({ id: id + 50, hp: D.KIND[f.kind].hp, plan: null, stun: 0, ...f }));
  Object.assign(D.g, more);
  return D.g.foes;
}

export const types = events => events.map(e => e.type);
export const RIGHT = 0;
export const DOWN = Math.PI / 2;
export const LEFT = Math.PI;
export const UP = -Math.PI / 2;

// A simple player: fetches the weapon by the shortest way, throws where it hurts most.
export function play(k) {
  const { g } = D;
  if (g.picks) return D.takeRelic(k % g.picks.length);
  if (!g.axe) {
    let best = [-1, 0];
    for (let a = 0; a < 6.28; a += 1.57) {
      const f = D.flight(a);
      const v = f.hits.reduce((sum, h) => sum + h.dealt, 0) + (f.caught ? 2 : 0);
      if (v > best[0]) best = [v, a];
    }
    return D.act({ throw: best[1] });
  }
  const far = new Map([[`${g.axe.x},${g.axe.y}`, 0]]);
  const queue = [[g.axe.x, g.axe.y]];
  for (const [x, y] of queue)
    for (const [dx, dy] of D.DIRS) {
      const key = `${x + dx},${y + dy}`;
      if (D.open(x + dx, y + dy) && !far.has(key)) {
        far.set(key, far.get(`${x},${y}`) + 1);
        queue.push([x + dx, y + dy]);
      }
    }
  const way = D.DIRS.map(d => [far.get(`${g.hero.x + d[0]},${g.hero.y + d[1]}`) ?? 99, d]).sort((a, b) => a[0] - b[0])[0][1];
  return D.act({ go: way });
}
