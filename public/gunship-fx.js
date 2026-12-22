// gunship-fx.js - the gunship as both players see it: a heavy plane circling far out over the table, and its shells on their way
// down. Looks only: rt.js decides when and where they hit. The same place for the same tick on every screen.
import * as THREE from 'three';
import { FH } from './field-view.js';
import { RT } from './rt.js';
import { f2w, WS } from './models3d.js';
import { current, teamShades } from './colors.js';

const LAP = 40 * 60, HEIGHT = 650; // ticks for one round of the map
/** Where gunship g is at `tick`: { x, y, z, a } (a: angle on its orbit). */
export function shipAt(g, tick) {
  const a = (g.team ? 0 : Math.PI) + Math.PI / 4 + ((tick - g.tick) / LAP) * Math.PI * 2;
  return { x: RT.w / 2 + Math.cos(a) * (g.near ?? RT.w * 0.4), y: FH / 2 + Math.sin(a) * (g.near ?? FH * 0.62), z: HEIGHT, a }; // near: the narrow circle of the show room (unit-stage.js)
}

export function buildPlane(color) {
  const g = new THREE.Group(), S = WS;
  const mat = (c) => { return new THREE.MeshLambertMaterial({ color: c }); };
  const body = mat(color), dark = mat('#1b222b');
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x * S, y * S, z * S); g.add(o); return o; };
  const box = (w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w * S, h * S, d * S), m, x, y, z);
  add(new THREE.CylinderGeometry(13 * S, 13 * S, 120 * S, 10), body, 0, 0, 0).rotation.z = Math.PI / 2;
  add(new THREE.SphereGeometry(13 * S, 10, 8), body, 60, 0, 0);
  add(new THREE.ConeGeometry(13 * S, 45 * S, 10), body, -82, 0, 0).rotation.z = Math.PI / 2;
  box(30, 4, 190, body, 8, 12, 0); // high straight wing
  box(18, 3, 66, body, -82, 6, 0); box(22, 34, 3, body, -86, 22, 0); // tail
  for (const z of [-62, -34, 34, 62]) { box(26, 9, 9, dark, 16, 7, z); box(1.5, 34, 4, dark, 30, 7, z); } // engines and propellers
  for (const x of [30, 2, -26]) box(5, 5, 22, dark, x, -5, 20); // the guns look out of the left side, towards the field
  g.scale.setScalar(3.6);
  return g;
}

/** Returns update(air, me, beam): air = { tick, ships: [{ id, team, tick, until }], shells: [{ from, tick, x, y, gun, ship }], own: id the viewer
 *  is aboard (not drawn) }, or null. */
export function createGunshipFx(scene) {
  const planes = new Map();
  return function update(air, me, beam) {
    const ships = air?.ships ?? [], ids = new Set(ships.map((s) => s.id));
    for (const [id, p] of planes) if (!ids.has(id)) { scene.remove(p); planes.delete(id); }
    for (const s of ships) {
      let p = planes.get(s.id);
      if (!p) { planes.set(s.id, (p = buildPlane(teamShades(s.team === me ? current.own : current.enemy).T))); scene.add(p); }
      const at = shipAt(s, air.tick), next = shipAt(s, air.tick + 30);
      p.position.copy(f2w(at.x, at.y, at.z));
      p.rotation.set(0, Math.atan2(-(next.y - at.y), next.x - at.x), 0);
      p.rotateX(-0.28); // banked into the turn, the guns down
      p.visible = s.id !== air.own;
    }
    for (const b of air?.shells ?? []) {
      if (air.tick < b.from || air.tick >= b.tick) continue;
      const a = shipAt(b.ship, b.from), k = (air.tick - b.from) / (b.tick - b.from), at = (q) => f2w(a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q, a.z * (1 - q));
      beam(at(Math.max(0, k - (b.gun ? 0.16 : 0.35))), at(k), b.gun ? 6 : 2.5);
      if (k < 0.15) beam(at(0), at(0.05), b.gun ? 10 : 5); // muzzle flash
    }
  };
}
