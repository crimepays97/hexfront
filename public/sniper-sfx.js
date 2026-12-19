// sniper-sfx.js - the Terra Firma sniper (Bene 19.12.2026): one shot of "Sniper Rifle Sounds (.50 cal Included)" (public/audio/sniper-shot.mp3, the shot at 10.25 s with its
// echo until 13 s, 3 s, 120 KB, three frames of lead-in). The loud onset is found in the decoded sound, so the bang falls on the fire event. A little random pitch and
// loudness; the last 0.8 s fade out. The Ochotnik keeps his own sound.
let buf = null, loading = false, on = 0;
const TAIL = 0.8;

/** Starts loading the recording (called when the audio starts). */
export function preloadSniper(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/sniper-shot.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => {
    const d = b.getChannelData(0), hop = Math.round(b.sampleRate * 0.01);
    let i = 0;
    for (; i + hop < d.length; i += hop) { let s = 0; for (let k = 0; k < hop; k++) s += d[i + k] * d[i + k]; if (Math.sqrt(s / hop) > 0.15) break; }
    on = Math.max(0, i / b.sampleRate - 0.02);
    buf = b;
  }).catch(() => { loading = false; });
}

/** The shot into `dest` at time t. False while the file is not loaded (the caller then plays the old sound). */
export function sniperShot(ac, dest, t, gain) {
  if (!buf) { preloadSniper(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain(), len = buf.duration - on, v = gain * (0.9 + Math.random() * 0.2);
  s.buffer = buf; s.playbackRate.value = 0.97 + Math.random() * 0.06;
  g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + Math.max(0, len - TAIL)); g.gain.linearRampToValueAtTime(0.0001, t + len);
  s.connect(g); g.connect(dest); s.start(t, on);
  return true;
}
