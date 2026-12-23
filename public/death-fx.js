// death-fx.js - every vehicle dies in its own way (Bene 23.12.2026, V661). Looks only: the simulation has removed the unit at the tick of
// its death, what follows from here is a pure function of that tick, so both browsers see the same. While a script runs the wreck keeps its
// parts (hull, turret, gun, rotors, rockets); at its end it is merged into the usual few meshes (wreck-bake.js).
//   const deaths = makeDeaths({ burst, emit, CELL, sparks, flameAt, debris })
//   deaths.wants(w, tick)        true: build this wreck with its parts (buildWreck(…, true)) and hand it to add()
//   deaths.add(w, wreck)         wreck = the group of buildWreck with userData.rig
//   deaths.step(tick, PT, cue)   once per frame; cue(sound, x, y, gain, shake) goes to game.js
// The scripts themselves are in death-scripts.js.
import * as THREE from 'three';
import { S, f2w } from './models3d.js';
import { DT } from './sim.js';
import { DEATHS, FPM, TAU, q, smooth } from './death-scripts.js';
import { bakeWreck } from './wreck-bake.js';
import { AIR, fallOf } from './wreck-fall.js';

export { DEATHS };
const MAX_LIVE = 10; // more at once simply lie there as wrecks
const PALE = { grey: '92,86,80', white: '210,205,196', black: '34,30,28' };
const PARTS = ['body', 'turret', 'gun', 'missile'];
const WARM = [1, 0.8, 0.4]; // tracers and sparks

export function makeDeaths({ burst, emit, CELL, sparks, flameAt, debris }) {
  const live = new Map(); // wreck record w -> state
  const _e = new THREE.Euler(), _r = new THREE.Quaternion(), _v = new THREE.Vector3(), _box = new THREE.Box3(), _m = new THREE.Matrix4();

  const wants = (w, tick) => !!DEATHS[w.kind] && !w.still && !w.nuke && live.size < MAX_LIVE && (tick - w.t) * DT < 0.5;

  function add(w, wreck) {
    const rig = wreck.userData.rig; if (!rig) return;
    wreck.updateMatrixWorld(true);
    for (const p of Object.values(rig.parts)) { // the point each part turns about: its own middle, in its parent's frame, in the pose of the wreck
      _box.setFromObject(p.o);
      if (_box.isEmpty()) p.c = p.o.position.clone(); else p.c = _box.getCenter(new THREE.Vector3()).applyMatrix4(_m.copy(p.o.parent.matrixWorld).invert());
    }
    const st = { w, wreck, rig, D: DEATHS[w.kind], next: 0, last: 0, fr: [], rockets: [], seed: (Math.imul((w.id | 0) + 7, 2654435761) >>> 0) || 1 };
    st.at = [...st.D.at].sort((a, b) => a[0] - b[0]);
    live.set(w, st);
    pose(st, 0);
  }

  // every part: from how it stood alive into how it lies as a wreck, plus the movement of the script
  function pose(st, t) {
    const { rig, D } = st, off = D.pose(t), k = smooth(q(t, D.char, 0.22)), body = rig.parts.body.o;
    for (const name of PARTS) {
      const p = rig.parts[name]; if (!p) continue;
      p.o.position.lerpVectors(p.alive.p, p.dead.p, k); p.o.quaternion.slerpQuaternions(p.alive.q, p.dead.q, k); p.o.scale.lerpVectors(p.alive.s, p.dead.s, k);
      const o = off[name]; if (!o) continue;
      const inBody = name !== 'body', sx = inBody ? body.scale.x : 1, sy = inBody ? body.scale.y : 1, sz = inBody ? body.scale.z : 1;
      _r.setFromEuler(_e.set(o.roll || 0, o.yaw || 0, o.pitch || 0, 'YZX'));
      _v.copy(p.o.position).sub(p.c).applyQuaternion(_r).add(p.c);
      p.o.position.set(_v.x + ((o.f || 0) * S) / sx, _v.y + ((o.h || 0) * S) / sy, _v.z + ((o.s || 0) * S) / sz);
      p.o.quaternion.premultiply(_r);
    }
    if (rig.rockets) rig.rockets.o.count = off.rockets === undefined ? 0 : Math.round(rig.rockets.n * off.rockets);
    if (t >= D.char && !rig.burnt) { rig.burnt = true; for (const [mesh, m] of rig.char) mesh.material = m; }
    if (!AIR[st.w.kind]) for (const o of rig.plates) o.visible = t >= D.char + 0.2; // (of aircraft wreck-fall.js shows them after the hit)
  }

  // ---------- what a script can do; positions in model units: f forward, s sideways, h up ----------
  let st = null, PT = null, cue = null, T = 0, dT = 0;
  const rnd = () => (st.seed = (Math.imul(st.seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pt = (f, s) => { const a = st.w.a; return [st.w.x + (Math.cos(a) * f - Math.sin(a) * s) * FPM, st.w.y + (Math.sin(a) * f + Math.cos(a) * s) * FPM]; };
  const dir = (f, s) => { const a = st.w.a; return [Math.cos(a) * f - Math.sin(a) * s, Math.sin(a) * f + Math.cos(a) * s]; };
  const push = (p) => { if (PT && PT.length < 640) PT.push(p); };
  const alt = () => { if (!AIR[st.w.kind]) return 0; const F = fallOf(st.w.kind); if (T >= F.drop) return 0; const x = T / F.drop; return (st.height || AIR[st.w.kind]) * (1 - x * x); };
  const c = {
    get t() { return T; },
    rr: (lo, hi) => lo + (hi - lo) * rnd(),
    a: (turnBy) => st.w.a + turnBy,
    alt,
    every(rate, fn) { let n = rate * dT + rnd(); while (n >= 1) { fn(); n--; } },
    sound(name, gain, shake = 0) { cue?.(name, st.w.x, st.w.y, gain, shake); },
    boom(f, s, h, k, shake = 0) { const [x, y] = pt(f, s); burst(x, y, h * FPM, k); if (k >= 0.9) cue?.('boom', x, y, Math.min(1.5, k * 0.7), shake); else if (shake) cue?.(null, x, y, 0, shake); },
    pop(f, s, h) { const [x, y] = pt(f, s); burst(x, y, h * FPM, 0.3); },
    airBoom(f, s, k) { const [x, y] = pt(f, s); burst(x, y, alt() + 10, k); cue?.('boom', x, y, k * 0.6, 0); },
    airSmoke(f, s, fire) { const [x, y] = pt(f, s), h = alt() + 8; push({ x, y, vx: c.rr(-14, 14), vy: c.rr(-14, 14), h, vh: c.rr(8, 24), l: 1.3, m: 1.3, s: c.rr(14, 24), k: 0, c: PALE.black, wd: 1 }); if (fire) push({ x, y, vx: c.rr(-25, 25), vy: c.rr(-25, 25), h, vh: c.rr(0, 30), l: 0.4, m: 0.4, s: c.rr(14, 22), k: 1, burn: 1 }); },
    fire(f, s, h, size, power) { const [x, y] = pt(f, s); flameAt(x, y, h * FPM, size, power, dT); },
    jet(at, d, speed, size, rate) {
      c.every(rate, () => {
        const [x, y] = pt(at[0], at[1]), [dx, dy] = dir(d[0], d[1]), v = speed * c.rr(0.7, 1.1), l = c.rr(0.25, 0.55);
        push({ x, y, h: at[2] * FPM, vx: dx * v + c.rr(-26, 26), vy: dy * v + c.rr(-26, 26), vh: d[2] * v + c.rr(-10, 20), l, m: l, s: size * c.rr(0.6, 1.15), k: 1, burn: 1 });
      });
    },
    smoke(f, s, h, n, size, col, rise) { for (let i = 0; i < n; i++) { const [x, y] = pt(f, s), l = c.rr(1.4, 2.6); push({ x, y, h: h * FPM + 2, vx: c.rr(-16, 16), vy: c.rr(-16, 16), vh: rise * c.rr(0.6, 1.3), l, m: l, s: size, k: 0, c: col, wd: 1 }); } },
    wave(r) { for (let i = 0; i < 34; i++) { const a = (i / 34) * TAU + c.rr(-0.1, 0.1), v = r * c.rr(1.4, 2.4), l = c.rr(0.3, 0.6); push({ x: st.w.x, y: st.w.y, h: 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: c.rr(10, 40), l, m: l, s: c.rr(18, 34), k: 1, burn: 1 }); } },
    spark(f, s, h, n, v) { const [x, y] = pt(f, s); sparks(f2w(x, y, h * FPM + 2), n, v, v * 0.6, 0.55); },
    tracer(f, s, h, a, v, lift) { const [x, y] = pt(f, s), p = f2w(x, y, h * FPM); emit({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * v, vy: lift * v, vz: Math.sin(a) * v, g: 260, dr: 0.8, life: c.rr(0.4, 0.85), s0: 8, s1: 3.5, c: WARM, c1: [1, 0.35, 0.05], a: 1, add: true, mode: 1, len: 0.12, cell: CELL.streak }); },
    slide(f, s) { const [x, y] = pt(f, s), [dx, dy] = dir(-1, c.rr(-0.6, 0.6)), v = c.rr(80, 240), p = f2w(x, y, 3); emit({ x: p.x, y: p.y, z: p.z, vx: dx * v, vy: c.rr(20, 120), vz: dy * v, g: 520, dr: 1.2, life: c.rr(0.2, 0.5), s0: 3, s1: 0.8, c: WARM, c1: [1, 0.4, 0.08], a: 1, add: true, mode: 1, len: 0.05, cell: CELL.streak }); },
    scatter(f, s, h, n, col, size, v, up, g, life, cell, add) { const [x, y] = pt(f, s), p = f2w(x, y, h * FPM); for (let i = 0; i < n; i++) { const a = c.rr(0, TAU), sp = v * c.rr(0.25, 1); emit({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * sp, vy: up * c.rr(0.3, 1.3), vz: Math.sin(a) * sp, g, dr: 1.5, life: life * c.rr(0.6, 1.3), s0: size, s1: size * 0.8, c: col, a: 1, pw: 4, add, cell, rot: c.rr(0, TAU), rs: c.rr(-9, 9) }); } },
    money(f, s, h, n) { c.scatter(f, s, h, n, [0.42, 0.82, 0.4], 6.5, 130, 190, 150, 1.9, CELL.casing); },
    gold(f, s, h, n) { c.scatter(f, s, h, n, [1, 0.78, 0.28], 3.2, 240, 250, 560, 1, CELL.spark, true); },
    glass(f, s, h, n) { c.scatter(f, s, h, n, [0.72, 0.86, 0.95], 2.4, 220, 160, 560, 0.8, CELL.shard); },
    brass(f, s, h, n) { c.scatter(f, s, h, n, [0.86, 0.66, 0.26], 2.8, 120, 210, 560, 1.3, CELL.casing); },
    supplies(f, s, h, n) { c.scatter(f, s, h, n / 2, [0.9, 0.9, 0.86], 4.6, 160, 170, 520, 1.6, CELL.chunk); c.scatter(f, s, h, n / 2, [0.78, 0.12, 0.1], 3, 150, 180, 520, 1.6, CELL.chunk); },
    dirt(f, s, n) { c.scatter(f, s, 1, n, [0.34, 0.27, 0.18], 4, 200, 250, 620, 1.3, CELL.chunk); },
    arc(f, s, h, n) { c.scatter(f, s, h, n, [0.45, 0.75, 1], 3.6, 180, 90, 300, 0.22, CELL.star, true); },
    throw(plan, f, s, h) { const [x, y] = pt(f, s); debris({ kind: st.w.kind, x, y, a: st.w.a, id: (st.w.id | 0) * 31 + st.next, h: h * FPM, plan }); },
    rocket(f, s, h, a, lift, v) { const [x, y] = pt(f, s); st.rockets.push({ x, y, h: h * FPM + 4, vx: Math.cos(a) * v * Math.cos(lift), vy: Math.sin(a) * v * Math.cos(lift), vh: v * Math.sin(lift), age: 0 }); cue?.('bab', x, y, 0.5, 0); },
  };

  // loose rockets: they corkscrew off on a smoke trail and burst where they come down
  function fly(dt) {
    for (let i = st.rockets.length - 1; i >= 0; i--) {
      const r = st.rockets[i];
      if (dt <= 0) continue; // paused
      for (let left = dt; left > 0; left -= DT) {
        const h = Math.min(DT, left);
        r.age += h; r.vh -= 330 * h; r.x += r.vx * h + Math.cos(r.age * 23) * 1.2; r.y += r.vy * h + Math.sin(r.age * 23) * 1.2; r.h += r.vh * h;
        if (r.h <= 2 || r.age > 1.6) break;
      }
      if (r.h <= 2 || r.age > 1.6) { burst(r.x, r.y, Math.max(2, r.h), 0.6); st.rockets.splice(i, 1); continue; }
      const p = f2w(r.x, r.y, r.h);
      emit({ x: p.x, y: p.y, z: p.z, life: 0.07, s0: 16, s1: 9, c: [1, 0.82, 0.45], a: 1, add: true, cell: CELL.blast });
      push({ x: r.x, y: r.y, h: r.h, vx: c.rr(-6, 6), vy: c.rr(-6, 6), vh: c.rr(2, 10), l: 0.9, m: 0.9, s: c.rr(6, 10), k: 0, c: i % 2 ? PALE.grey : PALE.white, wd: 1 });
    }
  }

  function step(tick, list, sound) {
    PT = list; cue = sound;
    for (const [w, s] of live) {
      st = s; T = (tick - w.t) * DT;
      if (!s.wreck.parent || !s.wreck.parent.parent) { live.delete(w); continue; } // the field was cleared
      dT = Math.max(0, Math.min(0.05, T - s.last)); s.last = Math.max(s.last, T); // game time: a paused match stands still
      if (AIR[w.kind] && s.height === undefined) s.height = s.wreck.userData.height;
      while (s.next < s.at.length && s.at[s.next][0] <= T) { const fn = s.at[s.next][1]; s.next++; fn(c); }
      for (const [a, b, fn] of s.D.flow) if (T >= a && T < b) fn(c);
      if (s.rockets.length) fly(dT);
      pose(s, Math.min(T, s.D.dur));
      if (T >= s.D.dur && !s.rockets.length) { live.delete(w); bakeWreck(s.wreck, !!AIR[w.kind]); }
    }
    st = null; PT = null;
  }

  return { wants, add, step, clear: () => live.clear(), get size() { return live.size; } };
}
