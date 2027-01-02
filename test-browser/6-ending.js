async () => {
  // How a round ends is seen first, then the page follows: by itself, or at a key. The next round looks as ever.
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !window.T; i++) await wait(100);
  const errs = [];
  const out = {};
  addEventListener('error', e => errs.push(e.message));
  const key = (k, c = k) => {
    for (const type of ['keydown', 'keyup'])
      window.dispatchEvent(new KeyboardEvent(type, { key: k, code: c, bubbles: true, cancelable: true }));
  };
  const until = async f => {
    for (let i = 0; i < 300 && !f(); i++) await wait(30);
    return !!f();
  };
  T.comfort.motion = 'full'; // whatever an earlier script left
  const at = () =>
    T.camera.position
      .toArray()
      .map(v => v.toFixed(1))
      .join();
  const words = () => document.getElementById('over').classList.contains('show');
  const seen = id => getComputedStyle(document.getElementById(id)).visibility === 'visible';
  const begin = async () => {
    key('n', 'KeyN');
    await until(() => T.state === 'playing' && !T.busy);
  };
  const win = () => {
    T.floor(9);
    T.g.tiles.fill('floor');
    T.g.foes.splice(1);
    T.g.foes[0].hp = 1;
    T.order({ throw: -Math.PI / 2 });
  };
  const lose = () => {
    T.floor(5);
    T.g.tiles.fill('floor');
    T.g.hp = 1;
    T.g.foes.splice(1);
    Object.assign(T.g.foes[0], { kind: 'troll', x: T.g.hero.x + 1, y: T.g.hero.y, hp: 5, stun: 0, plan: { slam: true } });
    T.floorAgain();
    T.order({});
    T.order({}); // it is asked for twice
  };
  await begin();
  const home = at();
  const light = T.sun.intensity;
  win();
  out.wonSeen = (await until(() => T.state === 'ending')) && T.g.over === 'won' && !words() && !seen('tags') && !seen('herald');
  out.near = await until(() => at() !== home && T.sinceEnd() > 1);
  out.saved = localStorage.getItem(`omarchy-game:${T.name}:state`) === null;
  out.wonPage = (await until(() => T.state === 'won')) && words();
  await begin();
  out.back = at() === home && T.sun.intensity === light && T.views.get('hero').group.rotation.z === 0;
  lose();
  out.lostSeen = (await until(() => T.state === 'ending')) && T.g.over === 'lost' && !words();
  out.down = await until(() => Math.abs(T.views.get('hero').group.rotation.z) > 1.5);
  await until(() => T.sinceEnd() > 0.7);
  key(' ', 'Space');
  out.skips = (await until(() => T.state !== 'ending')) && T.state === 'over' && T.sinceEnd() < 2.2 && words();
  await begin();
  T.comfort.motion = 'less';
  win();
  await until(() => T.state === 'ending');
  const still = at();
  await until(() => T.sinceEnd() > 0.8);
  out.holdsStill = at() === still && still !== home;
  key('Escape');
  out.escapes = await until(() => T.state === 'won');
  T.comfort.motion = 'full';
  await begin();
  out.backAgain = at() === home;
  key('Escape');
  await until(() => T.state === 'paused');
  key('g', 'KeyG');
  await wait(450);
  key('g', 'KeyG');
  let moment = false;
  await until(() => (moment ||= T.state === 'ending') || T.state === 'over');
  out.givingUpHasNone = !moment;
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, errs });
}
