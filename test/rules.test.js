// Run: node --test test/
const test = require('node:test');
const assert = require('node:assert');
const R = require('../src/rules.js');

const hash = (s) => JSON.stringify(s);

function checkInvariants(s) {
  const tiles = s.board.flat().flatMap((ch) => ch.tiles);
  const targets = s.board.flat().map((ch) => ch.pic);
  assert.strictEqual(new Set(targets).size, targets.length, 'targets unique');
  for (const ch of s.board.flat()) assert.strictEqual(ch.tiles.length, 4);
  const byPic = {};
  for (const t of tiles) (byPic[t.pic] = byPic[t.pic] || []).push(t.part);
  assert.deepStrictEqual(Object.keys(byPic).sort(), targets.slice().sort(), 'tile pics match targets');
  for (const parts of Object.values(byPic)) assert.deepStrictEqual(parts.sort(), [0, 1, 2, 3]);
  for (const col of s.board) assert.ok(col.length <= s.rows, 'column within board');
  assert.ok(!s.board.flat().some(R.isComplete), 'no finished picture left on the board');
}

function solveWithHints(s) {
  let guard = 0;
  while (s.status === 'play' && guard++ < 500) {
    const m = R.hint(s);
    assert.ok(m, 'hint exists while playing');
    const res = R.apply(s, m);
    assert.ok(res.ok, 'hint move is legal');
    s = res.state;
  }
  return s;
}

test('every level builds, is fair and is solvable in exactly par moves', () => {
  const rows = [];
  for (let n = 1; n <= R.levelCount; n++) {
    const s = R.newLevel(n);
    const [, , mix] = R.LEVELS[n - 1];
    checkInvariants(s);
    assert.ok(s.par >= mix, `level ${n} par ${s.par} >= scramble ${mix}`);
    assert.strictEqual(s.limit, s.par + s.slack);
    assert.strictEqual(hash(R.newLevel(n)), hash(s), 'levels are deterministic');
    const end = solveWithHints(s);
    assert.strictEqual(end.status, 'won', `level ${n} solved`);
    assert.strictEqual(end.moves, s.par, `level ${n} solved in par`);
    assert.strictEqual(end.stars, 3);
    rows.push(`L${n}:${s.par}`);
  }
  console.log('par per level:', rows.join(' '));
});

test('apply never changes its input (undo snapshots stay valid), 1000 random moves', () => {
  let s = R.newLevel(30);
  let rng = 12345;
  const rnd = (n) => { rng = (rng * 1103515245 + 12345) % 2147483648; return rng % n; };
  for (let i = 0; i < 1000; i++) {
    if (s.status !== 'play') s = R.newLevel(1 + rnd(R.levelCount));
    const addrs = [];
    s.board.forEach((col, c) => col.forEach((ch, r) => { for (let p = 0; p < 4; p++) addrs.push({ c, r, p }); }));
    const a = addrs[rnd(addrs.length)], b = addrs[rnd(addrs.length)];
    const move = rnd(4) === 0 ? { type: 'rotate', a } : { type: 'swap', a, b };
    const before = hash(s);
    const res = R.apply(s, move);
    assert.strictEqual(hash(s), before);
    if (res.ok) { checkInvariants(res.state); s = res.state; }
  }
});

test('ice blocks moves and melts after a pop', () => {
  const s = R.newLevel(18);
  const iced = [];
  s.board.forEach((col, c) => col.forEach((ch, r) => ch.tiles.forEach((t, p) => { if (t.ice) iced.push({ c, r, p }); })));
  assert.strictEqual(iced.length, 1);
  assert.strictEqual(R.apply(s, { type: 'rotate', a: iced[0] }).ok, false);
  const end = solveWithHints(s);
  assert.strictEqual(end.status, 'won');
});

test('invalid moves are rejected', () => {
  const s = R.newLevel(3);
  assert.strictEqual(R.apply(s, { type: 'swap', a: { c: 0, r: 0, p: 0 }, b: { c: 0, r: 0, p: 0 } }).ok, false);
  assert.strictEqual(R.apply(s, { type: 'swap', a: { c: 0, r: 0, p: 0 }, b: { c: 9, r: 0, p: 0 } }).ok, false);
  assert.strictEqual(R.apply(s, { type: 'rotate', a: { c: 0, r: 5, p: 0 } }).ok, false);
  assert.strictEqual(R.apply(s, null).ok, false);
});

test('endless: invariants hold and difficulty ends runs', () => {
  const results = [];
  for (let seed = 1; seed <= 20; seed++) {
    let s = R.newEndless(seed);
    checkInvariants(s);
    let moves = 0;
    while (s.status === 'play' && moves < 3000) {
      const res = R.apply(s, R.hint(s));
      assert.ok(res.ok);
      s = res.state;
      checkInvariants(s);
      moves++;
    }
    assert.strictEqual(s.status, 'lost', 'perfect play still ends eventually');
    results.push(s.popped);
  }
  results.sort((a, b) => a - b);
  console.log('endless pops with perfect play (min/median/max):', results[0], results[10], results[19]);
});

test('endless: a sloppy player (1 in 4 moves wasted) still gets a real run', () => {
  const results = [];
  let rng = 99;
  const rnd = (n) => { rng = (rng * 1103515245 + 12345) % 2147483648; return rng % n; };
  for (let seed = 1; seed <= 20; seed++) {
    let s = R.newEndless(seed);
    let moves = 0;
    while (s.status === 'play' && moves < 3000) {
      let move = R.hint(s);
      if (rnd(4) === 0) {
        const addrs = [];
        s.board.forEach((col, c) => col.forEach((ch, r) => { for (let p = 0; p < 4; p++) addrs.push({ c, r, p }); }));
        const a = addrs[rnd(addrs.length)], b = addrs[rnd(addrs.length)];
        if (a.c !== b.c || a.r !== b.r || a.p !== b.p) move = { type: 'swap', a, b };
      }
      s = R.apply(s, move).state;
      moves++;
    }
    results.push(s.popped);
  }
  results.sort((a, b) => a - b);
  console.log('endless pops, sloppy play (min/median/max):', results[0], results[10], results[19]);
  assert.ok(results[10] >= 6, 'median sloppy run pops at least 6 pictures');
});

test('every picture id has a drawing', () => {
  const Pics = require('../src/pictures.js');
  assert.deepStrictEqual(R.PICS.slice().sort(), Pics.ids.slice().sort());
  for (const [a, b] of R.TWINS) assert.ok(R.PICS.includes(a) && R.PICS.includes(b));
});
