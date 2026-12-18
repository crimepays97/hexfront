// mortar-sfx.js - the artillery emplacement (Bene 18.12.2026): one recording (public/audio/mortar.mp3, cut from "MORTAR FIRE INCOMING SOUND
// EFFECT", 245 KB) in three pieces: the launch (the pop of the tube), the falling shell (the whistle) and the bang. The bang is played on the impact
// event, so its loud onset falls on the explosion on the screen; the whistle is placed so that it ends exactly there: it starts `T - FALL` seconds after
// the shot, or, when the flight is shorter than the whistle, in the middle of it. The positions in the file are found in the decoded sound itself
// (the first loud onset), so a decoder that adds or trims a few milliseconds does not shift them.
const POP = -2.55, FALL = 1.9, TAIL = 2.9; // seconds from the onset of the bang: the pop of the launch, the length of the whistle, the length of the bang
let buf = null, loading = false, onset = 0;

/** Starts loading the recording (called when the audio starts). */
export function preloadMortar(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/mortar.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => {
    const d = b.getChannelData(0), hop = Math.round(b.sampleRate * 0.01);
    let i = Math.round(b.sampleRate * 1.5);
    for (; i + hop < d.length; i += hop) { let s = 0; for (let k = 0; k < hop; k++) s += d[i + k] * d[i + k]; if (Math.sqrt(s / hop) > 0.25) break; } // the first loud 10 ms after the quiet whistle
    onset = Math.max(0, i / b.sampleRate - 0.03); // the loud part rises over about 50 ms
    buf = b;
  }).catch(() => { loading = false; });
}

function play(ac, dest, t, gain, from, len, fade = 0.03) {
  if (!buf) { preloadMortar(ac); return false; }
  from = Math.max(0, from); len = Math.min(len, buf.duration - from);
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf;
  const v = gain * (0.92 + Math.random() * 0.16);
  g.gain.setValueAtTime(v, t);
  g.gain.setValueAtTime(v, t + Math.max(0, len - fade));
  g.gain.linearRampToValueAtTime(0.0001, t + len);
  s.connect(g); g.connect(dest); s.start(t, from, len);
  return true;
}

/** The shot: the pop of the tube. False while the file is not loaded (the caller then plays the old sound). */
export const mortarFire = (ac, dest, t, gain) => play(ac, dest, t, gain, onset + POP - 0.05, 0.6, 0.12);
/** The falling shell, `T` seconds long in all: the whistle ends with the flight. */
export function mortarFall(ac, dest, t, gain, T) {
  const len = Math.min(FALL, Math.max(0.4, T));
  return play(ac, dest, t + Math.max(0, T - FALL), gain, onset - len, len, 0.02);
}
/** The impact: the loud onset of the bang falls on `t`. */
export const mortarBang = (ac, dest, t, gain) => play(ac, dest, t, gain, onset - 0.02, TAIL, 0.4);
