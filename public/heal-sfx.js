// heal-sfx.js - the soft pulsing hum of the healing beam (Bene 01.01.2027): one seamless 4 s loop (public/audio/heal-beam.wav, computed, no recording).
// A voice runs as long as its ambulance heals; game.js calls healSound() every frame with the audible ambulances (loudest first), also with an empty list.
const FILE = '/audio/heal-beam.wav', MAX = 3, V = new Map(); // id of the ambulance -> its voice
let BUF;

export function preloadHeal(ac) {
  if (BUF !== undefined) return;
  BUF = null;
  fetch(FILE).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { BUF = b; }).catch(() => { BUF = undefined; });
}

/** list = [{ id, gain, pan, n }]: n = how many units it heals at once (two sound a little fuller and higher). */
export function healSound(ac, dest, list) {
  if (!BUF) return;
  const now = ac.currentTime, want = new Map(list.slice(0, MAX).map((w) => [w.id, w]));
  for (const w of want.values()) {
    let v = V.get(w.id);
    if (!v) {
      const src = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner();
      src.buffer = BUF; src.loop = true; g.gain.value = 0; src.connect(g); g.connect(p); p.connect(dest); src.start(now, (w.id * 0.37) % BUF.duration);
      V.set(w.id, v = { src, g, p });
    }
    v.off = 0; v.g.gain.setTargetAtTime(w.gain * (w.n > 1 ? 1.2 : 1), now, 0.12); v.p.pan.setTargetAtTime(w.pan, now, 0.1); v.src.playbackRate.setTargetAtTime(w.n > 1 ? 1.06 : 1, now, 0.15);
  }
  for (const [id, v] of V) {
    if (want.has(id)) continue;
    if (!v.off) { v.off = now; v.g.gain.setTargetAtTime(0, now, 0.12); } // healed, out of reach or destroyed: it fades out, then the voice goes
    else if (now - v.off > 0.8) { v.src.stop(); v.src.disconnect(); v.g.disconnect(); v.p.disconnect(); V.delete(id); }
  }
}
