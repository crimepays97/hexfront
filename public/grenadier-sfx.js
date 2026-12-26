// grenadier-sfx.js - the Grenadier (Bene 26.12.2026): the shot of his launcher (public/audio/gl-shot.mp3, cut from "Grenade Launcher Fire Sound Effect") and three
// bursts of his grenade (gl-hit1..3.mp3, cut from "Grenade Explosion Sound (Mp3 Pack)", the three after second 27). Never the same burst twice in a row;
// pitch and loudness vary a little. The files begin with a short silence (an mp3 is cut in whole frames), `at` skips it.
const SHOT = { file: '/audio/gl-shot.mp3', at: 0.172, loud: 0.6 };
const HITS = [{ file: '/audio/gl-hit1.mp3', at: 0.175, loud: 1.3 }, { file: '/audio/gl-hit2.mp3', at: 0.13, loud: 1.15 }, { file: '/audio/gl-hit3.mp3', at: 0.19, loud: 1.2 }];
let last = -1;

/** Starts loading the recordings (called when the audio starts). */
export function preloadGrenadier(ac) {
  for (const c of [SHOT, ...HITS]) {
    if (c.buf || c.loading) continue;
    c.loading = true;
    fetch(c.file).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { c.buf = b; }).catch(() => { c.loading = false; });
  }
}
function play(ac, dest, t, gain, c) {
  if (!c.buf) { preloadGrenadier(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = c.buf; s.playbackRate.value = 0.95 + Math.random() * 0.1; g.gain.value = gain * c.loud * (0.9 + Math.random() * 0.2);
  s.connect(g); g.connect(dest); s.start(t, c.at);
  return true;
}
/** One shot into `dest` at time t. False while the file is not loaded (the caller then plays the synthetic one). */
export const grenadierShot = (ac, dest, t, gain) => play(ac, dest, t, gain, SHOT);
/** The burst of a grenade, one of three. False while the file is not loaded. */
export function grenadierHit(ac, dest, t, gain) {
  let k = Math.floor(Math.random() * HITS.length); if (k === last) k = (k + 1) % HITS.length;
  last = k;
  return play(ac, dest, t, gain, HITS[k]);
}
