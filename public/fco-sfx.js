// fco-sfx.js - the .50 rifle of the Francotirador (Bene 26.12.2026): his recording (public/audio/fco-shot.mp3, unchanged). The file begins with over two
// seconds of silence and rumble: a shot plays from the crack (FROM) to the end of the echo (TO). Pitch ±2 % and loudness ±10 % vary.
const FROM = 2.345, TO = 4.5;
let buf = null, loading = false;

/** Starts loading the recording (called when the audio starts). */
export function preloadFco(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/fco-shot.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

/** The shot into `dest` at time t. False while the file is not loaded (the caller then plays the other sniper's sound). */
export function fcoShot(ac, dest, t, gain) {
  if (!buf) { preloadFco(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = 0.98 + Math.random() * 0.04;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain * (0.9 + Math.random() * 0.2), t + 0.004);
  s.connect(g); g.connect(dest); s.start(t, FROM, TO - FROM);
  return true;
}
