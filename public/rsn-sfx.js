// rsn-sfx.js - the Hedge sniper (Heckenschütze, Bene 23.12.2026): one shot of his recording (public/audio/rsn-shot.mp3, unchanged; since V651 the new "chunky" shot)
// for every fire event. Pitch ±3 % and loudness ±10 % vary, so that several men do not sound like one sample.
let buf = null, loading = false;

/** Starts loading the recording (called when the audio starts). */
export function preloadRsn(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/rsn-shot.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

/** The shot into `dest` at time t. False while the file is not loaded (the caller then plays the old sound). */
export function rsnShot(ac, dest, t, gain) {
  if (!buf) { preloadRsn(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = 0.97 + Math.random() * 0.06; g.gain.value = gain * (0.9 + Math.random() * 0.2);
  s.connect(g); g.connect(dest); s.start(t);
  return true;
}
