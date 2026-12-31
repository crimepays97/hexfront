// molotov-sfx.js - the impact of the Molotov thrower's bottle (Bene 19.12.2026): "The sound of a falling Molotov cocktail" (public/audio/molotov-hit.mp3, 5.5 s).
// The recording has the whistle of the fall first and the smash with the burst of flames at 1.2 s; the whistle is skipped (the bottle's flight has no sound of its own),
// playing starts at the smash and fades out over the last second. A little random pitch and loudness.
// Bene 31.12.2026: a second recording of his sounds together with it (public/audio/molotov-burst.mp3).
const START = 1.19, FADE = 1.0, BURST = { gain: 0.55, len: 4, fade: 1.2 };
let buf = null, loading = false, burst = null;

/** Starts loading the recording (called when the audio starts). */
export function preloadMolotov(ac) {
  if (!burst) fetch('/audio/molotov-burst.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { burst = b; }).catch(() => {});
  if (buf || loading) return;
  loading = true;
  fetch('/audio/molotov-hit.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

/** The smash into `dest` at time t. False while the file is not loaded (the caller then plays the old grenade sound). */
export function molotovHit(ac, dest, t, gain) {
  if (!buf) { preloadMolotov(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain(), rate = 0.95 + Math.random() * 0.1, len = (buf.duration - START) / rate;
  g.gain.setValueAtTime(gain * (0.9 + Math.random() * 0.2), t);
  g.gain.setValueAtTime(gain, t + Math.max(0, len - FADE));
  g.gain.linearRampToValueAtTime(0.0001, t + len);
  s.buffer = buf; s.playbackRate.value = rate; s.connect(g); g.connect(dest); s.start(t, START);
  if (burst) {
    const s2 = ac.createBufferSource(), g2 = ac.createGain(), end = Math.min(BURST.len, burst.duration) / rate;
    g2.gain.setValueAtTime(gain * BURST.gain, t); g2.gain.setValueAtTime(gain * BURST.gain, t + end - BURST.fade); g2.gain.linearRampToValueAtTime(0.0001, t + end);
    s2.buffer = burst; s2.playbackRate.value = rate; s2.connect(g2); g2.connect(dest); s2.start(t); s2.stop(t + end);
  }
  return true;
}
