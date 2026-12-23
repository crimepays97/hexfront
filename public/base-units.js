// base-units.js - the real unit models standing about in the bases (motor pools, works, head quarters): the same bodies as on the field,
// drawn a little smaller. Looks only. A base file asks for one with fx.unit(key, x, y, angle) (models3d.js, buildBases).
// Each kind is built once per colour; every place gets a copy that shares its geometry and materials.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { buildUnit, poseUnit, mat, WS, untinted, skinify } from './models3d.js';
import { buildSoldier, poseSoldier, SKIN_ROLL } from './model-soldier.js';
import { buildJet } from './model-jet.js';
import { current, teamShades } from './colors.js';
import { Q } from './sim.js';

/** Size in the base against the same model on the field (which is drawn 2.88 times its own measure, render3d.js USC). */
const SIZE = { jet: 2.1, unit: 1.85, man: 2.1 };
const cache = new Map();

/** A soldier of the field (weapon = his key, 'tf' for Terra Firma's crews) as one skinned body; pose it with poseSoldier(g.userData.d, ...). */
export function baseMan(enemy, weapon, armed = true) {
  return untinted(() => {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const sh = teamShades(enemy ? current.enemy : current.own);
    g.userData.d = buildSoldier({ g: body, mat: (c) => untinted(() => mat(c)), S: Q * WS, sh, armed, weapon });
    skinify(body);
    return g;
  });
}

function template(key, enemy, dark = false) {
  const color = enemy ? current.enemy : current.own, id = `${key}|${color}${dark ? '|d' : ''}`;
  let t = cache.get(id);
  if (t) return t;
  t = new THREE.Group();
  untinted(() => {
    if (key === 'jet') buildJet({ g: t, mat: (c) => mat(c), S: WS, sh: teamShades(color) });
    else if (key.startsWith('man:')) { SKIN_ROLL.force = dark; const g = baseMan(enemy, key.slice(4)); SKIN_ROLL.force = false; poseSoldier(g.userData.d, 0, 0, 0, 0, 0, 0, false, 0, 0, undefined, -1); t.add(g); }
    else {
      const m = buildUnit(key, enemy);
      poseUnit(m, { t: key, ang: 0, ta: 0, ga: 0, go: 0, na: [0, 0], team: 0, cd: 0, rc: 0, hp: 1, mh: 1 }, 0);
      t.add(m.group);
    }
  });
  t.updateMatrixWorld(true);
  t.traverse((o) => { o.userData = {}; }); // a parked copy is never posed again, and clone() cannot copy the looped references of a posed model
  t.userData.lift = -new THREE.Box3().setFromObject(t).min.y; // helicopters are built hovering: in the base they stand on their skids
  cache.set(id, t);
  return t;
}

/** p: the record of fx.unit ({ g: the site, key, x, y, z, ang, enemy, size }), out: the finished base. */
export function parkUnit(p, out) {
  const look = p.key === 'man:uzi' ? `man:uzi${Math.abs(Math.round(p.x * 5 + p.y * 11)) % 10}` : p.key; // the Hoodlums standing about wear different things
  const dark = p.key === 'man:tf' && Math.abs(Math.round(p.x * 7 + p.y * 3)) % 5 === 0; // one in five of the men standing about
  const t = template(look, p.enemy, dark), u = clone(t), k = (p.key === 'jet' ? SIZE.jet : p.key.startsWith('man:') ? SIZE.man : SIZE.unit) * p.size;
  const S = Q * WS; // the kit unit of models3d.js
  u.position.copy(p.g.localToWorld(new THREE.Vector3(p.x * S, p.z * S, p.y * S)));
  u.position.y += t.userData.lift * k;
  u.rotation.y = p.g.rotation.y - p.ang;
  u.scale.setScalar(k);
  out.add(u);
}
