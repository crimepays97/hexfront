// babushka-sfx.js - the launch of a Babushka rocket (Krasny Vektor's rocket truck, Bene 20.12.2026): a sound kit of thirteen launches of a Katyusha, cut from
// "CoH2 Katyusha Firing Sounds.mp3" (public/audio/babushka-rockets.wav: 13 slots of 2.0 s, mono, 22.05 kHz, each from the ignition on, with a short fade in and a fade out).
// Every rocket of a salvo gets the next sound of the kit, so the 16 rockets of one volley (0.25 s apart) are 13 different launches and then the first three again, and the sounds
// run into each other like the real thing. The kit starts at a random slot for every new salvo (a pause of 1.5 s or more between two launches); two trucks firing together share the counter.
const N = 13, SLOT = 2.0;
let buf = null, loading = false, idx = 0, lastT = -9;

/** Starts loading the kit (called when the audio starts). */
export function preloadBabushka(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/babushka-rockets.wav').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

/** One rocket launch into `dest` at time t. False while the kit is not loaded (the caller then plays the old rocket sound). */
export function babushkaRocket(ac, dest, t, gain) {
  if (!buf) { preloadBabushka(ac); return false; }
  if (t - lastT > 1.5) idx = Math.floor(Math.random() * N); else idx = (idx + 1) % N;
  lastT = t;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = 0.97 + Math.random() * 0.06; g.gain.value = gain * (0.9 + Math.random() * 0.2);
  s.connect(g); g.connect(dest); s.start(t, idx * SLOT, SLOT);
  return true;
}
