// node --test 'tests/*.test.cjs'
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '../js/rules.js'), 'utf8');
const R = vm.runInNewContext("Math.random = () => { throw Error('rules must not use Math.random'); };" + src + ';({newGame,launch,step,hash,setPrices,TWISTS,HP,fits})');
const play = (S, balls = 4) => {
  let still = 0, n = 0;
  while (S.phase === 'build' && n++ < balls) {
    R.launch(S, (n % 5) / 5);
    const at = {};
    while (S.phase === 'play') {
      R.step(S, []);
      for (const b of S.balls) {
        assert.ok(Number.isFinite(b.x + b.y), 'ball position is a number');
        const a = at[b.id] ??= { x: b.x, y: b.y, t: S.t };
        if (Math.hypot(b.x - a.x, b.y - a.y) > 42 || b.hold) Object.assign(a, { x: b.x, y: b.y, t: S.t });
        still = Math.max(still, S.t - a.t);
      }
      assert.ok(S.t < 80, 'a ball always ends');
    }
  }
  return still;
};
test('the same seed and pulls replay the same game', () => {
  const run = () => { const S = R.newGame(42); play(S); return JSON.stringify([S.score, S.round, S.huts.map(h => h.hp)]); };
  assert.equal(run(), run());
});
test('a daily table is the same for everyone, and differs by day', () => {
  const key = d => { const S = R.newGame(R.hash(d), d, 'moon'); return S.seed; };
  assert.equal(key('2026-12-24'), key('2026-12-24'));
  assert.notEqual(key('2026-12-24'), key('2026-12-25'));
});
test('every twist plays through and never leaves a ball stuck', () => {
  for (const t of [{ k: '' }, ...R.TWISTS]) for (let s = 1; s <= 6; s++) {
    const S = R.newGame(s, t.k ? 'd' + s : '', t.k); R.setPrices(S);
    assert.ok(play(S) < 4, t.k + ' ball moved on');
  }
});
test('four pulling magnets cannot trap a ball', () => {
  for (let s = 1; s <= 20; s++) {
    const S = R.newGame(s);
    for (const [x, y] of [[70, 260], [370, 260], [140, 330], [300, 330]]) S.pieces.push({ id: S.nid++, k: 'magnet', pull: true, x, y, a: 0, hp: 3, br: -9, cd: -9, im: -9 });
    assert.ok(play(S, 1) < 4);
  }
});
test('a wall of boards or a shelf of magnets cannot keep the ball up until the timer', () => {
  for (const [k, ys, xs] of [['board', [362, 432, 330, 300], [74, 366, 168, 272, 220]], ['magnet', [330, 520, 300], [220, 120, 320, 60, 380, 170, 270]]]) {
    let timedOut = 0, balls = 0;
    for (let s = 1; s <= 6; s++) {
      const S = R.newGame(s);
      while (S.phase === 'build' && S.round < 8) {
        for (const y of ys) for (const x of xs) { const q = { id: S.nid, k, x, y, a: x < 220 ? 340 : 20, hp: R.HP[k], br: -9, cd: -9, im: -9 }; if (R.fits(S, q)) { S.nid++; S.pieces.push(q); } }
        R.launch(S, .5); balls++;
        while (S.phase === 'play') { const t = S.t; R.step(S, []); if (t > 74.9) timedOut++; }
      }
    }
    assert.ok(timedOut / balls < .1, `${k}: ${timedOut} of ${balls} timed out`);
  }
});
