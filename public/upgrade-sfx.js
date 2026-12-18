// upgrade-sfx.js - the research-complete sound (Bene 18.12.2026, German only): one recording (public/audio/upgrade.wav, 2.11 s, the new file from
// `NMT _ de_upgrade.mp3`, trimmed to its start). The on-screen info panel gets a static effect at the start and at the end (static in game.js: studyDone).
let buf = null, loading = false;
export const UPGRADE_SECS = 2.11, UPGRADE_STATIC_OUT = 1.5; // the static at the end starts 0.6 s before the sound stops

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
