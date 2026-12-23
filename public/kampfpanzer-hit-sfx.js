// kampfpanzer-hit-sfx.js - the impact of the battle tank's shells (Terra Firma, `kol`; Bene 23.12.2026): his recording of a high explosive round
// (public/audio/kpz-hit.mp3, the bang at the very start). The first loud 2 ms is found in the decoded sound, so the bang falls on the hit event; it fades out
// after 2.5 s. A little random pitch and loudness.
let buf = null, loading = false, on = 0;
const LEN = 3.5, TAIL = 1.5;

/** Starts loading the recording (called when the audio starts). */
export function preloadKpzHit(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/kpz-hit.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => {
    const d = b.getChannelData(0), hop = Math.round(b.sampleRate * 0.002);
    let i = 0;
    for (; i + hop < d.length; i += hop) { let m = 0; for (let k = 0; k < hop; k++) m = Math.max(m, Math.abs(d[i + k])); if (m > 0.15) break; }
    on = Math.max(0, i / b.sampleRate - 0.005);
    buf = b;
  }).catch(() => { loading = false; });
}

/** The impact into `dest` at time t. False while the file is not loaded (the caller then plays the old sound). */
export function kpzHit(ac, dest, t, gain) {
  if (!buf) { preloadKpzHit(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain(), v = gain * (0.9 + Math.random() * 0.2);
  s.buffer = buf; s.playbackRate.value = 0.96 + Math.random() * 0.08;
  g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + LEN - TAIL); g.gain.linearRampToValueAtTime(0.0001, t + LEN);
  s.connect(g); g.connect(dest); s.start(t, on); s.stop(t + LEN);
  return true;
}
