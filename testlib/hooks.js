window.T = {
  show,
  calm,
  camera,
  comfort,
  sun,
  sinceEnd,
  spared,
  name: NAME,
  words: WORDS[LANG],
  end() {
    g.picks = null;
    g.over = 'lost';
    finish();
  },
  get eye() {
    return eye;
  },
  squares,
  placeOf,
  nearestFirst,
  mine: () => awake(),
  tick(n) {
    for (let i = 0; i < n && state === 'playing'; i++) update(1 / 120);
  },
  get g() {
    return g;
  },
  get state() {
    return state;
  },
  get busy() {
    return scenes.length;
  },
  flight,
  threat,
  foeAt,
  open,
  DIRS,
  views,
  order: doOrder,
  pick(n) {
    takeRelic(n);
    enter();
    keep();
  },
  floorAgain() {
    scenes = [];
    enter();
  },
  floor(n) {
    g.floor = n - 1;
    nextFloor();
    enter();
  },
};
