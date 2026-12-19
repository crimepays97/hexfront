// mortar-sfx.js - the artillery emplacement (Bene 18.12.2026): two recordings.
//   public/audio/mortar-shot.mp3 (157 KB, the first shot of "Heavy impact of a artillery firing"): the shot of the gun, played when it fires.
//   public/audio/mortar.mp3 (245 KB, cut from "MORTAR FIRE INCOMING SOUND EFFECT", from 9 s on): the falling shell (the whistle) and the bang.
// The bang is played on the impact event, so its loud onset falls on the explosion on the screen; the whistle is placed so that it ends exactly there:
// it starts `T - FALL` seconds after the shot, or, when the flight is shorter than the whistle, in the middle of it. The loud onsets are found in the
// decoded sound itself (the first loud 10 ms), so a decoder that adds or trims a few milliseconds does not shift them.
const FALL = 1.9, TAIL = 2.9, SHOT = 3.6; // seconds: the length of the whistle, of the bang, of the shot
// The bang of the impact (Bene 19.12.2026) is its own recording now: public/audio/artillery-hit.mp3 ("Big Explosion Sound Effect", 7.7 s, 318 KB, 0.75 s of silence first;
// the onset is found in the decoded sound). It plays for BANG seconds, the last second fades out. Until it is loaded, the old bang of mortar.mp3 plays.
const BANG = 5.5;
let fall = null, shot = null, bang = null, loading = false, onset = 0, shotOn = 0, bangOn = 0;

/** The time of the first loud 10 ms from `from` on, minus a little (the loud part rises over about 50 ms). */
function loud(b, from, lim) {
  const d = b.getChannelData(0), hop = Math.round(b.sampleRate * 0.01);
  let i = Math.round(b.sampleRate * from);
  for (; i + hop < d.length; i += hop) { let s = 0; for (let k = 0; k < hop; k++) s += d[i + k] * d[i + k]; if (Math.sqrt(s / hop) > lim) break; }
  return Math.max(0, i / b.sampleRate - 0.03);
}
const load = (ac, url) => fetch(url).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a));

/** Starts loading the recordings (called when the audio starts). */
export function preloadMortar(ac) {
  if (loading) return;
  loading = true;
  load(ac, '/audio/mortar.mp3').then((b) => { onset = loud(b, 1.5, 0.25); fall = b; }).catch(() => { loading = false; });
  load(ac, '/audio/artillery-hit.mp3').then((b) => { bangOn = loud(b, 0, 0.1); bang = b; }).catch(() => { loading = false; });
  load(ac, '/audio/mortar-shot.mp3').then((b) => { shotOn = loud(b, 0, 0.2); shot = b; }).catch(() => { loading = false; });
}

function play(ac, buf, dest, t, gain, from, len, fade = 0.03) {
  if (!buf) { preloadMortar(ac); return false; }
  from = Math.max(0, from); len = Math.min(len, buf.duration - from);
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf;
  const v = gain * (0.92 + Math.random() * 0.16);
  g.gain.setValueAtTime(v, t);
  g.gain.setValueAtTime(v, t + Math.max(0, len - fade));
  g.gain.linearRampToValueAtTime(0.0001, t + len);
  s.connect(g); g.connect(dest); s.start(t, from, len);
  return true;
}

/** The shot of the gun. False while the file is not loaded (the caller then plays the old sound). */
export const mortarFire = (ac, dest, t, gain) => play(ac, shot, dest, t, gain, shotOn - 0.02, SHOT, 0.8);
/** The falling shell, `T` seconds long in all: the whistle ends with the flight. */
export function mortarFall(ac, dest, t, gain, T) {
  const len = Math.min(FALL, Math.max(0.4, T));
  return play(ac, fall, dest, t + Math.max(0, T - FALL), gain, onset - len, len, 0.02);
}
/** The impact: the loud onset of the bang falls on `t`. */
export const mortarBang = (ac, dest, t, gain) => (bang ? play(ac, bang, dest, t, gain, bangOn - 0.02, BANG, 1.2) : play(ac, fall, dest, t, gain, onset - 0.02, TAIL, 0.4));
