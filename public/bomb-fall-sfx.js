// bomb-fall-sfx.js - the bombs of the bomber (Bene 23.12.2026): one recording of his, a whistling bomb and its explosion (public/audio/bomb-fall.mp3, the bang
// starts at 3.1 s). Started when the bomb is dropped, as far before the bang as the bomb falls, so whistle and explosion match the picture.
const BOOM = 3.095;
let buf = null, loading = false;

/** Starts loading the recording (called when the audio starts). */
export function preloadBombFall(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/bomb-fall.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

export const bombFallReady = () => !!buf;

/** Whistle and explosion into `dest`: at time t the bomb leaves the plane, `lead` seconds later it hits. */
export function bombFall(ac, dest, t, gain, lead) {
  if (!buf) { preloadBombFall(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain(), from = Math.max(0, BOOM - lead), v = gain * (0.9 + Math.random() * 0.2);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.06); // the whistle starts in the middle: no click
  s.buffer = buf; s.connect(g); g.connect(dest); s.start(t + Math.max(0, lead - BOOM), from);
  return true;
}
