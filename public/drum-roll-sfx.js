// drum-roll-sfx.js - the drum roll, the back part of a recording of Bene's (31.12.2026, public/audio/drum-roll.mp3, unchanged): the last second of the
// roll, the two strokes that end it and their ring. The front of the file is left out when playing.
export const ROLL = { from: 2.1, to: 4.2, fade: 0.25 }; // seconds in the recording; the roll swells in over `fade`. Chosen by the AI.
let buf = null, loading = null;

/** Starts loading the recording (called when the audio starts). */
export function preloadDrumRoll(ac) {
  loading ??= fetch('/audio/drum-roll.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; return b; }).catch(() => { loading = null; return null; });
  return loading;
}

/** Plays the roll into `dest`; if the file is still loading, it plays as soon as it is there. */
export function drumRoll(ac, dest, gain = 1) {
  const asked = ac.currentTime;
  const play = () => {
    const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; s.buffer = buf;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + ROLL.fade); s.connect(g); g.connect(dest); s.start(t, ROLL.from, ROLL.to - ROLL.from);
  };
  if (buf) play(); else preloadDrumRoll(ac).then((b) => { if (b && ac.currentTime - asked < 1.5) play(); });
}
