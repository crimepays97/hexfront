// cards-sfx.js - the sounds of the choices (Bene 31.12.2026), from recordings of his: deck-deal.wav (the deck is shuffled, three cards are laid down, the last one rings out in the
// hall), deck-flip.wav (both cards are turned over) and clock-tick.mp3 (ten ticks, one a second). The clock is not played through: one tick is cut out and started when the number of
// seconds on the screen jumps, so ear and eye stay together. match-start.mp3: the countdown before a match has run out.
// commander-lvup.mp3: the commander rises a level (his recording).
// mast-won.wav: a radio mast is taken (static, then two short beeps); mast-lost.wav: the own one is lost (SOS in Morse, cut from his recording).
const FILES = { deal: '/audio/deck-deal.wav', flip: '/audio/deck-flip.wav', tick: '/audio/clock-tick.mp3', start: '/audio/match-start.mp3', mastWon: '/audio/mast-won.wav', mastLost: '/audio/mast-lost.wav', commander: '/audio/commander-lvup.mp3' }, TICKS = 10, BEFORE = 0.012, LONG = 0.45;
const BUF = {}, loading = {};
let peaks = null, n = 0; // the loudest moment of every tick in the recording, s

function find(b) {
  const d = b.getChannelData(0), at = [];
  for (let k = 0; k < TICKS; k++) {
    let m = 0, best = k; // a tick lies around its full second
    for (let i = Math.max(0, Math.round((k - 0.2) * b.sampleRate)); i < Math.min(d.length, Math.round((k + 0.4) * b.sampleRate)); i++) if (Math.abs(d[i]) > m) { m = Math.abs(d[i]); best = i / b.sampleRate; }
    at.push(best);
  }
  return at;
}

/** Starts loading the recordings (called when the audio starts). */
export function preloadCardSfx(ac) {
  for (const k in FILES) {
    if (BUF[k] || loading[k]) continue;
    loading[k] = 1;
    fetch(FILES[k]).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { BUF[k] = b; if (k === 'tick') peaks = find(b); }).catch(() => { loading[k] = 0; });
  }
}

function play(k, ac, dest, gain, from = 0, long) {
  if (!BUF[k]) { preloadCardSfx(ac); return false; }
  const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime;
  s.buffer = BUF[k]; g.gain.value = gain; s.connect(g); g.connect(dest);
  if (long) { g.gain.setValueAtTime(gain, t + long - 0.08); g.gain.linearRampToValueAtTime(0.0001, t + long); s.start(t, from, long); } else s.start(t);
  return true;
}

/** Each: false while not loaded (the caller then plays its synthetic sound). */
export const deckDeal = (ac, dest, gain) => play('deal', ac, dest, gain);
export const deckFlip = (ac, dest, gain) => play('flip', ac, dest, gain);
export const matchStart = (ac, dest, gain) => play('start', ac, dest, gain);
export const mastWon = (ac, dest, gain) => play('mastWon', ac, dest, gain);
export const mastLost = (ac, dest, gain) => play('mastLost', ac, dest, gain);
export const commanderUp = (ac, dest, gain) => play('commander', ac, dest, gain);
export function clockTick(ac, dest, gain) {
  if (!peaks) { preloadCardSfx(ac); return false; }
  return play('tick', ac, dest, gain, Math.max(0, peaks[n++ % TICKS] - BEFORE), LONG);
}
