// tec-sfx.js - the Technical's machine gun (Bene 19.12.2026): an M2 Browning, 16 single shots of one recording (public/audio/tec-mg.m4a, every slot 0.15 s) cut
// from "M2 Browning Machine Gun sound effects" (the burst has a shot about every 147 ms, 6.8 a second). 0.15 s is also the Technical's `cd` (9 ticks), so a long
// burst sounds like one running gun. One shot per fire event, never the same twice in a row. A little random pitch and loudness.
const N = 16, SLOT = 0.15;
let buf = null, loading = false, last = -1;

/** Starts loading the recording (called when the audio starts). */
export function preloadTec(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/tec-mg.m4a').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

/** One slice of fire into `dest` at time t. False while the file is not loaded (the caller then plays the old sound). */
export function tecShot(ac, dest, t, gain) {
  if (!buf) { preloadTec(ac); return false; }
  let k = Math.floor(Math.random() * N);
  if (k === last) k = (k + 1 + Math.floor(Math.random() * (N - 1))) % N;
  last = k;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = 0.98 + Math.random() * 0.04; g.gain.value = gain * (0.9 + Math.random() * 0.2);
  s.connect(g); g.connect(dest); s.start(t, k * SLOT, SLOT);
  return true;
}
