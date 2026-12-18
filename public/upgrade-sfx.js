// upgrade-sfx.js - the research-complete sound (Bene 18.12.2026, German only): one recording (public/audio/upgrade.wav, 13.8 s): a radio squelch at the start
// (0 to 1.5 s), the upgrade sound, and a radio squelch at the end (from about 11.5 s). The on-screen info panel fades in and out with the squelches
// (static in game.js: studyDone), so the sound and the picture start and stop together.
let buf = null, loading = false;
export const UPGRADE_SECS = 13.77, UPGRADE_STATIC_OUT = 11.5;

/** Starts loading the recording (called when the audio starts). */
export function preloadUpgrade(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/upgrade.wav').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

/** Plays the recording once into `dest`. False while it is not loaded yet (then nothing plays). */
export function playUpgrade(ac, dest, gain = 0.8) {
  if (!buf) { preloadUpgrade(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain();
  g.gain.value = gain;
  s.buffer = buf; s.connect(g); g.connect(dest); s.start();
  return true;
}
