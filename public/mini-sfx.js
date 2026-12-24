// mini-sfx.js - the Mosquito's minigun (Bene 18.12.2026), cut from one recording ("Minigun sound (sound effect) - promotion, shooting"):
//   public/audio/mini-spin.mp3: the motor running up (the first 1.6 s of the whirr), played once when the run-up starts (event `spin`, 1.5 s, MINI in sim.js);
//   public/audio/mini-fire.mp3: the burst (loud, a pulse of about 16 a second = the 15 rounds a second of the game) and its tail.
// As in uzi-sfx.js a group of shooters has one voice: the burst plays and loops while fire events keep coming; 0.15 s after the last one it is faded out
// and the tail (last rounds, barrels running down) plays. The loud places (start of the burst, end of the burst) are searched in the decoded sound, and the
// loop end is moved to where the waveform matches the one at the loop start best, so there is no click at the seam.
import { lateBy, voiceStep } from './autogun-sfx.js';
const SPIN = 1.5, LOOP = 2.0, VOICE_R = 400, HOLD = 0.15, MAX = 4;
let spin = null, fire = null, loading = false, timer = 0, was = 0, on = 0, loopA = 0, loopB = 0, tailA = 0;
const V = [];

/** RMS in windows of 10 ms: the first window from `from` (s) onwards whose level is above `lim` (backwards: the last one before `from`). */
function loud(b, from, lim, back) {
  const d = b.getChannelData(0), hop = Math.round(b.sampleRate * 0.01), at = (i) => { let s = 0; for (let k = 0; k < hop; k++) s += d[i + k] * d[i + k]; return Math.sqrt(s / hop); };
  let i = Math.round(b.sampleRate * from);
  if (back) { for (; i > 0 && at(i) < lim; i -= hop); return (i + hop) / b.sampleRate; }
  for (; i + hop < d.length && at(i) < lim; i += hop);
  return i / b.sampleRate;
}
/** The point near `end` (+-30 ms) after which the sound continues most like it does after `start`: the best match of the 5 ms before. */
function seam(b, start, end) {
  const d = b.getChannelData(0), sr = b.sampleRate, n = Math.round(sr * 0.005), a = Math.round(start * sr);
  let best = end, top = -Infinity;
  for (let k = -Math.round(sr * 0.03); k <= Math.round(sr * 0.03); k++) {
    const e = Math.round(end * sr) + k; let c = 0;
    for (let j = 1; j <= n; j++) c += d[a - j] * d[e - j];
    if (c > top) { top = c; best = e / sr; }
  }
  return best;
}
const load = (ac, url) => fetch(url).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a));

/** Starts loading the recordings (called when the audio starts). */
export function preloadMini(ac) {
  if (loading) return;
  loading = true;
  load(ac, '/audio/mini-spin.mp3').then((b) => { spin = b; }).catch(() => { loading = false; });
  load(ac, '/audio/mini-fire.mp3').then((b) => {
    on = Math.max(0, loud(b, 0.05, 0.3) - 0.01); // the burst begins (the file begins in the whirr; its first 26 ms may be missing, so we start later)
    loopA = on + 0.25; loopB = seam(b, loopA, loopA + LOOP);
    tailA = Math.max(loopB, loud(b, b.duration - 0.05, 0.3, true) - 0.2); // the last loud place of the burst, a little before it
    fire = b;
  }).catch(() => { loading = false; });
}

/** The run-up of one Mosquito's minigun: plays the whirr, SPIN seconds. False while not loaded (then silent: the old sound has no run-up). */
export function miniSpin(ac, dest, t, gain, pan) {
  if (!spin) { preloadMini(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner();
  s.buffer = spin; s.playbackRate.value = 1; p.pan.value = pan;
  const from = 0.04; // the whirr starts a little in, the first moments of the file are silence
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.03); g.gain.setValueAtTime(gain, t + SPIN - 0.12); g.gain.linearRampToValueAtTime(0, t + SPIN + 0.02);
  s.connect(g); g.connect(p); p.connect(dest); s.start(t, from, SPIN + 0.02);
  return true;
}

function release(ac, v, now) {
  v.g.gain.cancelScheduledValues(now); v.g.gain.setValueAtTime(v.g.gain.value, now); v.g.gain.linearRampToValueAtTime(0, now + 0.04);
  try { v.src.stop(now + 0.05); } catch (e) { /* already stopped */ }
  const t = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner();
  t.buffer = fire; t.playbackRate.value = v.rate; g.gain.value = v.gain; p.pan.value = v.pan;
  t.connect(g); g.connect(p); p.connect(v.dest); t.start(now, tailA);
}

function tick(ac) {
  const now = ac.currentTime, late = lateBy(was, now, 0.05); was = now;
  if (late) for (const v of V) { v.last += late; v.at += late; }
  for (let i = V.length - 1; i >= 0; i--) if (now - V[i].last > HOLD) { release(ac, V[i], now); V.splice(i, 1); }
  if (!V.length) { clearInterval(timer); timer = 0; }
}

/** One round of a Mosquito at field position (x, y): keeps the voice of that group going. False while the file is not loaded (the caller then plays the old gun). */
export function miniFire(ac, dest, x, y, gain, pan) {
  preloadMini(ac);
  if (!fire) return false;
  const now = ac.currentTime;
  let v = null, best = VOICE_R;
  for (const o of V) { const d = Math.hypot(o.x - x, o.y - y); if (d < best) { best = d; v = o; } }
  let own = !!v;
  if (!v && V.length >= MAX) v = V.reduce((a, o) => (o.last < a.last ? o : a));
  if (!v) {
    const src = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(), rate = 0.98 + Math.random() * 0.04;
    src.buffer = fire; src.loop = true; src.loopStart = loopA; src.loopEnd = loopB; src.playbackRate.value = rate;
    g.gain.value = gain; p.pan.value = pan; src.connect(g); g.connect(p); p.connect(dest); src.start(now + 0.005, on);
    v = { src, g, p, x, y, last: now, at: now, rate, gain: 0, pan, dest }; V.push(v); own = true;
    if (!timer) { was = now; timer = setInterval(() => tick(ac), 50); }
  }
  const step = voiceStep(v, own, gain, now, HOLD, 0.1);
  if (step === 'skip') return true;
  v.last = now; if (step === 'keep') return true;
  v.at = now; v.x = x; v.y = y; v.gain = gain; v.pan = pan;
  v.g.gain.setTargetAtTime(gain, now, 0.06); v.p.pan.setTargetAtTime(pan, now, 0.06);
  return true;
}
