// nuke-sfx.js - the blast of the atomic bomb (Bene 19.12.2026): one recording (public/audio/nuke-blast.mp3, 37 s, "Nuclear explosion sound effect") played at the moment
// of the impact (event `nukehit`) for every player and spectator, the same loudness wherever the camera is. The file builds up for 12 s before the blast; the blast itself
// starts at about 12.2 s, so playing starts at ONSET and the bang lands exactly on the flash. The siren while the bomb falls is the synthesised alarm (event `nuke`).
// It fades out over the last 3 s. The game speed can change how long the bomb falls, so the sound is tied to the impact, not to the drop.
let buf = null, loading = false;
export const NUKE_ONSET = 11.9, NUKE_FADE = 3;

/** Starts loading the recording (called when the audio starts). */
export function preloadNuke(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/nuke-blast.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

/** Plays the blast once into `dest`. False while the recording is not loaded yet (then the caller falls back to the synthesised booms). */
export function playNuke(ac, dest, gain = 0.5) {
  if (!buf) { preloadNuke(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime, len = buf.duration - NUKE_ONSET;
  g.gain.setValueAtTime(gain, t);
  g.gain.setValueAtTime(gain, t + Math.max(0, len - NUKE_FADE));
  g.gain.linearRampToValueAtTime(0.0001, t + len);
  s.buffer = buf; s.connect(g); g.connect(dest); s.start(t, NUKE_ONSET);
  return true;
}
