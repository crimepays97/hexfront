// death-sfx.js - the cry of a soldier who is killed (Bene 23.12.2026): a kit of six short recordings (public/audio/death-kit.wav, mono 32 kHz,
// cut from two AI-made files, 0.25 to 1.8 s each, one after the other; OFFS = [start, length] in seconds). One is drawn at random for every kill,
// never the same twice in a row, with a little random pitch and loudness. Only kills play it (the `death` event), not a soldier whose life ran out.
const OFFS = [[0, 0.25], [0.3, 1.18], [1.53, 1.76], [3.34, 0.72], [4.11, 0.44], [4.6, 1.37]];
let buf = null, loading = false, last = -1;

/** Starts loading the recording (called when the audio starts). */
export function preloadDeath(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/death-kit.wav').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

/** One cry into `dest` at time t. False while the file is not loaded (the caller then plays the old synthesised one). */
export function deathCry(ac, dest, t, gain) {
  if (!buf) { preloadDeath(ac); return false; }
  let k = Math.floor(Math.random() * OFFS.length);
  if (k === last) k = (k + 1 + Math.floor(Math.random() * (OFFS.length - 1))) % OFFS.length;
  last = k;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = 0.94 + Math.random() * 0.12; g.gain.value = gain * (0.8 + Math.random() * 0.4);
  s.connect(g); g.connect(dest); s.start(t, OFFS[k][0], OFFS[k][1]);
  return true;
}
