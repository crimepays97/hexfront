// The air strike: a jet comes in from its own side and fires the salvo. Looks only: the hits are decided by sim.js,
// every rocket is timed so that it arrives at the tick of its bomb.
import * as THREE from 'three';
import { DT } from './sim.js';
import { f2w, WS, holoize } from './models3d.js';
import { current, teamShades } from './colors.js';

const SPEED = 420, BEFORE = 560, HEIGHT = 230, FLIGHT = 0.45, LEAVE = 4.2;

/** Where the jet of a strike is at time t (seconds of the battle, negative during the lead-in). */
export function jetAt(strike, t) {
  const climb = Math.max(0, t - 2);
  return { x: strike.x + strike.dir * (SPEED * t - BEFORE), y: strike.y, z: HEIGHT + climb * climb * 70 };
}

/** The strikes of a battle: one per team that bought one, aimed at the middle of its bombs. */
export function strikesOf(bombs) {
  return [0, 1].flatMap((team) => {
    const own = bombs.filter((b) => b.team === team);
    if (!own.length) return [];
    const mean = (k) => own.reduce((s, b) => s + b[k], 0) / own.length;
    return [{ team, dir: team === 0 ? 1 : -1, x: mean('x'), y: mean('y'), bombs: own }];
  });
}

/** Rockets in the air at time t, as [from, to] field points (head last). */
export function rocketsAt(strike, t) {
  return strike.bombs.flatMap((b, i) => {
    const hit = b.tick * DT, k = (t - (hit - FLIGHT)) / FLIGHT;
    if (k < 0 || k > 1) return [];
    const a = jetAt(strike, hit - FLIGHT), side = i % 2 ? 14 : -14;
    const at = (q) => ({ x: a.x + (b.x - a.x) * q, y: a.y + side + (b.y - a.y - side) * q, z: (a.z - 8) * (1 - q * q) });
    return [[at(Math.max(0, k - 0.22)), at(k)]];
  });
}

function buildJet(color) {
  const g = new THREE.Group(), S = WS;
  const mat = (c) => { const m = new THREE.MeshLambertMaterial({ color: c }); holoize(m); return m; };
  const body = mat(color), dark = mat('#20262e');
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x * S, y * S, z * S); g.add(o); return o; };
  const box = (w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w * S, h * S, d * S), m, x, y, z);
  box(74, 11, 12, body, 0, 0, 0);
  add(new THREE.ConeGeometry(6 * S, 22 * S, 8), body, 48, 0, 0).rotation.z = -Math.PI / 2;
  for (const s of [-1, 1]) {
    box(20, 2, 44, body, -6, 0, s * 26).rotation.y = s * 0.45; // swept wings
    box(12, 2, 20, body, -34, 1, s * 13).rotation.y = s * 0.45;
    box(14, 16, 2, body, -32, 10, s * 6); // twin fins
    box(16, 4, 4, dark, -2, -5, s * 22); // rocket pods
  }
  box(16, 7, 8, dark, 18, 7, 0); // canopy
  const glow = new THREE.Mesh(new THREE.SphereGeometry(5 * S, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc070 }));
  glow.position.set(-39 * S, 0, 0);
  g.add(glow);
  g.scale.setScalar(1.5);
  return g;
}

/** Returns update(air, me, beam): air = the running strikes [{ id, t (seconds since the order), bombs }], or null. */
export function createStrikeFx(scene) {
  const jets = new Map(); // strike id -> { jet, strike }
  return function update(air, me, beam) {
    const list = air ?? [], ids = new Set(list.map((s) => s.id));
    for (const [id, e] of jets) if (!ids.has(id)) { scene.remove(e.jet); jets.delete(id); }
    for (const a of list) {
      let e = jets.get(a.id);
      if (!e) {
        const strike = strikesOf(a.bombs)[0], jet = buildJet(teamShades(strike.team === me ? current.own : current.enemy).T);
        jet.rotation.y = strike.dir > 0 ? 0 : Math.PI;
        scene.add(jet);
        jets.set(a.id, (e = { jet, strike }));
      }
      e.jet.visible = a.t < LEAVE;
      const p = jetAt(e.strike, a.t);
      e.jet.position.copy(f2w(p.x, p.y, p.z));
      e.jet.rotation.z = Math.max(0, a.t - 2) * 0.18; // nose up on the way out
      for (const [from, to] of rocketsAt(e.strike, a.t)) beam(f2w(from.x, from.y, from.z), f2w(to.x, to.y, to.z));
    }
  };
}
