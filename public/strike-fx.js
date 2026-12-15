// The air strike: a jet comes in from its own side and fires the salvo. Looks only: the hits are decided by sim.js,
// every rocket is timed so that it arrives at the tick of its bomb.
import * as THREE from 'three';
import { DT } from './sim.js';
import { RT } from './rt.js';
import { f2w, WS, holoize, mat as unitMat } from './models3d.js';
import { buildJet as buildFineJet } from './model-jet.js';
import { current, teamShades } from './colors.js';

const HEIGHT = 480;
// one strafing run at an even speed: in from beyond the own end of the map, firing down and ahead while still short of the target,
// over it after OVER seconds, out beyond the other end
const ARRIVE = 2.2, OVER = 4.7, EDGE = 700, CRUISE = 1800, FLIGHT = 0.22, UP = 4.35; // ARRIVE: the jet flies in; FLIGHT: muzzle to ground
const speedOf = (strike) => Math.max(CRUISE, ((strike.dir > 0 ? strike.x : RT.w - strike.x) + EDGE) / (OVER - ARRIVE));

/** Where the jet of a strike is at time t (seconds since the order). */
export function jetAt(strike, t) {
  return { x: strike.x + strike.dir * speedOf(strike) * (t - OVER), y: strike.y, z: HEIGHT + Math.max(0, t - UP) * 420 };
}

/** Whether the jet is still over the map (or just beyond it). */
export const jetGone = (strike, t) => { const { x } = jetAt(strike, t); return strike.dir > 0 ? x > RT.w + EDGE : x < -EDGE; };

/** The strikes of a battle: one per team that bought one, aimed at the middle of its bombs. */
export function strikesOf(bombs) {
  return [0, 1].flatMap((team) => {
    const own = bombs.filter((b) => b.team === team);
    if (!own.length) return [];
    const mean = (k) => own.reduce((s, b) => s + b[k], 0) / own.length;
    return [{ team, dir: team === 0 ? 1 : -1, x: mean('x'), y: mean('y'), bombs: own }];
  });
}

/** Rounds in the air at time t, as [from, to] field points (head last): each leaves a gun pod of the jet and goes straight
 *  into the ground, arriving at the tick of its hit. */
export function rocketsAt(strike, t) {
  return strike.bombs.flatMap((b, i) => {
    const hit = b.tick * DT, k = (t - (hit - FLIGHT)) / FLIGHT;
    if (k < 0 || k > 1) return [];
    const a = jetAt(strike, hit - FLIGHT), x = a.x + strike.dir * 70, y = a.y + (i % 2 ? 30 : -30);
    const at = (q) => ({ x: x + (b.x - x) * q, y: y + (b.y - y) * q, z: a.z * (1 - q) });
    return [[at(Math.max(0, k - 0.3)), at(k)]];
  });
}

// the former block model, kept for comparison: ?old=jet
const OLD_JET = typeof location !== 'undefined' && (new URLSearchParams(location.search).get('old') || '').split(',').includes('jet');
function fineJet(color) { // faceted fighter-bomber, see model-jet.js
  const g = new THREE.Group(), in1 = new THREE.Group();
  in1.position.y = -9.5 * WS; g.add(in1); // model-jet.js stands on its ventral fin: put the fuselage axis back on the flight path
  g.userData.glow = buildFineJet({ g: in1, mat: (c) => unitMat(c, false), S: WS, sh: teamShades(color) }).glow;
  g.scale.setScalar(1.35);
  return g;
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
        const strike = strikesOf(a.bombs)[0], col = strike.team === me ? current.own : current.enemy, jet = OLD_JET ? buildJet(teamShades(col).T) : fineJet(col);
        jet.rotation.y = strike.dir > 0 ? 0 : Math.PI;
        scene.add(jet);
        jets.set(a.id, (e = { jet, strike }));
      }
      e.jet.visible = a.t >= ARRIVE && !jetGone(e.strike, a.t);
      const p = jetAt(e.strike, a.t);
      e.jet.position.copy(f2w(p.x, p.y, p.z));
      const firing = e.strike.bombs.some((b) => Math.abs(b.tick * DT - FLIGHT / 2 - a.t) < 0.2);
      e.jet.rotation.z = a.t > UP ? 0.2 : firing ? -0.18 : 0; // nose down while firing, up on the way out
      e.jet.rotation.x = a.t > UP ? Math.min(0.5, (a.t - UP) * 0.9) : 0; // and it banks away after the run
      if (e.jet.userData.glow) for (const [i, m] of e.jet.userData.glow.entries()) m.scale.set(1, (a.t > UP ? 1.9 : 1.15) + 0.3 * Math.sin(a.t * 70 + i * 2), 1); // afterburners flicker, longer on the climb out
      if (e.jet.visible) { // two hot streaks behind the engines: you see how fast it is
        const back = jetAt(e.strike, Math.max(0, a.t - 0.07));
        for (const side of [-22, 22]) beam(f2w(back.x, back.y + side, back.z), f2w(p.x - e.strike.dir * 45, p.y + side, p.z));
      }
      for (const [from, to] of rocketsAt(e.strike, a.t)) beam(f2w(from.x, from.y, from.z), f2w(to.x, to.y, to.z));
    }
  };
}
