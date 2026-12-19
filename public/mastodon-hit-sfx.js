// mastodon-hit-sfx.js - the impact of the Mastodon's shell (Bene 19.12.2026): "Explosion sound effect - bomb sound - boom sound" (public/audio/mastodon-hit.mp3,
// 6.1 s, 277 KB). The file starts 0.24 s before the blast: the first loud 2 ms is found in the decoded sound, so the bang starts exactly with the hit.
// The last second fades out. A little random pitch and loudness. Only the Mastodon's shell uses it (key `masi`); the rocket strikes keep `masx`.
const FADE = 1.0;
let buf = null, loading = false, on = 0;

/** Starts loading the recording (called when the audio starts). */
export function preloadMastodonHit(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/mastodon-hit.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => {
    const d = b.getChannelData(0), hop = Math.round(b.sampleRate * 0.002);
    let i = 0;
    for (; i + hop < d.length; i += hop) { let m = 0; for (let k = 0; k < hop; k++) m = Math.max(m, Math.abs(d[i + k])); if (m > 0.2) break; }
    on = Math.max(0, i / b.sampleRate - 0.005);
    buf = b;
  }).catch(() => { loading = false; });
}

/** The impact into `dest` at time t. False while the file is not loaded (the caller then plays the old sound). */
export function mastodonHit(ac, dest, t, gain) {
  if (!buf) { preloadMastodonHit(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain(), rate = 0.97 + Math.random() * 0.06, len = (buf.duration - on) / rate;
  g.gain.setValueAtTime(gain * (0.9 + Math.random() * 0.2), t);
  g.gain.setValueAtTime(gain, t + Math.max(0, len - FADE));
  g.gain.linearRampToValueAtTime(0.0001, t + len);
  s.buffer = buf; s.playbackRate.value = rate; s.connect(g); g.connect(dest); s.start(t, on);
  return true;
}
