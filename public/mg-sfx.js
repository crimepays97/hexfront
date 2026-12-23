// mg-sfx.js - the machine-gun nests (Bene 18.12.2026): one real shot, the LAST shot of the recording "Browning M1919A4 machine gun sound effects"
// (public/audio/m1919-shot.mp3, 0.8 s with its room echo, cut at a frame boundary from 10.19 s of the source; the source file is not in the repo).
// Played for `mg` on level 2 (level 1 and 3 have their own loops, autogun-sfx.js) and for `mgx` (the fortified nests of the start). One slice per fire event,
// so a burst is the same gun again and again; only a very little random pitch and loudness, so it does not sound like a machine.
let buf = null, loading = false;

/** Starts loading the recording (called when the audio starts). */
export function preloadMg(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/m1919-shot.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

/** One shot into `dest` at time t. False while the file is not loaded (the caller then plays the old sound). */
export function mgShot(ac, dest, t, gain) {
  if (!buf) { preloadMg(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = 0.98 + Math.random() * 0.04;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain * (0.92 + Math.random() * 0.16), t + 0.004);
  s.connect(g); g.connect(dest); s.start(t);
  return true;
}
