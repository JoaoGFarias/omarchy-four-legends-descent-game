// Every sound of this game, for the page that page.mjs makes. Runs inside the game's page: see render.js.
function forgetSounds() {
  hum_ = null;
  madeWorld = null;
  known_.clear();
  g.hp = hpShown = 5;
  belowIn = heartIn = 99;
}

const LEGENDS = ['Sigurd: iron axe', 'Arthur: steel sword', 'Perseus: bronze shield', 'Beowulf: a sword hilted with bone'];
const WORLD_NAMES = ['Midgard', 'Alfheim', 'Vanaheim', 'Jotunheim', 'Nidavellir', 'Svartalfheim', 'Niflheim', 'Helheim', 'Muspelheim'];
const earlier = (noises, tones) => () => {
  for (const given of noises) noise(...given);
  for (const given of tones) sound(...given);
};

const foe_ = () => g.foes[0];
const plays = (who, act_) => () => {
  g.who = who;
  act_();
};

const again = (times, every, work) => () => {
  for (let n = 0; n < times; n++) setTimeout(() => work(n), n * every);
};

const worldOn = floor => () => {
  makeWorld(floor);
  ambience(floor, madeWorld.layers, 1);
};

const melody = (tense, mode) => () => music(98, mode, tense, true);
syncViews();

const SOUND_LIST = [
  ...WORLD_NAMES.map((name, n) => ({ name: `World: ${name}`, says: `Floor ${n + 1}, all the time`, each: worldOn(n + 1), seconds: 14 })),
  {
    name: 'Striped squares, far off',
    says: 'They are about to be struck',
    each: () => humNow(0.4, false),
    seconds: 4,
  },
  { name: 'Striped squares, under your feet', says: 'Louder and higher', each: () => humNow(1, true), seconds: 4 },
  ...LEGENDS.flatMap((name, who) => [
    { name: `Throw, ${name}`, play: plays(who, () => throwSound(who)) },
    { name: `Off a wall, ${name}`, says: 'With the rising note', play: plays(who, () => (strikeWith(who, 1), chime(2))) },
    { name: `Off a wall, ${name}`, says: 'The weapon alone', play: plays(who, () => strikeWith(who, 1)) },
    { name: `Hits an enemy, ${name}`, play: plays(who, () => hurtNow({ id: foe_().id, left: 1, dealt: 1, power: 2, by: 'weapon' })) },
    { name: `Falls to the ground, ${name}`, play: plays(who, () => strikeWith(who, 0.6, 0.11)) },
  ]),
  {
    name: 'Before: off a wall',
    says: 'Version 1.1.0, all four legends',
    play: earlier([[0.05, 0.16, 3000]], [[440, 0.16, 'triangle', 440, 0.16]]),
  },
  {
    name: 'Before: hits an enemy',
    says: 'Version 1.1.0',
    play: earlier([[0.18, 0.25, 900]], [[440, 0.16, 'triangle', 440, 0.16]]),
  },
  ...Object.keys(FOE_VOICES).flatMap(kind => [
    { name: `${kind} notices you`, play: () => foeVoice(kind, 'sees'), seconds: 3 },
    { name: `${kind} falls`, play: () => foeVoice(kind, 'falls'), seconds: 3 },
  ]),
  { name: 'Before: an enemy falls', says: 'Version 1.1.0, all of them', play: earlier([], [[230, 0.3, 'sawtooth', 60, 0.08]]) },
  ...['grendel', 'cyclops', 'fafnir'].map(kind => ({
    name: `${kind}, a floor below`,
    says: 'Muffled, now and then',
    play: () => foeVoice(kind, 'sees', { muffled: true, loud: 0.6 }),
    seconds: 3,
  })),
  {
    name: 'Heart',
    says: 'The last life',
    each: () => {
      hpShown = 1;
      heartIn = Math.min(heartIn, 2);
      listenNow(1 / 60, false, true, new Set());
    },
    seconds: 6,
  },
  ...WORLD_NAMES.map((name, n) => ({ name: `Steps in ${name}`, play: again(4, 260, () => knockOn(GROUNDS[n], { volume: 0.045 })) })),
  { name: 'Before: a step', says: 'Version 1.1.0', play: earlier([[0.04, 0.07, 700]], []) },
  ...Object.keys(RELIC_SOUNDS).map(relic => ({ name: `Relic: ${relic}`, says: 'When it does its work', play: () => relicSound(relic) })),
  { name: "It can't be done", play: () => refused() },
  { name: 'That would end the run', says: 'Press again to do it', play: () => sound(160, 0.25, 'square', 90, 0.07) },
  { name: 'Blocked', play: () => clang({ id: foe_().id }) },
  { name: 'Pillar that flings', play: () => ping(6, 3) },
  { name: 'An enemy strikes', play: () => strikeNow({ cells: [], kind: 'draugr' }) },
  { name: 'An archer shoots', play: () => strikeNow({ cells: [], kind: 'archer' }) },
  { name: 'Fafnir breathes', play: () => strikeNow({ cells: [], kind: 'fafnir' }) },
  { name: 'Music', says: 'Calm', each: melody(false, [0, 2, 3, 5, 7, 8, 10]), seconds: 14 },
  { name: 'Music', says: 'With a boss', each: melody(true, [0, 1, 3, 5, 7, 8, 10]), seconds: 14 },
  {
    name: 'Music, a world and striped squares',
    says: 'Muspelheim',
    each: () => {
      worldOn(9)();
      humNow(0.5, false);
      melody(true, [0, 1, 3, 5, 7, 8, 10])();
    },
    seconds: 14,
  },
];

// One legend, one world and one boss at a time, and nothing of an earlier version.
for (const one of SOUND_LIST) one.alone = /^Before|Arthur|Perseus|Beowulf|^Steps in (?!Midgard)|^(grendel|cyclops)|^Relic/.test(one.name);
