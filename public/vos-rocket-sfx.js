// vos-rocket-sfx.js - the rockets of the Vostok-7 (Bene 23.12.2026, two recordings of his): vos-rocket.mp3 = the launch, which is cut off the moment the
// rocket hits (its flight time, known at the launch), and vos-hit.mp3 = the impact, which takes over at that moment.
const BUF = {};

/** Starts loading both recordings (called when the audio starts). */
export function preloadVosRocket(ac) {
  for (const [k, url] of [['fire', '/audio/vos-rocket.mp3'], ['hit', '/audio/vos-hit.mp3']]) {
    if (BUF[k] !== undefined) continue;
    BUF[k] = null;
    fetch(url).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { BUF[k] = b; }).catch(() => { delete BUF[k]; });
  }
}

export const vosRocketReady = () => !!(BUF.fire && BUF.hit);

/** The launch into `dest` at time t; the rocket flies `flight` seconds, then the sound stops abruptly. */
export function vosLaunch(ac, dest, t, gain, flight) {
  if (!BUF.fire) { preloadVosRocket(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain(), end = t + Math.max(0.08, flight);
  s.buffer = BUF.fire; g.gain.setValueAtTime(gain, t); g.gain.setValueAtTime(gain, end - 0.015); g.gain.linearRampToValueAtTime(0.0001, end + 0.01);
  s.connect(g); g.connect(dest); s.start(t); s.stop(end + 0.02);
  return true;
}

export function vosHit(ac, dest, t, gain) {
  if (!BUF.hit) { preloadVosRocket(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = BUF.hit; s.playbackRate.value = 0.97 + Math.random() * 0.06; g.gain.value = gain * (0.9 + Math.random() * 0.2);
  s.connect(g); g.connect(dest); s.start(t);
  return true;
}
