// daria-sfx.js - the DARIA-2's cruise missiles (Bene 23.12.2026, one recording of his): daria.mp3 holds the flight right after the launch (up to
// 2.3 s) and then the explosion. The flight is played at the launch and dies away under the impact; the explosion at the hit. Until the file is
// decoded the old synth plays.
const FILE = '/audio/daria.mp3';
const FLY_FROM = 0.65; // the recording swells up from silence: start where it can be heard (a missile flies only 0.4 to 0.8 s)
const BOOM_AFTER = 2.0; // the explosion is the first loud sample after this second
const BOOM = { hold: 4.5, fade: 2.5, max: 4 }; // seconds in full, then dying away; at most four blasts ring at once
let buf = null, state = 0, boomAt = 2.33;
const ringing = [];

/** Starts loading the recording (called when the audio starts). */
export function preloadDaria(ac) {
  if (buf || state) return;
  state = 1;
  fetch(FILE).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => {
    const d = b.getChannelData(0);
    let peak = 0;
    for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
    let i = Math.round(BOOM_AFTER * b.sampleRate);
    while (i < d.length && Math.abs(d[i]) < peak * 0.3) i++;
    boomAt = Math.max(BOOM_AFTER, i / b.sampleRate - 0.02);
    buf = b;
  }).catch(() => { state = 0; });
}

export const dariaReady = () => !!buf;

function voice(ac, dest, t, gain, offset) {
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; g.gain.value = gain;
  s.connect(g); g.connect(dest); s.start(t, offset);
  return { s, g };
}

/** The flight: `T` = seconds (as heard) until the missile hits. */
export function dariaFlight(ac, dest, t, gain, T = 0.6) {
  if (!buf) return;
  const v = voice(ac, dest, t, gain, FLY_FROM), end = Math.min(1.3, Math.max(0.35, T));
  v.g.gain.setValueAtTime(0, t); v.g.gain.linearRampToValueAtTime(gain, t + 0.03);
  v.g.gain.setValueAtTime(gain, t + end); v.g.gain.linearRampToValueAtTime(0, t + end + 0.3); // never reaches the explosion in the file
  v.s.stop(t + end + 0.32);
}

export function dariaBoom(ac, dest, t, gain) {
  if (!buf) return;
  const v = voice(ac, dest, t, gain, boomAt);
  v.g.gain.setValueAtTime(gain, t + BOOM.hold); v.g.gain.linearRampToValueAtTime(0, t + BOOM.hold + BOOM.fade);
  v.s.stop(t + BOOM.hold + BOOM.fade);
  ringing.push(v);
  v.s.onended = () => { const i = ringing.indexOf(v); if (i >= 0) ringing.splice(i, 1); };
  while (ringing.length > BOOM.max) { const old = ringing.shift(); old.g.gain.cancelScheduledValues(t); old.g.gain.setTargetAtTime(0, t, 0.08); old.s.stop(t + 0.4); }
}
