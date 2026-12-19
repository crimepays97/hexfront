// zar-sfx.js - the Zar battle tank (Krasny Vektor, Bene 18.12.2026): one recording of a tank gun (public/audio/zar-shot.mp3, "Tank fire - Sound alerts",
// 4.9 s, 190 KB) as its shot. The loud onset is found in the decoded sound (the first loud 10 ms; the file starts with 0.15 s of near silence), so the
// shot starts exactly with the fire event. A little random pitch and loudness, so it does not sound the same every time. The other tanks keep their sound.
let buf = null, loading = false, on = 0;

/** Starts loading the recording (called when the audio starts). */
export function preloadZar(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/zar-shot.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => {
    const d = b.getChannelData(0), hop = Math.round(b.sampleRate * 0.01);
    let i = 0;
    for (; i + hop < d.length; i += hop) { let s = 0; for (let k = 0; k < hop; k++) s += d[i + k] * d[i + k]; if (Math.sqrt(s / hop) > 0.1) break; }
    on = Math.max(0, i / b.sampleRate - 0.01);
    buf = b;
  }).catch(() => { loading = false; });
}

/** The shot of the gun into `dest` at time t. False while the file is not loaded (the caller then plays the old sound). */
export function zarShot(ac, dest, t, gain) {
  if (!buf) { preloadZar(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = 0.97 + Math.random() * 0.06; g.gain.value = gain * (0.9 + Math.random() * 0.2);
  s.connect(g); g.connect(dest); s.start(t, on);
  return true;
}
