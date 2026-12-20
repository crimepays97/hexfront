// shock-sfx.js - the ringing in the ears after an atomic bomb (Bene 19.12.2026): one recording (public/audio/shell-shock.m4a, the first 6 s of "Shell Shocked 2 SOUND EFFECT" as mono 16-bit, shortened by Bene), played for every player and spectator at the moment of the blast (event `nukehit`), the same loudness wherever the camera is. It fades out over the last 2.5 s.
let buf = null, loading = false;
export const SHOCK_FADE = 2.5;

/** Starts loading the recording (called when the audio starts). */
export function preloadShock(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/shell-shock.m4a').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

/** Plays the ringing once into `dest`. False while the recording is not loaded yet (then nothing plays). */
export function playShock(ac, dest, gain = 0.6) { /* 0.28 was about as loud as the very first version; Bene 19.12.: louder now that the real explosion (nuke-sfx.js) plays at the same time */
  if (!buf) { preloadShock(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime, len = buf.duration;
  g.gain.setValueAtTime(gain, t);
  g.gain.setValueAtTime(gain, t + Math.max(0, len - SHOCK_FADE));
  g.gain.linearRampToValueAtTime(0.0001, t + len);
  s.buffer = buf; s.connect(g); g.connect(dest); s.start(t);
  return true;
}
