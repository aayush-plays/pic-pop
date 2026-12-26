// Pic Pop view: screens, input, animation. The rules engine owns the board; this file only shows it.
(function () {
  'use strict';
  const R = window.PicRules, Pics = window.PicPictures, sfx = window.PicAudio;
  const $ = (id) => document.getElementById(id);
  const reduceMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const TAU = Math.PI * 2;

  // ---------- save
  const SAVE_KEY = 'picpop.v1';
  const DEFAULT_SAVE = { stars: {}, hints: 3, banked: 0, best: 0, muted: false, seenEndless: false };
  let save = loadSave();
  function loadSave() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
      return Object.assign({}, DEFAULT_SAVE, raw, { stars: Object.assign({}, raw.stars || {}) });
    } catch (e) {
      return Object.assign({}, DEFAULT_SAVE, { stars: {} });
    }
  }
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode: play on without saving */ } }
  sfx.setMuted(save.muted);

  // ---------- screens and overlay
  let screen = 'menu';
  const overlay = $('overlay'), card = $('overlay-card');
  function show(name) {
    screen = name;
    for (const n of ['menu', 'levels', 'game']) $('screen-' + n).classList.toggle('hidden', n !== name);
    if (name === 'menu') refreshMenu();
    if (name === 'levels') buildLevelGrid();
    if (name === 'game') requestAnimationFrame(resize);
  }
  function openOverlay(html, handlers) {
    card.innerHTML = html;
    overlay.classList.remove('hidden');
    for (const [id, fn] of Object.entries(handlers)) {
      const b = card.querySelector('#' + id);
      if (b) b.onclick = () => { sfx.click(); fn(); };
    }
    const first = card.querySelector('.btn.primary') || card.querySelector('.btn');
    if (first) first.focus();
  }
  function closeOverlay() { overlay.classList.add('hidden'); card.innerHTML = ''; }
  const overlayOpen = () => !overlay.classList.contains('hidden');

  let toastTimer = 0;
  function toast(msg, secs = 2.2) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), secs * 1000);
  }
  function showTip(text) { const el = $('tip'); el.textContent = text || ''; el.classList.toggle('hidden', !text); }

  // ---------- board canvas
  const canvas = $('board'), ctx = canvas.getContext('2d');
  let dpr = 1, cw = 0, ch = 0;
  let L = { T: 40, g: 5, ox: 0, oy: 0, bw: 0, bh: 0, cols: 1, rows: 1 };
  const picCache = new Map();

  const G = {
    state: null, shown: null, history: [], queue: [], wait: 0, pendingShown: null,
    disp: new Map(), hidden: new Set(), ghosts: [], parts: [], floats: [],
    sel: null, drag: null, cursor: null, kbd: false, hint: null, deny: null,
    shake: 0, time: 0, endShown: true, endDelay: 0, warned: false,
  };

  function resize() {
    const r = $('board-wrap').getBoundingClientRect();
    if (!r.width || !r.height) return;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    cw = r.width; ch = r.height;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    canvas.style.width = cw + 'px';
    canvas.style.height = ch + 'px';
    layout();
  }
  function layout() {
    const s = G.state;
    if (!s) return;
    const pad = 16, gapR = 0.14;
    const wu = s.cols * 2 + (s.cols - 1) * gapR;
    const hu = s.rows * 2 + (s.rows - 1) * gapR;
    const availH = ch - (G.tipH || 0);
    const T = Math.max(16, Math.min((cw - pad * 2) / wu, (availH - pad * 2) / hu, 112));
    const oldT = L.T;
    L = { T, g: T * gapR, bw: wu * T, bh: hu * T, ox: (cw - wu * T) / 2, oy: (availH - hu * T) / 2, cols: s.cols, rows: s.rows };
    if (Math.abs(oldT - T) > 0.01) picCache.clear();
  }
  function chunkXY(c, r) { return { x: L.ox + c * (2 * L.T + L.g), y: L.oy + (L.rows - 1 - r) * (2 * L.T + L.g) }; }
  function tileXY(c, r, p) {
    const o = chunkXY(c, r);
    return { x: o.x + (p % 2) * L.T + L.T / 2, y: o.y + (p >> 1) * L.T + L.T / 2 };
  }
  function hit(x, y) {
    const step = 2 * L.T + L.g;
    const c = Math.floor((x - L.ox) / step), sr = Math.floor((y - L.oy) / step);
    if (c < 0 || c >= L.cols || sr < 0 || sr >= L.rows) return null;
    const lx = x - L.ox - c * step, ly = y - L.oy - sr * step;
    if (lx >= 2 * L.T || ly >= 2 * L.T) return null;
    const r = L.rows - 1 - sr;
    if (!R.chunkAt(G.state, c, r)) return null;
    return { c, r, p: Math.floor(ly / L.T) * 2 + Math.floor(lx / L.T) };
  }
  const same = (a, b) => !!a && !!b && a.c === b.c && a.r === b.r && a.p === b.p;
  function picImage(pic) {
    const size = Math.max(8, Math.round(2 * L.T * dpr));
    const key = pic + '@' + size;
    let img = picCache.get(key);
    if (!img) {
      img = document.createElement('canvas');
      img.width = img.height = size;
      Pics.render(img.getContext('2d'), pic, size);
      picCache.set(key, img);
    }
    return img;
  }
  function rrPath(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }

  // ---------- starting a game
  function begin(state) {
    Object.assign(G, {
      state, shown: state, history: [], queue: [], wait: 0, pendingShown: null,
      ghosts: [], parts: [], floats: [], sel: null, drag: null, hint: null, deny: null,
      shake: 0, endShown: false, endDelay: 0.55, warned: false,
      // free undo would cancel the move limit, so each level gets only a few
      undos: state.mode === 'level' ? (state.level > 20 ? 1 : 3) : 0,
    });
    G.disp.clear();
    G.hidden.clear();
    G.cursor = { gx: 0, gy: state.rows * 2 - 1 };
    closeOverlay();
    show('game');
    $('toast').classList.add('hidden');
    if (state.mode === 'endless' && !save.seenEndless) {
      showTip('A new picture drops in when the counter hits 0. Pop pictures so the board never fills up!');
      save.seenEndless = true;
      persist();
    } else showTip(state.tip);
    // The tip gets its own strip under the board for the whole game, so the board never jumps.
    const tip = $('tip');
    G.tipH = tip.classList.contains('hidden') ? 0 : tip.offsetHeight + 12;
    resize();
    hud();
    window.countPlay();
  }
  const startLevel = (n) => begin(R.newLevel(n));
  const startEndless = () => begin(R.newEndless((Date.now() ^ (Math.random() * 1e9)) >>> 0));

  // ---------- moves and animation steps
  // Input waits for the board logic to finish, not for the last pixel of easing: tiles within a
  // fifth of a tile of home are already where a tap lands.
  const busy = () => G.queue.length > 0 || G.wait > 0 || !settled(L.T * 0.2);
  const canAct = () => screen === 'game' && !!G.state && G.state.status === 'play' && !overlayOpen() && !busy();

  function tryMove(move) {
    const res = R.apply(G.state, move);
    if (!res.ok) { deny(move.b || move.a); return false; }
    if (G.state.mode === 'level') {
      G.history.push(G.state);
      if (G.history.length > 300) G.history.shift();
    }
    G.state = res.state;
    G.queue.push(...res.steps);
    // Play the swap itself right away: a dropped tile flies from the finger to its new slot
    // instead of sliding home first. Pops and drops still wait for tiles to land.
    runStep(G.queue.shift());
    syncTiles(0); // refresh targets now so input sees the move as in progress
    G.hint = null;
    G.sel = null;
    showTip(null);
    return true;
  }
  function runStep(step) {
    let popped = false;
    for (const e of step.events) {
      if (e.type === 'swap') sfx.swap();
      else if (e.type === 'rotate') sfx.rotate();
      else if (e.type === 'pop') { popped = true; onPop(e); }
      else if (e.type === 'spawn') onSpawn(e, step.state);
    }
    if (popped) { G.pendingShown = step.state; G.wait = 0.2; }
    else { G.shown = step.state; hud(); }
  }
  function onPop(e) {
    let cx = 0, cy = 0;
    for (const p of e.pops) {
      const o = chunkXY(p.c, p.r);
      const x = o.x + L.T, y = o.y + L.T;
      cx += x / e.pops.length; cy += y / e.pops.length;
      G.ghosts.push({ pic: p.pic, x, y, t: 0 });
      p.tiles.forEach((id) => G.hidden.add(id));
      burst(x, y, Pics.accent(p.pic), Pics.bg(p.pic));
    }
    floatText('+' + e.points, cx, cy, L.T * 0.55, '#ff4fa3');
    sfx.pop(e.streak);
    if (e.combo > 1) {
      floatText('Combo x' + e.combo + '!', cw / 2, L.oy + L.bh * 0.35, Math.min(44, L.T * 0.8), '#5aa9ff', 1.4);
      sfx.combo(e.combo);
      G.shake = 10;
    } else {
      G.shake = Math.max(G.shake, 4);
      if (e.streak >= 3) floatText('Streak ' + e.streak + '!', cw / 2, L.oy + L.bh * 0.35, Math.min(36, L.T * 0.65), '#ff9a3d', 1.2);
    }
    if (e.thawed.length) {
      sfx.thaw();
      for (const id of e.thawed) {
        const d = G.disp.get(id);
        if (d) burst(d.x, d.y, '#bfeaff', '#ffffff', 10);
      }
    }
  }
  function onSpawn(e, st) {
    sfx.drop();
    if (e.clear) floatText('Board clear! +500', cw / 2, L.oy + L.bh * 0.4, Math.min(36, L.T * 0.7), '#4cc46a', 1.6);
    const free = st.cols * st.rows - st.board.flat().length;
    if (free <= st.cols && !G.warned) { G.warned = true; sfx.warn(); toast('Almost full! Pop some pictures!'); }
    if (free > st.cols) G.warned = false;
  }
  function deny(a, msg) {
    const t = a && R.tileAt(G.state, a);
    G.deny = t ? { id: t.id, t: 0.35 } : null;
    sfx.deny();
    if (msg) toast(msg);
  }

  // ---------- per-frame update
  const angDiff = (to, from) => ((((to - from) % 360) + 540) % 360) - 180;
  // tol in pixels: tight for starting the next animation step, looser for accepting input
  function settled(tol = 1.5) {
    for (const d of G.disp.values()) {
      if (G.drag && G.drag.active && G.drag.id === d.t.id) continue;
      if (Math.abs(d.tx - d.x) > tol || Math.abs(d.ty - d.y) > tol || Math.abs(angDiff(d.ta, d.a)) > Math.max(2, tol)) return false;
    }
    return true;
  }
  function syncTiles(dt) {
    const k = 1 - Math.exp(-dt * 18);
    const seen = new Set();
    G.shown.board.forEach((col, c) => col.forEach((chk, r) => chk.tiles.forEach((t, p) => {
      if (G.hidden.has(t.id)) return;
      seen.add(t.id);
      const xy = tileXY(c, r, p);
      const ta = t.rot * 90;
      let d = G.disp.get(t.id);
      if (!d) { d = { x: xy.x, y: xy.y - L.T * 2.5, a: ta, alpha: 0, vy: 0 }; G.disp.set(t.id, d); }
      Object.assign(d, { t, c, r, p, tx: xy.x, ty: xy.y, ta });
      if (G.drag && G.drag.active && G.drag.id === t.id) {
        const kd = Math.min(1, k * 2.5);
        d.x += (G.drag.x - d.x) * kd;
        d.y += (G.drag.y - d.y) * kd;
      } else if (xy.y - d.y > L.T * 0.6) {
        // falling: accelerate like gravity, then settle with the ease below
        d.vy = Math.min(d.vy + L.T * 60 * dt, L.T * 30);
        d.y = Math.min(xy.y, d.y + d.vy * dt);
        d.x += (xy.x - d.x) * k;
      } else {
        d.vy = 0;
        d.x += (xy.x - d.x) * k;
        d.y += (xy.y - d.y) * k;
      }
      d.a += angDiff(ta, d.a) * k;
      d.alpha = Math.min(1, d.alpha + dt * 6);
    })));
    for (const id of G.disp.keys()) if (!seen.has(id)) G.disp.delete(id);
  }
  function update(dt) {
    G.time += dt;
    if (G.wait > 0) {
      G.wait -= dt;
      if (G.wait <= 0) {
        G.wait = 0;
        if (G.pendingShown) { G.shown = G.pendingShown; G.pendingShown = null; G.hidden.clear(); hud(); }
      }
    }
    // Start the next step before syncing, so new targets exist this frame and input never sees a
    // one-frame "idle" gap between steps.
    if (!G.wait && G.queue.length && settled()) runStep(G.queue.shift());
    syncTiles(dt);
    if (!G.wait && !G.queue.length && settled() && G.state.status !== 'play' && !G.endShown) {
      G.endDelay -= dt;
      if (G.endDelay <= 0) { G.endShown = true; showEnd(); }
    }
    G.ghosts = G.ghosts.filter((g) => (g.t += dt) < 0.55);
    for (const p of G.parts) {
      p.life += dt;
      p.vy += p.g * dt;
      p.vx *= 0.985;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
    }
    G.parts = G.parts.filter((p) => p.life < p.max);
    G.floats = G.floats.filter((f) => (f.t += dt) < f.max);
    G.shake = Math.max(0, G.shake - dt * 40);
    if (G.hint && (G.hint.t -= dt) <= 0) G.hint = null;
    if (G.deny && (G.deny.t -= dt) <= 0) G.deny = null;
  }

  // ---------- effects
  function burst(x, y, color, color2, n = 24) {
    if (reduceMotion) n = Math.ceil(n / 3);
    const u = L.T / 60;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, sp = (90 + Math.random() * 280) * u;
      G.parts.push({
        kind: 'bubble', x: x + Math.cos(a) * L.T * 0.4, y: y + Math.sin(a) * L.T * 0.4,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120 * u, g: 260 * u,
        r: L.T * (0.05 + Math.random() * 0.11), life: 0, max: 0.55 + Math.random() * 0.5,
        color: i % 3 ? color : color2, rot: 0, spin: 0,
      });
    }
  }
  function confetti() {
    const cols = ['#ff4fa3', '#ffc93d', '#5aa9ff', '#4cc46a', '#b07cff', '#ff8c42'];
    for (let i = 0; i < (reduceMotion ? 30 : 110); i++) {
      G.parts.push({
        kind: 'confetti', x: Math.random() * cw, y: -20 - Math.random() * ch * 0.4,
        vx: (Math.random() - 0.5) * 80, vy: 80 + Math.random() * 160, g: 120,
        r: 4 + Math.random() * 5, life: 0, max: 2.4 + Math.random(), color: cols[i % cols.length],
        rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 12,
      });
    }
  }
  function floatText(text, x, y, size, color, max = 1) {
    G.floats.push({ text, x, y, size: Math.max(14, size), color, t: 0, max });
  }

  // ---------- drawing
  function draw() {
    const c = ctx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, cw, ch);
    if (G.shake > 0 && !reduceMotion) c.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    drawBoardBack(c);

    let lifted = null, selected = null;
    for (const d of G.disp.values()) {
      if (G.drag && G.drag.active && G.drag.id === d.t.id) { lifted = d; continue; }
      if (G.sel && same(G.sel, d)) { selected = d; continue; }
      drawTileD(c, d, 1, false);
    }
    if (G.drag && G.drag.active) {
      const b = hit(G.drag.x, G.drag.y);
      if (b && !same(b, G.drag.a)) {
        const xy = tileXY(b.c, b.r, b.p);
        ring(c, xy.x, xy.y, L.T * 1.04, 'rgba(255,255,255,.95)', 4);
      }
    }
    if (selected) {
      drawTileD(c, selected, 1.07 + Math.sin(G.time * 8) * 0.025, true);
      ring(c, selected.x, selected.y, L.T * 1.1, '#fff36b', 4);
    }
    drawGhosts(c);
    drawParticles(c);
    if (lifted) drawTileD(c, lifted, 1.14, true);
    drawHint(c);
    if (G.kbd && G.cursor) {
      const st = 2 * L.T + L.g;
      const x = L.ox + (G.cursor.gx >> 1) * st + (G.cursor.gx & 1) * L.T + L.T / 2;
      const y = L.oy + (G.cursor.gy >> 1) * st + (G.cursor.gy & 1) * L.T + L.T / 2;
      c.save(); c.setLineDash([6, 5]); ring(c, x, y, L.T * 1.08, '#ffffff', 3); c.restore();
    }
    drawFloats(c);
  }
  function ring(c, x, y, size, color, lw) {
    rrPath(c, x - size / 2, y - size / 2, size, size, size * 0.18);
    c.strokeStyle = color; c.lineWidth = lw; c.stroke();
  }
  function drawBoardBack(c) {
    const s = G.shown;
    const pad = L.T * 0.2;
    rrPath(c, L.ox - pad, L.oy - pad, L.bw + pad * 2, L.bh + pad * 2, L.T * 0.4);
    c.fillStyle = 'rgba(255,255,255,.26)'; c.fill();
    c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.6)'; c.stroke();
    const free = s.cols * s.rows - s.board.flat().length;
    for (let cc = 0; cc < L.cols; cc++) for (let r = 0; r < L.rows; r++) {
      const o = chunkXY(cc, r);
      rrPath(c, o.x + 2, o.y + 2, 2 * L.T - 4, 2 * L.T - 4, L.T * 0.22);
      const danger = s.mode === 'endless' && r === L.rows - 1 && free <= s.cols && s.status === 'play';
      c.fillStyle = danger ? `rgba(255,70,110,${0.18 + 0.14 * Math.sin(G.time * 6)})` : 'rgba(255,255,255,.16)';
      c.fill();
    }
    if (s.mode !== 'endless' || s.status !== 'play') return;
    const col = R.nextDropColumn(s);
    if (col < 0) {
      c.font = `900 ${Math.round(L.T * 0.42)}px ui-rounded, system-ui, sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 5; c.strokeStyle = '#fff'; c.strokeText('FULL! Pop one before the next drop!', cw / 2, L.oy - L.T * 0.02 + 2);
      c.fillStyle = '#ff3f6c'; c.fillText('FULL! Pop one before the next drop!', cw / 2, L.oy - L.T * 0.02 + 2);
      return;
    }
    const o = chunkXY(col, s.board[col].length);
    const pulse = 0.5 + 0.5 * Math.sin(G.time * 5);
    c.save();
    c.globalAlpha = 0.3 + 0.12 * pulse;
    c.drawImage(picImage(s.nextPic), o.x + L.T * 0.2, o.y + L.T * 0.2, L.T * 1.6, L.T * 1.6);
    c.restore();
    c.save();
    c.setLineDash([8, 6]);
    rrPath(c, o.x + 3, o.y + 3, 2 * L.T - 6, 2 * L.T - 6, L.T * 0.22);
    c.lineWidth = 3; c.strokeStyle = `rgba(255,255,255,${0.7 + 0.3 * pulse})`; c.stroke();
    c.restore();
    const urgent = s.untilDrop <= 1;
    c.font = `900 ${Math.round(L.T * 0.9)}px ui-rounded, system-ui, sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 6; c.strokeStyle = urgent ? '#b3203d' : '#c02a78';
    c.strokeText(String(s.untilDrop), o.x + L.T, o.y + L.T + 2);
    c.fillStyle = urgent ? '#ffd0d8' : '#fff';
    c.fillText(String(s.untilDrop), o.x + L.T, o.y + L.T + 2);
  }
  function drawTileD(c, d, scale, lifted) {
    let dx = 0;
    if (G.deny && G.deny.id === d.t.id) dx = Math.sin(G.deny.t * 70) * 5 * (G.deny.t / 0.35);
    drawTile(c, d.t, d.x + dx, d.y, d.a, scale, d.alpha, lifted);
  }
  function drawTile(c, t, x, y, angle, scale, alpha, lifted) {
    const T = L.T, s = T - 2.5, rad = T * 0.14;
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y);
    c.scale(scale, scale);
    rrPath(c, -s / 2 + (lifted ? 2 : 0), -s / 2 + (lifted ? 7 : 3), s, s, rad);
    c.fillStyle = lifted ? 'rgba(90,20,70,.3)' : 'rgba(90,20,70,.16)';
    c.fill();
    c.save();
    c.rotate((angle * Math.PI) / 180);
    rrPath(c, -s / 2, -s / 2, s, s, rad);
    c.clip();
    const img = picImage(t.pic);
    const q = img.width / 2;
    c.drawImage(img, (t.part % 2) * q, (t.part >> 1) * q, q, q, -T / 2, -T / 2, T, T);
    c.restore();
    const g = c.createLinearGradient(0, -s / 2, 0, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,.34)');
    g.addColorStop(0.42, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(90,0,60,.08)');
    rrPath(c, -s / 2, -s / 2, s, s, rad);
    c.fillStyle = g; c.fill();
    c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.75)'; c.stroke();
    if (t.ice) drawIce(c, s, rad, t.ice);
    c.restore();
  }
  function drawIce(c, s, rad, thick) {
    rrPath(c, -s / 2, -s / 2, s, s, rad);
    c.fillStyle = thick > 1 ? 'rgba(150,210,255,.82)' : 'rgba(185,232,255,.6)'; c.fill();
    if (thick > 1) { rrPath(c, -s / 2 + 5, -s / 2 + 5, s - 10, s - 10, rad * 0.7); c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke(); rrPath(c, -s / 2, -s / 2, s, s, rad); }
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.95)'; c.stroke();
    c.beginPath();
    c.moveTo(-s * 0.32, -s * 0.36); c.lineTo(-s * 0.06, -s * 0.06); c.lineTo(-s * 0.22, s * 0.26);
    c.moveTo(-s * 0.06, -s * 0.06); c.lineTo(s * 0.3, s * 0.08); c.lineTo(s * 0.36, s * 0.34);
    c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke();
    c.beginPath(); c.ellipse(-s * 0.22, -s * 0.28, s * 0.16, s * 0.06, -0.6, 0, TAU);
    c.fillStyle = 'rgba(255,255,255,.7)'; c.fill();
    // snowflake badge so frozen tiles read at a glance
    c.save(); c.translate(s * 0.28, -s * 0.28);
    c.strokeStyle = '#3b8fd6'; c.lineWidth = 2; c.lineCap = 'round';
    for (let i = 0; i < 3; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(-s * 0.09, 0); c.lineTo(s * 0.09, 0); c.stroke(); }
    c.restore();
  }
  function drawGhosts(c) {
    for (const g of G.ghosts) {
      const p = g.t / 0.55;
      const sc = p < 0.25 ? 1 + p * 0.6 : 1.15 * (1 - (p - 0.25) / 0.75);
      const size = 2 * L.T;
      c.save();
      c.globalAlpha = Math.max(0, 1 - p * p);
      c.translate(g.x, g.y);
      c.rotate(Math.sin(p * 9) * 0.06);
      c.scale(sc, sc);
      c.drawImage(picImage(g.pic), -size / 2, -size / 2, size, size);
      c.restore();
      c.save();
      c.globalAlpha = Math.max(0, 1 - p);
      c.beginPath(); c.arc(g.x, g.y, L.T * (0.8 + p * 1.6), 0, TAU);
      c.lineWidth = 6 * (1 - p) + 1; c.strokeStyle = '#fff'; c.stroke();
      c.restore();
    }
  }
  function drawParticles(c) {
    for (const p of G.parts) {
      const a = 1 - p.life / p.max;
      c.save();
      c.globalAlpha = Math.max(0, a);
      if (p.kind === 'bubble') {
        c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fillStyle = p.color; c.fill();
        c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.8)'; c.stroke();
        c.beginPath(); c.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.3, 0, TAU); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill();
      } else {
        c.translate(p.x, p.y); c.rotate(p.rot);
        c.fillStyle = p.color; c.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
      }
      c.restore();
    }
  }
  function drawFloats(c) {
    for (const f of G.floats) {
      const p = f.t / f.max;
      const pop = p < 0.15 ? 0.6 + (p / 0.15) * 0.5 : 1.1 - Math.min(0.1, (p - 0.15));
      c.save();
      c.globalAlpha = p > 0.7 ? 1 - (p - 0.7) / 0.3 : 1;
      c.translate(f.x, f.y - p * L.T * 0.9);
      c.scale(pop, pop);
      c.font = `900 ${Math.round(f.size)}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineJoin = 'round';
      c.lineWidth = Math.max(4, f.size * 0.22); c.strokeStyle = '#fff'; c.strokeText(f.text, 0, 0);
      c.fillStyle = f.color; c.fillText(f.text, 0, 0);
      c.restore();
    }
  }
  function drawHint(c) {
    if (!G.hint) return;
    const m = G.hint.move;
    const pulse = 0.5 + 0.5 * Math.sin(G.time * 8);
    const pts = (m.type === 'swap' ? [m.a, m.b] : [m.a]).map((a) => tileXY(a.c, a.r, a.p));
    pts.forEach((p) => ring(c, p.x, p.y, L.T * (1.08 + 0.06 * pulse), `rgba(255,243,107,${0.65 + 0.35 * pulse})`, 5));
    c.save();
    c.lineWidth = 4; c.strokeStyle = '#fff'; c.lineCap = 'round';
    if (m.type === 'swap') {
      const [a, b] = pts;
      const mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.18, my = (a.y + b.y) / 2 - (b.x - a.x) * 0.18;
      c.setLineDash([8, 7]);
      c.lineDashOffset = -G.time * 30;
      c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo(mx, my, b.x, b.y); c.stroke();
    } else {
      const p = pts[0];
      c.beginPath(); c.arc(p.x, p.y, L.T * 0.28, -Math.PI * 0.9, Math.PI * 0.6); c.stroke();
      const ex = p.x + Math.cos(Math.PI * 0.6) * L.T * 0.28, ey = p.y + Math.sin(Math.PI * 0.6) * L.T * 0.28;
      c.beginPath(); c.moveTo(ex - 8, ey - 2); c.lineTo(ex, ey); c.lineTo(ex + 2, ey - 9); c.stroke();
    }
    c.restore();
  }

  // ---------- HUD
  function hud() {
    const s = G.shown;
    if (!s) return;
    const pill = $('hud-pill');
    if (s.mode === 'level') {
      $('hud-title').textContent = 'Level ' + s.level;
      $('hud-sub').textContent = '★★★ in ' + s.par + (s.par === 1 ? ' move' : ' moves');
      const left = s.limit - s.moves;
      $('hud-num').textContent = left;
      $('hud-label').textContent = left === 1 ? 'move left' : 'moves left';
      pill.classList.remove('endless');
      pill.classList.toggle('low', left <= 2 && s.moves > 0 && G.state.status === 'play');
      $('g-undo').classList.remove('hidden');
      $('g-restart').textContent = 'Restart';
    } else {
      $('hud-title').textContent = s.score.toLocaleString();
      $('hud-sub').textContent = save.best ? 'Best ' + save.best.toLocaleString() : 'First run!';
      $('hud-num').textContent = s.untilDrop;
      $('hud-label').textContent = 'next drop';
      pill.classList.add('endless');
      pill.classList.toggle('low', s.untilDrop <= 1 && G.state.status === 'play');
      const nc = $('hud-next').getContext('2d');
      nc.clearRect(0, 0, 64, 64);
      if (s.nextPic) Pics.render(nc, s.nextPic, 64);
      $('g-undo').classList.add('hidden');
      $('g-restart').textContent = 'New run';
    }
    $('g-undo').disabled = !G.history.length || !G.undos;
    $('g-undo').textContent = 'Undo ' + G.undos;
    $('hint-count').textContent = save.hints;
    $('g-sound').textContent = save.muted ? '🔇' : '🔊';
  }

  // ---------- input: pointer
  function pt(e) { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  canvas.addEventListener('pointerdown', (e) => {
    sfx.unlock();
    if (G.drag || !canAct()) return;
    const p = pt(e);
    G.kbd = false;
    const a = hit(p.x, p.y);
    if (!a) { G.sel = null; return; }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
    G.drag = { a, id: R.tileAt(G.state, a).id, sx: p.x, sy: p.y, x: p.x, y: p.y, active: false, pid: e.pointerId };
  });
  canvas.addEventListener('pointermove', (e) => {
    const d = G.drag;
    if (!d || e.pointerId !== d.pid) return;
    const p = pt(e);
    d.x = p.x; d.y = p.y;
    if (!d.active && Math.hypot(p.x - d.sx, p.y - d.sy) > Math.max(8, L.T * 0.15)) {
      if (R.tileAt(G.state, d.a).ice) { G.drag = null; deny(d.a, 'Frozen! Pop any picture to melt the ice.'); return; }
      d.active = true;
      G.sel = null;
      sfx.select();
    }
  });
  function endDrag(e, cancelled) {
    const d = G.drag;
    if (!d || e.pointerId !== d.pid) return;
    G.drag = null;
    if (cancelled) return;
    const p = pt(e);
    if (d.active) {
      const b = hit(p.x, p.y);
      if (b && !same(b, d.a)) tryMove({ type: 'swap', a: d.a, b });
    } else tap(d.a);
  }
  canvas.addEventListener('pointerup', (e) => endDrag(e, false));
  canvas.addEventListener('pointercancel', (e) => endDrag(e, true));

  function tap(a) {
    const t = R.tileAt(G.state, a);
    if (!t) return;
    if (G.sel && same(G.sel, a)) {
      G.sel = null;
      tryMove({ type: 'rotate', a });
    } else if (G.sel) {
      const from = G.sel;
      G.sel = null;
      tryMove({ type: 'swap', a: from, b: a });
    } else if (t.ice) {
      deny(a, 'Frozen! Pop any picture to melt the ice.');
    } else {
      G.sel = a;
      sfx.select();
    }
  }

  // ---------- input: keyboard
  function cursorAddr() {
    const { gx, gy } = G.cursor;
    const c = gx >> 1, r = L.rows - 1 - (gy >> 1);
    if (!R.chunkAt(G.state, c, r)) return null;
    return { c, r, p: (gy & 1) * 2 + (gx & 1) };
  }
  document.addEventListener('keydown', (e) => {
    if (overlayOpen()) {
      if (e.key === 'Escape') { const b = card.querySelector('[data-esc]'); if (b) b.click(); }
      return;
    }
    if (screen === 'levels' && e.key === 'Escape') { show('menu'); return; }
    if (screen !== 'game' || !G.state) return;
    const k = e.key;
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (arrows[k]) {
      e.preventDefault();
      if (G.kbd) {
        const [dx, dy] = arrows[k];
        G.cursor.gx = Math.max(0, Math.min(L.cols * 2 - 1, G.cursor.gx + dx));
        G.cursor.gy = Math.max(0, Math.min(L.rows * 2 - 1, G.cursor.gy + dy));
      }
      G.kbd = true;
      return;
    }
    if (k === 'Enter' || k === ' ') {
      if (e.repeat) { e.preventDefault(); return; } // a held key must not keep picking and swapping
      if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
      e.preventDefault();
      if (!G.kbd) { G.kbd = true; return; }
      const a = cursorAddr();
      if (a && canAct()) tap(a);
      return;
    }
    if (k === 'h' || k === 'H') useHint();
    else if (k === 'z' || k === 'Z' || k === 'u' || k === 'U') undo();
    else if (k === 'Escape') { if (G.sel) G.sel = null; else goBack(); }
  });

  // ---------- actions
  function useHint() {
    if (!canAct()) return;
    if (G.hint) { G.hint.t = 3; return; }
    if (save.hints <= 0) { sfx.deny(); toast('No hints left. Earn 1 for every 5 new stars!'); return; }
    const m = R.hint(G.state);
    if (!m) return;
    save.hints--;
    persist();
    G.hint = { move: m, t: 3 };
    G.sel = null;
    sfx.select();
    hud();
  }
  function undo() {
    if (!G.state || G.state.mode !== 'level' || !G.history.length || busy()) return;
    if (!G.undos) { sfx.deny(); toast('No undos left on this level.'); return; }
    G.undos--;
    G.state = G.history.pop();
    G.shown = G.state;
    G.queue = []; G.sel = null; G.hint = null; G.hidden.clear();
    G.endShown = false; G.endDelay = 0.55;
    closeOverlay();
    sfx.click();
    hud();
  }
  function goBack() {
    const s = G.state;
    if (s && s.mode === 'endless' && s.status === 'play' && s.moves > 0) {
      openOverlay(`<h2>Leave this run?</h2><p>Your score so far won't be saved.</p>
        <div class="btns"><button id="o-stay" class="btn primary" data-esc>Keep playing</button><button id="o-leave" class="btn">Leave</button></div>`,
      { 'o-stay': closeOverlay, 'o-leave': () => { closeOverlay(); show('menu'); } });
      return;
    }
    show(s && s.mode === 'level' ? 'levels' : 'menu');
  }
  function restart() {
    const s = G.state;
    if (!s) return;
    if (s.mode === 'level') { startLevel(s.level); return; }
    if (s.status === 'play' && s.moves > 0) {
      openOverlay(`<h2>Start a new run?</h2><p>This run's score won't be saved.</p>
        <div class="btns"><button id="o-stay" class="btn primary" data-esc>Keep playing</button><button id="o-new" class="btn">New run</button></div>`,
      { 'o-stay': closeOverlay, 'o-new': startEndless });
      return;
    }
    startEndless();
  }

  function showEnd() {
    const s = G.state;
    if (s.mode === 'level') {
      const n = s.level;
      if (s.status === 'won') {
        const prev = save.stars[n] || 0;
        save.banked += Math.max(0, s.stars - prev);
        save.stars[n] = Math.max(prev, s.stars);
        let newHints = 0;
        while (save.banked >= 5) { save.banked -= 5; save.hints++; newHints++; }
        persist();
        sfx.win();
        confetti();
        for (let i = 0; i < s.stars; i++) setTimeout(() => sfx.star(i), 450 + i * 180);
        const title = s.stars === 3 ? 'Picture perfect!' : s.stars === 2 ? 'Great job!' : 'Level clear!';
        const starsHtml = [1, 2, 3].map((i) => `<span class="${i <= s.stars ? 'on' : ''}" style="animation-delay:${0.25 + i * 0.18}s">★</span>`).join('');
        const last = n >= R.levelCount;
        openOverlay(`<h2>${last ? 'All levels done!' : title}</h2><div class="stars">${starsHtml}</div>
          <p>Finished in ${s.moves} move${s.moves === 1 ? '' : 's'}. 3 stars needs ${s.par}.</p>
          ${newHints ? `<div class="badge">+${newHints} hint${newHints > 1 ? 's' : ''} earned!</div>` : ''}
          <div class="btns">
            ${last ? '' : '<button id="o-next" class="btn primary">Next level</button>'}
            <button id="o-replay" class="btn">Replay</button>
            <button id="o-levels" class="btn" data-esc>Levels</button>
          </div>`,
        { 'o-next': () => startLevel(n + 1), 'o-replay': () => startLevel(n), 'o-levels': () => { closeOverlay(); show('levels'); } });
      } else {
        sfx.lose();
        const canUndo = G.undos > 0;
        openOverlay(`<h2>Out of moves!</h2><p>${canUndo ? 'So close. Undo your last move or try again.' : 'So close. Give it another go!'}</p>
          <div class="btns">
            ${canUndo ? `<button id="o-undo" class="btn primary">Undo last move (${G.undos} left)</button>` : ''}
            <button id="o-retry" class="btn${canUndo ? '' : ' primary'}">Try again</button>
            <button id="o-levels" class="btn" data-esc>Levels</button>
          </div>`,
        { 'o-undo': undo, 'o-retry': () => startLevel(n), 'o-levels': () => { closeOverlay(); show('levels'); } });
      }
      hud();
      return;
    }
    const isBest = s.score > save.best;
    if (isBest) { save.best = s.score; persist(); }
    sfx.lose();
    if (isBest && s.score > 0) { confetti(); setTimeout(() => sfx.win(), 500); }
    openOverlay(`<h2>Board full!</h2><div class="big-score">${s.score.toLocaleString()}</div>
      <p>${s.popped} picture${s.popped === 1 ? '' : 's'} popped</p>
      ${isBest && s.score > 0 ? '<div class="badge">New best!</div>' : `<p>Best: ${save.best.toLocaleString()}</p>`}
      <div class="btns"><button id="o-again" class="btn primary">Play again</button><button id="o-menu" class="btn" data-esc>Menu</button></div>`,
    { 'o-again': startEndless, 'o-menu': () => { closeOverlay(); show('menu'); } });
    hud();
  }

  function showHelp() {
    openOverlay(`<h2>How to play</h2><ul>
      <li><b>Drag</b> a tile onto any other tile to swap them. Or tap one tile, then another.</li>
      <li><b>Tap a tile twice</b> to spin it.</li>
      <li>Finish a picture and it <b>pops!</b> The white frame corners show where each tile goes.</li>
      <li><b>Levels:</b> clear the board before your moves run out. Fewer moves, more stars.</li>
      <li><b>Endless:</b> a new picture drops in every few moves. Don't let the board fill up!</li>
      </ul><p style="font-size:14px;opacity:.8">Keyboard: arrows and Enter, H for hint, Z to undo.</p>
      <div class="btns"><button id="o-ok" class="btn primary" data-esc>Got it!</button></div>`, { 'o-ok': closeOverlay });
  }

  // ---------- menu and level select
  function totalStars() { return Object.values(save.stars).reduce((a, b) => a + b, 0); }
  function maxUnlocked() { let n = 1; while (n < R.levelCount && (save.stars[n] || 0) > 0) n++; return n; }
  function refreshMenu() {
    $('menu-stars').textContent = '★ ' + totalStars() + ' / ' + R.levelCount * 3;
    $('menu-best').textContent = save.best ? 'Best ' + save.best.toLocaleString() : 'How long can you last?';
    $('btn-sound').textContent = save.muted ? 'Sound: off' : 'Sound: on';
  }
  function buildLevelGrid() {
    const grid = $('level-grid');
    grid.innerHTML = '';
    const open = maxUnlocked();
    for (let n = 1; n <= R.levelCount; n++) {
      const st = save.stars[n] || 0;
      const b = document.createElement('button');
      b.className = 'lv' + (st ? ' done' : '') + (n > open ? ' locked' : '');
      b.innerHTML = `${n}<span class="st">${'★'.repeat(st)}</span>`;
      b.setAttribute('aria-label', n > open ? `Level ${n}, locked` : `Level ${n}, ${st} stars`);
      if (n > open) b.disabled = true;
      else b.onclick = () => { sfx.click(); startLevel(n); };
      grid.appendChild(b);
    }
    $('lv-stars').textContent = '★ ' + totalStars();
    const cur = grid.children[open - 1];
    if (cur) { cur.scrollIntoView({ block: 'center' }); cur.focus({ preventScroll: true }); }
  }
  function toggleSound() {
    save.muted = !save.muted;
    sfx.setMuted(save.muted);
    persist();
    refreshMenu();
    hud();
    if (!save.muted) sfx.click();
  }
  function drawMenuArt() {
    const c = $('menu-art').getContext('2d');
    const W = 300, H = 150;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, H);
    const draws = [['strawberry', 60, 80, -0.2], ['cat_o', 240, 78, 0.18]];
    for (const [id, x, y, a] of draws) {
      const img = document.createElement('canvas'); img.width = img.height = 180;
      Pics.render(img.getContext('2d'), id, 180);
      c.save(); c.translate(x, y); c.rotate(a); c.drawImage(img, -45, -45, 90, 90); c.restore();
    }
    const img = document.createElement('canvas'); img.width = img.height = 200;
    Pics.render(img.getContext('2d'), 'rocket', 200);
    const offs = [[-6, -6, -0.12], [6, -4, 0.1], [-4, 6, 0.08], [7, 7, -0.1]];
    offs.forEach(([dx, dy, a], p) => {
      c.save(); c.translate(150 + (p % 2 ? 25 : -25) + dx, 75 + (p > 1 ? 25 : -25) + dy); c.rotate(a);
      c.drawImage(img, (p % 2) * 100, (p >> 1) * 100, 100, 100, -25, -25, 50, 50); c.restore();
    });
  }
  function makeBubbles() {
    const box = $('bg-bubbles');
    for (let i = 0; i < 14; i++) {
      const s = document.createElement('span');
      const size = 18 + Math.random() * 60;
      s.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;animation-duration:${9 + Math.random() * 12}s;animation-delay:${-Math.random() * 20}s`;
      box.appendChild(s);
    }
  }

  // ---------- wiring
  $('btn-levels').onclick = () => { sfx.unlock(); sfx.click(); show('levels'); };
  $('btn-endless').onclick = () => { sfx.unlock(); sfx.click(); startEndless(); };
  $('btn-help').onclick = () => { sfx.unlock(); sfx.click(); showHelp(); };
  $('btn-sound').onclick = toggleSound;
  $('lv-back').onclick = () => { sfx.click(); show('menu'); };
  $('g-menu').onclick = () => { sfx.click(); goBack(); };
  $('g-hint').onclick = useHint;
  $('g-undo').onclick = undo;
  $('g-restart').onclick = () => { sfx.click(); restart(); };
  $('g-sound').onclick = toggleSound;
  if (window.ResizeObserver) new ResizeObserver(resize).observe($('board-wrap'));
  window.addEventListener('resize', resize);

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (screen === 'game' && G.state && cw > 0) {
      update(dt);
      draw();
    }
    requestAnimationFrame(frame);
  }
  makeBubbles();
  drawMenuArt();
  show('menu');
  requestAnimationFrame(frame);

  // Test hook for automated playtests: read-only state plus the same entry points the buttons use.
  window.__picpop = { get state() { return G.state; }, startLevel, startEndless, hint: () => R.hint(G.state), busy, tryMove, tileXY: (a) => tileXY(a.c, a.r, a.p), tilePos: (id) => { const d = G.disp.get(id); return d ? { x: d.x, y: d.y } : null; } };
})();
