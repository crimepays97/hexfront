// m16-sfx.js - the assault soldier's rifle (Terra Firma's Sturmsoldat, Bene 18.12.2026): nine real M16 shots of one recording
// (public/audio/m16-shots.wav, every slot 0.55 s, each shot at the same peak, the ones that were cut short in the recording have
// a shorter ring). One is drawn at random for every shot, never the same twice in a row, with a little random pitch and loudness.
const N = 9, SLOT = 0.55;
let buf = null, loading = false, last = -1;

/** Starts loading the recording (called when the audio starts). */
export function preloadM16(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/m16-shots.wav').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

/** One rifle shot into `dest` at time t. False while the file is not loaded (the caller then plays the old sound). */
export function m16Shot(ac, dest, t, gain) {
  if (!buf) { preloadM16(ac); return false; }
  let k = Math.floor(Math.random() * N);
  if (k === last) k = (k + 1 + Math.floor(Math.random() * (N - 1))) % N;
  last = k;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = 0.96 + Math.random() * 0.08; g.gain.value = gain * (0.85 + Math.random() * 0.3);
  s.connect(g); g.connect(dest); s.start(t, k * SLOT, SLOT);
  return true;
}
