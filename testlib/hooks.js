window.T = { show, calm, name: NAME, mine: () => awake(), tick(n) { for (let i = 0; i < n && state === 'playing'; i++) update(1 / 120); }, get g() { return g; }, get state() { return state; }, get busy() { return scenes.length; }, flight, threat, foeAt, open, DIRS, views, order: doOrder,
  pick(n) { takeRelic(n); enter(); keep(); }, floor(n) { g.floor = n - 1; nextFloor(); enter(); } };
