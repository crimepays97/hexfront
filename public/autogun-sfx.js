// autogun-sfx.js - the automatic guns from recordings of Bene (23.12.2026). The machine guns of the vehicles and helicopters and the two flamethrowers
// are loops, [intro][loop][tail], that run as long as fire events of that kind arrive. Fire events come only in steps of a tick and of a drawn frame, so
// one sound per event stumbles; in a loop every shot sits exactly on the grid `period` = the unit's cooldown (V621: built from the cleanest shots of each
// recording), and the loop is left just before the next shot would fall, then the ring-out (tail) plays.
// The Elite soldier's burst is one piece (Bene 26.12.2026): four shots exactly 0.1 s apart, each ringing on under the next; a burst of three starts at the second.
// The Sicario's burst: four short shots, then the last shot of the recorded burst with its whole ring, played for the last round of a burst.
const KITS = { sic: { file: '/audio/sic-burst.wav', n: 4, slot: 0.09, tail: 0.45 }, eli: { file: '/audio/eli-burst.wav', n: 4, slot: 0.1 } };
const gunLoop = (file, period, tail = 0.5) => ({ file, intro: 0, loop: 16 * period, tail, period, hold: period + 0.09 });
// uzi: the Hoodlum and the men on the Narco-Pickup (Bene 23.12.2026, his new recording); three groups of them are heard at once
// mg1, mg3: the bought MG nest on level 1 and 3 (Bene 23.12.2026, his recordings)
const LOOPS = { mg1: { ...gunLoop('/audio/mg1-loop.wav', 0.125), max: 3 }, mg3: { ...gunLoop('/audio/mg3-loop.wav', 0.1094), max: 3 }, uzi: { ...gunLoop('/audio/uzi-loop.wav', 0.065, 0.55), max: 3 }, apc: gunLoop('/audio/apc-loop.wav', 6.5 / 60), tec: gunLoop('/audio/tec-loop.wav', 5.5 / 60), btr: gunLoop('/audio/btr-loop.wav', 8 / 60), btr3: gunLoop('/audio/btr3-loop.wav', 8 / 60, 1.1) /* level III only (Bene 26.12.2026) */, vosmg: gunLoop('/audio/vos-loop.wav', 0.1),
  hmr: gunLoop('/audio/humr-loop.wav', 0.125), tgr: gunLoop('/audio/tigr-loop.wav', 7 / 60, 0.16), dhe: { file: '/audio/dhe-loop.wav', intro: 0, loop: 2.39084, tail: 0.7, hold: 0.14 },
  flob: { file: '/audio/flame-lob.wav', intro: 0.45, loop: 3.8, tail: 1, hold: 0.28 }, fsco: { file: '/audio/flame-sco.wav', intro: 0.45, loop: 4.4, tail: 0.95, hold: 0.28 } };
const VOICE_R = 400, MAX = 2; // voices per kind
const BUF = {}, V = [];
let timer = 0, was = 0;

/** Seconds a clock that should tick every `step` seconds comes too late: the page was busy (a slow picture) and no fire event could arrive, so the guns have not stopped. */
export const lateBy = (was, now, step) => (now - was > step * 1.6 ? now - was - step : 0);
/** Which voice a fire event moves: a quiet shot (outside the picture) does not pull a voice away from loud ones, and with all voices taken a busy one stays with its shooters.
 *  'move' the voice goes to this shot, 'keep' it only runs on, 'skip' the event changes nothing. */
export function voiceStep(v, mine, gain, now, hold, busy) {
  const quiet = gain < v.gain * 0.7 && now - v.at < hold;
  if (mine) return quiet ? 'keep' : 'move';
  return quiet || (now - v.last < busy && gain <= v.gain * 1.4) ? 'skip' : 'move';
}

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

const BURST = new Map(); // shooter -> until when his burst is still firing
/** A whole burst as one sound: called for every round, it starts with the first one it hears (`left` = rounds from this one on) and ignores the rest. At most six at once. */
export function burstFire(ac, dest, t, gain, key, left = 3, id = null) {
  const K = KITS[key], buf = load(ac, K.file);
  if (!buf) return false;
  for (const [k, end] of BURST) if (end <= t) BURST.delete(k);
  if (BURST.has(id) || BURST.size >= 6) return true;
  const n = Math.max(1, Math.min(K.n, left)), s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.playbackRate.value = 0.98 + Math.random() * 0.04; g.gain.value = gain * (0.9 + Math.random() * 0.2);
  s.connect(g); g.connect(dest); s.start(t, (K.n - n) * K.slot);
  if (id !== null) BURST.set(id, t + n * K.slot - 0.03);
  return true;
}

function release(ac, v, now) {
  const L = LOOPS[v.key];
  let at = now; // a gun is left just before its next shot
  if (L.period) at = v.t0 + Math.ceil((now + 0.02 - v.t0) / L.period) * L.period - 0.005;
  v.g.gain.cancelScheduledValues(now); v.g.gain.setValueAtTime(v.gain, at); v.g.gain.linearRampToValueAtTime(0, at + (L.period ? 0.006 : 0.06));
  try { v.src.stop(at + 0.08); } catch (e) { /* already stopped */ }
  const t = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner();
  t.buffer = BUF[L.file]; g.gain.value = v.gain; p.pan.value = v.pan; t.connect(g); g.connect(p); p.connect(v.dest); t.start(at, L.intro + L.loop, L.tail);
}

function tick(ac) {
  const now = ac.currentTime, late = lateBy(was, now, 0.025); was = now;
  if (late) for (const v of V) { v.last += late; v.at += late; }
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
  let own = !!v;
  if (!v && mine >= (L.max ?? MAX)) v = old;
  if (!v) {
    const src = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner();
    src.buffer = buf; src.loop = true; src.loopStart = L.intro; src.loopEnd = L.intro + L.loop;
    g.gain.value = gain; p.pan.value = pan; src.connect(g); g.connect(p); p.connect(dest);
    const k = L.period ? Math.floor(Math.random() * 16) : 0, from = L.period ? (k * L.period - 0.004 + L.loop) % L.loop : 0; // a gun begins at one of its shots
    src.start(now + 0.005, from);
    v = { src, g, p, dest, key, t0: now + 0.005 + 0.004 }; V.push(v); own = true; v.gain = 0; v.at = now;
    if (!timer) { was = now; timer = setInterval(() => tick(ac), 25); }
  }
  const step = voiceStep(v, own, gain, now, L.hold, (L.period ?? 0.1) * 1.5);
  if (step === 'skip') return true;
  v.last = now; if (step === 'keep') return true;
  v.at = now; v.x = x; v.y = y; v.gain = gain; v.pan = pan;
  v.g.gain.setTargetAtTime(gain, now, 0.06); v.p.pan.setTargetAtTime(pan, now, 0.06);
  return true;
}
