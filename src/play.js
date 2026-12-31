// ---- Acting out what happened --------------------------------------------------------------------
let scenes = [];
let clock = 0; // steps still to be acted out: { time, start, run(0..1), end }
const step = (time, more = {}) => scenes.push({ time, at: 0, ...more });
function pop(p, text, className = '') {
  const el = document.createElement('div');
  const q = p.clone();
  q.y += 1;
  q.project(camera);
  el.className = `pop ${className}`;
  el.textContent = text;
  el.style.left = `${((q.x + 1) / 2) * innerWidth}px`;
  el.style.top = `${((1 - q.y) / 2) * innerHeight}px`;
  $('tags').append(el);
  setTimeout(() => el.remove(), 1000);
}

const NOTES = [392, 440, 523, 587, 659, 784, 880, 1047, 1175];
const chime = power => {
  const f = NOTES[Math.min(NOTES.length, power) - 1] ?? 392;
  sound(f, 0.16, 'triangle', f, 0.16);
};

function hurtNow(e) {
  const v = views.get(e.id);
  if (!v) return;
  v.hp = e.left;
  v.jolt = 1;
  v.tag.querySelector('b').textContent = e.left;
  const p = v.group.position;
  pop(p, `${e.dealt}${e.power > 1 ? ` ×${e.power}` : ''}`, e.power > 2 ? 'big' : '');
  burst(p, PALETTE.red, 8 + e.power * 4, 2.4 + e.power * 0.4);
  shake = Math.min(0.4, 0.06 + e.power * 0.05);
  noise(0.12 + e.power * 0.03, 0.25, 900);
  chime(e.power);
}

function fallNow(e) {
  const v = views.get(e.id);
  if (!v) return;
  burst(
    v.group.position,
    v.kind === 'fafnir' ? PALETTE.yellow : PALETTE.foreground,
    v.kind === 'fafnir' ? 90 : 22,
    v.kind === 'fafnir' ? 6 : 3,
  );
  pop(v.group.position.clone().setY(0.5), `+${e.points}`, 'gain');
  sound(230, 0.3, 'sawtooth', 60, 0.08);
  if (v.kind === 'fafnir') {
    shake = 0.8;
    noise(1.2, 0.5, 400);
  }
  dropView(e.id);
  if (e.last || e.power > 3 || KIND[v.kind].boss) slow = e.last || KIND[v.kind].boss ? 0.6 : 0.3;
}

function playOut(events) {
  for (let n = 0; n < events.length; n++) {
    const e = events[n];
    const hero = () => views.get('hero');
    if (e.type === 'throw') {
      const { points, length } = e.flight;
      const axe = axes[e.twin ? 1 : 0];
      const due = [];
      let k = 0;
      let seen = 1;
      while (events[n + 1] && ['hurt', 'die', 'clang'].includes(events[n + 1].type)) {
        if (due.length >= e.flight.hits.length && events[n + 1].type !== 'die') break;
        const o = events[++n];
        if (o.type === 'die') due.at(-1)?.after.push(o);
        else due.push({ o, d: 0, after: [] });
      }
      due.forEach((x, i) => {
        x.d = e.flight.hits[i]?.d ?? length;
      });
      step(0.08, {
        start() {
          const v = hero();
          const a = points[1];
          v.face = Math.atan2(a.x - points[0].x, a.y - points[0].y);
          noise(0.12, 0.14, 2600);
        },
        run(t) {
          hero().body.rotation.x = -t * 0.25;
        },
        end() {
          hero().body.rotation.x = 0;
        },
      });
      step(Math.max(0.12, length / 17), {
        start() {
          axe.visible = true;
        },
        run(t) {
          const d = t * length;
          let i = 1;
          while (i < points.length - 1 && points[i].d < d) i++;
          const a = points[i - 1];
          const b = points[i];
          const u = b.d > a.d ? clamp((d - a.d) / (b.d - a.d), 0, 1) : 1;
          axe.position.set(px(lerp(a.x, b.x, u)), 0.42, pz(lerp(a.y, b.y, u)));
          while (seen < i) {
            const q = points[seen++];
            if (q.kind === 'bumper') ping(Math.round(q.x), Math.round(q.y), q);
            if (q.kind === 'wall') {
              burst(spot(q.x, q.y), PALETTE.yellow, 6, 1.8);
              noise(0.05, 0.16, 3000);
              chime(q.power);
            }
          }
          while (due[k] && due[k].d <= d) {
            const { o, after } = due[k++];
            if (o.type === 'clang') clang(o);
            else hurtNow(o);
            after.forEach(fallNow);
          }
        },
        end() {
          while (due[k]) {
            const { o, after } = due[k++];
            if (o.type === 'clang') clang(o);
            else hurtNow(o);
            after.forEach(fallNow);
          }
          if (e.twin) axe.visible = false;
        },
      });
    } else if (e.type === 'land') {
      const from = new THREE.Vector3();
      step(0.12, {
        start() {
          from.copy(axes[0].position);
        },
        run(t) {
          axes[0].position.lerpVectors(from, spot(e.x, e.y, 0.3), t);
        },
        end() {
          noise(0.08, 0.16, 700);
        },
      });
    } else if (e.type === 'catch') {
      const from = new THREE.Vector3();
      step(0.14, {
        start() {
          from.copy(axes[0].position);
        },
        run(t) {
          axes[0].position.lerpVectors(from, hero().group.position.clone().setY(0.5), t);
        },
        end() {
          axes[0].visible = false;
          pop(hero().group.position, e.gain ? `${say('caught')} +${e.gain}` : say('caught'), 'gain');
          sound(660, 0.08, 'square', 990, 0.09);
          sound(990, 0.2, 'triangle', 1320, 0.12);
          hero().squash = 1;
        },
      });
    } else if (e.type === 'take')
      step(0.01, {
        start() {
          axes[0].visible = false;
          sound(520, 0.1, 'triangle', 780, 0.14);
          hero().squash = 1;
        },
      });
    else if (e.type === 'walk') {
      const a = spot(...e.from);
      const b = spot(...e.to);
      step(0.11, {
        start() {
          hero().face = Math.atan2(b.x - a.x, b.z - a.z);
          noise(0.04, 0.07, 700);
        },
        run(t) {
          hero()
            .group.position.lerpVectors(a, b, t)
            .setY(Math.sin(t * Math.PI) * 0.12);
        },
      });
    } else if (e.type === 'shove') {
      const at = new THREE.Vector3();
      step(0.07, {
        start() {
          at.copy(hero().group.position);
          hero().face = Math.atan2(e.dx, e.dy);
        },
        run(t) {
          hero().group.position.set(at.x + e.dx * t * 0.4, 0, at.z + e.dy * t * 0.4);
        },
        end() {
          noise(0.1, 0.3, 500);
        },
      });
      step(0.05, {
        run(t) {
          hero().group.position.set(at.x + e.dx * (1 - t) * 0.4, 0, at.z + e.dy * (1 - t) * 0.4);
        },
      });
    } else if (e.type === 'slide') {
      const pts = e.path.map(([x, y]) => spot(x, y));
      const each = e.walk ? 0.11 : 0.05;
      for (let i = 1; i < pts.length; i++)
        step(each, {
          start() {
            const v = views.get(e.id);
            if (v && e.walk) v.face = Math.atan2(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
          },
          run(t) {
            const v = views.get(e.id);
            if (v) v.group.position.lerpVectors(pts[i - 1], pts[i], t).setY(e.walk ? Math.sin(t * Math.PI) * 0.1 : 0.05);
          },
        });
    } else if (e.type === 'ping')
      step(0.02, {
        start() {
          ping(e.x, e.y);
        },
      });
    else if (e.type === 'burn')
      step(0.02, {
        start() {
          burst(spot(e.x, e.y), PALETTE.orange, 34, 3.4);
          noise(0.5, 0.3, 900);
        },
      });
    else if (e.type === 'hurt')
      step(0.09, {
        start() {
          hurtNow(e);
        },
      });
    else if (e.type === 'die')
      step(0.06, {
        start() {
          fallNow(e);
        },
      });
    else if (e.type === 'strike')
      step(e.kind === 'fafnir' ? 0.4 : 0.2, {
        start() {
          strikeNow(e);
        },
        run(t) {
          const v = views.get(e.id);
          if (v) v.body.rotation.x = Math.sin(t * Math.PI) * 0.4;
        },
      });
    else if (e.type === 'ouch')
      step(0.2, {
        start() {
          const p = hero().group.position;
          hpShown = e.left;
          hero().jolt = 1;
          pop(p, `-${e.dealt}`, 'ouch');
          burst(p, PALETTE.accent, 20, 3);
          shake = 0.35;
          noise(0.3, 0.4, 450);
          sound(200, 0.25, 'square', 80, 0.1);
        },
      });
    else if (e.type === 'arc')
      step(0.12, {
        start() {
          const a = spot(...e.from, 0.6);
          const b = spot(...e.to, 0.6);
          bolt.position.copy(a).lerp(b, 0.5);
          bolt.scale.set(0.07, 0.07, a.distanceTo(b));
          bolt.lookAt(b);
          sound(1700, 0.12, 'sawtooth', 500, 0.07);
          noise(0.1, 0.2, 5000);
        },
        end() {
          bolt.position.y = -5;
        },
      });
    else if (e.type === 'ward')
      step(0.2, {
        start() {
          pop(hero().group.position, say('warded'), 'gain');
          sound(300, 0.3, 'sine', 600, 0.18);
        },
      });
    else if (e.type === 'rise')
      step(0.25, {
        start() {
          const f = g.foes.find(o => o.id === e.id);
          if (f && !views.has(f.id)) addView(f);
          const v = views.get(e.id);
          if (v) burst(v.group.position, PALETTE.orange, 20, 2);
          sound(110, 0.3, 'sawtooth', 170, 0.07);
        },
      });
    else if (e.type === 'clear')
      step(0.45, {
        start() {
          hpShown = g.hp;
          [523, 659, 784].forEach((f, i) => setTimeout(() => sound(f, 0.25, 'triangle', f, 0.14), i * 90));
        },
      });
  }
}

function ping(x, y) {
  const b =
    bumps.get(y * W + x) ?? [...bumps.values()].sort((a, c) => a.position.distanceTo(spot(x, y)) - c.position.distanceTo(spot(x, y)))[0];
  if (!b) return;
  b.userData.pop = 1;
  burst(b.position, PALETTE.yellow, 16, 3);
  sound(880, 0.12, 'square', 1320, 0.08);
  sound(1320, 0.25, 'sine', 1320, 0.12);
  shake = Math.max(shake, 0.08);
}

function clang(e) {
  const v = views.get(e.id);
  if (!v) return;
  v.jolt = 0.6;
  pop(v.group.position, say('blocked'));
  sound(1500, 0.2, 'triangle', 1100, 0.12);
  burst(v.group.position, PALETTE.foreground, 8, 2);
}

function strikeNow(e) {
  for (const [x, y] of e.cells) burst(spot(x, y), e.kind === 'fafnir' ? PALETTE.orange : PALETTE.red, e.kind === 'fafnir' ? 7 : 5, 2);
  if (e.kind === 'archer') sound(900, 0.15, 'sawtooth', 300, 0.06);
  else if (e.kind === 'fafnir') {
    noise(0.7, 0.45, 700);
    shake = 0.3;
  } else noise(0.12, 0.2, 1400);
}

// ---- A round -------------------------------------------------------------------------------------
let aim = -Math.PI / 2;
let aiming = false;
let byMouse = false;
let preview = null;
let fresh = false;
let picked = 0;
let lastPointer = new THREE.Vector2(9, 9);
let closing = 0;
let drawn = 0;
let shownAim = null;
const keep = () => {
  if (!FIXED_SEED) g.over ? saved.remove('state') : saved.set('state', g);
};

let who_ = clamp(saved.get('hero', 0) | 0, 0, 3);
let level_ = clamp(saved.get('level', 1) | 0, 0, 2);
let preview_ = null;
const heroName = () => say(`h${g.who}`);
const world = () => say(`w${g.floor}`);
const relicName = r => say(`r_${r}`);
const today = () => dayOf(new Date());
const dailyBest = () => {
  const kept = saved.get('daily', null);
  return kept?.day === today() ? kept.score : 0;
};

function startDaily() {
  newDaily(today());
  preview_ = null;
  daily_ = true;
  startRound();
}

let daily_ = false;
let warned = '';
function chooseHero(n) {
  who_ = n;
  saved.set('hero', n);
  fresh = true;
  reset();
  urge(sentences([heroName(), $('versus').textContent], LANG));
  sound(440 + n * 60, 0.1, 'triangle', 520 + n * 60, 0.12);
}

function chooseLevel(n) {
  level_ = clamp(n, 0, 2);
  saved.set('level', level_);
  fresh = true;
  reset();
  urge(sentences([$('levels').children[level_].textContent, $('levels').children[level_].title], LANG));
  sound(400 + n * 90, 0.08, 'triangle', 400 + n * 90, 0.12);
}

function enter() {
  drawn = g.floor;
  eye = null;
  lastNear = '';
  if (axes[0]?.userData.kind !== me().weapon) {
    axes.forEach(a => scene.remove(a));
    axes = [buildAxe(), buildAxe()];
  }
  drawFloor();
  syncViews();
  axes.forEach(a => {
    a.visible = false;
  });
  if (g.axe) {
    axes[0].visible = true;
    axes[0].position.copy(spot(g.axe.x, g.axe.y, 0.3));
  }
  preview = shownAim = null;
  aiming = false;
  score = g.score;
  herald(say('floor', { n: g.floor, world: world() }));
  showPicks();
}

function reset() {
  const waiting = FIXED_SEED ? null : restore(saved.get('state', null));
  const old = fresh ? null : waiting;
  const looking = state !== 'playing';
  fresh = false;
  if (old && !daily_) resume(old);
  else if (!looking && preview_ && preview_.who === who_ && preview_.level === level_) g = preview_;
  else if (daily_) {
    /* dealt by startDaily */
  } else newRun(who_, level_, 1 + Math.floor(random() * 2e9));
  daily_ = false;
  warned = '';
  preview_ = looking && !old ? g : null;
  scenes = [];
  closing = 0;
  aim = -Math.PI / 2;
  byMouse = false;
  lastPointer.copy(pointer);
  enter();
  $('resume').hidden = !waiting;
  $('begin').hidden = !!waiting;
  $('versus').textContent = say(`h${g.who}says`);
  $('daily-says').textContent = dailyBest() ? say('dailyBest', { score: formatScore(dailyBest()) }) : say('dailySays');
  [...$('legends').children].forEach((b, n) => {
    b.classList.toggle('on', n === g.who);
    b.setAttribute('aria-pressed', n === g.who);
  });
  [...$('levels').children].forEach((b, n) => {
    b.classList.toggle('on', n === g.level);
    b.setAttribute('aria-pressed', n === g.level);
  });
}

function screenInput(key) {
  const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(key);
  if (n >= 0) {
    chooseHero(n);
    return true;
  }
  if (key === 'ArrowLeft' || key === 'a') {
    chooseLevel(level_ - 1);
    return true;
  }
  if (key === 'ArrowRight' || key === 'd') {
    chooseLevel(level_ + 1);
    return true;
  }
  if (key === 't') {
    startDaily();
    return true;
  }
  if (key !== 'n') return false;
  saved.remove('state');
  startRound();
  return true;
}

let heraldTimer;
function herald(text, seconds = 1.5) {
  tell(text);
  $('herald').textContent = text;
  $('herald').className = 'show';
  clearTimeout(heraldTimer);
  heraldTimer = setTimeout(() => {
    $('herald').className = '';
  }, seconds * 1000);
}

function showPicks() {
  $('picks').hidden = !g.picks;
  if (!g.picks) return;
  picked = 0;
  $('picks-title').textContent = say('clear', { world: world() });
  $('choices').replaceChildren(
    ...g.picks.map((r, i) => {
      const b = document.createElement('button');
      const n = document.createElement('b');
      const t = document.createElement('span');
      n.textContent = relicName(r);
      t.textContent = say(`r_${r}2`);
      b.append(n, t);
      b.onclick = () => {
        picked = i;
        choose = true;
      };
      b.onpointerenter = () => b.focus({ preventScroll: true });
      b.onfocus = () => {
        picked = i;
      };
      return b;
    }),
  );
  $('choices').firstChild.focus({ preventScroll: true });
}

let choose = false;
function finish() {
  score = g.score;
  keep();
  (g.over === 'won' ? [392, 494, 587, 784] : [330, 262, 196]).forEach((f, i) =>
    setTimeout(() => sound(f, 0.5, 'triangle', f, 0.16), i * 140),
  );
  if (g.daily !== null && g.daily === today() && g.score > dailyBest()) saved.set('daily', { day: g.daily, score: g.score });
  const gaps = { score: formatScore(g.score), world: world(), n: g.floor };
  const lines = [
    say(g.over === 'won' ? 'endWon' : 'endLost', gaps),
    g.felled && say('felled', { who: say(`k_${g.felled}`) }),
    say('tally', { n: g.kills, k: g.bestHit }),
    g.daily !== null && say('today'),
  ];
  endRound(g.over === 'won', { title: say(g.over), detail: lines.filter(Boolean).join('\n') });
}

// A move that would surely end the run is asked for twice.
function doOrder(order) {
  const kind = order.go ? `go ${order.go}` : order.throw === undefined ? 'wait' : 'throw';
  if (warned !== kind && fatal(order)) {
    warned = kind;
    sound(160, 0.25, 'square', 90, 0.07);
    herald(say('fatal'), 3);
    return;
  }
  warned = '';
  const was = new Map(g.foes.map(f => [f.id, f]));
  const events = act(order);
  if (!events) {
    sound(160, 0.1, 'square', 120, 0.05);
    if (order.go) urge(say('inWay', { what: say(`t_${tileAt(g.hero.x + order.go[0], g.hero.y + order.go[1])}`) }));
    return;
  }
  eye = null;
  playOut([...events]);
  report(events, was);
  aiming = false;
  preview = shownAim = null;
  score = g.score;
  keep();
}

// The turn in words. Names carry their square: "Wolf E6".
const inHand = () => say((g.axe ? 'fetch_' : 'hold_') + me().weapon);
const awake = () => !g.over && !g.picks;
const nameOf = f => say(`k_${f.kind}`);
const named = f => `${nameOf(f)} ${placeOf(f.x, f.y)}`;
const called = f => say('health', { who: named(f), n: f.hp });
const several = (key, list) => (list.length ? say(key, { list: listed(list, LANG) }) : '');
let lastNear = ''; // the nearest enemy and its square, as last told: it isn't told again until that changes
function warnings() {
  const by = strikers();
  if (!by.length) return [];
  return [
    say('dangerAt', { at: placeOf(g.hero.x, g.hero.y), list: listed(by.map(named), LANG) }),
    several(
      'safeAt',
      safeSteps().map(([x, y]) => placeOf(x, y)),
    ) || say('noSafe'),
  ];
}

const weaponAt = () => say('where', { what: say('weaponHere'), way: listed([placeOf(g.axe.x, g.axe.y), way(g.axe.x, g.axe.y)], LANG) });
function report(events, was) {
  const news = newsOf(events, was);
  const lines = [
    several('falls', news.fallen.map(nameOf)),
    several('nowHurt', news.hurt.map(called)),
    news.hit && say('hurtYou'),
    news.hit && say('hearts', { n: g.hp }),
  ];
  if (awake()) {
    const danger = warnings();
    const near = news.nearest ? named(news.nearest) : '';
    lines.push(
      several('risen', news.risen.map(named)),
      news.dropped && weaponAt(),
      ...danger,
      !danger.length && near !== lastNear && near && say('nearest', { who: near }),
    );
    lastNear = near || lastNear;
  }
  const text = sentences(lines, LANG);
  if (text) tell(text);
}

const way = (x, y) => {
  const dx = x - g.hero.x;
  const dy = y - g.hero.y;
  return listed([dy && say(dy < 0 ? 'up' : 'down', { n: Math.abs(dy) }), dx && say(dx < 0 ? 'left' : 'right', { n: Math.abs(dx) })], LANG);
};

const standing = () =>
  sentences(
    [
      say('floor', { n: g.floor, world: world() }),
      say('where', { what: say('you'), way: placeOf(g.hero.x, g.hero.y) }),
      say('hearts', { n: g.hp }),
      inHand(),
      g.axe && weaponAt(),
      ...nearestFirst().map(f => say('where', { what: called(f), way: way(f.x, f.y) })),
      ...warnings(),
    ],
    LANG,
  );
// What the aiming line shows, in words.
const aimed = () =>
  sentences(
    [
      several(
        'hitsList',
        preview.hits.map(h => {
          const who = named(g.foes.find(f => f.id === h.id));
          return h.dealt ? say('hitFor', { who, n: h.dealt }) : say('hitNot', { who });
        }),
      ) || say('nothing'),
      preview.caught ? say('catches') : say('landsAt', { at: placeOf(preview.land.x, preview.land.y) }),
    ],
    LANG,
  );

// Looking around: L moves an eye over the hall instead of the hero, and K takes it to the next enemy. It costs no turn.
let eye = null; // the square looked at, or null
const spotOf = ({ x, y }) => y * W + x;
function lookAt(i) {
  eye = i;
  aiming = byMouse = false;
  preview = shownAim = null;
  sound(900, 0.02, 'triangle', 900, 0.04);
  if (!_reading) urge(squareSays(i ?? spotOf(g.hero)));
}

// Turns the weapon toward a square; the same square again throws.
function aimAt(i) {
  if (g.axe) {
    sound(160, 0.1, 'square', 120, 0.05);
    return herald(say(`fetch_${me().weapon}`));
  }
  const dx = (i % W) - g.hero.x;
  const dy = Math.floor(i / W) - g.hero.y;
  const to = dx || dy ? Math.atan2(dy, dx) : aim;
  if (aiming && to === aim) return doOrder({ throw: aim });
  eye = null;
  aim = to;
  aiming = true;
  byMouse = false;
  spin = 0;
}

// A square chosen in the hall as a screen reader sees it: beside the hero, step there; further off, aim at it.
function pressSquare(i) {
  if (state !== 'playing' || scenes.length || !awake()) return;
  const dx = (i % W) - g.hero.x;
  const dy = Math.floor(i / W) - g.hero.y;
  if (eye === null && !aiming && Math.abs(dx) + Math.abs(dy) === 1) doOrder({ go: [dx, dy] });
  else aimAt(i);
}

function squareSays(i, struck = struckNext()) {
  const x = i % W;
  const y = Math.floor(i / W);
  const foe = foeAt(x, y);
  const at = placeOf(x, y);
  return listed(
    [
      isHero(x, y)
        ? `${say('you')} ${at}`
        : foe
          ? say('health', { who: `${nameOf(foe)} ${at}`, n: foe.hp })
          : `${say(`t_${g.tiles[i]}`)} ${at}`,
      g.axe && spotOf(g.axe) === i && say('weaponHere'),
      struck.has(i) && say('struckNext'),
    ],
    LANG,
  );
}

const squares = () => {
  const struck = struckNext();
  return g.tiles.map((_, i) => squareSays(i, struck));
};

function update(dt) {
  if (wasPressed('info') && !g.over)
    urge(
      g.picks
        ? sentences(
            [
              $('picks-title').textContent,
              say('pickSays'),
              say('where', { what: relicName(g.picks[picked]), way: say(`r_${g.picks[picked]}2`) }),
            ],
            LANG,
          )
        : standing(),
    );
  if (slow > 0) {
    slow -= dt;
    dt *= 0.3;
  }
  if (scenes.length) {
    const s = scenes[0];
    if (!s.at) s.start?.();
    s.at += dt;
    s.run?.(Math.min(1, s.at / s.time));
    if (s.at >= s.time) {
      s.end?.();
      scenes.shift();
      if (!scenes.length) showPicks();
    }
    return;
  }
  if (g.over) {
    closing += dt;
    if (closing > 0.6) finish();
    return;
  }
  if (g.picks) {
    // The highlight is the focus, so that Space, which presses the button in focus, takes the one that is lit.
    const by = wasPressed('left') || wasPressed('up') ? g.picks.length - 1 : wasPressed('right') || wasPressed('down') ? 1 : 0;
    if (by) $('choices').children[(picked + by) % g.picks.length].focus({ preventScroll: true });
    const key = ['one', 'two', 'three'].findIndex(k => wasPressed(k));
    if (key >= 0 && key < g.picks.length) {
      picked = key;
      choose = true;
    }
    [...$('choices').children].forEach((b, i) => b.classList.toggle('on', i === picked));
    if (choose || wasPressed('action')) {
      choose = false;
      sound(587, 0.3, 'triangle', 880, 0.15);
      takeRelic(picked);
      enter();
      keep();
    }
    return;
  }
  choose = false;
  if (wasPressed('look')) return lookAt(eye === null ? spotOf(g.hero) : null);
  if (wasPressed('foe')) return lookAt(nextOf(nearestFirst().map(spotOf), eye));
  if (pointer.distanceTo(lastPointer) > 0.003) {
    lastPointer.copy(pointer);
    byMouse = true;
    aiming = false;
    eye = null;
  }
  if (byMouse) {
    const p = pickPlane(0.4);
    if (p) {
      const x = p.x - px(g.hero.x);
      const z = p.z - pz(g.hero.y);
      if (Math.hypot(x, z) > 0.3) aim = Math.atan2(z, x);
    }
  }
  if (eye !== null) {
    if (wasPressed('cancel')) return lookAt(null);
    if (wasPressed('action')) return aimAt(eye);
    const [dx, dy] = DIRS[['up', 'right', 'down', 'left'].findIndex(k => wasPressed(k))] ?? [0, 0];
    const x = (eye % W) + dx;
    const y = Math.floor(eye / W) + dy;
    if (dx || dy) {
      if (inside(x, y)) lookAt(y * W + x);
      else sound(160, 0.1, 'square', 120, 0.05);
    }
    return;
  }
  if (aiming) {
    const slow = isHeld('up') || isHeld('fine') ? 0.18 : 1;
    const turn = (isHeld('right') ? 1 : 0) - (isHeld('left') ? 1 : 0);
    spin = turn ? Math.min(1, spin + dt * 2.5) : 0;
    aim += turn * dt * (0.35 + spin * 1.9) * slow;
    if (wasPressed('down') || wasPressed('cancel')) {
      aiming = false;
      preview = shownAim = null;
      return;
    }
    if (wasPressed('action')) return doOrder({ throw: aim });
  } else {
    const way = ['up', 'right', 'down', 'left'].findIndex(k => wasPressed(k));
    if (way >= 0) {
      byMouse = false;
      return doOrder({ go: DIRS[way] });
    }
    if (wasPressed('action')) {
      if (g.axe) {
        sound(160, 0.1, 'square', 120, 0.05);
        herald(say(`fetch_${me().weapon}`));
      } else {
        aiming = true;
        byMouse = false;
        spin = 0;
      }
      return;
    }
    if (wasPressed('wait')) return doOrder({});
    if (byMouse && wasClicked(0)) {
      if (g.axe) {
        const dx = Math.cos(aim);
        const dz = Math.sin(aim);
        return doOrder({ go: Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)] });
      }
      return doOrder({ throw: aim });
    }
    if (byMouse && wasClicked(2)) {
      const dx = Math.cos(aim);
      const dz = Math.sin(aim);
      return doOrder({ go: Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)] });
    }
  }
  const want = !g.axe && (aiming || byMouse);
  if (!want) {
    preview = shownAim = null;
  } else if (shownAim !== aim) {
    shownAim = aim;
    preview = flight(aim, g.charged ? 1 : 0);
  }
}

let spin = 0;
$('daily').onclick = startDaily;
// Giving up takes a second press, at least 0.4 s after the first. 5 seconds, or leaving the pause screen, takes the
// question back. A held key or button counts for nothing.
let givingUp = null;
function takeBack() {
  if (!givingUp) return;
  clearTimeout(givingUp.timer);
  givingUp = null;
  fill($('yield'), 'giveUp');
}

function sureToGiveUp() {
  if (!givingUp) {
    givingUp = { at: performance.now(), timer: setTimeout(takeBack, 5000) };
    fill($('yield'), 'giveUpSure');
    urge(spoken('giveUpSure'));
    return false;
  }
  if (performance.now() - givingUp.at < 400) return false;
  takeBack();
  return true;
}

new MutationObserver(() => $('paused').classList.contains('show') || takeBack()).observe($('paused'), { attributeFilter: ['class'] });
$('yield').addEventListener('keydown', e => {
  if (e.repeat) e.preventDefault();
});

function giveUp() {
  if (state !== 'paused' || !sureToGiveUp()) return;
  g.over = 'lost';
  show('playing');
}

$('yield').onclick = giveUp;
addEventListener('keydown', e => {
  if (e.key.toLowerCase() === 'g' && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) giveUp();
});

// ---- Drawing -------------------------------------------------------------------------------------
const helper = new THREE.Object3D();
const tone = new THREE.Color();
const q = new THREE.Vector3();
const heat = [
  mix(PALETTE.foreground, DARK ? '#ffffff' : '#000000', 0.3),
  new THREE.Color(PALETTE.yellow),
  new THREE.Color(PALETTE.orange),
  new THREE.Color(PALETTE.red),
  new THREE.Color(PALETTE.magenta),
];
function drawPath() {
  let n = 0;
  dots.visible = !!preview;
  if (!preview) return;
  const { points, length } = preview;
  let i = 1;
  for (let d = 0.45 + ((clock * 1.2) % 0.22); d < length && n < 160; d += 0.22) {
    while (i < points.length - 1 && points[i].d < d) i++;
    const a = points[i - 1];
    const b = points[i];
    const u = (d - a.d) / Math.max(0.001, b.d - a.d);
    helper.position.set(px(lerp(a.x, b.x, u)), 0.42, pz(lerp(a.y, b.y, u)));
    helper.scale.setScalar(0.75 + Math.min(a.power, 6) * 0.16);
    helper.updateMatrix();
    dots.setMatrixAt(n, helper.matrix);
    dots.setColorAt(n++, tone.copy(heat[Math.min(heat.length, a.power) - 1]));
  }
  dots.count = n;
  dots.instanceMatrix.needsUpdate = true;
  if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
}

let lastInfo = '';
let frames = 0;
let settled = 0;
let told_ = '';
function draw(dt) {
  if (state !== 'paused' && state !== 'help') clock += dt;
  frames = (frames + 1) % 4;
  shadows(scenes.length > 0 || state === 'title' || !!preview || !frames);
  const playing = state === 'playing';
  const idle = playing && !scenes.length && !g.over && !g.picks;
  drawPath();
  if (!idle) dots.visible = false;
  music(98, g.floor > 6 ? [0, 1, 3, 5, 7, 8, 10] : [0, 2, 3, 5, 7, 8, 10], playing && g.floor % 3 === 0, playing || state === 'title');
  const danger = awake() ? struckNext() : new Set();
  marks.forEach((m, i) => {
    m.visible = idle && danger.has(i);
  });
  M.mark.opacity = calm() ? 0.9 : 0.85 + Math.sin(clock * 5) * 0.15;
  const hits = new Map();
  if (idle && preview) for (const h of preview.hits) hits.set(h.id, h);
  for (const [id, v] of views) {
    v.jolt = Math.max(0, v.jolt - dt * 4);
    v.squash = Math.max(0, v.squash - dt * 4);
    let face = v.face;
    if (v.hero && idle && preview) face = Math.PI / 2 - aim;
    else if (!v.hero && idle && v.kind !== 'fafnir') {
      const h = views.get('hero').group.position;
      face = Math.atan2(h.x - v.group.position.x, h.z - v.group.position.z);
    }
    const turn = Math.atan2(Math.sin(face - v.body.rotation.y), Math.cos(face - v.body.rotation.y));
    v.body.rotation.y += turn * Math.min(1, dt * 14);
    v.body.position.x = Math.sin(v.jolt * 22) * v.jolt * 0.09;
    v.body.scale.set(
      1 + v.squash * 0.12,
      1 + Math.sin(clock * (v.kind === 'fafnir' ? 1.3 : 2.6) + (Number(id) || 0)) * 0.018 - v.squash * 0.14,
      1 + v.squash * 0.12,
    );
    if (v.tag) {
      const h = hits.get(id);
      const f = g.foes.find(o => o.id === id);
      const text = h ? (h.dealt ? `${v.hp} → ${h.left}` : say('blocks')) : `${v.hp}${f?.stun ? ' zz' : ''}`;
      const b = v.tag.querySelector('b');
      if (b.textContent !== text) b.textContent = text;
      v.tag.classList.toggle('hit', !!h?.dealt);
      v.tag.classList.toggle('angry', idle && !!f?.plan);
      q.copy(v.group.position);
      q.z += v.kind === 'fafnir' ? 1.15 : 0.5;
      q.project(camera);
      v.tag.style.transform = `translate(${(((q.x + 1) / 2) * innerWidth).toFixed(1)}px, ${(((1 - q.y) / 2) * innerHeight).toFixed(1)}px) translate(-50%, -30%)`;
    }
  }
  views.get('hero').held.visible = !g.axe && !axes[0].visible;
  const hero = views.get('hero').group.position;
  stepRing.position.set(hero.x, 0.03, hero.z);
  stepRing.visible = idle;
  const looks = idle && eye !== null;
  eyeRing.visible = looks;
  if (looks) eyeRing.position.set(px(eye % W), 0.05, pz(Math.floor(eye / W)));
  $('spots').hidden = !looks;
  $('mirror').inert = !awake() || !playing;
  if (playing && g.picks && !$('picks').hidden && !$('choices').contains(document.activeElement))
    $('choices').children[picked].focus({ preventScroll: true });
  stepRing.scale.setScalar(1 + Math.sin(clock * 4) * 0.05);
  const flying = scenes.length > 0;
  axes.forEach(a => {
    const s = a.userData.spin;
    if (flying) {
      s.rotation.z -= dt * 26;
      s.rotation.x = -Math.PI / 2;
    } else {
      s.rotation.set(-0.5, clock * 1.5, 0.3);
      a.position.y = 0.42 + Math.sin(clock * 3) * 0.06;
    }
  });
  for (const b of bumps.values()) {
    b.userData.pop = Math.max(0, b.userData.pop - dt * 4);
    b.scale.setScalar(1 + b.userData.pop * 0.25);
  }
  flames.forEach((f, i) => {
    f.scale.y = 0.34 + Math.sin(clock * 9 + i * 2) * 0.05;
  });
  M.lava.color.setScalar(0.85 + Math.sin(clock * 1.7) * 0.12);
  if (!calm()) {
    motes.position.y = Math.sin(clock * 0.4) * 0.3;
    motes.rotation.y = Math.sin(clock * 0.06) * 0.15;
  }
  sparks.forEach((s, i) => {
    if (s.life <= 0) return;
    s.life -= dt;
    s.v.y -= 9 * dt;
    sparkAt[i * 3] += s.v.x * dt;
    sparkAt[i * 3 + 1] = s.life > 0 ? sparkAt[i * 3 + 1] + s.v.y * dt : -50;
    sparkAt[i * 3 + 2] += s.v.z * dt;
  });
  embers.geometry.attributes.position.needsUpdate = true;
  document.body.classList.toggle('playing', playing || state === 'paused');
  const catches = idle && preview?.caught;
  const tip = looks
    ? squareSays(eye)
    : catches
      ? say('catches')
      : idle && preview
        ? preview.hits.length
          ? say('damage', { n: preview.hits.reduce((s, h) => s + h.dealt, 0) })
          : say('nothing')
        : aiming
          ? ''
          : inHand();
  const keys = say(looks ? 'keysLook' : aiming ? 'keysAim' : byMouse ? 'keysMouse' : 'keysMove');
  settled = aiming && preview && !isHeld('left') && !isHeld('right') ? settled + dt : 0;
  if (settled > 0.25) {
    const text = aimed();
    if (text !== told_) {
      told_ = text;
      urge(text);
    }
  } else if (!aiming) told_ = '';
  const text = `${eye}|${hpShown}|${g.max}|${tip}|${keys}|${g.relics}|${g.floor}|${idle}|${g.hero.x},${g.hero.y}|${g.axe?.x},${g.axe?.y}|${g.foes.map(f => [f.id, f.hp, f.x, f.y, !!f.plan])}`;
  if (text === lastInfo) return;
  lastInfo = text;
  put_('floor', say('floor', { n: g.floor, world: world() }));
  $('hearts').innerHTML = Array.from({ length: g.max }, (_, i) => `<i class="${i < hpShown ? 'full' : ''}"></i>`).join('');
  $('hearts').setAttribute('role', 'img');
  $('hearts').setAttribute('aria-label', say('hearts', { n: hpShown }));
  put_('tip', tip);
  $('tip').classList.toggle('good', !!catches);
  put_('keys', keys);
  put_('relics', g.relics.map(relicName).join(' · '));
  if (idle) mirror(say('hall'), squares(), eye ?? spotOf(g.hero), pressSquare);
}
