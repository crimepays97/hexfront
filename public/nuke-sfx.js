// nuke-sfx.js - the sounds of the atomic bomb (Bene 22.12.2026), for every player and spectator, equally loud wherever the camera is:
//   the warning signal (public/audio/nuke-warning.mp3, three bursts of 1 s at 0, 2 and 4 s) from the moment a player drops it (event `nuke`). At normal speed the third
//   burst ends with the 5 s fall; at a higher game speed the impact cuts it off.
//   the blast (public/audio/nuke-blast2.mp3, 15 s) at the impact (event `nukehit`), and 0.35 s later the wave that runs over the field (nuke-wave.mp3, 15 s).
const FILES = { blast: '/audio/nuke-blast2.mp3', warn: '/audio/nuke-warning.mp3', wave: '/audio/nuke-wave.mp3' }, buf = {}, loading = {}, warns = [], playing = new Set();

function load(ac, k) {
  if (buf[k] || loading[k]) return;
  loading[k] = true;
  fetch(FILES[k]).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf[k] = b; }).catch(() => { loading[k] = false; });
}
/** Seconds of silence before the sound starts, so that the bang lands on the flash. */
export function onset(data, rate) { let i = 0; while (i < data.length && Math.abs(data[i]) < 0.1) i++; return i < data.length ? Math.max(0, i / rate - 0.01) : 0; }
/** The warning must be there when the bomb is dropped, so it loads with the other effects; the blast loads during the fall. */
export function preloadNukeWarning(ac) { load(ac, 'warn'); }
export function preloadNuke(ac) { load(ac, 'blast'); load(ac, 'wave'); }

function play(ac, k, dest, gain, after = 0) {
  if (!buf[k]) { load(ac, k); return null; }
  const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = gain;
  s.buffer = buf[k]; s.connect(g); g.connect(dest); playing.add(s); s.onended = () => playing.delete(s); s.start(ac.currentTime + after, onset(buf[k].getChannelData(0), buf[k].sampleRate));
  return { s, g };
}
/** The warning signal. False while the recording is not loaded yet (then the caller plays the synthesised alarm). */
export function playNukeWarning(ac, dest, gain = 1) { const p = play(ac, 'warn', dest, gain); if (p) warns.push(p); return !!p; }
/** The blast; it ends the warning of this bomb (they fall equally long, so the oldest one). False while the recording is not loaded yet (then the synthesised booms play). */
export function playNuke(ac, dest, gain = 1.2) {
  const w = warns.shift(), t = ac.currentTime;
  if (w) { w.g.gain.setValueAtTime(w.g.gain.value, t); w.g.gain.linearRampToValueAtTime(0.0001, t + 0.08); w.s.stop(t + 0.1); }
  play(ac, 'wave', dest, 1, 0.35);
  return !!play(ac, 'blast', dest, gain);
}
/** Silence at once (the show in the units overview is closed or starts again). */
export function hushNuke() { for (const s of playing) try { s.stop(); } catch { /* not started yet */ } playing.clear(); warns.length = 0; }
