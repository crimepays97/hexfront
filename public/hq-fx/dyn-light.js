// hq-fx/dyn-light.js - point 6: the light of muzzle flashes and explosions on their surroundings (docs/packages/aaa-grafik.md).
// What the normal mode has: the 5 flash lights of render3d.js (LIGHTS, flashLight), called by the bomber, the rockets, deaths, house falls and
// the big guns - and nothing else: a rifle shot, a grenade, a Javelin or a tank shell hit light nothing, and the flashes that exist last 3 to 5
// frames with a square fall-off. In the high-quality mode this module
//   1. reshapes the 5 flash lights each frame (peak, reach and fall-off per kind of flash, see KINDS), and puts the events that have no
//      light yet (grenade, Javelin, tank shell, air hit) into them through the event listener of render3d.js (ctx.events),
//   2. gives every muzzle flash of a small weapon a short warm light at the muzzle (claimed from the shared budget, one light per unit),
//   3. lets the big flashes glow on for a second or two (an orange afterglow, claimed from the budget).
// Looks only; nothing here is read by the rules; the flicker comes from a hash, not from Math.random.
import { register } from './index.js';

// kind of a flash by its original strength i (render3d.js flashLight): peak gain, reach in world units, fall-off exponent over its life
const KINDS = [
  { max: 12, gain: 0.5, dist: 1.4, pow: 1.6, glow: 0 }, // side guns, big muzzles, ground hits: small and short
  { max: 35, gain: 0.4, dist: 3.2, pow: 1.5, glow: 1.4 }, // deaths, guns, falling houses, grenades, tank shells
  { max: 100, gain: 0.3, dist: 5, pow: 1.4, glow: 2.6 }, // bombs, rockets, Javelin: strong, the peak is tamed (it burnt the roofs white), the tail is long
  { max: 1e9, gain: 0.3, dist: 8, pow: 1.3, glow: 3.5 }, // nuclear
];
const kindOf = (i) => KINDS.find((k) => i <= k.max);
// the muzzle flash of a small weapon (taken from the units: shot-fx.js leaves e.lastMz on a unit when it ignites a flash)
// a rifle shot is a small, short glint: reach about 1.5 soldier lengths (a soldier is 0.35 world units = 35 field units), so it never lights a facade
// or washes the team colour of the soldiers around it (picture check 18.12.2026: the first values, 0.35 / 1.2, lit a whole street yellow)
// picture check 20.12.2026: with 0.04 / 0.6 the blue of the soldiers at the muzzle lost 13 % saturation at the peak frame (0.738 -> 0.642, value 86 -> 110): halved again
const MZ = { peak: 0.02, dist: 0.45, tau: 0.025, life: 0.09, color: 0xff9a50 };
// a flash close to the camera (follow camera: a blast a metre away) must not burn the whole picture out: from 4.5 world units on it is as before, at 0.8 and closer it is 8 %
const NEAR = { from: 0.8, to: 4.5, min: 0.08 };
const nearGain = (d) => { const t = Math.min(1, Math.max(0, (d - NEAR.from) / (NEAR.to - NEAR.from))); return NEAR.min + (1 - NEAR.min) * t * t * (3 - 2 * t); };
const MZ_SCALE = { grb: 0.7, bos: 0.6, gue: 0.8, ak: 1, rsn: 1.2, fco: 1.7, tec: 1.2, mg: 1.5, mgx: 1.5, dro: 1.2, vos: 1.4, mini: 1.8, tgr: 1.8, hmr: 1.8, apc: 1.8, btr: 1.8, pkr: 1.8 }; // graded by weapon (shot-fx.js GUNS), unknown = 1
const NO_MZ = new Set(['kol', 'zar', 'shm', 'mas', 'plz', 'mor', 'jav', 'rkt', 'rpg', 'pzf', 'pak', 'flame', 'mol']); // big guns and tubes: their own flash light / backblast
const GLOW_COLOR = 0xff8a3c;
const hash = (n) => { let h = (n ^ 0x9e3779b9) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

// events of the simulation without a light of their own -> [original strength, seconds, height in field units, colour]
const EVENT_FLASH = {
  nade: () => [16, 0.4, 14, '#ffb060'],
  javhit: () => [48, 0.6, 22, '#ffb060'],
  airhit: (e) => [18, 0.35, e.z ?? 45, '#ffb060'],
  hit: (e) => (e.tank && !e.mas ? [20, 0.3, e.z || 12, '#ffb868'] : null), // a shell on armour; 'mas' calls flash itself, small arms are no flash
};

register('dyn-light', {
  skins: ['desert'],
  cost: 0.2, // ms per frame, node test/hq-fx.mjs cost <name>, 1600x900, 18.12.2026, under load of 7 parallel agents (the main session re-measures)
  init(ctx) {
    const st = { ctx, v: new ctx.THREE.Vector3(), t0: ctx.flashLights.map((s) => s.t0), glows: [], mz: new Map(), seen: new WeakMap(), n: 0, tap: null, dist0: ctx.flashLights.map((s) => s.l.distance) };
    st.tap = (e) => {
      const f = EVENT_FLASH[e.k]; const v = f && f(e); if (!v) return;
      const now = performance.now(); let best = null, bv = 1e9;
      for (const s of ctx.flashLights) { const cur = s.i * Math.max(0, 1 - (now - s.t0) / (s.d * 1000)); if (cur < bv) { bv = cur; best = s; } }
      if (!best || bv >= v[0]) return; // the same rule as flashLight(): the weakest slot, and only if the new one is stronger
      best.i = v[0]; best.t0 = now; best.d = v[1]; best.l.color.set(v[3]); best.l.position.copy(ctx.f2w(e.x, e.y, v[2]));
    };
    ctx.events && ctx.events.on(st.tap);
    return st;
  },
  update(st, frame) {
    const { ctx } = st, now = frame.now, L = ctx.lights, camP = ctx.camera.position;
    // 1. the flash lights: new flashes start an afterglow; every light gets the high-quality envelope
    ctx.flashLights.forEach((s, k) => {
      if (s.t0 !== st.t0[k]) { // a new flash in this slot
        st.t0[k] = s.t0; const kd = kindOf(s.i);
        if (kd.glow) st.glows.push({ key: 'g' + (st.n++), p: s.l.position.clone(), t0: now, peak: Math.min(2.2, 0.03 * s.i + 0.4), tau: kd.glow / 3, life: kd.glow * 1.3, dist: Math.min(4.5, 1.6 + s.i * 0.05), seed: st.n * 7919 });
      }
      const u = (now - s.t0) / (s.d * 1000), kd = kindOf(s.i);
      s.l.distance = kd.dist;
      s.l.intensity = u >= 1 ? 0 : s.i * kd.gain * nearGain(s.l.getWorldPosition(st.v).distanceTo(camP)) * Math.pow(1 - Math.max(0, u), kd.pow);
    });
    // 2. muzzle flashes of the units
    for (const [, e] of ctx.units()) {
      const lm = e.lastMz; if (!lm || st.seen.get(e) === lm) continue;
      st.seen.set(e, lm);
      if (NO_MZ.has(e.mzKey) || e.group.visible === false) continue;
      st.mz.set(e, { p: lm.p.clone(), t0: now, seed: (e.mzN | 0) + st.n++ });
    }
    for (const [e, m] of st.mz) {
      const age = (now - m.t0) / 1000; if (age > MZ.life) { st.mz.delete(e); continue; }
      const d = camP.distanceTo(m.p), prio = Math.min(1.5, Math.max(0.25, 8 / Math.max(d, 0.1)));
      const sc = MZ_SCALE[e.mzKey] ?? 1;
      L.claim(e, m.p, MZ.color, MZ.peak * sc * (0.8 + 0.4 * hash(m.seed)) * Math.exp(-age / MZ.tau), MZ.dist * (0.8 + 0.2 * sc), prio);
    }
    // 3. afterglow of the big flashes: it burns down with a little flicker
    for (let i = st.glows.length - 1; i >= 0; i--) {
      const g = st.glows[i], age = (now - g.t0) / 1000; if (age > g.life) { st.glows.splice(i, 1); continue; }
      const fl = 1 + 0.16 * Math.sin(age * 23 + hash(g.seed) * 6.28) + 0.08 * Math.sin(age * 47 + hash(g.seed + 1) * 6.28);
      L.claim(g.key, g.p, GLOW_COLOR, g.peak * nearGain(camP.distanceTo(g.p)) * Math.exp(-age / g.tau) * fl, g.dist, 0.9);
    }
  },
  dispose(st, ctx) {
    ctx.events && ctx.events.off(st.tap);
    ctx.flashLights.forEach((s, k) => { s.l.distance = st.dist0[k]; }); // the normal mode flashes as before (stepLights sets the strength next frame)
  },
});
