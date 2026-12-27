// node --test 'tests/*.test.cjs'
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '../js/rules.js'), 'utf8');
const R = vm.runInNewContext("Math.random = () => { throw Error('rules must not use Math.random'); };" + src + ';({newGame,launch,step,hash,setPrices,TWISTS,HP,fits,ball,step,shootDart,TUR,FUSE,FORTS,THEMES,COST,OWN,HOLE,PORTY,mark,undo,boost,boostable,bprice,offered,packUp,moveIn,fair,worth,full,lv,aimAt,brace,braceFor,DT,zip,unzip,copy})');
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
test('every themed table plays through and never leaves a ball stuck', () => {
  for (const t of [{ k: '' }, ...R.TWISTS]) for (let s = 1; s <= 6; s++) {
    const S = R.newGame(s, t.k ? 'd' + s : '', t.k); R.setPrices(S);
    assert.ok(play(S) < 4, t.k + ' ball moved on');
  }
});
test('four pulling magnets cannot trap a ball', () => {
  for (let s = 1; s <= 20; s++) {
    const S = R.newGame(s);
    for (const [x, y] of [[84, 260], [446, 260], [169, 330], [361, 330]]) S.pieces.push({ id: S.nid++, k: 'magnet', pull: true, x, y, a: 0, hp: 3, br: -9, cd: -9, im: -9 });
    assert.ok(play(S, 1) < 4);
  }
});
test('a wall of boards or a shelf of magnets cannot keep the ball up until the timer', () => {
  for (const [k, ys, xs] of [['board', [362, 432, 330, 300], [89, 441, 202, 328, 265]], ['magnet', [330, 520, 300], [265, 145, 385, 72, 458, 205, 325]]]) {
    let timedOut = 0, balls = 0;
    for (let s = 1; s <= 6; s++) {
      const S = R.newGame(s);
      while (S.phase === 'build' && S.round < 8) {
        for (const y of ys) for (const x of xs) { const q = { id: S.nid, k, x, y, a: x < 265 ? 340 : 20, hp: R.HP[k], br: -9, cd: -9, im: -9 }; if (R.fits(S, q)) { S.nid++; S.pieces.push(q); } }
        R.launch(S, .5); balls++;
        while (S.phase === 'play') { const t = S.t; R.step(S, []); if (t > 74.9) timedOut++; }
      }
    }
    assert.ok(timedOut / balls < .1, `${k}: ${timedOut} of ${balls} timed out`);
  }
});
const put = (S, k, x, y, o) => { const p = { id: S.nid++, k, x, y, a: 20, hp: R.HP[k], br: -9, cd: -9, im: -9, ...o }; S.pieces.push(p); return p; };
test('a trapdoor swallows most balls that cross it, lasts several, and only two fit', () => {
  let ate = 0, tries = 0;
  for (const dx of [-24, -12, 0, 12, 24]) for (const vy of [60, 160, 260]) {
    const S = R.newGame(4), t = put(S, 'trap', 265, 420); R.launch(S, .5); S.t = 2; tries++;
    S.balls = [R.ball(S, { x: 265 + dx, y: 350, vx: 0, vy, r: 14 })];
    const ev = []; for (let i = 0; i < 120 && S.phase === 'play'; i++) R.step(S, ev);
    if (ev.some(e => e.k === 'trapped')) { ate++; assert.equal(t.hp, R.HP.trap - 1); }
  }
  assert.ok(ate / tries > .75, `${ate} of ${tries}`);
  const S = R.newGame(4); put(S, 'trap', 265, 560); put(S, 'trap', 265, 330);
  assert.equal(R.fits(S, { id: 99, k: 'trap', x: 120, y: 300, a: 0 }), false);
  assert.equal(R.fits(S, { id: 99, k: 'mud', x: 120, y: 300, a: 0 }), true);
});
test('a fuse dart lights the ball: a fresh one breaks, a cracked one is destroyed, and near huts are hurt', () => {
  const blow = (crk, y) => {
    const S = R.newGame(4); R.launch(S, .5); S.t = 2; S.balls = [R.ball(S, { x: 265, y, vx: 0, vy: -120, r: 14 })]; S.balls[0].crk = crk;
    const ev = []; assert.ok(R.shootDart(S, 0, ev, 'fuse')); assert.equal(R.shootDart(S, 0, ev, 'fuse'), false);
    for (let i = 0; i < 100 && !S.balls[0].fz; i++) R.step(S, ev); assert.ok(S.balls[0].fz > S.t);
    S.balls[0].y = y; S.balls[0].x = 265; S.balls[0].fz = S.t; const hut = S.huts[1].hp; R.step(S, ev);
    return { n: S.balls.length, hurt: hut - S.huts[1].hp, ev };
  };
  const fresh = blow(0, 440), done = blow(2, 440), high = blow(2, 300);
  assert.equal(fresh.n, 2); assert.ok(fresh.hurt > 5); assert.ok(done.ev.some(e => e.k === 'kaboom' && e.dead)); assert.ok(high.hurt <= 0);
});
const each = f => { R.FORTS.forEach((o, i) => f(o.k, R.newGame(1, '', '', i))); for (const t of R.THEMES) for (const l of [0, 1]) f(t.k + l, R.newGame(1, 'd', t.k, l)); };
test('every fort and themed table starts legal', () => each((k, S) => {
  assert.ok(S.pieces.length >= 5, k);
  for (const p of S.pieces) assert.ok(R.fits(S, p), `${k}: ${p.k} at ${p.x},${p.y}`);
}));
test('one move a ball: boosting uses it up, undo gives it back, and launching clears it', () => {
  const S = R.newGame(3, '', '', 1); S.scrap = 40; const p = S.pieces[0], q = S.pieces[1];
  assert.ok(R.boost(S, p)); assert.equal(R.lv(p), 2); assert.equal(S.scrap, 40 - R.COST[p.k]);
  assert.equal(R.boostable(S, q), false); assert.equal(R.bprice(S, p), R.COST[p.k] * 2);
  assert.ok(R.undo(S)); assert.equal(S.scrap, 40); assert.equal(R.lv(S.pieces[0]), 1); assert.equal(R.undo(S), false);
  R.mark(S, 'move', 1); R.launch(S, .5); assert.equal(S.mv, null);
});
test('a fort you build is packed up and moved in unchanged, and bad pieces are left out', () => {
  const A = R.newGame(1, '', '', 4), kit = JSON.parse(JSON.stringify(R.packUp(A))), B = R.moveIn(R.newGame(2), kit);
  assert.equal(JSON.stringify(R.packUp(B).map(p => [p.k, p.x, p.y, p.a])), JSON.stringify(kit.map(p => [p.k, p.x, p.y, p.a])));
  assert.ok(R.worth(B) <= R.OWN); const twins = B.pieces.filter(p => p.pair); assert.equal(twins.length, 2); assert.equal(twins[0].pair, twins[1].pair);
  assert.equal(R.moveIn(R.newGame(2), [{ k: 'crate', x: 265, y: 330, a: 0 }, { k: 'mud', x: 265, y: 330, a: 0 }]).pieces.length, 1);
});
test('the top hole takes turns, and spare ammo stays for the next ball', () => {
  const S = R.newGame(5), got = [];
  R.launch(S, .5);
  for (let n = 0; n < 4; n++) {
    S.t = 3; S.balls = [R.ball(S, { x: R.HOLE.x, y: R.HOLE.y, vx: 0, vy: 0, r: 12 })]; const ev = []; R.step(S, ev);
    got.push(ev.map(e => e.k).find(k => ['ammo', 'limpet', 'boost'].includes(k)));
  }
  assert.deepEqual(got, ['ammo', 'limpet', 'boost', 'ammo']); assert.equal(S.harps, 4); assert.equal(S.fuses, 3);
  S.balls = [R.ball(S, { x: 265, y: 720, vx: 0, vy: 300, r: 12 })]; for (let i = 0; i < 400 && S.phase === 'play'; i++) R.step(S, []);
  assert.equal(S.phase, 'build'); assert.equal(S.harps, 4); assert.equal(S.fuses, 3);
});
test('a shot that aims itself meets the ball, and says when a dart has no clear line', () => {
  const kinds = { dart: 'thunk', harp: 'spear', fuse: 'lit' }, n = { dart: [0, 0], harp: [0, 0], fuse: [0, 0] }; let blocked = 0, stopped = 0;
  for (let s = 1; s <= 25; s++) {
    const S = R.newGame(s, '', '', s % 5); R.launch(S, .6);
    for (let i = 1; S.phase === 'play' && i < 2400; i++) {
      R.step(S, []); if (i % 190 || S.t < 1.5) continue;
      for (const k in kinds) {
        const before = JSON.stringify(S), z = R.aimAt(S, k); assert.equal(JSON.stringify(S), before, 'aiming changes nothing');
        if (z.a === undefined) continue;
        const T = R.copy(S), ev = []; T.darts = T.harps = T.fuses = 1; R.shootDart(T, z.a, ev, k);
        for (let j = 0; j < 130 && T.shots.length && T.phase === 'play'; j++) R.step(T, ev);
        const hit = ev.some(e => e.k === kinds[k]);
        if (z.shut) { blocked++; stopped += hit ? 0 : 1; } else { n[k][0]++; n[k][1] += hit ? 1 : 0; }
      }
    }
  }
  for (const k in n) assert.ok(n[k][0] > 20 && n[k][1] / n[k][0] > .95, `${k}: ${n[k]}`);
  assert.ok(blocked > 20 && stopped / blocked > .8, `${stopped} of ${blocked} blocked`);
});
test('a board survives the trip through a link, and a doctored link is refused', () => {
  R.FORTS.forEach((f, i) => {
    const kit = R.packUp(R.newGame(1, '', '', i)), back = R.moveIn(R.newGame(2), R.unzip(R.zip(kit)));
    assert.equal(JSON.stringify(back.pieces.map(p => [p.k, p.x, p.y, p.a, !!p.pull, !!p.back])), JSON.stringify(kit.map(p => [p.k, p.x, p.y, p.a, !!p.pull, !!p.back])), f.t);
  });
  const trap = R.zip([{ k: 'trap', x: 265, y: 560, a: 0 }]);
  for (const bad of ['', null, 'zzz', '<script>', trap.slice(1), trap.repeat(9)]) assert.equal(R.unzip(bad).length, 0);
});
test('a game starts with one fuse, and later ones come only from the top hole', () => {
  const S = R.newGame(6); assert.equal(S.fuses, 1); S.fuses = 0; play(S, 1); assert.ok(S.fuses === Math.ceil(S.drops / 3));
});
test('a shield saves a hut tapped up to half a second early, holds against a second ball, and then runs out', () => {
  for (const [round, early] of [[0, .6], [14, .5]]) for (const again of [false, true]) {
    const S = R.newGame(8), h = S.huts[0]; S.round = round; S.t = 2; S.phase = 'play';
    const drop = () => { S.balls = [R.ball(S, { x: h.x, y: h.y - 100, vx: 0, vy: 190, r: 12 })]; };
    const run = t => { const ev = []; for (let i = 0; i < t / R.DT; i++) R.step(S, ev); return ev; };
    S.balls = [R.ball(S, { x: 440, y: 200, vx: 0, vy: 0, r: 12 })]; assert.ok(R.brace(S, h)); assert.equal(R.brace(S, h), false);
    run(early - .3); drop(); assert.ok(run(.3).some(e => e.k === 'heave' && e.p === h.id), `round ${round}`);
    if (again) { h.im = -9; S.balls = [R.ball(S, { x: h.x, y: h.y - 45, vx: 0, vy: 190, r: 12 })]; if (S.t < h.br) assert.ok(run(.03).some(e => e.k === 'heave')); }
    else { run(1); assert.ok(S.t > h.br); }
  }
});
test('shots spread across several balls: a clear line first, then the fewest darts, then the lowest', () => {
  const table = (...at) => { const S = R.newGame(4); S.phase = 'play'; S.t = 2; S.darts = S.harps = 9; S.balls = at.map(([x, y]) => R.ball(S, { x, y, vx: 0, vy: 0, r: 12 })); return S; };
  const hit = (b, n) => { for (let i = 0; i < n; i++) b.darts.push({ a: 0, hp: 9, t: 2 }); };
  let S = table([240, 330], [290, 400]); const [hi, lo] = S.balls;
  for (const k of ['dart', 'harp', 'fuse']) assert.equal(R.aimAt(S, k).id, lo.id, k + ': the lowest when they are even');
  hit(lo, 1); for (const k of ['dart', 'harp', 'fuse']) assert.equal(R.aimAt(S, k).id, hi.id, k + ': the one with fewer');
  hit(hi, 1); assert.equal(R.aimAt(S).id, lo.id, 'even again');
  S = table([240, 330], [290, 400]); R.shootDart(S, R.aimAt(S).a, []); for (let i = 0; i < 6; i++) R.step(S, []);
  assert.equal(S.shots.length, 1); assert.equal(R.aimAt(S).id, S.balls[0].id, 'a dart in the air counts');
  S = table([265, 330], [202, 440]); hit(S.balls[0], 2); assert.equal(R.aimAt(S).id, S.balls[0].id, 'a clear line beats fewer darts');
  assert.equal(R.aimAt(S, 'harp').id, S.balls[1].id, 'nothing blocks a harpoon');
});
test('when a springboard breaks, its two rabbits run to the worst hut, patch it and move in', () => {
  const S = R.newGame(3, '', '', 0); S.phase = 'play'; S.t = 2; const [a, , , d] = S.huts; d.hp = 40; a.hp = 70; d.n = 2; for (const h of S.huts) if (h !== d) h.n = 0;
  S.balls = [R.ball(S, { x: 265, y: 144, vx: 0, vy: 0, r: 12, hold: { k: 'hole', t: 99, a: 0 } })];
  S.pieces.find(p => p.k === 'board').hp = 0; const ev = []; for (let i = 0; i < 9 / R.DT; i++) R.step(S, ev);
  assert.equal(ev.filter(e => e.k === 'freed').length, 1); const got = ev.filter(e => e.k === 'helped'); assert.equal(got.length, 2);
  assert.deepEqual(got.map(e => e.stay).sort(), [false, true]); assert.equal(d.n, 3); assert.ok(d.hp > 60); assert.equal(a.n, 0); assert.equal(S.folk.length, 0);
});
test('doing nothing loses: huts fall by the fourth ball and nobody idles past the tenth', () => {
  for (const f of [0, 1, 2, 3, 4]) { let four = 0, last = 0; for (let s = 1; s <= 20; s++) { const S = R.newGame(s * 31, '', '', f); let n = 0; while (S.phase !== 'lost' && n < 25) { play(S, 1); n++; if (n === 4) four += S.huts.filter(h => h.hp > 0).length; } last = Math.max(last, n); }
    assert.ok(four / 20 < 3.2, `${R.FORTS[f].k}: ${four / 20} huts after four balls`); assert.ok(last <= 12, `${R.FORTS[f].k} idled to ball ${last}`); }
});
test('a board built when springboards cost less still opens from its link, and a richer one does not', () => {
  const bar = (x, y, a) => ({ k: 'board', x, y, a }), old = [bar(89, 360, 340), bar(441, 360, 20), bar(202, 430, 340), bar(328, 430, 20), bar(150, 290, 20), bar(380, 290, 340), bar(265, 345, 0), bar(265, 440, 0), { k: 'trap', x: 265, y: 560, a: 0 }, { k: 'mud', x: 60, y: 300, a: 0 }];
  assert.ok(R.worth({ pieces: old }) > R.OWN); assert.equal(R.unzip(R.zip(old)).length, old.length);
  assert.equal(R.unzip(R.zip([...old, { k: 'whirl', x: 75, y: 520, a: 0 }])).length, 0);
});
