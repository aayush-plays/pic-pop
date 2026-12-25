// Small synthesized sound kit (Web Audio). No files to load, so nothing can fail to download.
(function (root) {
  'use strict';
  let ac = null, master = null, muted = false;

  function ctx() {
    if (!ac) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0.55;
      master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(freq, dur, { type = 'sine', vol = 0.25, to = null, delay = 0, attack = 0.006 } = {}) {
    const a = muted ? null : ctx();
    if (!a) return;
    const t0 = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function noise(dur, { vol = 0.15, freq = 2500, delay = 0 } = {}) {
    const a = muted ? null : ctx();
    if (!a) return;
    const t0 = a.currentTime + delay;
    const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2; g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }

  const api = {
    unlock() { if (!muted) ctx(); },
    setMuted(m) { muted = !!m; },
    click() { tone(620, 0.05, { type: 'triangle', vol: 0.12 }); },
    select() { tone(720, 0.06, { type: 'triangle', vol: 0.14, to: 860 }); },
    swap() { tone(460, 0.09, { to: 760, vol: 0.2 }); tone(760, 0.07, { delay: 0.05, to: 920, vol: 0.1, type: 'triangle' }); },
    rotate() { tone(880, 0.05, { type: 'square', vol: 0.05 }); tone(1180, 0.05, { delay: 0.03, type: 'triangle', vol: 0.08 }); },
    deny() { tone(190, 0.14, { type: 'square', vol: 0.08, to: 120 }); },
    pop(streak = 1) {
      const f = 380 * Math.pow(1.1, Math.min(streak - 1, 8));
      tone(f, 0.14, { to: f * 2.6, vol: 0.26 });
      tone(f * 1.5, 0.12, { delay: 0.06, to: f * 3.2, vol: 0.16 });
      noise(0.09, { vol: 0.12, freq: 3200 });
    },
    combo(n) { for (let i = 0; i < n + 1; i++) tone(660 * Math.pow(1.26, i), 0.12, { delay: 0.12 + i * 0.07, type: 'triangle', vol: 0.16 }); },
    thaw() { noise(0.18, { vol: 0.12, freq: 5200 }); tone(1500, 0.12, { type: 'triangle', vol: 0.06, to: 2200 }); },
    drop() { tone(170, 0.18, { to: 70, vol: 0.25 }); noise(0.06, { vol: 0.08, freq: 600 }); },
    warn() { tone(540, 0.1, { type: 'square', vol: 0.06 }); tone(540, 0.1, { delay: 0.16, type: 'square', vol: 0.06 }); },
    win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.24, { delay: i * 0.1, type: 'triangle', vol: 0.2 })); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, { delay: i * 0.14, type: 'triangle', vol: 0.18 })); },
    star(i) { tone(880 * Math.pow(1.19, i), 0.16, { type: 'triangle', vol: 0.18 }); },
  };
  root.PicAudio = api;
})(typeof window !== 'undefined' ? window : globalThis);
