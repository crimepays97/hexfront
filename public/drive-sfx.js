// drive-sfx.js - engine drones of the vehicles (Bene 23.12.2026): one seamless 6 s loop per kind (public/audio/*-drive.wav, mono 32 kHz,
// cut from long recordings and crossfaded at the seam): Mastodon, battle tanks (Kampfpanzer, Zar), light cars (Technical, Narco pickup, boss SUV), Tigr, machete biker.
// A voice plays only while its vehicle rolls. game.js calls driveSound() every frame with the audible, moving vehicles (gain and pan from the
// screen position); at most MAX voices, each follows one vehicle, fades in and out, and the pitch rises a little with the speed.
// Bene 23.12.2026 (V612): three jeep recordings of his for the light and wheeled vehicles (jeep-drive1 deepest, 3 brightest) and a new one for the biker.
const J1 = '/audio/jeep-drive1.wav', J2 = '/audio/jeep-drive2.wav', J3 = '/audio/jeep-drive3.wav';
export const KINDS = { mas: '/audio/mastodon-drive.wav', kol: '/audio/tank-drive.wav', zar: '/audio/tank-drive.wav', plz: '/audio/tank-drive.wav', shm: '/audio/tank-drive.wav', dro: '/audio/heli-rotor.wav', dhe: '/audio/heli-rotor.wav', vos: '/audio/heli-rotor.wav', hal: '/audio/heli-rotor.wav', tec: J3, nar: J3, bsv: '/audio/car-drive.wav', tgr: J2, hmr: J2, med: J2, mini: J1, btr: J1, bab: J1, dar: J1, bik: '/audio/biker-drive.wav' };
export const LEVEL = { mas: 0.63, kol: 0.53, zar: 0.53, plz: 0.53, shm: 0.53, tec: 0.42, nar: 0.42, bsv: 0.42, tgr: 0.42, hmr: 0.42, med: 0.42, mini: 0.5, btr: 0.5, bab: 0.5, dar: 0.5, bik: 0.42, dro: 0.56, dhe: 0.48, vos: 0.63, hal: 0.56 }; // loudness of each kind before distance and zoom (V645: all 40 % up)
/** Helicopters (Bene 23.12.2026): their rotor is heard also while they hover. */
export const HOVER = { dro: 1, dhe: 1, vos: 1, hal: 1 };
/** The machete biker's engine howls up with the throttle (Bene 23.12.2026, V664): from his marching pace (245) to his top speed the recording is
 *  played up to 75 % higher and 35 % louder, and it falls again as he brakes. speed: field units per second on the picture. */
export function bikeRev(speed) {
  const k = Math.max(0, Math.min(1, (speed - 250) / 250));
  return { rate: 0.94 + 0.06 * Math.min(1, speed / 150) + 0.75 * k, gain: 1 + 0.35 * k };
}
const MAX = 5, BUF = {};
const V = [];

/** Starts loading the recordings (called when the audio starts). */
export function preloadDrive(ac) {
  for (const f of new Set(Object.values(KINDS))) {
    if (BUF[f] !== undefined) continue;
    BUF[f] = null;
    fetch(f).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { BUF[f] = b; }).catch(() => { delete BUF[f]; });
  }
}

/** list = [{id, kind, gain, pan, rate, tau?}] (tau: how quickly the pitch follows, 0.4 s if left out) of the moving, audible vehicles (loudest first). Call every frame, also with an empty list. */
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
    v.g.gain.setTargetAtTime(w.gain, now, 0.25); v.p.pan.setTargetAtTime(w.pan, now, 0.1); v.src.playbackRate.setTargetAtTime(w.rate, now, w.tau ?? 0.4);
  }
  for (let i = V.length - 1; i >= 0; i--) {
    const v = V[i];
    if (want.some((w) => w.id === v.id)) continue;
    v.g.gain.setTargetAtTime(0, now, 0.3); // vehicle stopped or gone: the voice fades out, then stops
    if (now - v.seen > 1.6) { try { v.src.stop(); } catch (e) { /* stopped */ } v.src.disconnect(); v.g.disconnect(); v.p.disconnect(); V.splice(i, 1); }
  }
}

