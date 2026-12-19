// kampfpanzer-sfx.js - the main battle tank of Terra Firma (unit `kol`, Bene 19.12.2026): one recording of a tank gun (public/audio/kampfpanzer-shot.mp3,
// "tank firing shot sound effect", 5.25 s, 210 KB) as its shot. The file starts with 1.2 s of near silence: the first loud 2 ms is found in the decoded sound,
// so the shot starts exactly with the fire event. A little random pitch and loudness. The Zar has its own recording (zar-sfx.js); the anti-tank gun and the
// others keep the synth.
let buf = null, loading = false, on = 0;

/** Starts loading the recording (called when the audio starts). */
export function preloadKampfpanzer(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/kampfpanzer-shot.mp3').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => {
    const d = b.getChannelData(0), hop = Math.round(b.sampleRate * 0.002);
    let i = 0;
    for (; i + hop < d.length; i += hop) { let m = 0; for (let k = 0; k < hop; k++) m = Math.max(m, Math.abs(d[i + k])); if (m > 0.2) break; }
    on = Math.max(0, i / b.sampleRate - 0.005);
    buf = b;
  }).catch(() => { loading = false; });
}

/** The shot of the gun into `dest` at time t. False while the file is not loaded (the caller then plays the old sound). */
export function kampfpanzerShot(ac, dest, t, gain) {
  if (!buf) { preloadKampfpanzer(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = 0.97 + Math.random() * 0.06; g.gain.value = gain * (0.9 + Math.random() * 0.2);
  s.connect(g); g.connect(dest); s.start(t, on);
  return true;
}
