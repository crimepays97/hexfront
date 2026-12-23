// machete-sfx.js - the Machete Biker's blade (Bene 23.12.2026), three recordings of his, used unchanged: a swing through the air when he strikes out
// (machete-swing.mp3) and, when the blow lands, a cut (machete-hit1/2.mp3, by turns). Pitch and volume a little different each time. The quiet lead-in
// of each file is skipped, so that the cut falls on the blow itself and the swing is at its loudest just before it.
const FILES = ['/audio/machete-hit1.mp3', '/audio/machete-hit2.mp3'];
const SWING = '/audio/machete-swing.mp3', LEAD = 0.07; // the swing is at its loudest this long before the blade arrives, s
const BUF = [], loading = [];
let next = 0;

/** Where the sound starts and how loud it gets (the two recordings differ in both). */
function measure(buf) {
  const d = buf.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < d.length; i++) { const v = d[i] < 0 ? -d[i] : d[i]; if (v > peak) peak = v; }
  let top = 0;
  while (top < d.length && (d[top] < 0 ? -d[top] : d[top]) < peak) top++;
  let i = 0;
  while (i < d.length && (d[i] < 0 ? -d[i] : d[i]) < peak * 0.04) i++;
  const from = Math.max(0, i / buf.sampleRate - 0.02);
  return { buf, from, rise: top / buf.sampleRate - from, level: peak > 0 ? 0.6 / peak : 1 };
}

/** Starts loading the recordings (called when the audio starts). */
export function preloadMachete(ac) {
  [...FILES, SWING].forEach((file, i) => {
    if (BUF[i] || loading[i]) return;
    loading[i] = 1;
    fetch(file).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { BUF[i] = measure(b); }).catch(() => { loading[i] = 0; });
  });
}

function play(ac, dest, t, gain, r) {
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = r.buf; s.playbackRate.value = 0.95 + Math.random() * 0.1; g.gain.value = gain * r.level * (0.9 + Math.random() * 0.2);
  s.connect(g); g.connect(dest); s.start(t, r.from);
}

/** The swing of a blow whose blade arrives `lead` seconds after time t. False while not loaded. */
export function macheteSwing(ac, dest, t, gain, lead) {
  const r = BUF[FILES.length];
  if (!r) { preloadMachete(ac); return false; }
  play(ac, dest, t + Math.max(0, lead - LEAD - r.rise), gain, r);
  return true;
}

/** One cut at time t. False while neither recording is loaded. */
export function macheteHit(ac, dest, t, gain) {
  const k = BUF[next] ? next : BUF[1 - next] ? 1 - next : -1;
  if (k < 0) { preloadMachete(ac); return false; }
  next = 1 - k;
  play(ac, dest, t, gain, BUF[k]);
  return true;
}
