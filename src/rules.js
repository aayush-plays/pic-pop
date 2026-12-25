// Pic Pop rules engine. Pure data in, pure data out: the view only animates what this returns.
// Works as a classic browser script (window.PicRules) and as a Node module for tests.
(function (root) {
  'use strict';

  // Picture ids the board can use. pictures.js draws one picture per id.
  const PICS = [
    'strawberry', 'cat_o', 'cat_g', 'rocket', 'sun', 'fish_o', 'fish_b', 'mushroom', 'cupcake',
    'house', 'tree', 'icecream', 'watermelon', 'octopus', 'flower_p', 'flower_y', 'planet',
    'ghost', 'frog', 'apple_r', 'apple_g', 'cherry', 'whale', 'rainbow', 'donut_p', 'donut_c', 'bee',
  ];
  // Look-alike pairs: same picture, different colours. Used to make later levels harder.
  const TWINS = [['cat_o', 'cat_g'], ['fish_o', 'fish_b'], ['flower_p', 'flower_y'], ['apple_r', 'apple_g'], ['donut_p', 'donut_c']];
  const TWIN_OF = {};
  TWINS.forEach(([a, b]) => { TWIN_OF[a] = b; TWIN_OF[b] = a; });

  // [pictures, columns, scramble swaps, rotated tiles, iced tiles, look-alikes, spare moves, ice thickness]
  // Spare moves hit 0 from level 21: every move must count.
  const LEVELS = [
    [1, 1, 2, 0, 0, 0, 1], [1, 1, 3, 0, 0, 0, 1], [2, 2, 4, 0, 0, 0, 1], [2, 2, 5, 0, 0, 0, 1],
    [3, 1, 6, 0, 0, 0, 1], [3, 3, 7, 0, 0, 0, 1], [4, 2, 8, 0, 0, 0, 1], [5, 3, 10, 0, 0, 0, 1],
    [2, 2, 2, 2, 0, 0, 1], [3, 3, 5, 3, 0, 0, 1], [4, 2, 8, 3, 0, 0, 1], [5, 3, 10, 4, 0, 0, 1],
    [4, 2, 6, 1, 0, 1, 1], [5, 3, 9, 2, 0, 1, 1], [6, 3, 11, 3, 0, 1, 1], [6, 2, 12, 3, 0, 1, 1],
    [7, 3, 13, 4, 0, 1, 1], [3, 3, 6, 1, 1, 0, 1], [4, 2, 8, 2, 2, 0, 1], [6, 3, 11, 3, 3, 1, 1],
    [6, 3, 12, 3, 3, 1, 0], [7, 3, 13, 4, 3, 1, 1], [7, 3, 14, 4, 4, 1, 0], [8, 3, 15, 4, 4, 1, 1],
    [8, 3, 16, 5, 4, 1, 0], [8, 3, 16, 4, 3, 1, 0, 2], [9, 3, 17, 5, 4, 1, 0], [9, 3, 18, 5, 4, 1, 0, 2],
    [10, 3, 19, 5, 5, 1, 0], [10, 3, 20, 6, 4, 1, 0, 2], [10, 3, 21, 6, 5, 1, 0, 2], [11, 3, 22, 6, 5, 1, 0],
    [11, 3, 23, 6, 5, 1, 0, 2], [11, 3, 24, 7, 6, 1, 0, 2], [12, 3, 24, 7, 6, 1, 0], [12, 3, 25, 7, 6, 1, 0, 2],
    [12, 3, 26, 8, 6, 1, 0, 2], [12, 3, 27, 8, 7, 1, 0, 2], [12, 3, 28, 8, 7, 1, 0, 2], [12, 3, 30, 9, 8, 1, 0, 2],
  ];
  const TIPS = {
    1: 'Drag one tile onto another to swap them. Rebuild the picture to pop it!',
    3: 'Tiles can swap between pictures too. The white frame corners show where each tile goes.',
    5: 'When a picture pops, everything above it falls down.',
    9: 'Tap a tile to pick it, tap it again to spin it. Each spin costs a move.',
    13: 'Twins! Some pictures look alike. Check the colours closely.',
    18: 'Frozen tiles can\'t move. Pop any picture to melt the ice.',
    21: 'No spare moves from here on. Every move must put a tile in its place!',
    26: 'Thick ice! It takes two pops to melt.',
  };

  const ENDLESS_COLS = 3;
  const ENDLESS_ROWS = 5;

  // ---------- seeded RNG (mulberry32); state is a plain object so it snapshots with the board
  function rand(r) {
    r.s = (r.s + 0x6D2B79F5) >>> 0;
    let t = r.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const randInt = (r, n) => Math.floor(rand(r) * n);
  const pick = (r, a) => a[randInt(r, a.length)];
  function shuffle(r, a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = randInt(r, i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const clone = (o) => JSON.parse(JSON.stringify(o));

  // ---------- board access. Address = { c: column, r: row from bottom, p: 0 TL, 1 TR, 2 BL, 3 BR }
  const chunkAt = (s, c, r) => (s.board[c] ? s.board[c][r] : undefined);
  function tileAt(s, a) {
    const ch = a && chunkAt(s, a.c, a.r);
    return ch ? ch.tiles[a.p] : undefined;
  }
  function allAddrs(s) {
    const out = [];
    s.board.forEach((col, c) => col.forEach((ch, r) => { for (let p = 0; p < 4; p++) out.push({ c, r, p }); }));
    return out;
  }
  const allTiles = (s) => s.board.flat().flatMap((ch) => ch.tiles);
  function isComplete(ch) {
    const pic = ch.tiles[0].pic;
    return ch.tiles.every((t, p) => t.pic === pic && t.part === p && t.rot === 0);
  }
  const anyComplete = (s) => s.board.some((col) => col.some(isComplete));

  // Each chunk has a target picture; targets are unique on the board, so a tile has exactly one home.
  function homeMap(s) {
    const m = {};
    s.board.forEach((col, c) => col.forEach((ch, r) => { m[ch.pic] = { c, r }; }));
    return m;
  }
  function isHome(a, t, hm) {
    const h = hm[t.pic];
    return !!h && h.c === a.c && h.r === a.r && t.part === a.p;
  }
  function swapTiles(s, a, b) {
    const ca = chunkAt(s, a.c, a.r), cb = chunkAt(s, b.c, b.r);
    const t = ca.tiles[a.p];
    ca.tiles[a.p] = cb.tiles[b.p];
    cb.tiles[b.p] = t;
  }

  // Fewest moves to finish: swaps = misplaced tiles minus cycles, plus one tap per quarter turn left.
  function parOf(s) {
    const hm = homeMap(s);
    const key = (a) => a.c + ',' + a.r + ',' + a.p;
    const seen = new Set();
    let misplaced = 0, cycles = 0, taps = 0;
    for (const a of allAddrs(s)) {
      const t = tileAt(s, a);
      taps += (4 - t.rot) % 4;
      if (isHome(a, t, hm) || seen.has(key(a))) continue;
      cycles++;
      let cur = a;
      while (!seen.has(key(cur))) {
        seen.add(key(cur));
        misplaced++;
        const tt = tileAt(s, cur);
        const h = hm[tt.pic];
        cur = { c: h.c, r: h.r, p: tt.part };
      }
    }
    return misplaced - cycles + taps;
  }

  function baseState(mode, cols, rows, seed) {
    return {
      mode, level: null, cols, rows,
      board: Array.from({ length: cols }, () => []),
      nextId: 1, moves: 0, limit: null, par: 0, slack: 0,
      score: 0, streak: 0, popped: 0, status: 'play', stars: 0,
      rng: { s: seed >>> 0 }, untilDrop: 0, nextPic: null, tip: null,
    };
  }
  function makeChunk(s, pic) {
    return { id: s.nextId++, pic, tiles: [0, 1, 2, 3].map((p) => ({ id: s.nextId++, pic, part: p, rot: 0, ice: 0 })) };
  }

  // Every swap moves a tile that is home, which raises the swap count needed by exactly one.
  function scramble(s, mix) {
    const addrs = allAddrs(s);
    const hm = homeMap(s);
    for (let k = 0; k < mix; k++) {
      const homes = addrs.filter((a) => isHome(a, tileAt(s, a), hm));
      if (!homes.length) break;
      const a = pick(s.rng, homes);
      let b;
      do { b = pick(s.rng, addrs); } while (b === a);
      swapTiles(s, a, b);
    }
  }
  function rotateSome(s, n) {
    const tiles = shuffle(s.rng, allTiles(s)).slice(0, n);
    // rot 3 needs 1 tap, rot 2 needs 2; rot 1 (3 taps) would feel like a chore
    tiles.forEach((t) => { t.rot = pick(s.rng, [3, 3, 2]); });
  }
  function hasFreeChunk(s) {
    const tiles = allTiles(s);
    return s.board.some((col) => col.some((ch) =>
      ch.tiles.every((t) => !t.ice) && !tiles.some((t) => t.ice && t.pic === ch.pic)));
  }
  // Ice only lands on misplaced tiles, and some picture must be finishable without touching ice,
  // so the first pop always melts the way forward.
  function freezeSome(s, n, layers = 1) {
    const hm = homeMap(s);
    const cands = allAddrs(s).filter((a) => { const t = tileAt(s, a); return !isHome(a, t, hm) && t.rot === 0; });
    if (cands.length < n) return false;
    for (let tries = 0; tries < 60; tries++) {
      const chosen = shuffle(s.rng, cands.slice()).slice(0, n);
      chosen.forEach((a) => { tileAt(s, a).ice = layers; });
      if (hasFreeChunk(s)) return true;
      chosen.forEach((a) => { tileAt(s, a).ice = 0; });
    }
    return false;
  }
  function choosePics(r, count, look) {
    const out = [];
    if (look) {
      const pairs = shuffle(r, TWINS.slice());
      const nPairs = Math.max(1, Math.round(count / 2.5));
      for (let i = 0; i < nPairs && i < pairs.length && out.length + 2 <= count; i++) out.push(...pairs[i]);
    }
    for (const p of shuffle(r, PICS.slice())) {
      if (out.length >= count) break;
      if (out.includes(p) || out.includes(TWIN_OF[p])) continue;
      out.push(p);
    }
    return shuffle(r, out);
  }

  function newLevel(n) {
    const row = LEVELS[n - 1];
    if (!row) throw new Error('No level ' + n);
    const [count, cols, mix, rots, ice, look, slack, thick = 1] = row;
    const heights = Array(cols).fill(0);
    for (let i = 0; i < count; i++) heights[i % cols]++;
    const rows = Math.max(...heights);
    for (let attempt = 0; attempt < 400; attempt++) {
      const s = baseState('level', cols, rows, n * 7919 + attempt * 104729);
      s.level = n;
      s.tip = TIPS[n] || null;
      const pics = choosePics(s.rng, count, look);
      let i = 0;
      for (let c = 0; c < cols; c++) for (let h = 0; h < heights[c]; h++) s.board[c].push(makeChunk(s, pics[i++]));
      scramble(s, mix);
      rotateSome(s, rots);
      if (ice && !freezeSome(s, ice, thick)) continue;
      if (anyComplete(s)) continue;
      s.par = parOf(s);
      s.slack = slack;
      s.limit = s.par + slack;
      if (solve(s) !== s.par) continue; // thick ice can block the shortest route: only ship boards that allow it
      return s;
    }
    throw new Error('Could not build level ' + n);
  }

  // ---------- endless
  const dropEvery = (popped) => Math.max(2, 5 - Math.floor(popped / 10));
  function choosePic(s) {
    const used = new Set(s.board.flat().map((ch) => ch.pic));
    if (s.nextPic) used.add(s.nextPic);
    // twins only show up once the player has warmed up
    const pool = PICS.filter((p) => !used.has(p) && (s.popped >= 6 || !used.has(TWIN_OF[p])));
    return pick(s.rng, pool.length ? pool : PICS.filter((p) => !used.has(p)));
  }
  // Shortest column, ties broken toward the middle, so the player can see where the next one lands.
  function nextDropColumn(s) {
    const heights = s.board.map((col) => col.length);
    const min = Math.min(...heights);
    if (min >= s.rows) return -1;
    const mid = (s.cols - 1) / 2;
    let best = -1;
    heights.forEach((h, c) => {
      if (h === min && (best < 0 || Math.abs(c - mid) < Math.abs(best - mid))) best = c;
    });
    return best;
  }
  function spawn(s) {
    const c = nextDropColumn(s);
    if (c < 0) return null;
    const pic = s.nextPic;
    const ch = makeChunk(s, pic);
    const exch = s.popped < 5 ? 1 : s.popped < 15 ? 2 : 3;
    const rots = s.popped < 8 ? 0 : s.popped < 20 ? 1 : 2;
    do { shuffle(s.rng, ch.tiles); } while (ch.tiles.every((t, p) => t.part === p));
    shuffle(s.rng, ch.tiles.slice()).slice(0, rots).forEach((t) => { t.rot = pick(s.rng, [3, 3, 2]); });
    // mix a few new tiles into pictures already on the board
    const others = shuffle(s.rng, allAddrs(s).filter((a) => !tileAt(s, a).ice));
    const exchanged = [];
    for (let k = 0; k < Math.min(exch, others.length); k++) {
      const a = others[k];
      const t = ch.tiles[k];
      ch.tiles[k] = tileAt(s, a);
      chunkAt(s, a.c, a.r).tiles[a.p] = t;
      exchanged.push(t.id);
    }
    s.board[c].push(ch);
    s.nextPic = null;
    s.nextPic = choosePic(s);
    return { c, r: s.board[c].length - 1, chunkId: ch.id, pic, exchanged };
  }
  function newEndless(seed) {
    const s = baseState('endless', ENDLESS_COLS, ENDLESS_ROWS, seed);
    const pics = shuffle(s.rng, PICS.filter((p) => !TWIN_OF[p])).slice(0, 6);
    [0, 0, 1, 1, 2, 2].forEach((c, i) => s.board[c].push(makeChunk(s, pics[i])));
    scramble(s, 10);
    const addrs = allAddrs(s);
    while (anyComplete(s)) {
      s.board.forEach((col, c) => col.forEach((ch, r) => {
        if (isComplete(ch)) swapTiles(s, { c, r, p: randInt(s.rng, 4) }, pick(s.rng, addrs.filter((a) => a.c !== c || a.r !== r)));
      }));
    }
    s.nextPic = choosePic(s);
    s.untilDrop = dropEvery(0);
    return s;
  }

  // ---------- moves
  function canSwap(s, a, b) {
    if (s.status !== 'play') return false;
    const ta = tileAt(s, a), tb = tileAt(s, b);
    return !!ta && !!tb && ta !== tb && !ta.ice && !tb.ice;
  }
  function canRotate(s, a) {
    const t = tileAt(s, a);
    return s.status === 'play' && !!t && !t.ice;
  }
  function starsFor(s) {
    if (s.moves <= s.par) return 3;
    if (s.moves <= s.par + Math.ceil(s.slack / 2)) return 2;
    return 1;
  }

  // Returns { ok, state, steps }. state is a new object; the input is never changed.
  // steps are the in-between boards the view plays in order: move, then pops, then a drop.
  function apply(state, move) {
    const valid = move && (move.type === 'swap' ? canSwap(state, move.a, move.b)
      : move.type === 'rotate' ? canRotate(state, move.a) : false);
    if (!valid) return { ok: false, state, steps: [] };
    const s = clone(state);
    const steps = [];
    s.moves++;
    if (move.type === 'swap') {
      swapTiles(s, move.a, move.b);
      steps.push({ state: clone(s), events: [{ type: 'swap', a: move.a, b: move.b }] });
    } else {
      const t = tileAt(s, move.a);
      t.rot = (t.rot + 1) % 4;
      steps.push({ state: clone(s), events: [{ type: 'rotate', a: move.a }] });
    }

    const pops = [];
    s.board.forEach((col, c) => col.forEach((ch, r) => {
      if (isComplete(ch)) pops.push({ c, r, pic: ch.tiles[0].pic, chunkId: ch.id, tiles: ch.tiles.map((t) => t.id) });
    }));
    if (pops.length) {
      // A picture finished in another picture's spot: hand the targets over so every tile keeps one home.
      for (const p of pops) {
        const ch = chunkAt(s, p.c, p.r);
        if (ch.pic !== p.pic) {
          const owner = s.board.flat().find((o) => o.pic === p.pic);
          owner.pic = ch.pic;
          ch.pic = p.pic;
        }
      }
      const ids = new Set(pops.map((p) => p.chunkId));
      s.board = s.board.map((col) => col.filter((ch) => !ids.has(ch.id)));
      s.streak++;
      const n = pops.length;
      const points = 100 * n * n + 25 * (s.streak - 1);
      s.score += points;
      s.popped += n;
      const thawed = [];
      allTiles(s).forEach((t) => { if (t.ice) { t.ice--; thawed.push(t.id); } });
      steps.push({ state: clone(s), events: [{ type: 'pop', pops, points, combo: n, streak: s.streak, thawed }] });
    } else {
      s.streak = 0;
    }

    const empty = s.board.every((col) => !col.length);
    if (s.mode === 'level') {
      if (empty) { s.status = 'won'; s.stars = starsFor(s); }
      else if (s.moves >= s.limit) s.status = 'lost';
    } else {
      if (empty) s.score += 500;
      s.untilDrop--;
      if (empty || s.untilDrop <= 0) {
        const sp = spawn(s);
        s.untilDrop = dropEvery(s.popped);
        if (sp) steps.push({ state: clone(s), events: [{ type: 'spawn', ...sp, clear: empty }] });
        else s.status = 'lost';
      }
      // Keep at least one picture per column so there is always something to mix and sort.
      while (s.status === 'play' && s.board.flat().length < s.cols) {
        const sp = spawn(s);
        if (!sp) break;
        steps.push({ state: clone(s), events: [{ type: 'spawn', ...sp, clear: false }] });
      }
    }
    const last = steps[steps.length - 1];
    last.state = clone(s);
    if (s.status !== 'play') last.events.push({ type: s.status });
    return { ok: true, state: s, steps };
  }

  // Best next move for the hint button and the test bot. Every move that sends a tile home is on
  // an optimal path, so following hints always finishes in exactly par moves.
  function hint(s) {
    if (s.status !== 'play') return null;
    const hm = homeMap(s);
    let best = null, bestScore = -Infinity;
    for (const a of allAddrs(s)) {
      const t = tileAt(s, a);
      if (t.ice) continue;
      let move, score;
      if (isHome(a, t, hm)) {
        if (!t.rot) continue;
        move = { type: 'rotate', a };
        score = t.rot === 3 ? 1 : 0.5;
      } else {
        const h = hm[t.pic];
        const b = { c: h.c, r: h.r, p: t.part };
        const tb = tileAt(s, b);
        if (tb.ice) continue;
        move = { type: 'swap', a, b };
        score = isHome(a, tb, hm) ? 2 : 1;
      }
      const res = apply(s, move);
      for (const st of res.steps) for (const e of st.events) if (e.type === 'pop') score += 3 * e.pops.length;
      if (score > bestScore) { bestScore = score; best = move; }
    }
    return best;
  }

  // Moves the hint player needs to clear a level board, or -1 if it gets stuck behind ice.
  function solve(state) {
    let s = state;
    for (let guard = 0; s.status === 'play' && guard < 400; guard++) {
      const m = hint(s);
      if (!m) return -1;
      s = apply(s, m).state;
    }
    return s.status === 'won' ? s.moves : -1;
  }

  const api = {
    PICS, TWINS, LEVELS, ENDLESS_COLS, ENDLESS_ROWS,
    newLevel, newEndless, apply, hint, solve, tileAt, chunkAt, canSwap, canRotate,
    parOf, isComplete, nextDropColumn, dropEvery, levelCount: LEVELS.length,
  };
  root.PicRules = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
