// ak-sfx.js - the rifle of the assault trooper (Terra Magnum's Sturmsoldat, Bene 26.12.2026): one single shot (public/audio/ak-shot.mp3), and on level III,
// with his new rifle, a big cinematic one (ak3-shot.mp3). Both files are Bene's, unchanged. They replaced the M16 recording.
// Pitch ±3 % and loudness ±12 % vary, so that a squad does not sound like one sample.
const FILES = { ak: '/audio/ak-shot.mp3', ak3: '/audio/ak3-shot.mp3' }, LOUD = { ak: 1.45, ak3: 1.2 }; // LOUD: brings both to the level of the other rifles
const buf = {}, loading = {};

/** Starts loading the recordings (called when the audio starts). */
export function preloadAk(ac) {
  for (const k of Object.keys(FILES)) {
    if (buf[k] || loading[k]) continue;
    loading[k] = true;
    fetch(FILES[k]).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf[k] = b; }).catch(() => { loading[k] = false; });
  }
}

/** One shot into `dest` at time t; kind 'ak' or 'ak3' (level III). False while the file is not loaded (the caller then plays the synthetic one). */
export function akShot(ac, dest, t, gain, kind = 'ak') {
  if (!buf[kind]) { preloadAk(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf[kind]; s.playbackRate.value = 0.97 + Math.random() * 0.06; g.gain.value = gain * LOUD[kind] * (0.88 + Math.random() * 0.24);
  s.connect(g); g.connect(dest); s.start(t);
  return true;
}
