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
  const settle = () => {
    for (let i = 0; i < 600 && T.busy; i++) T.tick(20);
  };
  key('4', 'Digit4');
  await wait(200);
  key(' ', 'Space');
  out.started = await until(() => T.state === 'playing' && T.g.who === 3 && T.g.hp === 8);
  settle();
  key('ArrowUp');
  out.walked = await until(() => T.g.hero.y === 6);
  settle();
  key(' ', 'Space');
  await wait(200);
  key(' ', 'Space');
  out.threw = await until(() => T.g.throws === 1);
  settle();
  T.floor(9);
  out.dragon = T.g.foes[0].kind === 'fafnir' && T.views.size > 2;
  T.floor(1);
  T.g.foes.splice(1);
  T.g.foes[0].hp = 1;
  Object.assign(T.g.foes[0], { x: T.g.hero.x, y: T.g.hero.y - 1 });
  T.g.tiles.fill('floor');
  T.order({ go: [0, -1] });
  settle();
  T.tick(4);
  await wait(100);
  out.cleared = T.g.picks?.length === 3 && !$('picks').hidden;
  const want = T.g.picks[1];
  key('ArrowRight');
  out.lit = await until(() => document.activeElement === $('choices').children[1] && document.activeElement.classList.contains('on'));
  document.activeElement.click();
  out.picked = await until(() => T.g.floor === 2 && T.g.relics.length === 1 && T.g.relics[0] === want);
  settle();
  T.order({});
  settle();
  key('Escape');
  out.paused = await until(() => T.state === 'paused');
  localStorage.setItem('probe', JSON.stringify(T.g));
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, errs });
}
