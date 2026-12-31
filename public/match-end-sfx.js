// match-end-sfx.js - the deep percussion hit when a match is over, for the winner and the loser alike (Bene 31.12.2026, a recording of his:
// public/audio/match-end.mp3, unchanged). game.js plays it with the banner of the end; it replaces the synthesised fanfare of the winner.
let buf = null, loading = null;

/** Starts loading the recording (called when the audio starts). */
export function preloadMatchEnd(ac) {
  loading ??= fetch('/audio/match-end.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; return b; }).catch(() => { loading = null; return null; });
  return loading;
}

/** Plays the hit into `dest`; if the file is still loading, it plays as soon as it is there, unless that is too late for the banner. */
export function matchEndHit(ac, dest, gain = 1) {
  const asked = ac.currentTime;
  const play = () => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; g.gain.value = gain; s.connect(g); g.connect(dest); s.start(); };
  if (buf) play(); else preloadMatchEnd(ac).then((b) => { if (b && ac.currentTime - asked < 1.5) play(); });
}
