async () => {
  // A boss that falls to half its health wakes: the sign says so, its number shows it, and the next throw is blocked.
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !window.T; i++) await wait(100);
  const errs = [];
  const out = {};
  const $ = id => document.getElementById(id);
  addEventListener('error', e => errs.push(e.message));
  const key = (k, c = k) => {
    for (const type of ['keydown', 'keyup'])
      window.dispatchEvent(new KeyboardEvent(type, { key: k, code: c, bubbles: true, cancelable: true }));
  };
  const until = async f => {
    for (let i = 0; i < 300 && !f(); i++) await wait(30);
    return !!f();
  };
  key('n', 'KeyN');
  await until(() => T.state === 'playing' && !T.busy);
  T.floor(9);
  T.g.tiles.fill('floor');
  T.g.foes.splice(1);
  const [boss] = T.g.foes;
  boss.hp = 8;
  T.floorAgain();
  const tag = () => T.views.get(boss.id).tag;
  out.plain = !tag().classList.contains('spared');
  T.order({ throw: -Math.PI / 2 });
  out.says = await until(() => $('herald').textContent.includes(T.words.k_fafnir) && $('herald').className === 'low show');
  out.fits = $('herald').getBoundingClientRect().left >= 0 && $('herald').getBoundingClientRect().right <= innerWidth;
  await until(() => !T.busy);
  out.shows = boss.hp === 7 && (await until(() => tag().classList.contains('spared')));
  out.warns = !!boss.plan;
  T.g.axe = null;
  T.g.hp = T.g.max;
  T.order({ throw: -Math.PI / 2 });
  await until(() => !T.busy);
  out.holds = boss.hp === 7 && boss.acted === true;
  out.over = await until(() => !tag().classList.contains('spared'));
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, errs });
}
