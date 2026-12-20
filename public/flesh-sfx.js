// flesh-sfx.js - a small-calibre bullet hits a body (Bene 18.12.2026): 13 real impacts of one recording (public/audio/flesh-hits.m4a, every one
// 0.32 s, all at the same peak); one is drawn at random for every hit, never the same twice in a row.
const N = 13, SLOT = 0.32;
let buf = null, loading = false, last = -1;

/** Starts loading the recording (called when the audio starts). */
export function preloadFlesh(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/flesh-hits.m4a').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

/** One impact into `dest` at time t. False while the file is not loaded (the caller then plays nothing: the old game had no hit sound either). */
export function fleshHit(ac, dest, t, gain) {
  if (!buf) { preloadFlesh(ac); return false; }
  let k = Math.floor(Math.random() * N);
  if (k === last) k = (k + 1 + Math.floor(Math.random() * (N - 1))) % N;
  last = k;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = 0.96 + Math.random() * 0.08; g.gain.value = gain * (0.8 + Math.random() * 0.4);
  s.connect(g); g.connect(dest); s.start(t, k * SLOT, SLOT);
  return true;
}
