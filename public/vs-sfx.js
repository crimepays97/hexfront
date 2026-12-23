// vs-sfx.js - the metal hit when both players are ready and the flash of the ready screen carries over into the faction pick (Bene 23.12.2026,
// a recording of his: public/audio/vs-go.mp3). flow.js calls it when the flash starts, so it falls together with the light.
let buf = null, loading = null;

/** Starts loading the recording (called when the audio starts). */
export function preloadVs(ac) {
  loading ??= fetch('/audio/vs-go.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; return b; }).catch(() => { loading = null; return null; });
  return loading;
}

/** Plays the hit into `dest`; if the file is still loading, it plays as soon as it is there, unless that is too late for the flash. */
export function vsHit(ac, dest, gain) {
  const asked = ac.currentTime;
  const play = () => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; g.gain.value = gain; s.connect(g); g.connect(dest); s.start(); };
  if (buf) play(); else preloadVs(ac).then((b) => { if (b && ac.currentTime - asked < 0.6) play(); });
}
