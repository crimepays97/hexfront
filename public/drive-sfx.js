// drive-sfx.js - engine drones of the vehicles (Bene 23.12.2026): one seamless 6 s loop per kind (public/audio/*-drive.wav, mono 32 kHz,
// cut from long recordings and crossfaded at the seam): Mastodon, battle tanks (Kampfpanzer, Zar), light cars (Technical, Narco pickup, boss SUV), Tigr, machete biker.
// A voice plays only while its vehicle rolls. game.js calls driveSound() every frame with the audible, moving vehicles (gain and pan from the
// screen position); at most MAX voices, each follows one vehicle, fades in and out, and the pitch rises a little with the speed.
export const KINDS = { mas: '/audio/mastodon-drive.wav', kol: '/audio/tank-drive.wav', zar: '/audio/tank-drive.wav', tec: '/audio/car-drive.wav', nar: '/audio/car-drive.wav', bsv: '/audio/car-drive.wav', tgr: '/audio/tigr-drive.wav', hmr: '/audio/tigr-drive.wav', bik: '/audio/biker-drive.wav' };
export const LEVEL = { mas: 0.45, kol: 0.38, zar: 0.38, tec: 0.3, nar: 0.3, bsv: 0.3, tgr: 0.3, hmr: 0.3, bik: 0.3 }; // loudness of each kind before distance and zoom
const MAX = 4, BUF = {};
const V = [];

/** Starts loading the recordings (called when the audio starts). */
export function preloadDrive(ac) {
  for (const f of new Set(Object.values(KINDS))) {
    if (BUF[f] !== undefined) continue;
    BUF[f] = null;
    fetch(f).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { BUF[f] = b; }).catch(() => { delete BUF[f]; });
  }
}

/** list = [{id, kind, gain, pan, rate}] of the moving, audible vehicles (loudest first). Call every frame, also with an empty list. */
export function driveSound(ac, dest, list) {
  const now = ac.currentTime;
  const want = list.filter((w) => BUF[KINDS[w.kind]]).slice(0, MAX);
  for (const w of want) {
    let v = V.find((o) => o.id === w.id);
    if (!v) {
      if (V.length >= MAX) continue;
      const buf = BUF[KINDS[w.kind]], src = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner();
      src.buffer = buf; src.loop = true; g.gain.value = 0; src.connect(g); g.connect(p); p.connect(dest);
      src.start(now, Math.random() * buf.duration);
      v = { src, g, p, id: w.id, seen: now }; V.push(v);
    }
    v.seen = now;
    v.g.gain.setTargetAtTime(w.gain, now, 0.25); v.p.pan.setTargetAtTime(w.pan, now, 0.1); v.src.playbackRate.setTargetAtTime(w.rate, now, 0.4);
  }
  for (let i = V.length - 1; i >= 0; i--) {
    const v = V[i];
    if (want.some((w) => w.id === v.id)) continue;
    v.g.gain.setTargetAtTime(0, now, 0.3); // vehicle stopped or gone: the voice fades out, then stops
    if (now - v.seen > 1.6) { try { v.src.stop(); } catch (e) { /* stopped */ } v.src.disconnect(); v.g.disconnect(); v.p.disconnect(); V.splice(i, 1); }
  }
}

