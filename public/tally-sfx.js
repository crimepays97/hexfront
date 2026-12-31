// tally-sfx.js - the counting of the briefing at the end of a match (tally.js: the line runs over the field and every unit and house is added up), built
// from a recording of Bene's (31.12.2026, public/audio/tally-count.mp3: seven short beeps in a row). Each beep is cut out where it sounds and one is
// played for every count; the value of what is counted raises the pitch a little, as the old synthetic blip did.
import { trim } from './radio-sfx.js';

let buf = null, loading = null, cuts = [], last = -1;

/** Where the beeps of the recording lie: [start, length] in seconds, from its loudness in steps of 5 ms. A gap of 20 ms ends a beep. Pure, for the test. */
export function beeps(d, rate) {
  const W = Math.round(rate * 0.005), env = []; let pk = 0;
  for (let i = 0; i < d.length; i += W) { let s = 0; for (let j = i; j < Math.min(d.length, i + W); j++) s += d[j] * d[j]; env.push(Math.sqrt(s / W)); pk = Math.max(pk, env[env.length - 1]); }
  const on = env.map((v) => v > pk * 0.12), out = []; let a = -1, quiet = 0;
  for (let i = 0; i <= on.length; i++) {
    if (on[i]) { if (a < 0) a = i; quiet = 0; } else if (a >= 0 && (++quiet >= 4 || i === on.length)) { const b = i - quiet + 1; if (b - a >= 2) out.push([Math.max(0, a * 0.005 - 0.003), (b - a) * 0.005 + 0.012]); a = -1; quiet = 0; }
  }
  return out;
}
/** How much higher a count of value k (0..1) sounds: three steps, as before. */
export const pitchOf = (k) => (k > 0.9 ? 1.26 : k > 0.7 ? 1.12 : 1);

/** Starts loading the recording (called when the audio starts). */
export function preloadTally(ac) {
  loading ??= fetch('/audio/tally-count.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { cuts = beeps(b.getChannelData(0), b.sampleRate); buf = b; return b; }).catch(() => { loading = null; return null; });
  return loading;
}
/** One beep for a count of value k into `dest`, never the same cut twice in a row. Returns false while the recording is not there (the caller blips as before). */
export function tallyCount(ac, dest, k, gain = 0.5) {
  if (!buf || !cuts.length) { preloadTally(ac); return false; }
  let i = Math.floor(Math.random() * cuts.length); if (i === last && cuts.length > 1) i = (i + 1) % cuts.length; last = i;
  const [at, len] = cuts[i], s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; s.buffer = buf; s.playbackRate.value = pitchOf(k);
  g.gain.setValueAtTime(gain, t); g.gain.setValueAtTime(gain, t + len * 0.8 / s.playbackRate.value); g.gain.linearRampToValueAtTime(0, t + len / s.playbackRate.value);
  s.connect(g); g.connect(dest); s.start(t, at, len); return true;
}

// The bonus that is booked at the end of the count (the town, the breakthrough): a signal of Bene's (31.12.2026, public/audio/tally-bonus.mp3, unchanged).
let bonus = null, bonusLoading = null, lead = 0, level = 1;
/** Starts loading it (called when the audio starts). */
export function preloadTallyBonus(ac) {
  bonusLoading ??= fetch('/audio/tally-bonus.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { [lead, level] = trim(b.getChannelData(0), b.sampleRate); return (bonus = b); }).catch(() => { bonusLoading = null; return null; });
  return bonusLoading;
}
/** Plays it into `dest`; returns false while the recording is not there (the caller sounds the old synthetic one). */
export function tallyBonus(ac, dest, gain = 0.8) {
  if (!bonus) { preloadTallyBonus(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bonus; g.gain.value = gain * level; s.connect(g); g.connect(dest); s.start(0, lead); return true;
}
