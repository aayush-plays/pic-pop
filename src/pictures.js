// Every picture is drawn in code on a 100x100 grid, so it is sharp at any size and identical in
// every browser. A white frame runs round the edge: its corners tell a tile where it belongs.
(function (root) {
  'use strict';

  const OL = '#43263a';
  const TAU = Math.PI * 2;

  function fs(c, fill, lw = 2.6) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (lw) { c.lineWidth = lw; c.strokeStyle = OL; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  }
  function circ(c, x, y, r, fill, lw) { c.beginPath(); c.arc(x, y, r, 0, TAU); fs(c, fill, lw); }
  function ell(c, x, y, rx, ry, fill, rot = 0, lw) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); fs(c, fill, lw); }
  function dot(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); }
  function oval(c, x, y, rx, ry, fill, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fillStyle = fill; c.fill(); }
  function poly(c, pts, fill, lw) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    fs(c, fill, lw);
  }
  function rr(c, x, y, w, h, r, fill, lw) { c.beginPath(); c.roundRect(x, y, w, h, r); fs(c, fill, lw); }
  function line(c, pts, color = OL, lw = 2.6) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = color; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
    c.stroke();
  }
  // A thick outlined stroke, like a cartoon tube (stems, tentacles).
  function tube(c, path, color, w) {
    path(); c.strokeStyle = OL; c.lineWidth = w + 5; c.lineCap = 'round'; c.stroke();
    path(); c.strokeStyle = color; c.lineWidth = w; c.stroke();
  }
  // Union of circles with one clean outline (clouds, tree tops).
  function blob(c, circles, fill) {
    circles.forEach(([x, y, r]) => circ(c, x, y, r, null, 5.5));
    circles.forEach(([x, y, r]) => dot(c, x, y, r, fill));
  }
  function eyes(c, x1, x2, y, r = 4) {
    for (const x of [x1, x2]) { dot(c, x, y, r, OL); dot(c, x - r * 0.35, y - r * 0.4, r * 0.4, '#fff'); }
  }
  function smile(c, x, y, w = 8) {
    c.beginPath(); c.arc(x, y - w * 0.35, w * 0.6, 0.15 * Math.PI, 0.85 * Math.PI);
    c.strokeStyle = OL; c.lineWidth = 2.4; c.lineCap = 'round'; c.stroke();
  }
  function blush(c, x, y, r = 4) { oval(c, x, y, r, r * 0.6, 'rgba(255,80,120,.35)'); }
  function shine(c, x, y, rx, ry, rot = 0) { oval(c, x, y, rx, ry, 'rgba(255,255,255,.65)', rot); }
  function sparkle(c, x, y, r, color = '#fff') {
    c.beginPath();
    c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
    c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r);
    c.fillStyle = color; c.fill();
  }
  function stars(c, pts) { pts.forEach(([x, y, r]) => (r > 2 ? sparkle(c, x, y, r) : dot(c, x, y, r, '#fff'))); }

  function cat(fur, stripe) {
    return (c) => {
      poly(c, [[18, 46], [22, 12], [46, 30]], fur);
      poly(c, [[82, 46], [78, 12], [54, 30]], fur);
      poly(c, [[24, 38], [25, 20], [38, 30]], '#ffb3c7', 0);
      poly(c, [[76, 38], [75, 20], [62, 30]], '#ffb3c7', 0);
      ell(c, 50, 56, 35, 29, fur);
      line(c, [[44, 30], [45, 37]], stripe, 3.4);
      line(c, [[50, 28], [50, 37]], stripe, 3.4);
      line(c, [[56, 30], [55, 37]], stripe, 3.4);
      line(c, [[16, 52], [24, 54]], stripe, 3.4);
      line(c, [[84, 52], [76, 54]], stripe, 3.4);
      ell(c, 50, 68, 13, 9, '#fff7ef', 0, 2);
      eyes(c, 37, 63, 53, 5);
      poly(c, [[46, 62], [54, 62], [50, 66.5]], '#ff7aa2', 2);
      line(c, [[50, 66.5], [50, 70], [45, 73]]);
      line(c, [[50, 70], [55, 73]]);
      line(c, [[12, 62], [30, 64]], OL, 1.8);
      line(c, [[13, 70], [30, 68]], OL, 1.8);
      line(c, [[88, 62], [70, 64]], OL, 1.8);
      line(c, [[87, 70], [70, 68]], OL, 1.8);
      blush(c, 30, 63); blush(c, 70, 63);
      circ(c, 50, 90, 5.5, '#ffd23d', 2);
    };
  }
  function fish(body, fin) {
    return (c) => {
      circ(c, 18, 22, 5, 'rgba(255,255,255,.55)', 1.6);
      circ(c, 26, 12, 3, 'rgba(255,255,255,.55)', 1.6);
      tube(c, () => { c.beginPath(); c.moveTo(84, 96); c.quadraticCurveTo(76, 86, 84, 76); c.quadraticCurveTo(90, 68, 84, 60); }, '#47c26b', 4);
      poly(c, [[68, 52], [90, 32], [84, 52], [90, 72]], fin);
      poly(c, [[34, 34], [50, 18], [62, 34]], fin);
      poly(c, [[42, 70], [50, 84], [58, 70]], fin);
      ell(c, 44, 52, 32, 22, body);
      line(c, [[42, 32], [37, 52], [42, 72]], 'rgba(255,255,255,.75)', 4);
      line(c, [[54, 31], [49, 52], [54, 73]], 'rgba(255,255,255,.75)', 4);
      circ(c, 26, 47, 7, '#fff', 2);
      dot(c, 24, 47, 4, OL);
      dot(c, 22.5, 45.5, 1.6, '#fff');
      smile(c, 17, 60, 6);
      blush(c, 29, 59, 3.5);
    };
  }
  function flower(petal, center) {
    return (c) => {
      tube(c, () => { c.beginPath(); c.moveTo(50, 56); c.quadraticCurveTo(46, 76, 50, 98); }, '#4fc45a', 5);
      ell(c, 34, 80, 12, 6, '#59d064', -0.55);
      ell(c, 66, 72, 12, 6, '#59d064', 0.55);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU - Math.PI / 2;
        ell(c, 50 + Math.cos(a) * 19, 36 + Math.sin(a) * 19, 13, 10, petal, a);
      }
      circ(c, 50, 36, 12, center);
      eyes(c, 45.5, 54.5, 35, 2.6);
      smile(c, 50, 42, 6);
      sparkle(c, 14, 16, 5);
      sparkle(c, 86, 90, 4);
    };
  }
  function apple(body, leaf) {
    return (c) => {
      c.beginPath();
      c.moveTo(50, 34);
      c.bezierCurveTo(30, 18, 8, 38, 14, 62);
      c.bezierCurveTo(20, 88, 42, 96, 50, 88);
      c.bezierCurveTo(58, 96, 80, 88, 86, 62);
      c.bezierCurveTo(92, 38, 70, 18, 50, 34);
      fs(c, body);
      line(c, [[50, 34], [53, 14]], '#7a4b2a', 4.5);
      ell(c, 66, 20, 12, 6, leaf, -0.45);
      line(c, [[58, 22], [72, 18]], 'rgba(0,0,0,.2)', 1.6);
      shine(c, 28, 52, 5, 11, 0.35);
      eyes(c, 41, 59, 60, 3.6);
      smile(c, 50, 70, 7);
      blush(c, 34, 69); blush(c, 66, 69);
    };
  }
  function donut(frost) {
    return (c) => {
      circ(c, 50, 52, 38, '#f0b46a');
      c.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * TAU;
        const r = 31 + Math.sin(i * 1.5) * 3;
        const x = 50 + Math.cos(a) * r, y = 52 + Math.sin(a) * r;
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.closePath();
      fs(c, frost);
      circ(c, 50, 52, 11, '#fff1e0');
      const sprinkles = [[30, 36, 0.4, '#5ad1ff'], [44, 26, -0.3, '#ffe14d'], [62, 28, 0.9, '#7cf08a'], [72, 42, -0.6, '#fff'],
        [74, 62, 0.3, '#5ad1ff'], [62, 76, -0.8, '#ffe14d'], [42, 78, 0.5, '#fff'], [26, 64, -0.4, '#7cf08a'], [22, 50, 1.2, '#ffe14d']];
      for (const [x, y, a, col] of sprinkles) {
        c.save(); c.translate(x, y); c.rotate(a); rr(c, -4.5, -1.6, 9, 3.2, 1.6, col, 1.2); c.restore();
      }
      shine(c, 30, 30, 4, 8, 0.8);
    };
  }

  const DEFS = {
    strawberry: { bg: '#ffd3e0', accent: '#ff4a6e', draw(c) {
      c.beginPath();
      c.moveTo(50, 92);
      c.bezierCurveTo(22, 80, 10, 52, 18, 36);
      c.bezierCurveTo(26, 22, 74, 22, 82, 36);
      c.bezierCurveTo(90, 52, 78, 80, 50, 92);
      fs(c, '#ff4a6e');
      for (const [x, y] of [[32, 40], [50, 36], [68, 40], [26, 54], [74, 54], [36, 76], [64, 76], [50, 84], [30, 66], [70, 66]]) {
        oval(c, x, y, 1.7, 2.7, '#ffe066');
      }
      shine(c, 30, 46, 4, 8, 0.5);
      poly(c, [[50, 24], [58, 30], [72, 24], [64, 36], [50, 32], [36, 36], [28, 24], [42, 30]], '#47c26b');
      line(c, [[50, 26], [52, 10]], '#3d8b3d', 4.5);
      eyes(c, 41, 59, 56, 4);
      smile(c, 50, 66, 8);
      blush(c, 34, 64); blush(c, 66, 64);
    } },
    cat_o: { bg: '#fff1c9', accent: '#ffab4c', draw: cat('#ffab4c', '#e0762b') },
    cat_g: { bg: '#fff1c9', accent: '#b8b4d6', draw: cat('#b8b4d6', '#7d78a8') },
    rocket: { bg: '#2a3270', accent: '#ff4d6d', draw(c) {
      stars(c, [[14, 14, 5], [84, 20, 4], [20, 70, 1.6], [80, 60, 1.6], [12, 44, 1.4], [88, 86, 4], [70, 10, 1.4], [16, 90, 1.6]]);
      poly(c, [[40, 74], [60, 74], [57, 86], [50, 97], [43, 86]], '#ffb020');
      poly(c, [[45, 74], [55, 74], [50, 89]], '#fff36b', 0);
      poly(c, [[36, 56], [20, 78], [38, 74]], '#ff4d6d');
      poly(c, [[64, 56], [80, 78], [62, 74]], '#ff4d6d');
      c.beginPath();
      c.moveTo(50, 8);
      c.bezierCurveTo(70, 22, 70, 54, 62, 76);
      c.lineTo(38, 76);
      c.bezierCurveTo(30, 54, 30, 22, 50, 8);
      fs(c, '#f4f4ff');
      c.beginPath();
      c.moveTo(50, 8);
      c.bezierCurveTo(58, 13, 63, 21, 65, 28);
      c.lineTo(35, 28);
      c.bezierCurveTo(37, 21, 42, 13, 50, 8);
      fs(c, '#ff4d6d');
      circ(c, 50, 46, 9, '#7fd8ff', 3);
      shine(c, 47, 43, 3, 2, -0.6);
      rr(c, 38, 66, 24, 8, 3, '#ff4d6d');
    } },
    sun: { bg: '#8fd8ff', accent: '#ffc93d', draw(c) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        const p = (r, da) => [50 + Math.cos(a + da) * r, 44 + Math.sin(a + da) * r];
        poly(c, [p(26, -0.16), p(41, 0), p(26, 0.16)], '#ffb703', 2);
      }
      circ(c, 50, 44, 26, '#ffd93d');
      eyes(c, 41, 59, 41, 4);
      smile(c, 50, 52, 10);
      blush(c, 35, 50); blush(c, 65, 50);
      blob(c, [[18, 84, 10], [30, 78, 12], [44, 86, 9], [10, 90, 8]], '#fff');
      blob(c, [[80, 22, 6], [88, 18, 7]], '#fff');
    } },
    fish_o: { bg: '#bdf0ff', accent: '#ff8c42', draw: fish('#ff8c42', '#ff5d3a') },
    fish_b: { bg: '#bdf0ff', accent: '#5aa9ff', draw: fish('#5aa9ff', '#3a6fe0') },
    mushroom: { bg: '#d6f5c6', accent: '#ff4d4d', draw(c) {
      poly(c, [[0, 90], [12, 84], [22, 90], [34, 82], [48, 90], [62, 84], [76, 90], [88, 82], [100, 88], [100, 100], [0, 100]], '#68d16a', 2);
      rr(c, 36, 48, 28, 40, 12, '#fff3d9');
      c.beginPath();
      c.moveTo(10, 56);
      c.bezierCurveTo(8, 14, 92, 14, 90, 56);
      c.quadraticCurveTo(50, 64, 10, 56);
      fs(c, '#ff4d4d');
      dot(c, 30, 38, 6.5, '#fff'); dot(c, 52, 27, 7.5, '#fff'); dot(c, 72, 40, 5.5, '#fff'); dot(c, 46, 48, 4, '#fff'); dot(c, 18, 52, 3, '#fff');
      eyes(c, 44, 56, 68, 3.4);
      smile(c, 50, 76, 7);
      sparkle(c, 86, 72, 4);
      sparkle(c, 14, 70, 3);
    } },
    cupcake: { bg: '#ffe1f0', accent: '#ff9ecb', draw(c) {
      poly(c, [[22, 58], [78, 58], [70, 92], [30, 92]], '#62c6ff');
      for (const x of [34, 44, 56, 66]) line(c, [[x, 60], [x + (50 - x) * 0.15, 90]], 'rgba(255,255,255,.6)', 3);
      ell(c, 50, 56, 31, 10, '#ff9ecb');
      ell(c, 50, 46, 25, 10, '#ffb3d6');
      ell(c, 50, 36, 17, 9, '#ffc6e0');
      line(c, [[52, 18], [60, 6]], '#4e8f3a', 3);
      circ(c, 51, 22, 7, '#ff3355');
      shine(c, 48.5, 19.5, 2, 1.4, -0.6);
      for (const [x, y, a, col] of [[34, 50, 0.5, '#fff36b'], [62, 52, -0.4, '#7cf08a'], [44, 40, -0.7, '#5ad1ff'], [58, 38, 0.6, '#fff36b'], [26, 56, -0.2, '#5ad1ff'], [72, 56, 0.3, '#fff']]) {
        c.save(); c.translate(x, y); c.rotate(a); rr(c, -3.5, -1.3, 7, 2.6, 1.3, col, 1); c.restore();
      }
      eyes(c, 42, 58, 72, 3.6);
      smile(c, 50, 81, 7);
      blush(c, 36, 79); blush(c, 64, 79);
    } },
    house: { bg: '#bfe8ff', accent: '#ff5b5b', draw(c) {
      blob(c, [[16, 18, 7], [24, 14, 8], [32, 19, 6]], '#fff');
      circ(c, 84, 16, 8, '#ffd93d', 2);
      rr(c, -2, 84, 104, 20, 0, '#6fd36a');
      rr(c, 64, 20, 11, 20, 2, '#b5523b');
      rr(c, 22, 46, 56, 40, 3, '#ffe08a');
      poly(c, [[14, 50], [50, 18], [86, 50]], '#ff5b5b');
      rr(c, 43, 60, 15, 26, 7, '#a0613a');
      dot(c, 54, 74, 1.8, '#ffd93d');
      rr(c, 27, 56, 12, 12, 2, '#9ee7ff');
      line(c, [[33, 56], [33, 68]], OL, 2); line(c, [[27, 62], [39, 62]], OL, 2);
      rr(c, 63, 56, 10, 10, 2, '#9ee7ff');
      circ(c, 50, 36, 5, '#9ee7ff', 2);
      dot(c, 8, 90, 3, '#ff7eb6'); dot(c, 92, 92, 3, '#ffd23f');
    } },
    tree: { bg: '#e2f6ff', accent: '#4cc46a', draw(c) {
      ell(c, 50, 92, 42, 8, '#8be07a');
      rr(c, 43, 54, 14, 36, 5, '#9c6a3e');
      line(c, [[50, 64], [60, 56]], OL, 2.6);
      blob(c, [[30, 44, 17], [50, 28, 21], [70, 44, 17], [50, 52, 16], [40, 38, 16], [62, 34, 16]], '#4cc46a');
      for (const [x, y] of [[32, 42], [56, 22], [70, 48], [46, 50], [62, 38]]) circ(c, x, y, 4, '#ff4d4d', 2);
      shine(c, 40, 20, 5, 3, -0.4);
      ell(c, 80, 86, 5, 3, '#ff4d4d', 0, 2);
    } },
    icecream: { bg: '#fff0d4', accent: '#8ef0c6', draw(c) {
      poly(c, [[33, 52], [67, 52], [50, 96]], '#f2b56b');
      line(c, [[40, 56], [55, 84]], 'rgba(120,70,30,.4)', 2);
      line(c, [[50, 54], [60, 72]], 'rgba(120,70,30,.4)', 2);
      line(c, [[60, 56], [45, 84]], 'rgba(120,70,30,.4)', 2);
      line(c, [[50, 54], [40, 72]], 'rgba(120,70,30,.4)', 2);
      circ(c, 50, 44, 19, '#8ef0c6');
      ell(c, 38, 60, 4, 6, '#8ef0c6', 0, 2);
      circ(c, 50, 24, 15, '#ff9ec4');
      circ(c, 56, 9, 5, '#ff3355', 2);
      eyes(c, 43, 57, 44, 3.4);
      smile(c, 50, 52, 7);
      blush(c, 37, 50, 3.5); blush(c, 63, 50, 3.5);
      shine(c, 44, 18, 4, 2.4, -0.5);
      sparkle(c, 16, 22, 5);
      sparkle(c, 84, 78, 5);
    } },
    watermelon: { bg: '#e6ffd9', accent: '#ff5a6e', draw(c) {
      c.beginPath(); c.moveTo(8, 26); c.quadraticCurveTo(50, 4, 92, 26); c.lineTo(50, 94); c.closePath(); fs(c, '#3fae4f');
      c.beginPath(); c.moveTo(14, 29); c.quadraticCurveTo(50, 12, 86, 29); c.lineTo(50, 87); c.closePath(); fs(c, '#f5ffe8', 0);
      c.beginPath(); c.moveTo(19, 32); c.quadraticCurveTo(50, 17, 81, 32); c.lineTo(50, 81); c.closePath(); fs(c, '#ff5a6e', 0);
      for (const [x, y] of [[32, 34], [50, 28], [68, 34], [42, 58], [58, 58], [50, 70]]) oval(c, x, y, 1.8, 3, OL);
      eyes(c, 42, 58, 42, 3.6);
      smile(c, 50, 51, 7);
      blush(c, 35, 48, 3.5); blush(c, 65, 48, 3.5);
      sparkle(c, 14, 74, 5, '#ffe14d');
      sparkle(c, 86, 70, 4, '#ffe14d');
    } },
    octopus: { bg: '#d8d0ff', accent: '#b07cff', draw(c) {
      const legs = [[22, 58, 10, 92], [34, 62, 28, 96], [46, 64, 44, 96], [56, 64, 60, 96], [66, 62, 74, 96], [78, 58, 90, 90]];
      for (const [x1, y1, x2, y2] of legs) {
        tube(c, () => { c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2 + (x2 > 50 ? 8 : -8), (y1 + y2) / 2, x2, y2); }, '#b07cff', 7);
      }
      c.beginPath(); c.moveTo(18, 62); c.bezierCurveTo(12, 8, 88, 8, 82, 62); c.quadraticCurveTo(50, 70, 18, 62); fs(c, '#b07cff');
      dot(c, 34, 26, 4, '#d5b8ff'); dot(c, 64, 22, 5, '#d5b8ff'); dot(c, 72, 36, 3, '#d5b8ff');
      eyes(c, 40, 60, 44, 4.6);
      smile(c, 50, 54, 8);
      blush(c, 32, 52); blush(c, 68, 52);
      circ(c, 88, 14, 4, 'rgba(255,255,255,.5)', 1.6);
      circ(c, 82, 6, 2.5, 'rgba(255,255,255,.5)', 1.4);
    } },
    flower_p: { bg: '#ddffe4', accent: '#ff7fb5', draw: flower('#ff7fb5', '#ffd23f') },
    flower_y: { bg: '#ddffe4', accent: '#ffd83a', draw: flower('#ffd83a', '#ff8a3d') },
    planet: { bg: '#2b1f57', accent: '#ff9a5a', draw(c) {
      stars(c, [[12, 14, 5], [86, 84, 5], [18, 82, 1.6], [76, 12, 1.6], [90, 44, 1.4], [8, 50, 1.4], [40, 92, 1.4]]);
      c.beginPath(); c.ellipse(48, 54, 42, 12, -0.35, Math.PI, TAU); c.strokeStyle = OL; c.lineWidth = 9; c.stroke();
      c.beginPath(); c.ellipse(48, 54, 42, 12, -0.35, Math.PI, TAU); c.strokeStyle = '#ffd36b'; c.lineWidth = 5; c.stroke();
      circ(c, 48, 54, 25, '#ff9a5a');
      c.save(); c.beginPath(); c.arc(48, 54, 24, 0, TAU); c.clip();
      oval(c, 40, 42, 22, 4, '#ffb47e', -0.2); oval(c, 54, 68, 22, 3.5, '#e8783e', -0.2);
      c.restore();
      c.beginPath(); c.ellipse(48, 54, 42, 12, -0.35, 0, Math.PI); c.strokeStyle = OL; c.lineWidth = 9; c.stroke();
      c.beginPath(); c.ellipse(48, 54, 42, 12, -0.35, 0, Math.PI); c.strokeStyle = '#ffd36b'; c.lineWidth = 5; c.stroke();
      eyes(c, 41, 57, 52, 3.4);
      smile(c, 49, 61, 6);
      circ(c, 82, 24, 7, '#e8e8ff');
      dot(c, 80, 22, 1.6, '#c8c8e8');
    } },
    ghost: { bg: '#c9b8ff', accent: '#ffffff', draw(c) {
      c.beginPath();
      c.moveTo(22, 88);
      c.lineTo(22, 46);
      c.bezierCurveTo(22, 8, 78, 8, 78, 46);
      c.lineTo(78, 88);
      c.quadraticCurveTo(72, 78, 64, 88);
      c.quadraticCurveTo(57, 78, 50, 88);
      c.quadraticCurveTo(43, 78, 36, 88);
      c.quadraticCurveTo(29, 78, 22, 88);
      fs(c, '#ffffff');
      ell(c, 14, 54, 6, 10, '#fff', 0.6);
      ell(c, 86, 50, 6, 10, '#fff', -0.6);
      oval(c, 40, 42, 4.5, 6.5, OL); oval(c, 60, 42, 4.5, 6.5, OL);
      dot(c, 38.5, 39.5, 1.8, '#fff'); dot(c, 58.5, 39.5, 1.8, '#fff');
      oval(c, 50, 58, 4, 5, OL);
      blush(c, 32, 52); blush(c, 68, 52);
      sparkle(c, 14, 14, 5); sparkle(c, 88, 86, 4);
    } },
    frog: { bg: '#c9f3ff', accent: '#6edc5a', draw(c) {
      ell(c, 50, 90, 44, 10, '#3fb950');
      ell(c, 50, 64, 36, 23, '#6edc5a');
      circ(c, 31, 38, 13, '#6edc5a');
      circ(c, 69, 38, 13, '#6edc5a');
      dot(c, 50, 62, 22, '#6edc5a');
      circ(c, 31, 37, 7.5, '#fff', 2); circ(c, 69, 37, 7.5, '#fff', 2);
      dot(c, 32, 38, 4, OL); dot(c, 68, 38, 4, OL);
      dot(c, 30.5, 36.5, 1.5, '#fff'); dot(c, 66.5, 36.5, 1.5, '#fff');
      ell(c, 50, 76, 18, 8, '#c8f5a0', 0, 2);
      c.beginPath(); c.arc(50, 52, 16, 0.2 * Math.PI, 0.8 * Math.PI); c.strokeStyle = OL; c.lineWidth = 2.6; c.stroke();
      blush(c, 26, 58, 5); blush(c, 74, 58, 5);
      ell(c, 82, 14, 6, 4, '#ff7eb6', 0.3, 2);
    } },
    apple_r: { bg: '#fff4d1', accent: '#ff4040', draw: apple('#ff4040', '#55c043') },
    apple_g: { bg: '#fff4d1', accent: '#86d94a', draw: apple('#86d94a', '#3d9a30') },
    cherry: { bg: '#ffe0e6', accent: '#e8203f', draw(c) {
      tube(c, () => { c.beginPath(); c.moveTo(32, 62); c.quadraticCurveTo(36, 30, 56, 14); }, '#7a4b2a', 3);
      tube(c, () => { c.beginPath(); c.moveTo(68, 66); c.quadraticCurveTo(66, 36, 56, 14); }, '#7a4b2a', 3);
      ell(c, 70, 18, 13, 6, '#4fbf4a', 0.35);
      circ(c, 32, 68, 17, '#e8203f');
      circ(c, 68, 72, 17, '#e8203f');
      shine(c, 25, 61, 3, 5, 0.5); shine(c, 61, 65, 3, 5, 0.5);
      eyes(c, 28, 37, 70, 2.6); eyes(c, 64, 73, 74, 2.6);
      smile(c, 32.5, 77, 5); smile(c, 68.5, 81, 5);
      sparkle(c, 14, 20, 5);
    } },
    whale: { bg: '#a9e5ff', accent: '#4d8dff', draw(c) {
      line(c, [[30, 28], [30, 14]], '#e8f7ff', 4);
      line(c, [[30, 18], [22, 8]], '#e8f7ff', 4);
      line(c, [[30, 18], [38, 8]], '#e8f7ff', 4);
      poly(c, [[74, 54], [92, 34], [88, 56], [96, 72]], '#4d8dff');
      c.beginPath(); c.moveTo(10, 62); c.bezierCurveTo(8, 26, 70, 22, 82, 58); c.bezierCurveTo(76, 80, 20, 84, 10, 62); fs(c, '#4d8dff');
      c.beginPath(); c.moveTo(14, 66); c.bezierCurveTo(30, 80, 64, 78, 78, 64); c.bezierCurveTo(60, 72, 30, 72, 14, 66); fs(c, '#cfe6ff', 2);
      eyes(c, 26, 42, 52, 3.6);
      smile(c, 34, 62, 8);
      blush(c, 20, 60); blush(c, 48, 60);
      c.beginPath(); c.moveTo(0, 90);
      for (let x = 0; x <= 100; x += 10) c.quadraticCurveTo(x + 5, 84, x + 10, 90);
      c.lineTo(100, 100); c.lineTo(0, 100); c.closePath(); fs(c, '#3aa0ff', 2);
    } },
    rainbow: { bg: '#d6efff', accent: '#ff5a5a', draw(c) {
      const bands = ['#ff5a5a', '#ffa53d', '#ffe14d', '#62d66a', '#4fb0ff', '#a07cff'];
      bands.forEach((col, i) => {
        c.beginPath(); c.arc(50, 80, 44 - i * 5.5, Math.PI, TAU); c.lineTo(50 + 44 - i * 5.5, 80);
        c.fillStyle = col; c.fill();
      });
      c.beginPath(); c.arc(50, 80, 11, Math.PI, TAU); c.fillStyle = '#d6efff'; c.fill();
      c.beginPath(); c.arc(50, 80, 44, Math.PI, TAU); c.strokeStyle = OL; c.lineWidth = 2.6; c.stroke();
      c.beginPath(); c.arc(50, 80, 11, Math.PI, TAU); c.stroke();
      blob(c, [[10, 82, 10], [20, 76, 11], [30, 84, 9], [16, 90, 9]], '#fff');
      blob(c, [[70, 84, 9], [80, 76, 11], [90, 82, 10], [84, 90, 9]], '#fff');
      sparkle(c, 82, 18, 6, '#ffe14d'); sparkle(c, 16, 24, 4, '#fff');
    } },
    donut_p: { bg: '#fff1e0', accent: '#ff8fc8', draw: donut('#ff8fc8') },
    donut_c: { bg: '#fff1e0', accent: '#8a5233', draw: donut('#8a5233') },
    bee: { bg: '#fff9c4', accent: '#ffd23d', draw(c) {
      line(c, [[88, 90], [80, 84], [86, 76], [76, 72]], 'rgba(67,38,58,.35)', 2);
      ell(c, 46, 28, 12, 17, 'rgba(255,255,255,.85)', -0.45);
      ell(c, 64, 30, 12, 17, 'rgba(255,255,255,.85)', 0.45);
      poly(c, [[80, 56], [94, 60], [80, 66]], OL, 2);
      ell(c, 56, 60, 28, 21, '#ffd23d');
      c.save(); c.beginPath(); c.ellipse(56, 60, 27, 20, 0, 0, TAU); c.clip();
      rr(c, 50, 30, 8, 60, 0, OL, 0); rr(c, 66, 30, 8, 60, 0, OL, 0);
      c.restore();
      line(c, [[18, 46], [12, 30]]); line(c, [[26, 44], [28, 28]]);
      dot(c, 12, 30, 3, OL); dot(c, 28, 28, 3, OL);
      circ(c, 24, 58, 15, '#ffd23d');
      eyes(c, 19, 29, 56, 3);
      smile(c, 24, 65, 6);
      blush(c, 15, 63, 3); blush(c, 33, 63, 3);
      for (const [x, y] of [[12, 88], [24, 94], [36, 88]]) circ(c, x, y, 3.5, '#ff7eb6', 1.6);
    } },
  };

  function render(ctx, id, size) {
    const P = DEFS[id];
    ctx.save();
    ctx.scale(size / 100, size / 100);
    ctx.beginPath(); ctx.roundRect(0, 0, 100, 100, 12); ctx.fillStyle = P.bg; ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.roundRect(0, 0, 100, 100, 12); ctx.clip();
    P.draw(ctx);
    ctx.restore();
    ctx.beginPath(); ctx.roundRect(3.2, 3.2, 93.6, 93.6, 10); ctx.lineWidth = 6.4; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(0.8, 0.8, 98.4, 98.4, 12); ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(67,38,58,.45)'; ctx.stroke();
    ctx.restore();
  }

  const api = { render, ids: Object.keys(DEFS), bg: (id) => DEFS[id].bg, accent: (id) => DEFS[id].accent };
  root.PicPictures = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
