// strike-sfx.js - the air strike (Bene 23.12.2026, two recordings of his): strike-order.mp3 = the pilot's radio call (from second 2.6 of the file: the voice), played to the player
// who calls the strike; strike-bomb.mp3 = the approach and the explosion. The second one is started so that its explosion falls on the impact of the bomb.
const VOICE_FROM = 2.6;
const bufs = {}, state = {};
let boomAt = 0; // seconds into strike-bomb.mp3 where the explosion starts

/** Starts loading the recordings (called when the audio starts). */
export function preloadStrike(ac) {
  for (const [k, url] of [['order', '/audio/strike-order.mp3'], ['bomb', '/audio/strike-bomb.mp3']]) {
    if (bufs[k] || state[k]) continue;
    state[k] = 1;
    fetch(url).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => {
      if (k === 'bomb') {
        const d = b.getChannelData(0);
        let peak = 0, i = 0;
        for (let q = 0; q < d.length; q++) peak = Math.max(peak, Math.abs(d[q]));
        while (i < d.length && Math.abs(d[i]) < peak * 0.7) i++;
        boomAt = i / b.sampleRate;
      }
      bufs[k] = b;
    }).catch(() => { state[k] = 0; });
  }
}

/** True once both recordings are decoded (then the old synth jet and bomb sounds stay silent). */
export const strikeReady = () => !!(bufs.order && bufs.bomb);

function play(buf, ac, dest, gain, offset, delay = 0) {
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; g.gain.value = gain; s.connect(g); g.connect(dest); s.start(ac.currentTime + delay + 0.005, offset);
}

export const strikeVoice = (ac, dest, gain) => { if (bufs.order) play(bufs.order, ac, dest, gain, VOICE_FROM); };
/** Approach and explosion: `lead` seconds (real time) from now the bomb hits. */
export function strikeApproach(ac, dest, gain, lead) {
  if (bufs.bomb) play(bufs.bomb, ac, dest, gain, Math.max(0, boomAt - lead), Math.max(0, lead - boomAt));
}
