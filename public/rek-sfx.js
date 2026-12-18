// rek-sfx.js - the recruit squad's rifle (Krasny Vektor's Rekruten-Trupp, Bene 18.12.2026): the first four semi-automatic shots of an AK-74 recording
// (public/audio/rek-shots.wav, every slot 0.85 s, each shot at the same peak). One is drawn at random for every shot, never the same twice in a row; with only
// four shots there is more random pitch (+-6 %) and loudness than in the other kits, so a squad does not sound like a loop.
const N = 4, SLOT = 0.85;
let buf = null, loading = false, last = -1;

/** Starts loading the recording (called when the audio starts). */
export function preloadRek(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/rek-shots.wav').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

/** One rifle shot into `dest` at time t. False while the file is not loaded (the caller then plays the old sound). */
export function rekShot(ac, dest, t, gain) {
  if (!buf) { preloadRek(ac); return false; }
  let k = Math.floor(Math.random() * N);
  if (k === last) k = (k + 1 + Math.floor(Math.random() * (N - 1))) % N;
  last = k;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = 0.94 + Math.random() * 0.12; g.gain.value = gain * (0.85 + Math.random() * 0.3);
  s.connect(g); g.connect(dest); s.start(t, k * SLOT, SLOT);
  return true;
}
