// humr-sfx.js - the HUM-R's gun (Bene 23.12.2026): an autocannon recording of his, the slower second half, cut into 16 single shots (public/audio/humr-mg.wav,
// every slot 0.125 s: the recording fires about every 0.124 s, the HUM-R every 7.5 ticks = 0.125 s). One shot per fire event, so sight and sound run together.
const N = 16, SLOT = 0.125;
let buf = null, loading = false, last = -1;

/** Starts loading the recording (called when the audio starts). */
export function preloadHumr(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/humr-mg.wav').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

/** One shot into `dest` at time t: in the order of the recording, so a burst sounds like it. False while the file is not loaded. */
export function humrShot(ac, dest, t, gain) {
  if (!buf) { preloadHumr(ac); return false; }
  last = (last + 1) % N;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; g.gain.value = gain * (0.92 + Math.random() * 0.16);
  s.connect(g); g.connect(dest); s.start(t, last * SLOT, SLOT);
  return true;
}
