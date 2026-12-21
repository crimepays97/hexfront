// javelin-sfx.js - the Javelin (Bene 23.12.2026): the launch (public/audio/javelin-shot.mp3, "javelin firing sound #3") is the shot of the Javelin gunner, the
// flight (javelin-flight.mp3, "projectile #4") the noise of the missile shooting into the air, the hit (javelin-hit.mp3, "projectile #4") the sound when it hits its target. Any silence at the start is skipped: the first loud 2 ms of the decoded sound is found, so the launch
// starts exactly with the fire event. A little random pitch and loudness. The RPG gunner has its own recording (rpg-sfx.js).
const FILES = { shot: '/audio/javelin-shot.mp3', flight: '/audio/javelin-flight.mp3', hit: '/audio/javelin-hit.mp3' };
const bufs = {}, state = {}; // decoded sounds, 1 = loading
const onset = {};

/** Starts loading the recordings (called when the audio starts). */
export function preloadJavelin(ac) {
  for (const k in FILES) {
    if (bufs[k] || state[k]) continue;
    state[k] = 1;
    fetch(FILES[k]).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => {
      const d = b.getChannelData(0), hop = Math.round(b.sampleRate * 0.002);
      let peak = 0;
      for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
      let i = 0;
      for (; i + hop < d.length; i += hop) { let m = 0; for (let q = 0; q < hop; q++) m = Math.max(m, Math.abs(d[i + q])); if (m > peak * 0.15) break; }
      onset[k] = Math.max(0, i / b.sampleRate - 0.01);
      bufs[k] = b;
    }).catch(() => { state[k] = 0; });
  }
}

function play(k, ac, dest, t, gain) {
  if (!bufs[k]) { preloadJavelin(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = bufs[k]; s.playbackRate.value = 0.97 + Math.random() * 0.06; g.gain.value = gain * (0.9 + Math.random() * 0.2);
  s.connect(g); g.connect(dest); s.start(t, onset[k]);
  return true;
}

/** The launch into `dest` at time t. False while the file is not loaded (the caller then plays the old sound). */
export const javelinShot = (ac, dest, t, gain) => play('shot', ac, dest, t, gain);
/** The missile shooting into the air, at the launch. False while not loaded (then silent). */
export const javelinFlight = (ac, dest, t, gain) => play('flight', ac, dest, t, gain);
/** The missile hitting its target (a vehicle, a position, a building). False while not loaded (the caller then plays the old synth). */
export const javelinHit = (ac, dest, t, gain) => play('hit', ac, dest, t, gain);
/** True once the hit recording is decoded (then the old extra explosion is not layered over it). */
export const javelinHitReady = () => !!bufs.hit;
