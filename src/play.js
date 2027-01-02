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

function hurtNow(event) {
  const view = views.get(event.id);
  if (!view) return;
  view.hp = event.left;
  view.jolt = 1;
  view.tag.querySelector('b').textContent = event.left;
  const p = view.group.position;
  pop(p, `${event.dealt}${event.power > 1 ? ` ×${event.power}` : ''}`, event.power > 2 ? 'big' : '');
  burst(p, PALETTE.red, 8 + event.power * 4, 2.4 + event.power * 0.4);
  shake = Math.min(0.4, 0.06 + event.power * 0.05);
  noise(0.12 + event.power * 0.03, 0.2, 900);
  if (event.by === 'weapon') strikeWith(g.who, 0.72, 0.13);
  chime(event.power);
}

function fallNow(event) {
  const view = views.get(event.id);
  if (!view) return;
  relicsWork(event, 0.25);
  burst(
    view.group.position,
    view.kind === 'fafnir' ? PALETTE.yellow : PALETTE.foreground,
    view.kind === 'fafnir' ? 90 : 22,
    view.kind === 'fafnir' ? 6 : 3,
  );
  pop(view.group.position.clone().setY(0.5), `+${event.points}`, 'gain');
  foeVoice(view.kind, 'falls');
  if (view.kind === 'fafnir') {
    shake = 0.8;
    noise(1.2, 0.5, 400);
  }
  if (event.last && g.over === 'won') beginMoment(view, true);
  else dropView(event.id);
  if (event.last || event.power > 3 || KIND[view.kind].boss) slow = event.last || KIND[view.kind].boss ? 0.6 : 0.3;
}

// A boss at half its health: it rears up, and the sign says what that means.
function wakeNow(event) {
  const view = views.get(event.id);
  if (!view) return;
  view.jolt = view.squash = 1;
  burst(view.group.position, PALETTE.orange, 50, 4);
  shake = 0.4;
  noise(0.8, 0.4, 320);
  foeVoice(view.kind, 'sees', { loud: 1.2 });
  herald(say('wakes', { who: say(`k_${view.kind}`) }), 3, true);
}

// What the hero's throw is without relics, and the relics of this turn, heard as each does its work.
const ownThrow = () => ({ bite: me().bite, bounce: me().bounce, reach: REACH + (g.who === 2 ? 5 : 0) + 0.1 });
let working = new Map();
const relicsWork = (event, wait = 0) => working.get(event)?.forEach((relic, n) => relicSound(relic, wait + n * 0.15));

const afterHit = event => (event.type === 'wake' ? wakeNow(event) : fallNow(event));

function playOut(events) {
  for (let n = 0; n < events.length; n++) {
    const event = events[n];
    const hero = () => views.get('hero');
    if (event.type === 'throw') {
      const { points, length } = event.flight;
      const axe = axes[event.twin ? 1 : 0];
      const due = [];
      let k = 0;
      let seen = 1;
      while (events[n + 1] && ['hurt', 'die', 'clang', 'wake'].includes(events[n + 1].type)) {
        if (due.length >= event.flight.hits.length && !['die', 'wake'].includes(events[n + 1].type)) break;
        const o = events[++n];
        if (o.type === 'die' || o.type === 'wake') due.at(-1)?.after.push(o);
        else due.push({ o, d: 0, after: [] });
      }
      due.forEach((x, i) => {
        x.d = event.flight.hits[i]?.d ?? length;
      });
      step(0.08, {
        start() {
          const view = hero();
          const a = points[1];
          view.face = Math.atan2(a.x - points[0].x, a.y - points[0].y);
          throwSound(g.who);
          relicsWork(event);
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
          const flown = t * length;
          let i = 1;
          while (i < points.length - 1 && points[i].d < flown) i++;
          const a = points[i - 1];
          const b = points[i];
          const u = b.d > a.d ? clamp((flown - a.d) / (b.d - a.d), 0, 1) : 1;
          axe.position.set(px(lerp(a.x, b.x, u)), 0.42, pz(lerp(a.y, b.y, u)));
          while (seen < i) {
            const corner = points[seen++];
            if (corner.kind === 'bumper') {
              ping(Math.round(corner.x), Math.round(corner.y));
              if (has('thunder')) relicSound('thunder');
            }
            if (corner.kind === 'wall') {
              burst(spot(corner.x, corner.y), PALETTE.yellow, 6, 1.8);
              strikeWith(g.who, 1);
              chime(corner.power);
            }
          }
          while (due[k] && due[k].d <= flown) {
            const { o, after } = due[k++];
            if (o.type === 'clang') clang(o);
            else hurtNow({ ...o, by: 'weapon' });
            relicsWork(o);
            after.forEach(afterHit);
          }
        },
        end() {
          while (due[k]) {
            const { o, after } = due[k++];
            if (o.type === 'clang') clang(o);
            else hurtNow({ ...o, by: 'weapon' });
            relicsWork(o);
            after.forEach(afterHit);
          }
          if (event.twin) axe.visible = false;
        },
      });
    } else if (event.type === 'land') {
      const from = new THREE.Vector3();
      step(0.12, {
        start() {
          from.copy(axes[0].position);
        },
        run(t) {
          axes[0].position.lerpVectors(from, spot(event.x, event.y, 0.3), t);
        },
        end() {
          strikeWith(g.who, 0.6, 0.11);
        },
      });
    } else if (event.type === 'catch') {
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
          pop(hero().group.position, event.gain ? `${say('caught')} +${event.gain}` : say('caught'), 'gain');
          strikeWith(g.who, 1.5, 0.08);
          sound(660, 0.08, 'square', 990, 0.09);
          sound(990, 0.2, 'triangle', 1320, 0.12);
          relicsWork(event);
          hero().squash = 1;
        },
      });
    } else if (event.type === 'take')
      step(0.01, {
        start() {
          axes[0].visible = false;
          sound(520, 0.1, 'triangle', 780, 0.14);
          hero().squash = 1;
        },
      });
    else if (event.type === 'walk') {
      const a = spot(...event.from);
      const b = spot(...event.to);
      step(0.11, {
        start() {
          hero().face = Math.atan2(b.x - a.x, b.z - a.z);
          stepSound();
        },
        run(t) {
          hero()
            .group.position.lerpVectors(a, b, t)
            .setY(Math.sin(t * Math.PI) * 0.12);
        },
      });
    } else if (event.type === 'shove') {
      const at = new THREE.Vector3();
      step(0.07, {
        start() {
          at.copy(hero().group.position);
          hero().face = Math.atan2(event.dx, event.dy);
        },
        run(t) {
          hero().group.position.set(at.x + event.dx * t * 0.4, 0, at.z + event.dy * t * 0.4);
        },
        end() {
          noise(0.1, 0.3, 500);
          relicsWork(event);
        },
      });
      step(0.05, {
        run(t) {
          hero().group.position.set(at.x + event.dx * (1 - t) * 0.4, 0, at.z + event.dy * (1 - t) * 0.4);
        },
      });
    } else if (event.type === 'slide') {
      const pts = event.path.map(([x, y]) => spot(x, y));
      const each = event.walk ? 0.11 : 0.05;
      for (let i = 1; i < pts.length; i++)
        step(each, {
          start() {
            const view = views.get(event.id);
            if (view && event.walk) view.face = Math.atan2(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
          },
          run(t) {
            const view = views.get(event.id);
            if (view) view.group.position.lerpVectors(pts[i - 1], pts[i], t).setY(event.walk ? Math.sin(t * Math.PI) * 0.1 : 0.05);
          },
        });
    } else if (event.type === 'ping')
      step(0.02, {
        start() {
          ping(event.x, event.y);
        },
      });
    else if (event.type === 'burn')
      step(0.02, {
        start() {
          burst(spot(event.x, event.y), PALETTE.orange, 34, 3.4);
          noise(0.5, 0.3, 900);
          relicsWork(event);
        },
      });
    else if (event.type === 'hurt')
      step(0.09, {
        start() {
          hurtNow(event);
          relicsWork(event);
        },
      });
    else if (event.type === 'clang' || event.type === 'wake')
      step(0.09, {
        start() {
          event.type === 'clang' ? clang(event) : wakeNow(event);
        },
      });
    else if (event.type === 'die')
      step(0.06, {
        start() {
          fallNow(event);
        },
      });
    else if (event.type === 'strike')
      step(event.kind === 'fafnir' ? 0.4 : 0.2, {
        start() {
          strikeNow(event);
        },
        run(t) {
          const view = views.get(event.id);
          if (view) view.body.rotation.x = Math.sin(t * Math.PI) * 0.4;
        },
      });
    else if (event.type === 'ouch')
      step(0.2, {
        start() {
          const p = hero().group.position;
          hpShown = event.left;
          hero().jolt = 1;
          pop(p, `-${event.dealt}`, 'ouch');
          burst(p, PALETTE.accent, 20, 3);
          shake = 0.35;
          noise(0.3, 0.4, 450);
          sound(200, 0.25, 'square', 80, 0.1);
          if (!event.left) beginMoment(hero(), false);
        },
      });
    else if (event.type === 'arc')
      step(0.12, {
        start() {
          const a = spot(...event.from, 0.6);
          const b = spot(...event.to, 0.6);
          bolt.position.copy(a).lerp(b, 0.5);
          bolt.scale.set(0.07, 0.07, a.distanceTo(b));
          bolt.lookAt(b);
          noise(0.1, 0.2, 5000);
          relicsWork(event);
        },
        end() {
          bolt.position.y = -5;
        },
      });
    else if (event.type === 'ward')
      step(0.2, {
        start() {
          pop(hero().group.position, say('warded'), 'gain');
          relicsWork(event);
        },
      });
    else if (event.type === 'rise')
      step(0.25, {
        start() {
          const foe = g.foes.find(o => o.id === event.id);
          if (foe && !views.has(foe.id)) addView(foe);
          const view = views.get(event.id);
          if (view) burst(view.group.position, PALETTE.orange, 20, 2);
          if (view) foeVoice(view.kind, 'sees');
          known_.add(event.id);
        },
      });
    else if (event.type === 'clear')
      step(0.45, {
        start() {
          hpShown = g.hp;
          [523, 659, 784].forEach((f, i) => setTimeout(() => sound(f, 0.25, 'triangle', f, 0.14), i * 90));
          relicsWork(event, 0.4);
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

function clang(event) {
  const view = views.get(event.id);
  if (!view) return;
  view.jolt = 0.6;
  pop(view.group.position, say('blocked'));
  sound(1500, 0.2, 'triangle', 1100, 0.12);
  burst(view.group.position, PALETTE.foreground, 8, 2);
}

function strikeNow(event) {
  for (const [x, y] of event.cells)
    burst(spot(x, y), event.kind === 'fafnir' ? PALETTE.orange : PALETTE.red, event.kind === 'fafnir' ? 7 : 5, 2);
  if (event.kind === 'archer') sound(900, 0.15, 'sawtooth', 300, 0.06);
  else if (event.kind === 'fafnir') {
    noise(0.7, 0.45, 700);
    shake = 0.3;
  } else noise(0.12, 0.2, 1400);
}

// ---- The last moment -----------------------------------------------------------------------------
// How a run ends is seen before the page with the words: the last one struck goes down and the camera goes near. With
// less motion all of it is there at once, and stands still. Giving up has no such moment.
let moment = null; // { view: who falls, won, from: when, side: which way, landed, next: the next embers }
const lastMoment = () => (moment ? (moment.won ? 3 : 2.3) : 0);
const daylight = { sun: sun.intensity, color: sun.color.clone(), sky: scene.children.find(o => o.isHemisphereLight) };
daylight.fill = daylight.sky.intensity;
const nearEye = new THREE.Vector3();

function beginMoment(view, won) {
  const at = view.group.position;
  const x = Math.round(at.x + (W - 1) / 2);
  const y = Math.round(at.z + (H - 1) / 2);
  moment = { view, won, from: clock, side: open(x + 1, y) ? -1 : 1, landed: false, next: 0 };
  view.tag?.remove();
  view.tag = null;
  view.body.position.x = 0;
  $('herald').className = '';
  // The light goes out of the dragon's eyes.
  if (view.kind === 'fafnir')
    for (const part of view.body.children) if ([surfaces.eye, surfaces.glare].includes(part.material)) part.material = surfaces.dark;
  if (won) {
    const hero = views.get('hero');
    hero.face = Math.atan2(at.x - hero.group.position.x, at.z - hero.group.position.z);
  }
}

function endMoment() {
  if (!moment) return;
  moment = null;
  sun.intensity = daylight.sun;
  sun.color.copy(daylight.color);
  daylight.sky.intensity = daylight.fill;
  camera.position.copy(homeEye);
}

// Everyone topples over, but the dragon sinks down on his gold.
function fallDown({ view, side }, t) {
  const { group, body } = view;
  if (view.kind === 'fafnir') {
    const sunk = THREE.MathUtils.smoothstep(t, 0.1, 1.5);
    for (const part of body.children) if (part.material !== surfaces.gold) part.scale.y = 1 - 0.62 * sunk;
    group.position.x = Math.sin(t * 40) * 0.05 * (1 - sunk) * (calm() ? 0 : 1);
    return sunk === 1;
  }
  const u = clamp(t / 0.55, 0, 1);
  const back = t > 0.55 ? Math.max(0, Math.sin((t - 0.55) * 12)) * Math.max(0, 0.9 - t) * 0.5 : 0;
  group.rotation.z = (side * Math.PI * (u * u - back)) / 2;
  group.position.y = 0.24 * u;
  return u === 1;
}

function drawMoment() {
  if (!moment) return;
  const { view, won } = moment;
  const still = calm();
  const t = still ? 9 : clock - moment.from;
  const at = view.group.position;
  const hero = views.get('hero').group;
  if (fallDown(moment, t) && !moment.landed) {
    moment.landed = true;
    noise(0.4, 0.45, 260);
    if (!still) burst(at, won ? PALETTE.yellow : PALETTE.muted, won ? 60 : 16, won ? 4.5 : 1.8);
  }
  if (won && !still && t > moment.next && t < 2.6) {
    moment.next = t + 0.16;
    const wide = view.kind === 'fafnir' ? 3 : 0.6;
    burst(at.clone().add({ x: (Math.random() - 0.5) * wide, y: 0.2, z: 0.3 }), moment.landed ? PALETTE.yellow : PALETTE.orange, 9, 2.6);
  }
  if (won && !still) hero.position.y = t > 1.5 && t < 2.7 ? Math.abs(Math.sin(((t - 1.5) / 0.4) * Math.PI)) * 0.3 : 0;
  const u = THREE.MathUtils.smoothstep(t, 0.1, 1.6);
  sun.intensity = daylight.sun * lerp(1, won ? 1.25 : 0.5, u);
  sun.color.copy(daylight.color).lerp(surfaces.gold.color, won ? u * 0.5 : 0);
  daylight.sky.intensity = daylight.fill * lerp(1, won ? 0.8 : 0.55, u);
  nearEye.copy(at);
  // The winner is in the picture too, unless that would make both of them small.
  const both = won && at.distanceTo(hero.position) < 4.5;
  nearEye.lerp(hero.position, both ? 0.4 : won ? 0.1 : 0);
  nearEye.setY(0).addScaledVector(homeEye, both ? 0.58 : 0.42);
  camera.position.lerpVectors(homeEye, nearEye, u);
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
  endMoment();
  drawn = g.floor;
  eye = null;
  lastNear = '';
  if (axes[0]?.userData.kind !== me().weapon) {
    axes.forEach(a => scene.remove(a));
    axes = [buildAxe(), buildAxe()];
  }
  drawFloor();
  syncViews();
  newFloorSound();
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
function herald(text, seconds = 1.5, low = false) {
  tell(text);
  $('herald').textContent = text;
  $('herald').className = low ? 'low show' : 'show';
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
      const button = document.createElement('button');
      const n = document.createElement('b');
      const t = document.createElement('span');
      n.textContent = relicName(r);
      t.textContent = say(`r_${r}2`);
      button.append(n, t);
      button.onclick = () => {
        picked = i;
        choose = true;
      };
      button.onpointerenter = () => button.focus({ preventScroll: true });
      button.onfocus = () => {
        picked = i;
      };
      return button;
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
    refused();
    if (order.go) urge(say('inWay', { what: say(`t_${tileAt(g.hero.x + order.go[0], g.hero.y + order.go[1])}`) }));
    return;
  }
  eye = null;
  working = relicsAtWork(events, g.relics, { was, by: ownThrow(), sped: g.sped, left: g.foes.length });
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
const nameOf = foe => say(`k_${foe.kind}`);
const named = foe => `${nameOf(foe)} ${placeOf(foe.x, foe.y)}`;
const called = foe => say('health', { who: named(foe), n: foe.hp });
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
    refused();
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

// The one of the four ways that is nearest to the aim.
function towardAim() {
  const dx = Math.cos(aim);
  const dz = Math.sin(aim);
  return Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
}

function runScene(dt) {
  const s = scenes[0];
  if (!s.at) s.start?.();
  s.at += dt;
  s.run?.(Math.min(1, s.at / s.time));
  if (s.at >= s.time) {
    s.end?.();
    scenes.shift();
    if (!scenes.length) showPicks();
  }
}

// The highlight is the focus, so that Space, which presses the button in focus, takes the one that is lit.
function pickRelic() {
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
    relicSound(g.picks[picked], 0.3);
    takeRelic(picked);
    enter();
    keep();
  }
}

// The aim follows the mouse, once it has moved.
function aimByMouse() {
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
}

// The way the axe would fly, worked out again when the aim has changed.
function showFlight() {
  const want = !g.axe && (aiming || byMouse);
  if (!want) {
    preview = shownAim = null;
  } else if (shownAim !== aim) {
    shownAim = aim;
    preview = flight(aim, g.charged ? 1 : 0);
  }
}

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
    runScene(dt);
    return;
  }
  if (g.over) {
    closing += dt;
    if (closing > (moment ? 0.1 : 0.6)) finish();
    return;
  }
  if (g.picks) {
    pickRelic();
    return;
  }
  choose = false;
  if (wasPressed('look')) return lookAt(eye === null ? spotOf(g.hero) : null);
  if (wasPressed('foe')) return lookAt(nextOf(nearestFirst().map(spotOf), eye));
  aimByMouse();
  if (eye !== null) {
    if (wasPressed('cancel')) return lookAt(null);
    if (wasPressed('action')) return aimAt(eye);
    const [dx, dy] = DIRS[['up', 'right', 'down', 'left'].findIndex(k => wasPressed(k))] ?? [0, 0];
    const x = (eye % W) + dx;
    const y = Math.floor(eye / W) + dy;
    if (dx || dy) {
      if (inside(x, y)) lookAt(y * W + x);
      else refused();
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
        refused();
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
        return doOrder({ go: towardAim() });
      }
      return doOrder({ throw: aim });
    }
    if (byMouse && wasClicked(2)) {
      return doOrder({ go: towardAim() });
    }
  }
  showFlight();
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
const onScreen = new THREE.Vector3();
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
// Turns and shakes every figure, and says beside it what a throw would do.
function drawFigures(dt, idle) {
  const hits = new Map();
  if (idle && preview) for (const h of preview.hits) hits.set(h.id, h);
  for (const [id, view] of views) {
    if (view === moment?.view) continue;
    view.jolt = Math.max(0, view.jolt - dt * 4);
    view.squash = Math.max(0, view.squash - dt * 4);
    let face = view.face;
    if (view.hero && idle && preview) face = Math.PI / 2 - aim;
    else if (!view.hero && idle && view.kind !== 'fafnir') {
      const h = views.get('hero').group.position;
      face = Math.atan2(h.x - view.group.position.x, h.z - view.group.position.z);
    }
    const turn = Math.atan2(Math.sin(face - view.body.rotation.y), Math.cos(face - view.body.rotation.y));
    view.body.rotation.y += turn * Math.min(1, dt * 14);
    view.body.position.x = Math.sin(view.jolt * 22) * view.jolt * 0.09;
    view.body.scale.set(
      1 + view.squash * 0.12,
      1 + Math.sin(clock * (view.kind === 'fafnir' ? 1.3 : 2.6) + (Number(id) || 0)) * 0.018 - view.squash * 0.14,
      1 + view.squash * 0.12,
    );
    if (view.tag) {
      const hit = hits.get(id);
      const foe = g.foes.find(o => o.id === id);
      const text = hit ? (hit.dealt ? `${view.hp} → ${hit.left}` : say('blocks')) : `${view.hp}${foe?.stun ? ' zz' : ''}`;
      const b = view.tag.querySelector('b');
      if (b.textContent !== text) b.textContent = text;
      view.tag.classList.toggle('hit', !!hit?.dealt);
      view.tag.classList.toggle('spared', !!foe && spared(foe) === foe.hp);
      view.tag.classList.toggle('angry', idle && !!foe?.plan);
      onScreen.copy(view.group.position);
      onScreen.z += view.kind === 'fafnir' ? 1.15 : 0.5;
      onScreen.project(camera);
      view.tag.style.transform = `translate(${(((onScreen.x + 1) / 2) * innerWidth).toFixed(1)}px, ${(((1 - onScreen.y) / 2) * innerHeight).toFixed(1)}px) translate(-50%, -30%)`;
    }
  }
}

// Axes, pillars, flames and lava.
function drawThings(dt) {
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
  surfaces.lava.color.setScalar(0.85 + Math.sin(clock * 1.7) * 0.12);
  if (!calm()) {
    motes.position.y = Math.sin(clock * 0.4) * 0.3;
    motes.rotation.y = Math.sin(clock * 0.06) * 0.15;
  }
}

function drawSparks(dt) {
  sparks.forEach((s, i) => {
    if (s.life <= 0) return;
    s.life -= dt;
    s.v.y -= 9 * dt;
    sparkAt[i * 3] += s.v.x * dt;
    sparkAt[i * 3 + 1] = s.life > 0 ? sparkAt[i * 3 + 1] + s.v.y * dt : -50;
    sparkAt[i * 3 + 2] += s.v.z * dt;
  });
  embers.geometry.attributes.position.needsUpdate = true;
}

function tipNow(looks, catches, idle) {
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
  return tip;
}

// Reads out what the aim would hit, once it rests.
function tellAim(dt) {
  settled = aiming && preview && !isHeld('left') && !isHeld('right') ? settled + dt : 0;
  if (settled > 0.25) {
    const text = aimed();
    if (text !== told_) {
      told_ = text;
      urge(text);
    }
  } else if (!aiming) told_ = '';
}

function showPlates(tip, catches, keys) {
  put_('floor', say('floor', { n: g.floor, world: world() }));
  $('hearts').innerHTML = Array.from({ length: g.max }, (_, i) => `<i class="${i < hpShown ? 'full' : ''}"></i>`).join('');
  $('hearts').setAttribute('role', 'img');
  $('hearts').setAttribute('aria-label', say('hearts', { n: hpShown }));
  put_('tip', tip);
  $('tip').classList.toggle('good', !!catches);
  put_('keys', keys);
  put_('relics', g.relics.map(relicName).join(' · '));
}

function draw(dt) {
  if (state !== 'paused' && state !== 'help') clock += dt;
  frames = (frames + 1) % 4;
  shadows(scenes.length > 0 || state === 'title' || state === 'ending' || !!preview || !frames);
  const playing = state === 'playing';
  const idle = playing && !scenes.length && !g.over && !g.picks;
  drawPath();
  if (!idle) dots.visible = false;
  music(98, g.floor > 6 ? [0, 1, 3, 5, 7, 8, 10] : [0, 2, 3, 5, 7, 8, 10], playing && g.floor % 3 === 0, playing || state === 'title');
  const danger = awake() ? struckNext() : new Set();
  marks.forEach((m, i) => {
    m.visible = idle && danger.has(i);
  });
  surfaces.mark.opacity = calm() ? 0.9 : 0.85 + Math.sin(clock * 5) * 0.15;
  listenNow(dt, idle, playing, danger);
  drawFigures(dt, idle);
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
  drawThings(dt);
  drawMoment();
  drawSparks(dt);
  document.body.classList.toggle('playing', playing || state === 'paused');
  const catches = idle && preview?.caught;
  const tip = tipNow(looks, catches, idle);
  const keys = say(looks ? 'keysLook' : aiming ? 'keysAim' : byMouse ? 'keysMouse' : 'keysMove');
  tellAim(dt);
  const text = `${eye}|${hpShown}|${g.max}|${tip}|${keys}|${g.relics}|${g.floor}|${idle}|${g.hero.x},${g.hero.y}|${g.axe?.x},${g.axe?.y}|${g.foes.map(f => [f.id, f.hp, f.x, f.y, !!f.plan])}`;
  if (text === lastInfo) return;
  lastInfo = text;
  showPlates(tip, catches, keys);
  if (idle) mirror(say('hall'), squares(), eye ?? spotOf(g.hero), pressSquare);
}
