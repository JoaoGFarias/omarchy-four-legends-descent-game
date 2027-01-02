async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !window.T; i++) await wait(100);
  const errs = [];
  const out = {};
  const $ = id => document.getElementById(id);
  const key = (k, c = k) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: c, bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: c, bubbles: true }));
  };
  const until = async f => {
    for (let i = 0; i < 100 && !f(); i++) await wait(50);
    return !!f();
  };
  addEventListener('error', e => errs.push(e.message));
  out.offered = !$('resume').hidden;
  key(' ', 'Space');
  out.resumed = (await until(() => T.state === 'playing')) && JSON.stringify(T.g) === localStorage.getItem('probe');
  key('Escape');
  await until(() => T.state === 'paused');
  const before = $('yield').textContent;
  key('g', 'KeyG');
  key('g', 'KeyG');
  await wait(450);
  out.asks = T.state === 'paused' && $('yield').textContent !== before;
  key('Escape');
  await until(() => T.state === 'playing');
  out.takenBack = await until(() => $('yield').textContent === before);
  key('Escape');
  await until(() => T.state === 'paused');
  key('g', 'KeyG');
  await wait(450);
  key('g', 'KeyG');
  out.gaveUp = await until(() => T.state !== 'playing' && T.state !== 'paused');
  key('n', 'KeyN');
  await until(() => T.state === 'playing');
  const toward = to => {
    // the first step of the shortest way there
    const far = new Map([[`${to.x},${to.y}`, 0]]);
    const queue = [[to.x, to.y]];
    for (const [x, y] of queue)
      for (const [dx, dy] of T.DIRS) {
        const spot = `${x + dx},${y + dy}`;
        if (T.open(x + dx, y + dy) && !far.has(spot)) {
          far.set(spot, far.get(`${x},${y}`) + 1);
          queue.push([x + dx, y + dy]);
        }
      }
    return T.DIRS.map(d => [far.get(`${T.g.hero.x + d[0]},${T.g.hero.y + d[1]}`) ?? 99, d]).sort((a, b) => a[0] - b[0])[0][1];
  };
  const ends = [];
  const t0 = Date.now();
  let floors = 0; // whole runs, throwing at whatever hurts most
  for (let n = 0; n < 6 && (n < 2 || Date.now() - t0 < 25000); n++) {
    if (n) {
      key('n', 'KeyN');
      if (!(await until(() => T.state === 'playing' && T.g.floor === 1))) {
        errs.push('no new run');
        break;
      }
    }
    for (let k = 0; k < 4000 && T.state === 'playing'; k++) {
      if (!T.busy && !T.g.over) {
        if (T.g.picks) T.pick(k % 3);
        else if (T.g.axe) T.order({ go: toward(T.g.axe) });
        else {
          let best = [-1, 0];
          for (let a = 0; a < 6.28; a += 0.2) {
            const f = T.flight(a);
            const v = f.hits.reduce((s, h) => s + h.dealt, 0) + (f.caught ? 2 : 0);
            if (v > best[0]) best = [v, a];
          }
          T.order(best[0] > 2 ? { throw: best[1] } : { go: toward(T.g.foes[0]) });
        }
        floors = Math.max(floors, T.g.floor);
      }
      T.tick(60);
      if (k % 40 === 0) await wait(0);
    }
    for (let i = 0; i < 200 && T.state === 'ending'; i++) await wait(50);
    ends.push(`${$('over-title').textContent}: ${$('over-detail').textContent}`);
  }
  out.ended = new Set(ends).size > 1 && T.state !== 'playing';
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, ends, floors, errs: errs.slice(0, 5) });
}
