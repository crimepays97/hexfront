// zar-hit-sfx.js - the impact of the Zar's shells (Krasny Vektor, Bene 19.12.2026): the part of "Explosion Sound Effects" from 12 s on (public/audio/zar-hit.mp3, 4 s,
// 160 KB: the explosion from 12.4 s, cut at 15.9 s before the next one; three frames of lead-in so the decoder does not swallow the start). The loud onset is found in the
// decoded sound (the first loud 10 ms), so the bang falls on the hit event. A little random pitch and loudness. Other tanks keep the old synth bang (`shell`).
let buf = null, loading = false, on = 0;
const TAIL = 0.6; // seconds of fade at the end

/** Starts loading the recording (called when the audio starts). */
export function preloadZarHit(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/zar-hit.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => {
    const d = b.getChannelData(0), hop = Math.round(b.sampleRate * 0.01);
    let i = 0;
    for (; i + hop < d.length; i += hop) { let s = 0; for (let k = 0; k < hop; k++) s += d[i + k] * d[i + k]; if (Math.sqrt(s / hop) > 0.08) break; }
    on = Math.max(0, i / b.sampleRate - 0.02);
    buf = b;
  }).catch(() => { loading = false; });
}

/** The impact into `dest` at time t. False while the file is not loaded (the caller then plays the old sound). */
export function zarHit(ac, dest, t, gain) {
  if (!buf) { preloadZarHit(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain(), len = buf.duration - on, v = gain * (0.9 + Math.random() * 0.2);
  s.buffer = buf; s.playbackRate.value = 0.96 + Math.random() * 0.08;
  g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + Math.max(0, len - TAIL)); g.gain.linearRampToValueAtTime(0.0001, t + len);
  s.connect(g); g.connect(dest); s.start(t, on);
  return true;
}
