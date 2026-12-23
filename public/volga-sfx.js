// volga-sfx.js - the K2-Volga (Bene 23.12.2026, two recordings of his): volga-launch.mp3 = ignition and flight of the missile, played at the launch;
// volga-hit.mp3 = the impact, which begins after second 6 of the file (before that: the tail of another blast, skipped). Until both are decoded the old synth plays.
const FILES = { launch: ['/audio/volga-launch.mp3', 0], hit: ['/audio/volga-hit.mp3', 6] }; // [file, seconds to skip]
const FADE = { launch: [5.5, 8] }; // the flight takes 5 s: the noise then dies away under the impact
const bufs = {}, state = {}, onset = {};

/** Starts loading the recordings (called when the audio starts). */
export function preloadVolga(ac) {
  for (const k in FILES) {
    if (bufs[k] || state[k]) continue;
    state[k] = 1;
    fetch(FILES[k][0]).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => {
      const d = b.getChannelData(0);
      let peak = 0;
      for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
      let i = Math.round(FILES[k][1] * b.sampleRate);
      while (i < d.length && Math.abs(d[i]) < peak * 0.3) i++; // the first loud sample: the sound starts with the event
      onset[k] = Math.max(0, i / b.sampleRate - 0.02);
      bufs[k] = b;
    }).catch(() => { state[k] = 0; });
  }
}

function play(k, ac, dest, t, gain) {
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = bufs[k]; g.gain.value = gain;
  s.connect(g); g.connect(dest); s.start(t, onset[k]);
  if (FADE[k]) { const [from, to] = FADE[k]; g.gain.setValueAtTime(gain, t + from); g.gain.linearRampToValueAtTime(0, t + to); s.stop(t + to); }
}

/** True once both recordings are decoded. */
export const volgaReady = () => !!(bufs.launch && bufs.hit);
export const volgaLaunch = (ac, dest, t, gain) => { if (bufs.launch) play('launch', ac, dest, t, gain); };
export const volgaHit = (ac, dest, t, gain) => { if (bufs.hit) play('hit', ac, dest, t, gain); };
