// tigr-sfx.js - the Tigr's machine gun (Bene 18.12.2026): a Browning M1919A4 in eight slices of one recording (public/audio/tigr-mg.wav, every slice 0.4 s
// of continuous fire, about three shots, cut at a shot). One slice per fire event (the Tigr fires every 0.35 s), never the same twice in a row, so a long
// burst sounds like one running gun. A little random pitch and loudness.
const N = 8, SLOT = 0.4;
let buf = null, loading = false, last = -1;

/** Starts loading the recording (called when the audio starts). */
export function preloadTigr(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/tigr-mg.wav').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

/** One slice of fire into `dest` at time t. False while the file is not loaded (the caller then plays the old sound). */
export function tigrShot(ac, dest, t, gain) {
  if (!buf) { preloadTigr(ac); return false; }
  let k = Math.floor(Math.random() * N);
  if (k === last) k = (k + 1 + Math.floor(Math.random() * (N - 1))) % N;
  last = k;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = 0.97 + Math.random() * 0.06; g.gain.value = gain * (0.9 + Math.random() * 0.2);
  s.connect(g); g.connect(dest); s.start(t, k * SLOT, SLOT);
  return true;
}
