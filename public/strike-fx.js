// The air strike: a jet comes in from its own side and drops one bomb. Looks only: the hit is decided by sim.js,
// the falling bomb and the explosion are bomb-fx.js (events bmbdrop / bmbhit).
import * as THREE from 'three';
import { STRIKE } from './sim.js';
import { FW } from './field-view.js';
import { f2w, WS, mat as unitMat } from './models3d.js';
import { buildJet as buildFineJet } from './model-jet.js';
import { current, teamShades } from './colors.js';

// one run at an even speed: in from beyond the own end of the map, the bomb goes STRIKE.fall before the impact, then the jet climbs out
const HEIGHT = STRIKE.height, ARRIVE = STRIKE.from - STRIKE.pre, OVER = STRIKE.from + STRIKE.past, EDGE = STRIKE.edge, CRUISE = STRIKE.cruise, UP = STRIKE.from - STRIKE.fall + 0.15;
const speedOf = (strike) => Math.max(CRUISE, ((strike.dir > 0 ? strike.x : FW - strike.x) + EDGE) / (OVER - ARRIVE));

/** Where the jet of a strike is at time t (seconds since the order). */
export function jetAt(strike, t) {
  return { x: strike.x + strike.dir * speedOf(strike) * (t - OVER), y: strike.y, z: HEIGHT + Math.max(0, t - UP) * 420 };
}

/** Whether the jet is still over the map (or just beyond it). */
export const jetGone = (strike, t) => { const { x } = jetAt(strike, t); return strike.dir > 0 ? x > FW + EDGE : x < -EDGE; };

/** The strikes of a battle: one per team that bought one, aimed at the middle of its bombs. */
export function strikesOf(bombs) {
  return [0, 1].flatMap((team) => {
    const own = bombs.filter((b) => b.team === team);
    if (!own.length) return [];
    const mean = (k) => own.reduce((s, b) => s + b[k], 0) / own.length;
    return [{ team, dir: team === 0 ? 1 : -1, x: mean('x'), y: mean('y'), bombs: own }];
  });
}

// the former block model, kept for comparison: ?old=jet
const OLD_JET = typeof location !== 'undefined' && (new URLSearchParams(location.search).get('old') || '').split(',').includes('jet');
export function fineJet(color) { // faceted fighter-bomber, see model-jet.js
  const g = new THREE.Group(), in1 = new THREE.Group();
  in1.position.y = -9.5 * WS; g.add(in1); // model-jet.js stands on its ventral fin: put the fuselage axis back on the flight path
  g.userData.glow = buildFineJet({ g: in1, mat: (c) => unitMat(c, false), S: WS, sh: teamShades(color) }).glow;
  g.scale.setScalar(1.35);
  return g;
}
function buildJet(color) {
  const g = new THREE.Group(), S = WS;
  const mat = (c) => { return new THREE.MeshLambertMaterial({ color: c }); };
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
      e.jet.rotation.z = a.t > UP ? 0.2 : 0; // nose up once the bomb is gone
      e.jet.rotation.x = a.t > UP ? Math.min(0.5, (a.t - UP) * 0.9) : 0; // and it banks away after the run
      if (e.jet.userData.glow) for (const [i, m] of e.jet.userData.glow.entries()) m.scale.set(1, (a.t > UP ? 1.9 : 1.15) + 0.3 * Math.sin(a.t * 70 + i * 2), 1); // afterburners flicker, longer on the climb out
      if (e.jet.visible) { // two hot streaks behind the engines: you see how fast it is
        const back = jetAt(e.strike, Math.max(0, a.t - 0.07));
        for (const side of [-22, 22]) beam(f2w(back.x, back.y + side, back.z), f2w(p.x - e.strike.dir * 45, p.y + side, p.z));
      }
    }
  };
}
