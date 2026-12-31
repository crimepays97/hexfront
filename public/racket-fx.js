// racket-fx.js - the round of a Protection racketeer (Bene, 29.12.2026): once a minute the man who collects at a house walks to its door, knocks, the door opens a gap and banknotes fly out.
// An enemy in his range or a hit breaks it off at once: he runs back to his place and the door falls shut. Looks only: in the rules he stands at his place all the time (u.x, u.y), the
// picture draws him beside it (shiftOf, like u.lag of the show room). All from the tick of the match. Off in the performance mode.
import * as THREE from 'three';
import { Q, WEAPONS } from './sim.js';
import { HOUSE } from './houses.js';
import { f2w, WS } from './models3d.js';
import { armIK } from './model-soldier.js';
import { doorOf } from './house-door.js';
import { route } from './racket-way.js';
import { PERF } from './perf.js';

export const ROUND = { every: 60, first: 6, walk: 80, run: 330, max: 700, calm: 4, stand: 24 }; // seconds between two rounds and before the first one; field units per second; longest way; quiet after a hit; before the door
const KNOCK = [0.5, 0.85, 1.2], OPEN = 2.1, CASH = 2.4, SHUT = 4.6, DONE = 5.3, GAP = 0.62, NOTES = 24, SLOTS = 8; // seconds at the door; GAP: how far the leaf turns (radians)
const men = new Map(); let last = -1; // unit id -> his round
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** How far beside his place in the rules the unit is drawn: { x, y, a, at } or undefined. at: 0..1, how exactly he keeps to it. */
export const shiftOf = (u) => men.get(u.id)?.lag;
/** His round (for tests and pictures). */
export const roundOf = (id) => men.get(id);

const inRange = (u, L) => L.some((o) => (o.team & 1) !== (u.team & 1) && o.hp > 0 && !o.ghost && Math.hypot(o.x - u.x, o.y - u.y) <= WEAPONS.erp.r);
/** Is he fighting, or is somebody at him? */
export const disturbed = (u, L, tick) => !!u.tg || (u.ht !== undefined && tick - u.ht < ROUND.calm * 60) || inRange(u, L);
const collects = (u, hz, city) => u.xk !== undefined && !hz.ar?.[u.xk] /* an area its map shapes can lie away from the door: no knocking there */ && hz.own[u.xk] === (u.team & 1) && hz.mem[u.xk].some((i) => { const c = city[i]; return Math.hypot(Math.max(0, Math.abs(u.x - c.x) - c.hw), Math.max(0, Math.abs(u.y - c.y) - c.hh)) <= HOUSE.zone; });

/** The way to the nearest door of the house he collects at, or null: { c, d, pts, len }. */
export function wayToDoor(u, hz, city) {
  let best = null; const near = city.filter((c) => !c.dead && Math.abs(c.x - u.x) < 900 && Math.abs(c.y - u.y) < 900);
  for (const i of hz.mem[u.xk]) {
    const c = city[i], d = c.dead ? null : doorOf(c); if (!d) continue;
    const at = (o) => [c.x + d.x * Q + d.nx * o + d.ny * 13, c.y + d.y * Q + d.ny * o - d.nx * 13], w = route([u.x, u.y], at(48), near); // a step to the side of the handle, the leaf opens past him
    if (!w) continue; w.pts.push(at(ROUND.stand)); w.len += 48 - ROUND.stand;
    if (w.len <= ROUND.max && (!best || w.len < best.len)) best = { c, d, ...w };
  }
  return best;
}
/** The point `s` along a way and the direction there. */
export function along(pts, s) {
  for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay); if (s <= l || i === pts.length - 1) { const q = l ? Math.min(1, s / l) : 1; return { x: ax + (bx - ax) * q, y: ay + (by - ay) * q, a: Math.atan2(by - ay, bx - ax) }; } s -= l; }
  return { x: pts[0][0], y: pts[0][1], a: 0 };
}

/** One step of all rounds; L: the units the viewer sees. */
export function stepRounds(L, tick, hz, city) {
  if (tick < last || last < 0) men.clear();
  const dt = Math.min(0.25, Math.max(0, tick - last) / 60), T = tick / 60; last = tick;
  if (PERF.on || !hz?.mem || !city) { men.clear(); return men; }
  const here = new Set();
  for (const u of L) {
    if (u.w !== 'erp' || u.t !== 'sol' || u.yard) continue; here.add(u.id);
    let m = men.get(u.id); if (!m) men.set(u.id, m = { x: u.x, y: u.y, still: T, next: null, v: null, h: 0, open: 0 });
    if (Math.hypot(u.x - m.x, u.y - m.y) > 12) { m.x = u.x; m.y = u.y; m.still = T; }
    const works = collects(u, hz, city), v = m.v; m.u = u;
    if (!v) {
      if (!works) { m.next = null; continue; }
      if (T - m.still < 1.5) continue; // he has only just arrived
      m.next ??= T + ROUND.first + rnd(u.id, 1) * 8;
      if (T < m.next || disturbed(u, L, tick)) continue;
      m.next = T + ROUND.every; const w = wayToDoor(u, hz, city); if (!w) continue;
      m.v = { ...w, s: 0, mode: 'go', at: null, cut: null, seed: u.id * 31 + Math.round(T), x0: u.x, y0: u.y }; m.h = u.a ?? 0; continue;
    }
    if (v.mode !== 'run' && (!works || v.c.dead || T - m.still < 0.5 || disturbed(u, L, tick))) { v.mode = 'run'; v.cut = v.at === null ? -1 : T - v.at; } // broken off
    if (v.mode === 'go') { v.s += ROUND.walk * dt; if (v.s >= v.len) { v.s = v.len; v.mode = 'door'; v.at = T; } }
    else if (v.mode === 'door') { if (T - v.at >= DONE) v.mode = 'back'; }
    else v.s = Math.max(0, v.s - (v.mode === 'run' ? ROUND.run : ROUND.walk) * dt);
    const q = v.at === null ? -1 : T - v.at, wide = v.mode !== 'run' && q > OPEN && q < SHUT; m.open += ((wide ? 1 : 0) - m.open) * Math.min(1, dt * (wide ? 5 : 12)); if (!wide && m.open < 0.02) m.open = 0;
    const p = along(v.pts, v.s), home = v.s <= 0 && v.mode !== 'go';
    const want = v.mode === 'door' ? Math.atan2(-v.d.ny, -v.d.nx) : v.mode === 'go' ? p.a : u.tg || home ? u.a ?? 0 : p.a + Math.PI; m.h += wrap(want - m.h) * Math.min(1, dt * 9);
    m.lag = { x: p.x - v.x0, y: p.y - v.y0, a: wrap(m.h - (u.a ?? 0)), at: soft(v.s / 40) };
    if (home && Math.abs(wrap(m.h - (u.a ?? 0))) < 0.05) m.lag = undefined;
    if (home && !m.lag && !m.open && (v.at === null || q > CASH + 7)) m.v = null;
  }
  for (const [id, m] of men) if (!here.has(id)) men.delete(id);
  return men;
}

// ---------- the picture
const HAND = new THREE.Vector3();
/** After poseUnit: his free left hand knocks, then it is held out for the money. */
export function knock(e, u) {
  const m = men.get(u.id), v = m?.v, d = e.dyn; if (!v || v.mode !== 'door' || e.lod || !d?.arms) return;
  const q = last / 60 - v.at, up = soft(q / 0.4) * (1 - soft((q - 1.4) / 0.4)), hold = soft((q - 2.3) / 0.4) * (1 - soft((q - DONE + 0.7) / 0.6)); if (up + hold < 0.01) return;
  let hit = 0; for (const t of KNOCK) hit = Math.max(hit, 1 - Math.abs(q - t) / 0.13);
  const a = d.arms[1], w = Math.max(up, hold), k = up / (up + hold);
  HAND.set(a.sho.x + (4.4 + 1.5 * soft(hit)) * k + 4.6 * (1 - k), a.sho.y + 0.9 * k - 2.6 * (1 - k), a.sho.z + 0.9);
  HAND.lerp(new THREE.Vector3(a.sho.x + 0.6, a.sho.y - 6, a.sho.z - 0.5), 1 - w); armIK(a, HAND, -0.3, -1, -0.6);
}

function noteTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 28; const g = c.getContext('2d');
  g.fillStyle = '#7fae78'; g.fillRect(0, 0, 64, 28); g.strokeStyle = '#33603a'; g.lineWidth = 3; g.strokeRect(2.5, 2.5, 59, 23); g.fillStyle = '#dbe8c8'; g.beginPath(); g.ellipse(32, 14, 10, 9, 0, 0, 7); g.fill();
  g.fillStyle = '#33603a'; g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.fillText('$', 32, 19); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Where note i is `t` seconds after it left the gap, in field units from the threshold: [out, side, up, how long it still lies there 0..1]. */
export function noteAt(i, seed, t, z0) {
  const r = (n) => rnd(seed + i * 7.3, n), sp = 40 + 85 * r(1), sd = (r(2) - 0.62) * 130, up = 34 + 56 * r(3), slow = (1 - Math.exp(-1.7 * t)) / 1.7, h = z0 + up * slow * 1.5 - 21 * Math.max(0, t - 0.25) ** 1.25, air = h > 1.2;
  return [2 + sp * slow + (air ? 3 * Math.sin(t * 5 + i) : 0), sd * slow, Math.max(1.2, h), 1 - soft((t - 4.4 - r(4)) / 0.6), air];
}
/** Returns update(L, tick, hz, city): the doors and the notes. Built with the first round. */
export function createRacketFx(scene) {
  let S = null; const M4 = new THREE.Matrix4(), P = new THREE.Vector3(), R = new THREE.Quaternion(), E = new THREE.Euler(), Z = new THREE.Vector3();
  const make = () => {
    const box = new THREE.BoxGeometry(1, 1, 1), dark = new THREE.MeshBasicMaterial({ color: 0x120d09 }), brass = new THREE.MeshLambertMaterial({ color: 0xc0a060 }), root = new THREE.Group();
    const doors = Array.from({ length: SLOTS }, () => {
      const g = new THREE.Group(), hinge = new THREE.Group(), wood = new THREE.MeshLambertMaterial(), rail = new THREE.MeshLambertMaterial(), put = (p, m) => { const o = new THREE.Mesh(box, m); o.castShadow = o.receiveShadow = m !== dark; p.add(o); return o; };
      const hole = put(g, dark), leaf = put(hinge, wood), bars = [put(hinge, rail), put(hinge, rail)], knob = put(hinge, brass); hole.userData.flag = true; g.add(hinge); g.visible = false; root.add(g); return { g, hinge, hole, leaf, bars, knob, wood, rail };
    });
    const notes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.44), new THREE.MeshLambertMaterial({ map: noteTexture(), side: THREE.DoubleSide }), SLOTS * NOTES); notes.frustumCulled = false; notes.castShadow = true; notes.userData.flag = true; notes.count = 0; root.add(notes);
    scene.add(root); return { root, doors, notes };
  };
  return function update(L, tick, hz, city) {
    stepRounds(L, tick, hz, city); let n = 0, used = 0;
    for (const m of men.values()) {
      const v = m.v; if (!v || v.at === null || used >= SLOTS) continue; S ??= make();
      const D = S.doors[used++], d = v.d, K = Q * WS, w = 2 * d.hw * K, h = (d.z1 - d.z0) * K, o = f2w(v.c.x, v.c.y), y0 = o.y + d.z0 * K; D.g.visible = m.open > 0 && !v.c.dead;
      if (D.g.visible) { // local: x along the wall to the handle, z out of the wall
        D.g.position.set(o.x + d.x * K, y0, o.z + d.y * K); D.g.rotation.y = Math.atan2(d.nx, d.ny);
        D.hole.scale.set(w, h, 0.012); D.hole.position.set(0, h / 2, 0.006); D.hinge.position.set(-w / 2, 0, 0.02); D.hinge.rotation.y = -GAP * m.open;
        const th = 1.5 * K; D.leaf.scale.set(w, h, th); D.leaf.position.set(w / 2, h / 2, th / 2); if (Array.isArray(d.c)) D.wood.color.setRGB(d.c[0], d.c[1], d.c[2]); else D.wood.color.set(d.c); D.rail.color.copy(D.wood.color).multiplyScalar(0.62); // a colour of the world kit is a code or three numbers
        D.bars.forEach((b, i) => { b.scale.set(w * 0.94, h * 0.05, th * 1.7); b.position.set(w / 2, h * (i ? 0.76 : 0.26), th / 2); }); D.knob.scale.set(2 * K, 2 * K, 5 * K); D.knob.position.set(w * 0.88, h * 0.48, th);
      }
      const q = tick / 60 - v.at, end = v.cut === null ? 99 : v.cut;
      for (let i = 0; i < NOTES; i++) {
        const born = CASH + i * 0.07, t = q - born; if (t < 0 || born > end) continue;
        const [out, side, up, left, air] = noteAt(i, v.seed, t, (d.z1 - d.z0) * Q * 0.55); if (left <= 0) continue;
        const sx = d.hw * Q * 0.55 + side, fx = v.c.x + d.x * Q + d.nx * out + d.ny * sx, fy = v.c.y + d.y * Q + d.ny * out - d.nx * sx; P.copy(f2w(fx, fy, up)); if (air) P.y += d.z0 * K * Math.max(0, 1 - t);
        E.set(air ? -1.57 + 1.1 * Math.sin(t * 6.1 + i * 2) : -1.57, air ? 0.8 * Math.sin(t * 4.3 + i) : 0, i * 1.9 + (air ? t * 2.4 : 0)); R.setFromEuler(E); Z.setScalar(19 * WS * left);
        S.notes.setMatrixAt(n++, M4.compose(P, R, Z));
      }
    }
    if (!S) return; for (let i = used; i < SLOTS; i++) S.doors[i].g.visible = false;
    S.notes.count = n; S.notes.visible = n > 0; if (n) S.notes.instanceMatrix.needsUpdate = true;
  };
}
