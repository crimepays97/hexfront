// ochotnik-sfx.js - the Ochotnik, Krasny Vektor's sniper (Bene 18.12.2026): one recording (public/audio/ochotnik.m4a) of a sniper rifle: the bolt action
// (0 to 1.1 s, the reload) and the shot (from 1.1 s, 1.6 s long). The shot is played when he fires; the bolt action follows 0.9 s later, between two shots
// (he fires only every 5.5 s). A little random pitch and loudness.
const RELOAD = 1.1, SHOT = 1.6, LATE = 0.9;
let buf = null, loading = false;

/** Starts loading the recording (called when the audio starts). */
export function preloadOchotnik(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/ochotnik.m4a').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

function play(ac, dest, t, gain, from, len) {
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = 0.97 + Math.random() * 0.06; g.gain.value = gain * (0.9 + Math.random() * 0.2);
  s.connect(g); g.connect(dest); s.start(t, from, len);
}

/** The shot into `dest` at time t, and the bolt action 0.9 s later. False while the file is not loaded (the caller then plays the old sound). */
export function ochotnikShot(ac, dest, t, gain) {
  if (!buf) { preloadOchotnik(ac); return false; }
  play(ac, dest, t, gain, RELOAD, SHOT);
  play(ac, dest, t + LATE, gain * 0.6, 0, RELOAD);
  return true;
}
