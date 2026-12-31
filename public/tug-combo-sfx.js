// tug-combo-sfx.js - the sounds of the points of "Tauziehen", all made here with WebAudio: a small "pling" for a kill, a shower of coins over a bass
// for a big one, a scale that climbs and a fanfare for a series. Plays into the game's own AudioContext at the level of the effects slider
// (wf_vol_fx, 0 = silent) through one limiter, so that it never clips; many kills are thinned out.

const buses = new WeakMap();
/** One quiet bus per context with a compressor behind it. */
function busOf(ac) {
  let b = buses.get(ac);
  if (!b) {
    const limit = ac.createDynamicsCompressor();
    limit.threshold.value = -12; limit.knee.value = 0; limit.ratio.value = 20; limit.attack.value = 0.001; limit.release.value = 0.12;
    b = ac.createGain(); b.gain.value = 0.7; b.connect(limit); limit.connect(ac.destination);
    buses.set(ac, b);
  }
  return b;
}
function tone(ac, dest, t, type, from, to, peak, len, attack = 0.004) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + len + 0.02);
}
export function pling(ac, dest, t) {
  tone(ac, dest, t, 'triangle', 1318, 1318, 0.22, 0.09); tone(ac, dest, t + 0.05, 'triangle', 1976, 1976, 0.2, 0.22);
}
export function coins(ac, dest, t) {
  tone(ac, dest, t, 'sine', 120, 38, 0.5, 0.55);
  for (let i = 0; i < 11; i++) {
    const at = t + 0.06 + i * 0.048, f = [2093, 2637, 3136, 2349][(i * 3) % 4];
    tone(ac, dest, at, 'square', f, f, 0.035, 0.05, 0.001); tone(ac, dest, at, 'sine', f * 1.5, f * 1.5, 0.08, 0.14, 0.001);
  }
}
export function fanfare(ac, dest, t) {
  [523, 587, 659, 784, 880].forEach((f, i) => tone(ac, dest, t + i * 0.07, 'triangle', f, f, 0.22, 0.12));
  for (const f of [523, 659, 784, 1047]) tone(ac, dest, t + 0.37, 'sawtooth', f, f * 1.004, 0.055, 0.7, 0.02);
  tone(ac, dest, t + 0.37, 'sine', 131, 65, 0.3, 0.6);
}

const volume = () => {
  try { const v = parseFloat(localStorage.getItem('wf_vol_fx')); if (v >= 0 && v <= 1) return v; } catch { /* private window */ }
  return 1;
};
const GAP = { pling: 0.09, coins: 0.6, fanfare: 0.9 }; // s between two of a kind: many kills at once sound as one

/** ctx: the AudioContext of the game (its own page hook, game.js SNDHOOK); without one the points are silent. */
export function createComboSfx(ctx = () => window.hexfront?.sound?.ctx) {
  let last = {}, outs = [], at = null;
  function play(kind, make, share) {
    const ac = ctx(), vol = volume();
    if (!ac || !vol || (ac.state !== 'running' && !ac.startRendering)) return false;
    if (at !== ac) { at = ac; last = {}; outs = []; }
    const t = ac.currentTime + 0.005;
    if (t - (last[kind] ?? -9) < GAP[kind]) return false;
    last[kind] = t;
    const out = ac.createGain(); out.gain.value = vol * share; out.connect(busOf(ac));
    outs = [...outs.slice(-5), out];
    make(ac, out, t);
    return true;
  }
  return {
    /** share: 1 own side, less for the enemy. */
    pop: (big, share = 1) => play(big ? 'coins' : 'pling', big ? coins : pling, share),
    series: () => play('fanfare', fanfare, 1),
    stop() { for (const out of outs) out.gain.setTargetAtTime(0, at.currentTime, 0.01); outs = []; last = {}; },
  };
}
