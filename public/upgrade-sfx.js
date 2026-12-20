// upgrade-sfx.js - the research-complete sound (Bene 18.12.2026 German, 19.12.2026 English): one recording per language
// (public/audio/upgrade.m4a, 2.11 s, German, from `NMT _ de_upgrade.mp3`; public/audio/upgrade-en.m4a, 1.86 s, English, from `NMT _ voice lines UPGRADE COMPLETE.mp3`,
// trimmed to its start and raised to the loudness of the German one, the original was 28 dB quieter). Every other language gets the English one.
// The on-screen info panel gets a static effect at the start and at the end (static in game.js: studyDone), timed to the length of the recording.
const FILES = { de: '/audio/upgrade.m4a', en: '/audio/upgrade-en.m4a' }, buf = {}, loading = {};
export const UPGRADE_LEN = { de: 2.11, en: 1.86 }; // seconds of each recording
export const upgradeKey = (lang) => (lang === 'de' ? 'de' : 'en');
/** How long the sound of this language runs, and when its static at the end starts (0.6 s before it stops). */
export const upgradeSecs = (lang) => UPGRADE_LEN[upgradeKey(lang)];
export const upgradeStaticOut = (lang) => upgradeSecs(lang) - 0.6;

/** Starts loading the recordings (called when the audio starts). */
export function preloadUpgrade(ac) {
  for (const k of Object.keys(FILES)) {
    if (buf[k] || loading[k]) continue;
    loading[k] = true;
    fetch(FILES[k]).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf[k] = b; }).catch(() => { loading[k] = false; });
  }
}

/** Plays the recording of the language once into `dest`. False while it is not loaded yet (then nothing plays). */
export function playUpgrade(ac, dest, gain = 0.8, lang = 'de') {
  const k = upgradeKey(lang);
  if (!buf[k]) { preloadUpgrade(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain();
  g.gain.value = gain;
  s.buffer = buf[k]; s.connect(g); g.connect(dest); s.start();
  return true;
}
