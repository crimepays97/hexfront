// eli-sfx.js - the rifle of Krasny Vektor's Elite soldier (Bene 18.12.2026): ONE real AK-47 shot (public/audio/ak-shot.wav) made into a kit
// by chance: every shot gets its own pitch (+-7 %), loudness (+-15 %), brightness (a low-pass between 4.5 and 14 kHz) and, now and then (30 %),
// a faint room echo 45-90 ms behind it, so that a burst does not sound like one sample played over and over.
let buf = null, loading = false;

/** Starts loading the recording (called when the audio starts). */
export function preloadEli(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/ak-shot.wav').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

/** One rifle shot into `dest` at time t. False while the file is not loaded (the caller then plays the old sound). */
export function eliShot(ac, dest, t, gain) {
  if (!buf) { preloadEli(ac); return false; }
  const r = Math.random;
  const one = (at, g, rate, cut) => {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
    s.buffer = buf; s.playbackRate.value = rate; f.type = 'lowpass'; f.frequency.value = cut; v.gain.value = g;
    s.connect(f); f.connect(v); v.connect(dest); s.start(at);
  };
  const rate = 0.93 + r() * 0.14, g = gain * (0.85 + r() * 0.3), cut = 4500 + r() * 9500;
  one(t, g, rate, cut);
  if (r() < 0.3) one(t + 0.045 + r() * 0.045, g * 0.22, rate * 0.96, Math.min(cut, 5000)); // the room
  return true;
}
