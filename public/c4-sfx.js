// c4-sfx.js - the Sicario's C4 charge (Bene 23.12.2026), from two recordings of his: c4-beep.wav is one beep of the charge three times in quick
// succession, c4-boom.wav the explosion. The beeps are started so that they end just before the charge goes off (C4.fuse after it sticks).
const FILES = { beep: '/audio/c4-beep.wav', boom: '/audio/c4-boom.wav' }, BEEPS = 0.4; // length of the three beeps, s
const BUF = {}, loading = {};

/** Starts loading the recordings (called when the audio starts). */
export function preloadC4(ac) {
  for (const k in FILES) {
    if (BUF[k] || loading[k]) continue;
    loading[k] = 1;
    fetch(FILES[k]).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { BUF[k] = b; }).catch(() => { loading[k] = 0; });
  }
}

function play(k, ac, dest, t, gain) {
  if (!BUF[k]) { preloadC4(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = BUF[k]; s.playbackRate.value = k === 'boom' ? 0.96 + Math.random() * 0.08 : 1; g.gain.value = gain;
  s.connect(g); g.connect(dest); s.start(t);
  return true;
}

/** The three beeps of a charge that goes off `lead` seconds after time t. False while not loaded. */
export const c4Beep = (ac, dest, t, gain, lead) => play('beep', ac, dest, t + Math.max(0, lead - BEEPS), gain);
/** The explosion. False while not loaded. */
export const c4Boom = (ac, dest, t, gain) => play('boom', ac, dest, t, gain);
export const c4BoomReady = () => !!BUF.boom;
