async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !window.T; i++) await wait(100);
  const frames = async n => {
    for (; n; n--) await new Promise(requestAnimationFrame);
  };
  const out = {};
  const errs = [];
  const $ = id => document.getElementById(id);
  const key = (k, c = k) => {
    for (const type of ['keydown', 'keyup'])
      (document.activeElement ?? window).dispatchEvent(new KeyboardEvent(type, { key: k, code: c, bubbles: true, cancelable: true }));
  };
  const until = async f => {
    for (let i = 0; i < 100 && !f(); i++) await wait(30);
    return !!f();
  };
  addEventListener('error', e => errs.push(e.message));
  const cut = () =>
    [...document.querySelectorAll('.screen.show > div, .screen.show button, #hud > span, #panel button')]
      .filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1)
      .map(e => e.id || e.textContent.slice(0, 20));
  out.titleFocus = document.activeElement.closest('#title') !== null;
  const button = document.querySelector('#title .row button:not(.on)');
  button.focus();
  key('Enter');
  await wait(100);
  out.enterStaysOnButton = T.state === 'title';
  document.activeElement.blur();
  key('o', 'KeyO');
  out.options = await until(() => T.state === 'options');
  out.optionsFocus = document.activeElement.closest('#options') !== null;
  out.behindIsShut = $('title').inert;
  const rows = [...document.querySelectorAll('#settings .row')];
  rows.find(r => r.querySelectorAll('button').length === 3).children[2].click();
  out.calm = T.calm();
  rows.at(-1).children[1].click();
  out.log = $('log').value.includes('screen') && !/file:|\/home\//.test($('log').value);
  if (cut().length) errs.push(`options cut off: ${cut()}`);
  key('Escape');
  await until(() => T.state === 'title');
  if (cut().length) errs.push(`title cut off: ${cut()}`);
  const heard = async (f, id = 'alert') => {
    for (let i = 0; i < 40; i++) {
      await wait(40);
      if (f($(id).textContent)) return true;
    }
    errs.push(`heard "${$(id).textContent}"`);
    return false;
  }; // a choice on the title is read out, with what it means
  key('ArrowRight', 'ArrowRight');
  await wait(200);
  const level = document.querySelector('#levels .on');
  out.saysLevel = level.title.length > 3 && (await heard(t => t.includes(level.textContent) && t.includes(level.title)));
  key('2', 'Digit2');
  out.saysHero = await heard(t => t.includes($('versus').textContent));
  key('ArrowLeft', 'ArrowLeft');
  await frames(3);
  key('n', 'KeyN');
  out.started = await until(() => T.state === 'playing');
  await until(() => {
    T.tick(20);
    return !T.busy && T.mine();
  });
  await wait(700);
  out.told = $('live').textContent.length > 3;
  out.board = $('mirror').children.length > 0;
  const first = $('mirror').querySelector('[tabindex="0"]');
  first?.focus();
  key('ArrowRight');
  T.tick(2);
  await wait(150);
  out.focusFollows = document.activeElement.parentElement === $('mirror');
  const pads = [{ connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }];
  const hold = async (b, ms = 120) => {
    pads[0].buttons[b] = { pressed: true, value: 1 };
    await wait(ms);
    await frames(2);
    pads[0].buttons[b] = { pressed: false, value: 0 };
    await wait(120);
    await frames(2);
  };
  navigator.getGamepads = () => pads;
  await until(() => {
    T.tick(20);
    return !T.busy && T.mine();
  });
  const waited = T.g.floor + JSON.stringify(T.g.foes);
  await hold(2);
  out.padWaits = await until(() => T.g.floor + JSON.stringify(T.g.foes) !== waited);
  await until(() => {
    T.tick(20);
    return !T.busy && T.mine();
  });
  key('i', 'KeyI');
  T.tick(2);
  await wait(250);
  out.info = $('alert').textContent.length > 10;
  key('Escape');
  await until(() => T.state === 'paused');
  await wait(100);
  out.pauseFocus = document.activeElement.closest('#paused') !== null;
  if (cut().length) errs.push(`pause cut off: ${cut()}`);
  // Looking around spends no turn: the arrows move an eye, every square has a name, and Space aims there.
  key('Escape');
  await until(() => T.state === 'playing');
  document.activeElement?.blur();
  T.tick(2);
  const ready = async () => {
    await until(() => {
      T.tick(20);
      return !T.busy && T.mine();
    });
    await wait(80);
  };
  const state = () => JSON.stringify([T.g.hero, T.g.foes, T.g.throws, T.g.axe]);
  const seen = e => e.getClientRects().length > 0;
  T.g.foes.splice(2);
  T.g.tiles.fill('floor');
  T.g.hero = { x: 6, y: 7 };
  T.g.axe = null;
  T.g.guard = false;
  T.g.hp = 5;
  T.g.foes.forEach((f, i) => Object.assign(f, { x: 6 - i * 5, y: 2, kind: 'draugr', hp: 9, plan: null, stun: 30 }));
  T.floorAgain();
  await ready();
  const space = async () => {
    const e = document.activeElement;
    if (e?.tagName === 'BUTTON') e.click();
    else key(' ', 'Space');
    await frames(3);
  }; // as a browser does: Space on a button presses it
  const before = state();
  out.spotsHidden = !seen($('spots'));
  key('l', 'KeyL');
  await frames(3);
  out.looks = T.eye === 7 * 13 + 6 && (await heard(t => t.includes('G8')));
  out.spotsShown = seen($('spots')) && $('spots').children[7 * 13 + 6].textContent === 'G8';
  key('ArrowLeft');
  await frames(3);
  out.looksLeft = (await heard(t => t.includes('F8'))) && $('tip').textContent.includes('F8');
  key('z', 'KeyZ');
  await frames(3);
  key('k', 'KeyK');
  await frames(3);
  out.nextFoe = await heard(t => t.includes('G3') && t.includes(T.words.k_draugr));
  key('k', 'KeyK');
  await frames(3);
  out.otherFoe = await heard(t => t.includes('B3'));
  key('k', 'KeyK');
  await frames(3);
  await wait(100);
  $('mirror').querySelector('[tabindex="0"]').focus();
  key('ArrowDown');
  await frames(3);
  await wait(100);
  out.eyeHasFocus = document.activeElement.textContent.includes('G4');
  key('ArrowUp');
  await frames(3);
  document.activeElement.blur();
  out.free = state() === before;
  if (!out.free) errs.push('looking spent a turn');
  await space();
  out.aims = T.eye === null && T.g.throws === JSON.parse(before)[2] && (await heard(t => t.includes('G3')));
  await space();
  out.throws = T.g.throws === JSON.parse(before)[2] + 1;
  out.saysHurt = await heard(t => t.includes('G3') || T.g.foes.some(f => t.includes(T.placeOf(f.x, f.y))), 'live');
  await ready();
  // A wall in the way, a blow about to land, and where it is safe.
  T.g.hero = { x: 0, y: 7 };
  T.g.axe = null;
  Object.assign(T.g.foes[0], { x: 4, y: 7, kind: 'archer', hp: 9, plan: null, stun: 0 });
  T.floorAgain();
  await ready();
  key('ArrowLeft');
  await frames(3);
  out.saysWall = await heard(t => t.includes(T.words.t_wall));
  T.order({});
  out.saysDanger = await heard(t => t.includes('A8') && t.includes('E8') && t.includes('A7') && t.includes('A9'), 'live');
  await ready();
  // The choice of relics is a dialog, whole in this small window. Lost hearts have another shape.
  T.g.foes.splice(1);
  T.g.hp = 2;
  Object.assign(T.g.foes[0], { x: 0, y: 6, hp: 1, plan: null, stun: 9 });
  T.order({ go: [0, -1] });
  await until(() => {
    T.tick(20);
    return !$('picks').hidden;
  });
  await wait(150);
  const box = $('picks').firstElementChild;
  const r = box.getBoundingClientRect();
  out.dialog =
    box.getAttribute('role') === 'dialog' &&
    $(box.getAttribute('aria-labelledby')).textContent.length > 3 &&
    $(box.getAttribute('aria-describedby')).textContent.length > 3 &&
    box.contains(document.activeElement) &&
    $('mirror').inert;
  for (const e of [box, ...box.querySelectorAll('button, b, span')]) {
    const q = e.getBoundingClientRect();
    if (q.left < 0 || q.top < 0 || q.right > innerWidth || q.bottom > innerHeight || (e.scrollWidth > e.clientWidth + 2 && e.clientWidth))
      errs.push(`relics: "${e.textContent.slice(0, 20)}" is cut off`);
  }
  out.relicsFit = r.height > 50;
  const hearts = [...$('hearts').children];
  const look = e => getComputedStyle(e).clipPath;
  out.hearts = hearts.some(e => e.className) && hearts.some(e => !e.className) && look(hearts[0]) !== look(hearts.at(-1));
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, lang: document.documentElement.lang, errs });
};
