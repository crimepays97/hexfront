// building-alarm-sfx.js - the sharp warning when the enemy attacks one of the player's own places that is not a dwelling: boss hideout, smugglers'
// warehouse, recruiting house, filling station, radio mast, hospital, bazaar (the warnings of alerts.js with what = 'hit'; Bene 31.12.2026, a
// recording of his: public/audio/building-alarm.mp3, unchanged). Everything else that is bad news keeps the old two beeps.
let buf = null, loading = null;

/** Starts loading the recording (called when the audio starts). */
export function preloadBuildingAlarm(ac) {
  loading ??= fetch('/audio/building-alarm.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; return b; }).catch(() => { loading = null; return null; });
  return loading;
}

/** Plays the warning into `dest`; returns false while the recording is not there (the caller beeps as before). */
export function buildingAlarm(ac, dest, gain = 1) {
  if (!buf) { preloadBuildingAlarm(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; g.gain.value = gain; s.connect(g); g.connect(dest); s.start(); return true;
}
