// rpg-sfx.js - the RPG gunner (Krasny Vektor, Bene 18.12.2026): one recording (public/audio/rpg.wav) of a rocket launcher: the launch (0 to 0.9 s) and
// the burst of the shell (from 0.9 s, 1.7 s long). The launch is the shot of the gunner; the burst is the impact when the rocket hits a vehicle or a building.
// A little random pitch and loudness so it does not sound the same every time.
const LAUNCH = 0.9, BURST = 1.7;
let buf = null, loading = false;

/** Starts loading the recording (called when the audio starts). */
export function preloadRpg(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/rpg.wav').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

function play(ac, dest, t, gain, from, len, pitch) {
  if (!buf) { preloadRpg(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = pitch * (0.96 + Math.random() * 0.08); g.gain.value = gain * (0.88 + Math.random() * 0.24);
  s.connect(g); g.connect(dest); s.start(t, from, len);
  return true;
}

/** The launch of the rocket into `dest` at time t. False while the file is not loaded (the caller then plays the old sound). */
export const rpgFire = (ac, dest, t, gain) => play(ac, dest, t, gain, 0, LAUNCH, 1);
/** The burst of the shell: the impact on a vehicle or a building. */
export const rpgBoom = (ac, dest, t, gain) => play(ac, dest, t, gain, LAUNCH, BURST, 1);
