// base-units.js - the real unit models standing about in the bases (motor pools, works, head quarters): the same bodies as on the field,
// drawn a little smaller. Looks only. A base file asks for one with fx.unit(key, x, y, angle) (models3d.js, buildBases).
// A parked unit never moves. So each kind is put together once per colour - everything of one material as one shape, a soldier in his
// pose - and drawn for all its places at once (instancing), one set per end of the field. (Performance, V627: as single copies with all
// their joints the standing men and vehicles were most of the cost of a picture.)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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
  const model = new THREE.Group();
  untinted(() => {
    if (key === 'jet') buildJet({ g: model, mat: (c) => mat(c), S: WS, sh: teamShades(color) });
    else if (key.startsWith('man:')) { SKIN_ROLL.force = dark; const g = baseMan(enemy, key.slice(4)); SKIN_ROLL.force = false; poseSoldier(g.userData.d, 0, 0, 0, 0, 0, 0, false, 0, 0, undefined, -1); model.add(g); }
    else {
      const m = buildUnit(key, enemy);
      poseUnit(m, { t: key, ang: 0, ta: 0, ga: 0, go: 0, na: [0, 0], team: 0, cd: 0, rc: 0, hp: 1, mh: 1 }, 0);
      model.add(m.group);
    }
  });
  model.updateMatrixWorld(true);
  const lift = -new THREE.Box3().setFromObject(model).min.y; // helicopters are built hovering: in the base they stand on their skids
  t = { lift, ...shapes(model) };
  if (key.startsWith('man:')) { const low = shapes(model, true).pieces; if (low.length === t.pieces.length) t.pieces.forEach((p, i) => { if (low[i].geo.attributes.position.count < p.geo.attributes.position.count * 0.7) p.low = low[i].geo; }); } // the plain body of render3d.js, for the men of a base seen from afar (V817)
  cache.set(id, t);
  return t;
}

/** A posed model as the few shapes it needs to stand still: { pieces: one per material, rest: what cannot be merged, kept as it is }. */
function shapes(model, plain = false) { // plain: soldiers without pouches, laces and the like (model-tf.js lite)
  const groups = new Map(), rest = [], m4 = new THREE.Matrix4();
  const add = (o, matrix, bone) => {
    const g = new THREE.BufferGeometry().copy((plain && bone && o.geometry.userData.lite) || o.geometry); // (not clone(): see bake() in models3d.js)
    g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.userData = {};
    g.applyMatrix4(matrix);
    if (!bone && matrix.determinant() < 0) flip(g); // a mirrored part keeps its outside outside
    // whether the high-quality mode lays a grain on it (hq-base.js): as before, not on unit shapes blown up, but on every soldier's body
    const hq = bone || (!o.isInstancedMesh && Math.abs(o.scale.x - 1) < 1e-6 && Math.abs(o.scale.y - 1) < 1e-6 && Math.abs(o.scale.z - 1) < 1e-6);
    const cast = bone || o.castShadow, receive = bone || o.receiveShadow;
    const id = [o.material.uuid, cast, receive, hq, o.renderOrder, !!g.index, Object.keys(g.attributes).sort()].join('|');
    (groups.get(id) || groups.set(id, { mat: o.material, cast, receive, hq, order: o.renderOrder, list: [] }).get(id)).list.push(g);
  };
  const walk = (o, hidden) => {
    hidden ||= !o.visible;
    const bone = o.isMesh && !o.layers.isEnabled(0); // a part of a skinned body (skinify): the body draws it whether or not its joint is "visible"
    if (o.isSkinnedMesh) { /* drawn from its parts */ }
    else if (o.isMesh && (bone || !hidden)) {
      if (Array.isArray(o.material)) rest.push(o);
      else if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); add(o, m4.premultiply(o.matrixWorld), false); }
      else add(o, o.matrixWorld, bone);
    } else if (!hidden && (o.isLine || o.isPoints || o.isSprite)) rest.push(o);
    for (const c of o.children) walk(c, hidden);
  };
  walk(model, false);
  const pieces = [...groups.values()].map(({ list, ...p }) => { const geo = mergeGeometries(list, false); geo.dispose = () => {}; return { ...p, geo }; }); // shared by every base that is built: nobody may free it
  return { pieces, rest };
}

function flip(g) { // turns every triangle round
  if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  const a = g.index.array;
  for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; }
}

/** The units of a base (the records of fx.unit: { g: the site, key, x, y, z, ang, enemy, size }) into the finished base `out`. */
export function parkUnits(list, out) {
  const sets = new Map(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), S = Q * WS; // S: the kit unit of models3d.js
  for (const p of list) {
    const look = p.key === 'man:uzi' ? `man:uzi${Math.abs(Math.round(p.x * 5 + p.y * 11)) % 10}` : p.key; // the Hoodlums standing about wear different things
    const dark = p.key === 'man:tf' && Math.abs(Math.round(p.x * 7 + p.y * 3)) % 5 === 0; // one in five of the men standing about
    const t = template(look, p.enemy, dark), k = (p.key === 'jet' ? SIZE.jet : p.key.startsWith('man:') ? SIZE.man : SIZE.unit) * p.size;
    const at = p.g.localToWorld(new THREE.Vector3(p.x * S, p.z * S, p.y * S));
    at.y += t.lift * k;
    const place = new THREE.Matrix4().compose(at, q.setFromAxisAngle(up, p.g.rotation.y - p.ang), new THREE.Vector3(k, k, k));
    let sides = sets.get(t);
    if (!sides) sets.set(t, sides = [[], []]);
    sides[at.x < 0 ? 0 : 1].push(place); // a set per end of the field, so that the view can leave one out
  }
  for (const [t, sides] of sets) for (const places of sides) {
    if (!places.length) continue;
    for (const p of t.pieces) {
      const mesh = new THREE.InstancedMesh(p.geo, p.mat, places.length);
      places.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.castShadow = p.cast; mesh.receiveShadow = p.receive; mesh.renderOrder = p.order; mesh.userData.hqInst = p.hq; if (p.cast) mesh.userData.parked = true; // render3d.js: no shadow of theirs from far off
      out.add(mesh);
      if (p.low) { const far = new THREE.InstancedMesh(p.low, p.mat, 1); far.instanceMatrix = mesh.instanceMatrix; far.count = places.length; far.castShadow = p.cast; far.receiveShadow = p.receive; far.renderOrder = p.order; far.userData.hqInst = p.hq; far.userData.shade = false; far.layers.mask = 0; mesh.userData.low = far; out.add(far); } // the same places; which of the two is drawn: far-cost.js trimFar
    }
    for (const o of t.rest) for (const m of places) { const c = o.clone(false); m.clone().multiply(o.matrixWorld).decompose(c.position, c.quaternion, c.scale); out.add(c); }
  }
}
