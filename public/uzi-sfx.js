// uzi-sfx.js - the Hoodlum's gun (Bene 18.12.2026): a real full-auto recording that loops without a seam while a unit keeps firing.
// public/audio/uzi-loop.wav = [intro 0.517 s][loop 1.432 s][tail 0.921 s] cut from one burst; the loop end is crossfaded into what came before
// its start, so loopStart/loopEnd repeat it seamlessly. Every group of shooters (within VOICE_R field units of each other) has one voice:
// as long as fire events keep arriving it plays intro + loop; 0.14 s after the last event it fades out and the tail (last shot and the ring) plays.
const INTRO = 0.517, LOOP = 1.432, TAIL = 0.921, VOICE_R = 400, HOLD = 0.14, MAX = 3;
let buf = null, loading = false, timer = 0;
const V = [];

/** Starts loading the recording (called when the audio starts, so the first burst is already the real one). */
export function preloadUzi(ac) { load(ac); }
function load(ac) {
  if (buf || loading) return;
  loading = true;
  fetch('/audio/uzi-loop.wav').then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { buf = b; }).catch(() => { loading = false; });
}

function release(ac, v, now) {
  v.g.gain.cancelScheduledValues(now); v.g.gain.setValueAtTime(v.g.gain.value, now); v.g.gain.linearRampToValueAtTime(0, now + 0.035);
  try { v.src.stop(now + 0.05); } catch (e) { /* already stopped */ }
  const t = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner();
  t.buffer = buf; t.playbackRate.value = v.rate; g.gain.value = v.gain; p.pan.value = v.pan;
  t.connect(g); g.connect(p); p.connect(v.dest); t.start(now, INTRO + LOOP, TAIL);
}

function tick(ac) {
  const now = ac.currentTime;
  for (let i = V.length - 1; i >= 0; i--) if (now - V[i].last > HOLD) { release(ac, V[i], now); V.splice(i, 1); }
  if (!V.length) { clearInterval(timer); timer = 0; }
}

/** One shot of a Hoodlum (or the pickup's gunners) at field position (x, y): keeps the voice of that group going. False while the file is not loaded (the caller then synthesises). */
export function uziFire(ac, dest, x, y, gain, pan) {
  load(ac);
  if (!buf) return false;
  const now = ac.currentTime;
  let v = null, best = VOICE_R;
  for (const o of V) { const d = Math.hypot(o.x - x, o.y - y); if (d < best) { best = d; v = o; } }
  if (!v && V.length >= MAX) v = V.reduce((a, o) => (o.last < a.last ? o : a)); // all busy: the one that has been quiet longest takes it
  if (!v) {
    const src = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(), rate = 0.97 + Math.random() * 0.06;
    src.buffer = buf; src.loop = true; src.loopStart = INTRO; src.loopEnd = INTRO + LOOP; src.playbackRate.value = rate;
    g.gain.value = gain; p.pan.value = pan; src.connect(g); g.connect(p); p.connect(dest); src.start(now + 0.005);
    v = { src, g, p, x, y, last: now, rate, gain, pan, dest }; V.push(v);
    if (!timer) timer = setInterval(() => tick(ac), 50);
  }
  v.last = now; v.x = x; v.y = y; v.gain = gain; v.pan = pan;
  v.g.gain.setTargetAtTime(gain, now, 0.06); v.p.pan.setTargetAtTime(pan, now, 0.06);
  return true;
}
