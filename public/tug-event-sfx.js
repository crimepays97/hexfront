// tug-event-sfx.js - the sounds of the supply crate and the assault of "Tauziehen", and the war drums that come when the front reaches a house.
// All made here with WebAudio in the game's own AudioContext. Drums at the music slider (wf_vol_music, 0 = silent), the rest at the effects slider
// (wf_vol_fx). No loop and no timer: the drums are only written a short way ahead for as long as the match is drawn, so they end with it.

const AHEAD = 0.18; // s: how far the beat is written in advance
const slider = (key) => {
  try { const v = parseFloat(localStorage.getItem(key)); if (v >= 0 && v <= 1) return v; } catch { /* private window */ }
  return 1;
};
const noises = new WeakMap();
function noiseOf(ac) {
  let b = noises.get(ac);
  if (!b) {
    b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = b.getChannelData(0); let s = 11;
    for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
    noises.set(ac, b);
  }
  return b;
}
function env(ac, dest, t, peak, attack, len) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  g.connect(dest); return g;
}
function tone(ac, dest, t, type, from, to, peak, len, attack = 0.005, low = 0) {
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  let into = env(ac, dest, t, peak, attack, len);
  if (low) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; f.connect(into); into = f; }
  o.connect(into); o.start(t); o.stop(t + len + 0.02);
}
function burst(ac, dest, t, type, freq, q, peak, len, attack = 0.002) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter();
  s.buffer = noiseOf(ac); f.type = type; f.frequency.value = freq; f.Q.value = q;
  s.connect(f); f.connect(env(ac, dest, t, peak, attack, len)); s.start(t, 0.07); s.stop(t + len + 0.02);
}

// the beat in eighths: 1 = the big drum, 2 = a low tom, 3 = a field drum tap; the higher the level, the more of them
const BEATS = [
  [[1], [], [], [], [2], [], [], []],
  [[1], [], [], [3], [2], [], [1], []],
  [[1], [3], [2], [3], [1], [3], [2], [3, 3]],
];
/** The drums of level 0..1 into dest, from the state st = { at, step } until the time `until`. */
export function score(ac, dest, level, until, st) {
  while (st.at < until) {
    const eighth = 0.34 - 0.19 * level, bar = BEATS[level > 0.66 ? 2 : level > 0.33 ? 1 : 0], k = 0.1 + 0.9 * level * level, t = st.at;
    for (const [i, what] of bar[st.step % 8].entries()) {
      if (what === 1) { tone(ac, dest, t, 'sine', 105, 42, 0.4 * k, 0.45); burst(ac, dest, t, 'lowpass', 320, 0.7, 0.16 * k, 0.16); }
      else if (what === 2) { tone(ac, dest, t, 'sine', 150, 70, 0.24 * k, 0.26); burst(ac, dest, t, 'lowpass', 700, 0.7, 0.09 * k, 0.09); }
      else burst(ac, dest, t + i * eighth * 0.5, 'bandpass', 1900, 0.9, 0.1 * k, 0.07);
    }
    st.at += eighth; st.step++;
  }
}

/** ctx: the AudioContext of the game (window.hexfront.sound.ctx); without one all of it is silent. */
export function createEventSfx(ctx = () => window.hexfront?.sound?.ctx) {
  let drum = null, shots = null; // { ac, out, st }; { ac, out }
  const live = () => { const ac = ctx(); return ac && !(typeof document !== 'undefined' && document.hidden) && (ac.state === 'running' || ac.startRendering) ? ac : null; };
  const bus = (ac) => { const out = ac.createGain(); out.connect(ac.destination); return out; };
  const cut = (b) => { if (!b) return null; b.out.gain.value = 0; b.out.disconnect(); return null; };
  const hush = () => { drum = cut(drum); shots = cut(shots); };
  const hidden = () => { if (document.hidden) hush(); };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', hidden);
  /** A one-shot at the effects level. */
  const shot = (fn) => {
    const ac = live(), vol = slider('wf_vol_fx');
    if (!ac || !vol) return;
    if (shots?.ac !== ac) shots = { ac, out: bus(ac) };
    shots.out.gain.value = 0.7 * vol;
    fn(ac, shots.out, ac.currentTime + 0.01);
  };
  return {
    /** level 0..1: how close the front is to a house. */
    drums(level) {
      const ac = live(), vol = slider('wf_vol_music');
      if (!ac || !vol || level < 0.02) { if (drum) { if (!vol || !ac) drum = cut(drum); else drum.st.at = Math.max(drum.st.at, ac.currentTime); } return; }
      if (drum?.ac !== ac) drum = { ac, out: bus(ac), st: { at: ac.currentTime + 0.05, step: 0 } };
      drum.out.gain.value = vol;
      if (drum.st.at < ac.currentTime) { drum.st.at = ac.currentTime + 0.05; drum.st.step = 0; }
      score(ac, drum.out, level, ac.currentTime + AHEAD, drum.st);
    },
    /** The horn of an assault: two blasts and the whistle of the flare; foe: lower. */
    horn(foe) {
      shot((ac, out, t) => {
        const k = foe ? 0.8 : 1;
        tone(ac, out, t, 'sine', 700, 2300, 0.07, 0.7, 0.05);
        burst(ac, out, t, 'bandpass', 2600, 2, 0.12, 0.6, 0.05);
        for (const [at, len] of [[0.35, 0.3], [0.72, 0.95]]) for (const f of [147, 220, 223]) tone(ac, out, t + at, 'sawtooth', f * k * 0.94, f * k, 0.13, len, 0.07, 1500);
      });
    },
    /** The crate strikes the ground. */
    thud() { shot((ac, out, t) => { tone(ac, out, t, 'sine', 120, 34, 0.55, 0.5); burst(ac, out, t, 'lowpass', 800, 0.6, 0.35, 0.45); burst(ac, out, t + 0.02, 'bandpass', 1500, 3, 0.18, 0.09); }); },
    /** The lid flies open: wood, iron and a short rising signal. */
    prize() {
      shot((ac, out, t) => {
        burst(ac, out, t, 'bandpass', 900, 1.2, 0.4, 0.14); tone(ac, out, t, 'sine', 150, 55, 0.4, 0.3);
        for (const [f, k] of [[392, 1], [1082, 0.5], [2117, 0.3]]) tone(ac, out, t + 0.05, 'square', f, f * 0.99, 0.07 * k, 0.5, 0.003, 4800);
        [196, 262, 330, 392].forEach((f, i) => tone(ac, out, t + 0.18 + i * 0.11, 'sawtooth', f, f * 1.01, 0.13, i === 3 ? 0.8 : 0.14, 0.015, 1900));
      });
    },
    stop: hush,
    dispose() { hush(); if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', hidden); },
  };
}
