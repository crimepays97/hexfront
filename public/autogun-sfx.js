// autogun-sfx.js - the automatic guns of six units from recordings of Bene (23.12.2026). Every fire event plays one single shot, so sound and muzzle flash
// always run together; each unit's cooldown follows the shot rhythm of its recording (Búfalo, Technical, BTR-97) or the recording follows the gun.
// The bursts (Sicario, Elite soldier): four short shots, then the last shot of the recorded burst with its whole ring, played for the last round of a burst.
// Loops, like the Hoodlum's uzi (uzi-sfx.js): [intro][loop][tail], running as long as fire events arrive: the DIY helicopter's minigun and the two
// flamethrowers (Lobster `flob`, Scorcher `fsco`).
const KITS = { apc: { file: '/audio/apc-gun.wav', n: 16, slot: 0.111 }, tec: { file: '/audio/tec-gun.wav', n: 16, slot: 0.092 }, btr: { file: '/audio/btr-gun.wav', n: 16, slot: 0.135 },
  vosmg: { file: '/audio/vos-mg.wav', n: 16, slot: 0.104 }, sic: { file: '/audio/sic-burst.wav', n: 4, slot: 0.09, tail: 0.45 }, eli: { file: '/audio/eli-burst.wav', n: 4, slot: 0.09, tail: 0.45 } };
const LOOPS = { dhe: { file: '/audio/dhe-gun.wav', intro: 0.4, loop: 2.8, tail: 0.7, hold: 0.12 }, flob: { file: '/audio/flame-lob.wav', intro: 0.45, loop: 3.8, tail: 1, hold: 0.28 },
  fsco: { file: '/audio/flame-sco.wav', intro: 0.45, loop: 4.4, tail: 0.95, hold: 0.28 } };
const VOICE_R = 400, MAX = 2; // voices per kind
const BUF = {}, V = [];
let timer = 0;

function load(ac, file) {
  if (BUF[file] !== undefined) return BUF[file];
  BUF[file] = null;
  fetch(file).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a)).then((b) => { BUF[file] = b; }).catch(() => { delete BUF[file]; });
  return null;
}

/** Starts loading the recording of a kit or loop. */
export const preloadGun = (ac, key) => { load(ac, (LOOPS[key] ?? KITS[key]).file); };

/** One shot of the kit `key` into `dest` at time t; `end` marks the last round of a burst. False while the file is not loaded (the caller then synthesises). */
export function gunShot(ac, dest, t, gain, key, end) {
  const K = KITS[key], buf = load(ac, K.file);
  if (!buf) return false;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = 0.98 + Math.random() * 0.04; g.gain.value = gain * (0.9 + Math.random() * 0.2);
  s.connect(g); g.connect(dest);
  if (K.tail && end) s.start(t, K.n * K.slot, K.tail); else s.start(t, Math.floor(Math.random() * K.n) * K.slot, K.slot);
  return true;
}

function release(ac, v, now) {
  v.g.gain.cancelScheduledValues(now); v.g.gain.setValueAtTime(v.g.gain.value, now); v.g.gain.linearRampToValueAtTime(0, now + 0.06);
  try { v.src.stop(now + 0.07); } catch (e) { /* already stopped */ }
  const L = LOOPS[v.key], t = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner();
  t.buffer = BUF[L.file]; g.gain.value = v.gain; p.pan.value = v.pan; t.connect(g); g.connect(p); p.connect(v.dest); t.start(now, L.intro + L.loop, L.tail);
}

function tick(ac) {
  const now = ac.currentTime;
  for (let i = V.length - 1; i >= 0; i--) if (now - V[i].last > LOOPS[V[i].key].hold) { release(ac, V[i], now); V.splice(i, 1); }
  if (!V.length) { clearInterval(timer); timer = 0; }
}

/** One fire event at (x, y) of the loop `key`: keeps the voice of that shooter running; shortly after its last event the tail plays. False while not loaded. */
export function loopFire(ac, dest, key, x, y, gain, pan) {
  const L = LOOPS[key], buf = load(ac, L.file);
  if (!buf) return false;
  const now = ac.currentTime;
  let v = null, best = VOICE_R, mine = 0, old = null;
  for (const o of V) {
    if (o.key !== key) continue;
    mine++; if (!old || o.last < old.last) old = o;
    const d = Math.hypot(o.x - x, o.y - y); if (d < best) { best = d; v = o; }
  }
  if (!v && mine >= MAX) v = old;
  if (!v) {
    const src = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner();
    src.buffer = buf; src.loop = true; src.loopStart = L.intro; src.loopEnd = L.intro + L.loop;
    g.gain.value = gain; p.pan.value = pan; src.connect(g); g.connect(p); p.connect(dest); src.start(now + 0.005);
    v = { src, g, p, dest, key }; V.push(v);
    if (!timer) timer = setInterval(() => tick(ac), 50);
  }
  v.last = now; v.x = x; v.y = y; v.gain = gain; v.pan = pan;
  v.g.gain.setTargetAtTime(gain, now, 0.06); v.p.pan.setTargetAtTime(pan, now, 0.06);
  return true;
}
