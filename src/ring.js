// ---- What is heard -------------------------------------------------------------------------------
// When, is worked out in hark.js. The tables are to be judged by ear: `npm run sounds` makes a page for that.
const SOUND_KINDS = { effects: 5, surroundings: 5, voices: 5, music: 5 };
const SOUND_SAMPLES = { effects: () => strikeWith(0, 1), voices: () => foeVoice('troll', 'sees') };
const canHear = () => !_muted && _audio?.state === 'running';

// The nine worlds, as layers for shared/mixer.js.
const WORLD_SOUNDS = [
  [
    // Midgard: woods
    { kind: 'hiss', low: 500, high: 150, volume: 0.007, sway: [2, 0.6] },
    { kind: 'hiss', low: 3200, high: 1000, volume: 0.005, sway: [5, 0.8] },
    { kind: 'drops', times: 12, tone: [2500, 3700], decay: 16, volume: 0.006 },
  ],
  [
    // Alfheim: air like glass
    {
      kind: 'hum',
      tones: [
        [880, 1],
        [1320, 0.6],
        [1760, 0.35],
      ],
      volume: 0.005,
      sway: [5, 0.9],
    },
    { kind: 'drops', times: 16, tone: [2000, 4200], decay: 5, volume: 0.014 },
    { kind: 'hiss', low: 7000, high: 3500, volume: 0.0015, sway: [3, 0.5] },
  ],
  [
    // Vanaheim: water
    { kind: 'hiss', low: 900, high: 200, volume: 0.01, sway: [6, 0.5] },
    { kind: 'hiss', low: 2600, high: 1100, volume: 0.004, sway: [9, 0.7] },
    { kind: 'drops', times: 24, tone: [500, 1100], decay: 32, volume: 0.009 },
  ],
  [
    // Jotunheim: high wind
    { kind: 'hiss', low: 380, high: 140, volume: 0.015, sway: [3, 0.85] },
    { kind: 'hiss', low: 1500, high: 750, volume: 0.006, sway: [2, 0.95] },
  ],
  [
    // Nidavellir: forges, with bellows and hammers
    {
      kind: 'hum',
      tones: [
        [48, 1],
        [96, 0.6],
        [144, 0.3],
      ],
      volume: 0.005,
    },
    { kind: 'hiss', low: 420, high: 110, volume: 0.009, sway: [8, 0.9] },
    { kind: 'drops', times: 14, tone: [1400, 1900], decay: 9, volume: 0.011 },
  ],
  [
    // Svartalfheim: dripping dark
    { kind: 'hiss', low: 180, high: 50, volume: 0.006, sway: [1, 0.5] },
    { kind: 'drops', times: 18, tone: [900, 1900], decay: 24, volume: 0.016 },
  ],
  [
    // Niflheim: ice
    { kind: 'hiss', low: 5200, high: 2600, volume: 0.003, sway: [3, 0.8] },
    { kind: 'hiss', low: 300, high: 100, volume: 0.006, sway: [2, 0.7] },
    { kind: 'drops', times: 26, tone: [3000, 5200], decay: 60, volume: 0.011 },
  ],
  [
    // Helheim: near silence
    {
      kind: 'hum',
      tones: [
        [62, 1],
        [93, 0.5],
        [124, 0.25],
      ],
      volume: 0.005,
      sway: [1, 0.7],
    },
  ],
  [
    // Muspelheim: fire
    { kind: 'hiss', low: 700, high: 130, volume: 0.009, sway: [7, 0.4] },
    { kind: 'drops', times: 220, tone: [500, 2600], decay: 160, volume: 0.02 },
    {
      kind: 'hum',
      tones: [
        [54, 1],
        [108, 0.4],
      ],
      volume: 0.004,
    },
  ],
];

// A world takes some 80 ms to make. That is done as its floor begins, before anybody moves, and the one before is let go.
layerOf.made = (data, { from }) => data.set(from);
let madeWorld = null; // { floor, layers }
function makeWorld(floor) {
  if (madeWorld?.floor === floor) return;
  _places?.play(null);
  _places = null;
  madeWorld = { floor, layers: [{ kind: 'made', from: bakeLoop(WORLD_SOUNDS[floor - 1], 24000, 16, Math.random) }] };
}

// ---- What things are made of: see BODIES in shared/mixer.js ---------------------------------------
// The weapons of the four legends: an iron axe, a steel sword, a bronze shield, and a sword hilted with bone.
const WEAPONS = [
  {
    hit: [0.7, 380, 4200],
    rings: [
      [430, 0.6, 24],
      [1120, 0.4, 32],
      [1940, 0.25, 50],
    ],
    thump: [150, 80, 0.7, 30],
  },
  {
    hit: [0.5, 1100, 11000],
    rings: [
      [1830, 0.5, 13],
      [2960, 0.45, 16],
      [4730, 0.3, 24],
    ],
    thump: [260, 170, 0.2, 60],
  },
  {
    hit: [0.45, 500, 6000],
    rings: [
      [330, 0.6, 7],
      [655, 0.5, 9],
      [1245, 0.35, 13],
      [2010, 0.2, 20],
    ],
    thump: [140, 90, 0.35, 40],
  },
  {
    hit: [0.9, 600, 5200],
    rings: [
      [960, 0.55, 75],
      [1710, 0.4, 95],
      [2880, 0.25, 130],
    ],
    thump: [200, 120, 0.7, 42],
  },
];
// The ground of each world.
const GROUNDS = [
  { hit: [1, 110, 1500], rings: [], thump: [110, 75, 0.3, 50] },
  { hit: [0.4, 700, 8000], rings: [[2400, 0.5, 40]], thump: [320, 240, 0.2, 70] },
  { hit: [1, 60, 2600], rings: [[520, 0.3, 45]], thump: [150, 90, 0.3, 45] },
  { hit: [0.9, 260, 2200], rings: [], thump: [140, 85, 0.6, 45] },
  { hit: [0.6, 500, 5000], rings: [[760, 0.5, 45]], thump: [180, 110, 0.4, 50] },
  { hit: [0.8, 350, 1600], rings: [[410, 0.25, 30]], thump: [120, 75, 0.5, 35] },
  { hit: [1, 130, 7500], rings: [[3100, 0.25, 110]], thump: [210, 150, 0.2, 70] },
  { hit: [1, 45, 700], rings: [], thump: [90, 60, 0.4, 35] },
  { hit: [1, 85, 3600], rings: [], thump: [105, 65, 0.5, 45] },
];
// A weapon that strikes. pitch: lower against a body than against a wall.
function strikeWith(who, pitch, volume = 0.15) {
  knockOn(WEAPONS[who], { volume, pitch });
}

// Each flies with its own whistle: the heavy axe low, the shield a hum.
const THROWN = [
  [700, 420],
  [1900, 1300],
  [330, 260],
  [1150, 820],
];
function throwSound(who) {
  const [from, to] = THROWN[who];
  noise(0.12, 0.14, 2600);
  sound(from, 0.2, who === 2 ? 'triangle' : 'sine', to, 0.05);
}

const stepSound = () => knockOn(GROUNDS[g.floor - 1], { volume: 0.045 });
// It can't be done: two dull knocks, so that it isn't taken for anything that happens in the hall.
function refused() {
  for (const wait of [0, 0.09]) knockOn('knuckle', { volume: 0.13, pitch: 1.15, wait });
}

// ---- Voices ---------------------------------------------------------------------------------------
// sees: it has noticed the hero. falls: it is beaten. from, to: the pitch. rough: how often a second the voice breaks. mouth: what
// is left of it, in Hz. breath: how much of it is air. knocks: bones or metal instead of a throat, as [how many, seconds between].
const FOE_VOICES = {
  draugr: {
    sees: { from: 92, to: 128, long: 0.5, rough: 21, mouth: 520, breath: 0.3, volume: 0.12 },
    falls: { from: 118, to: 52, long: 0.55, rough: 17, mouth: 430, breath: 0.4, volume: 0.13 },
  },
  wolf: {
    sees: { from: 135, to: 180, long: 0.4, rough: 37, mouth: 950, breath: 0.2, volume: 0.11 },
    falls: { from: 210, to: 95, long: 0.3, rough: 30, mouth: 800, breath: 0.35, volume: 0.1 },
  },
  archer: {
    sees: { knocks: [4, 0.055], body: 'bone', pitch: 1.3, volume: 0.13 },
    falls: { knocks: [9, 0.045], body: 'bone', pitch: 0.75, volume: 0.16 },
  },
  shield: {
    sees: { knocks: [2, 0.16], body: 'brass', pitch: 0.42, volume: 0.15 },
    falls: { knocks: [5, 0.09], body: 'brass', pitch: 0.33, volume: 0.17 },
  },
  troll: {
    sees: { from: 56, to: 78, long: 0.65, rough: 13, mouth: 330, breath: 0.15, volume: 0.2 },
    falls: { from: 74, to: 34, long: 0.85, rough: 10, mouth: 280, breath: 0.25, volume: 0.22 },
  },
  grendel: {
    sees: { from: 82, to: 165, long: 0.8, rough: 29, mouth: 610, breath: 0.35, volume: 0.18 },
    falls: { from: 170, to: 48, long: 1.1, rough: 24, mouth: 480, breath: 0.45, volume: 0.19 },
  },
  cyclops: {
    sees: { from: 104, to: 70, long: 0.95, rough: 6, mouth: 740, breath: 0.1, volume: 0.18 },
    falls: { from: 96, to: 38, long: 1.2, rough: 8, mouth: 420, breath: 0.2, volume: 0.2 },
  },
  fafnir: {
    sees: { from: 46, to: 64, long: 1.3, rough: 9, mouth: 380, breath: 0.9, volume: 0.22 },
    falls: { from: 66, to: 27, long: 1.9, rough: 7, mouth: 300, breath: 0.8, volume: 0.24 },
  },
};

let breath_ = null; // a second of hiss, shared by all voices
function foeVoice(kind, how, { loud = 1, wait = 0, muffled = false } = {}) {
  if (!canHear()) return;
  const { knocks, body, from, to, long, rough, mouth, breath, pitch, volume } = FOE_VOICES[kind][how];
  if (knocks) {
    for (let n = 0; n < knocks[0]; n++)
      knockOn(body, {
        volume: volume * loud * (1 - n / knocks[0] / 2),
        pitch: pitch * (0.9 + Math.random() * 0.25),
        wait: wait + n * knocks[1] * (0.8 + Math.random() * 0.4),
        kind: 'voices',
      });
    return;
  }
  const a = _audio;
  if (!breath_) {
    breath_ = new Float32Array(24000).map(() => Math.random() * 2 - 1);
  }
  const t = a.currentTime + wait;
  const end = t + long;
  const buzz = a.createOscillator();
  const shake_ = a.createOscillator();
  const air = a.createBufferSource();
  const buffer = a.createBuffer(1, breath_.length, 24000);
  const [depth, puff, throat, out] = Array.from({ length: 4 }, () => a.createGain());
  const [low, band] = Array.from({ length: 2 }, () => a.createBiquadFilter());
  buffer.getChannelData(0).set(breath_);
  air.buffer = buffer;
  air.loop = true;
  buzz.type = 'sawtooth';
  buzz.frequency.setValueAtTime(from, t);
  buzz.frequency.exponentialRampToValueAtTime(to, end);
  shake_.frequency.value = rough;
  depth.gain.value = 0.45;
  throat.gain.value = 0.55;
  puff.gain.value = breath * 0.5;
  band.type = 'bandpass';
  band.Q.value = 0.9;
  band.frequency.setValueAtTime(mouth, t);
  band.frequency.linearRampToValueAtTime(mouth * (how === 'sees' ? 1.35 : 0.6), end);
  low.frequency.value = muffled ? 190 : 3500;
  out.gain.setValueAtTime(0.0001, t);
  out.gain.linearRampToValueAtTime(volume * loud * 2, t + long * 0.15);
  out.gain.exponentialRampToValueAtTime(0.0001, end);
  shake_.connect(depth).connect(throat.gain);
  buzz.connect(throat).connect(band);
  air.connect(puff).connect(throat);
  band.connect(low).connect(out).connect(speakers('voices'));
  for (const node of [buzz, shake_, air]) {
    node.start(t);
    node.stop(end);
  }
}

// ---- Relics, each when it does its work ------------------------------------------------------------
// Notes as [seconds to wait, pitch, how long, kind of tone, pitch at its end, volume].
const RELIC_SOUNDS = {
  draupnir: [
    [0, 1480, 0.5, 'sine', 1480, 0.07],
    [0.07, 1480, 0.5, 'sine', 1490, 0.07],
  ],
  gungnir: [[0, 520, 0.35, 'sine', 2100, 0.06]],
  mjolnir: [
    [0, 98, 0.35, 'sawtooth', 65, 0.1],
    [0, 1960, 0.1, 'square', 900, 0.03],
  ],
  belt: [[0, 74, 0.3, 'triangle', 48, 0.18]],
  ravens: [
    [0, 620, 0.09, 'sawtooth', 470, 0.05],
    [0.13, 560, 0.12, 'sawtooth', 400, 0.05],
  ],
  apple: [
    [0, 523, 0.3, 'sine', 523, 0.1],
    [0.1, 659, 0.3, 'sine', 659, 0.1],
    [0.2, 1047, 0.5, 'sine', 1047, 0.09],
  ],
  awe: [[0, 300, 0.3, 'sine', 600, 0.18]],
  horn: [
    [0, 147, 0.5, 'sawtooth', 147, 0.05],
    [0.42, 220, 1, 'sawtooth', 218, 0.06],
  ],
  grail: [
    [0, 784, 0.9, 'sine', 784, 0.07],
    [0.05, 1175, 0.9, 'sine', 1175, 0.05],
  ],
  thunder: [[0, 70, 0.5, 'sawtooth', 38, 0.14]],
  aegis: [
    [0, 349, 0.45, 'triangle', 330, 0.1],
    [0, 1397, 0.2, 'triangle', 1320, 0.05],
  ],
  sleipnir: [0, 0.07, 0.19, 0.26].map(wait => [wait, 180, 0.05, 'triangle', 110, 0.2]),
  hermes: [0, 0.05, 0.1].map((wait, n) => [wait, 1319 * 1.19 ** n, 0.08, 'triangle', 1500 * 1.19 ** n, 0.07]),
  medusa: [
    [0, 240, 0.7, 'sawtooth', 232, 0.05],
    [0, 254, 0.7, 'sawtooth', 246, 0.05],
  ],
  storm: [[0, 1700, 0.12, 'sawtooth', 500, 0.07]],
  ember: [[0, 190, 0.3, 'square', 60, 0.08]],
};

function relicSound(relic, wait = 0) {
  for (const [later, hz, long, type, to, volume] of RELIC_SOUNDS[relic])
    setTimeout(() => sound(hz, long, type, to, volume), (wait + later) * 1000);
}

// ---- What goes on and on: striped squares, a heart, a boss below -----------------------------------
let hum_ = null; // { gain, tone, loud, high }
function humNow(loud, high) {
  if (_audio?.state !== 'running' || (!hum_ && !loud)) return;
  const now = _audio.currentTime;
  if (!hum_) {
    const gain = _audio.createGain();
    const beat = _audio.createGain();
    const swell_ = _audio.createOscillator();
    const depth = _audio.createGain();
    const low = _audio.createBiquadFilter();
    gain.gain.value = 0;
    beat.gain.value = 0.7;
    depth.gain.value = 0.3;
    swell_.frequency.value = 5 / TAU; // as the stripes do
    low.frequency.value = 430;
    const tones = [1, 1.5].map(k => {
      const o = _audio.createOscillator();
      o.type = 'sawtooth';
      o.connect(low);
      o.start();
      return [o, k];
    });
    swell_.connect(depth).connect(beat.gain);
    swell_.start();
    low.connect(beat).connect(gain).connect(speakers());
    hum_ = { gain, tones, loud: 0, high: null };
  }
  if (hum_.high !== high && loud) {
    for (const [o, k] of hum_.tones) o.frequency.setTargetAtTime((high ? 98 : 73) * k, now, hum_.high === null ? 0.001 : 0.05);
    hum_.high = high;
  }
  if (hum_.loud !== loud) {
    hum_.gain.gain.setTargetAtTime(loud * 0.032, now, loud ? 0.12 : 0.05);
    hum_.loud = loud;
  }
}

const known_ = new Set(); // the enemies of this floor that have noticed the hero
let heartIn = 0;
let belowIn = 0;
function newFloorSound() {
  known_.clear();
  belowIn = 5;
  makeWorld(g.floor);
  if (state === 'playing' && has('horn') && g.relics.at(-1) !== 'horn') relicSound('horn', 0.3);
}

// For every picture. live: a turn can be made now. playing: the run goes on.
// danger: the squares that are about to be struck.
function listenNow(dt, live, playing, danger) {
  const { loud, high } = live ? humOf(danger, g.hero, W) : { loud: 0, high: false };
  humNow(loud, high);
  if (madeWorld) ambience(madeWorld.floor, madeWorld.layers, playing || state === 'ending' ? 1 : 0);
  if (!playing || g.over) return;
  if (live) {
    const now = noticed(known_, g.foes);
    now.slice(0, 3).forEach((foe, n) => foeVoice(foe.kind, 'sees', { wait: n * 0.28 }));
  }
  heartIn = Math.max(0, heartIn - dt);
  if (hpShown === 1 && !g.picks && !heartIn) {
    heartIn = 1.15;
    for (const [wait, volume] of [
      [0, 0.17],
      [0.24, 0.11],
    ])
      knockOn(HEART, { volume, wait });
  }
  const below = bossBelow(g.floor);
  belowIn -= dt;
  if (!below || belowIn > 0) return;
  belowIn = 14 + Math.random() * 10;
  foeVoice(below, 'sees', { muffled: true, loud: 0.6 });
}

const HEART = { hit: [0.1, 90, 300], rings: [], thump: [88, 52, 1, 26] };
