// gunship-fx.js - the gunship as both players see it: a heavy plane circling far out over the table, and its shells on their way
// down. Looks only: rt.js decides when and where they hit. The same place for the same tick on every screen.
import * as THREE from 'three';
import { FH } from './field-view.js';
import { RT } from './rt.js';
import { f2w, WS } from './models3d.js';
import { current, teamShades } from './colors.js';
import { buildGunship } from './model-gunship.js';

const LAP = 40 * 60, HEIGHT = 1300; // ticks for one round of the map
/** Where gunship g is at `tick`: { x, y, z, a } (a: angle on its orbit). */
export function shipAt(g, tick) {
  const a = (g.team ? 0 : Math.PI) + Math.PI / 4 - ((tick - g.tick) / LAP) * Math.PI * 2; // this way round its left side, with the guns, looks in at the field
  return { x: RT.w / 2 + Math.cos(a) * (g.near ?? RT.w * 0.4), y: FH / 2 + Math.sin(a) * (g.near ?? FH * 0.62), z: HEIGHT, a }; // near: the narrow circle of the show room (unit-stage.js)
}

/** The gunship as a model (model-gunship.js), at the size it circles in. */
export function buildPlane(color) {
  const g = buildGunship(color);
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
      if (!p) { planes.set(s.id, (p = buildPlane(teamShades(s.team === me ? current.own : current.enemy).C))); scene.add(p); }
      const at = shipAt(s, air.tick), next = shipAt(s, air.tick + 30);
      p.position.copy(f2w(at.x, at.y, at.z));
      p.rotation.set(0, Math.atan2(-(next.y - at.y), next.x - at.x), 0);
      p.rotateX(-0.28); // banked into the turn, the guns down
      for (const prop of p.userData.props) prop.rotation.x = air.tick * 1.7;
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
