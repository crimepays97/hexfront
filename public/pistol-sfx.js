// pistol-sfx.js - the pistol's gun (Bene 18.12.2026): six real shots of one recording (public/audio/pistol-shots.wav, every shot 0.42 s, all
// at the same peak; V647: four of the former ten slots were clicks or a late, cut-off shot), one drawn at random for every shot of the racketeer, the smuggler, the boss and the tunnel digger. The same one never twice in a row.
const N = 6, SLOT = 0.42;
let buf = null, loading = false, last = -1;

/** Starts loading the recording (called when the audio starts). */
export function preloadPistol(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/pistol-shots.wav').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

/** One pistol shot into `dest` (a gain/panner of the caller) at time t. False while the file is not loaded (the caller then synthesises). */
export function pistolShot(ac, dest, t, gain) {
  if (!buf) { preloadPistol(ac); return false; }
  let k = Math.floor(Math.random() * N);
  if (k === last) k = (k + 1 + Math.floor(Math.random() * (N - 1))) % N;
  last = k;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = 0.97 + Math.random() * 0.07; g.gain.value = gain * (0.85 + Math.random() * 0.3);
  s.connect(g); g.connect(dest); s.start(t, k * SLOT, SLOT);
  return true;
}
