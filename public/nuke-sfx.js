// nuke-sfx.js - the sounds of the atomic bomb (Bene 22.12.2026), for every player and spectator, equally loud wherever the camera is:
//   the warning signal (public/audio/nuke-warning.mp3, three bursts of 1 s at 0, 2 and 4 s) from the moment a player drops it (event `nuke`). At normal speed the third
//   burst ends with the 5 s fall; at a higher game speed the impact cuts it off.
//   the blast (public/audio/nuke-blast2.mp3, 15 s) at the impact (event `nukehit`), and 0.35 s later the wave that runs over the field (nuke-wave.mp3, 15 s).
//   the houses the wave blows down (house-collapse1..3.mp3, 15 s each): see playNukeHouse.
const FILES = { house0: '/audio/house-collapse1.mp3', house1: '/audio/house-collapse2.mp3', house2: '/audio/house-collapse3.mp3', blast: '/audio/nuke-blast2.mp3', warn: '/audio/nuke-warning.mp3', wave: '/audio/nuke-wave.mp3' }, buf = {}, loading = {}, warns = [], playing = new Set();

function load(ac, k) {
  if (buf[k] || loading[k]) return;
  loading[k] = true;
  fetch(FILES[k]).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf[k] = b; }).catch(() => { loading[k] = false; });
}
/** Seconds of silence before the sound starts, so that the bang lands on the flash. */
export function onset(data, rate) { let i = 0; while (i < data.length && Math.abs(data[i]) < 0.1) i++; return i < data.length ? Math.max(0, i / rate - 0.01) : 0; }
/** The warning must be there when the bomb is dropped, so it loads with the other effects; the blast loads during the fall. */
export function preloadNukeWarning(ac) { load(ac, 'warn'); }
export function preloadNuke(ac) { load(ac, 'blast'); load(ac, 'wave'); for (let i = 0; i < 3; i++) load(ac, 'house' + i); }

function play(ac, k, dest, gain, after = 0, rate = 1) {
  if (!buf[k]) { load(ac, k); return null; }
  const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = gain;
  s.buffer = buf[k]; s.playbackRate.value = rate; s.connect(g); g.connect(dest); playing.add(s); s.onended = () => playing.delete(s); s.start(ac.currentTime + after, onset(buf[k].getChannelData(0), buf[k].sampleRate));
  return { s, g };
}
/** The warning signal. False while the recording is not loaded yet (then the caller plays the synthesised alarm). */
export function playNukeWarning(ac, dest, gain = 1) { const p = play(ac, 'warn', dest, gain); if (p) warns.push(p); return !!p; }
/** Stops the warning signal where it is and lets it go on from there: the match, and the bomb with it, stands still for the situation cards. */
export function holdNukeWarning(on) { for (const w of warns) if (!!w.held !== on) { w.held = on; w.full ??= w.g.gain.value; w.s.playbackRate.value = on ? 0 : 1; w.g.gain.value = on ? 0 : w.full; } }
/** The blast; it ends the warning of this bomb (they fall equally long, so the oldest one). False while the recording is not loaded yet (then the synthesised booms play). */
export function playNuke(ac, dest, gain = 1.2) {
  const w = warns.shift(), t = ac.currentTime;
  if (w) { w.g.gain.setValueAtTime(w.g.gain.value, t); w.g.gain.linearRampToValueAtTime(0.0001, t + 0.08); w.s.stop(t + 0.1); }
  play(ac, 'wave', dest, 1, 0.35);
  return !!play(ac, 'blast', dest, gain);
}
/** A house blown down by the blast wave (Bene 22.12.2026, V583). A hundred fall within 1.6 s, so only a few are heard: at least HOUSE.gap apart, at most HOUSE.max at once,
 *  each one quieter than the one before, never the same recording twice in a row, a little different in pitch and loudness, from the side of the picture where it stands (pan -1..1),
 *  fading out after HOUSE.secs. All numbers chosen by the AI. True when it plays or is swallowed on purpose; false while no recording is loaded (then the caller plays the old sound). */
export const HOUSE = { gap: 0.24, max: 6, gain: 0.6, less: 0.85, secs: 8, fade: 3 };
let houseLast = -1, houseAt = -9;
const houses = new Set();
export function playNukeHouse(ac, dest, pan = 0) {
  const ready = [0, 1, 2].filter((i) => buf['house' + i]), t = ac.currentTime;
  if (!ready.length) { for (let i = 0; i < 3; i++) load(ac, 'house' + i); return false; }
  if (houses.size >= HOUSE.max || t - houseAt < HOUSE.gap) return true;
  const pick = ready.length > 1 ? ready.filter((i) => i !== houseLast) : ready, k = pick[Math.floor(Math.random() * pick.length)];
  const out = ac.createStereoPanner(); out.pan.value = Math.max(-0.8, Math.min(0.8, pan)); out.connect(dest);
  const v = HOUSE.gain * HOUSE.less ** houses.size * (0.85 + Math.random() * 0.3), p = play(ac, 'house' + k, out, v, 0, 0.88 + Math.random() * 0.24);
  houseLast = k; houseAt = t; houses.add(p.s);
  p.g.gain.setValueAtTime(v, t + HOUSE.secs - HOUSE.fade); p.g.gain.linearRampToValueAtTime(0.0001, t + HOUSE.secs); p.s.stop(t + HOUSE.secs + 0.05);
  p.s.onended = () => { playing.delete(p.s); houses.delete(p.s); };
  return true;
}
/** Silence at once (the show in the units overview is closed or starts again). */
export function hushNuke() { for (const s of playing) try { s.stop(); } catch { /* not started yet */ } playing.clear(); houses.clear(); warns.length = 0; }
