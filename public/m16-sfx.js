// m16-sfx.js - the assault soldier's rifle (Terra Firma's Sturmsoldat, Bene 18.12.2026): eight real M16 shots of one recording (nine slots in the file, the first one is a bare tone and is skipped)
// (public/audio/m16-shots.m4a, every slot 0.55 s, each shot at the same peak, the ones that were cut short in the recording have
// a shorter ring). One is drawn at random for every shot, never the same twice in a row, with a little random pitch and loudness.
const N = 8, SLOT = 0.55, FIRST = 1; // slot 0 of the file is not a shot but a clean ~140 Hz tone (the dull hum Bene heard, 19.12.2026): never played, the 8 real shots are slots 1..8
let buf = null, loading = false, last = -1;

/** Starts loading the recording (called when the audio starts). */
export function preloadM16(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/m16-shots.m4a').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

/** One rifle shot into `dest` at time t. False while the file is not loaded (the caller then plays the old sound). */
export function m16Shot(ac, dest, t, gain) {
  if (!buf) { preloadM16(ac); return false; }
  let k = Math.floor(Math.random() * N);
  if (k === last) k = (k + 1 + Math.floor(Math.random() * (N - 1))) % N;
  last = k;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = 0.96 + Math.random() * 0.08; g.gain.value = gain * (0.85 + Math.random() * 0.3);
  s.connect(g); g.connect(dest); s.start(t, (FIRST + k) * SLOT, SLOT);
  return true;
}
