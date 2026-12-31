// east-assets.js - the town of the map Vostokgorod as pieces of the map editor (map-assets.js `east`, docs/features/map-editor.md "Vostokgorod"): its houses, cars, trees and street
// furniture, built by the very code that builds that map (ost/build.js, ost/cars.js, ost/trees.js, ost/props.js), so a piece placed by hand is the one that stands there.
// Those drawings are in metres and of several materials with pictures of their own; here they come out as groups (a house) and as lists of { geo, mat } (scenery, instanced by
// map-view3d.js), to be scaled by EAST_S. The code of the town is only loaded when a map or the palette asks for such a piece: whenEast(). Picture only, no rule reads this file.
import * as THREE from 'three';
import { ASSETS, EAST_M } from './map-assets.js';
import { setDoor, turnDoor } from './house-door.js';
import { Q } from './sim.js';

const WS = 0.01; // three.js units per field unit (models3d.js)
/** Three.js units per metre of these drawings. */
export const EAST_S = EAST_M * WS;

let made = null, R = null; const waiting = [];
function load() {
  return (made ??= (async () => {
    const [kit, tex, build, district, mm, props, trees] = await Promise.all(['kit', 'tex', 'build', 'district', 'mats', 'props', 'trees'].map((n) => import(`./ost/${n}.js`)));
    await tex.loadPhotos(mm.PHOTOS);
    const mats = mm.makeMats(); build.makeCtx(new kit.Kit(), mats); props.materials(mats, mm.std, tex.plainTex); trees.materials(mats); // (makeCtx adds the panes and what is behind them)
    R = { kit, build, district, mats, props, trees };
    for (const f of waiting.splice(0)) try { f(); } catch (e) { console.warn('east: ready', e); }
    return R;
  })());
}
/** Is the town loaded? Before that a house is an empty group and scenery has no shape. */
export const eastReady = () => !!R;
/** Calls f once the town is loaded (now, if it is). */
export const whenEast = (f) => { if (R) { f(); return; } waiting.push(f); load().catch((e) => console.warn('east: load', e)); };

const meshesOf = (K, mats) => { const g = K.build(mats); for (const m of g.children) m.frustumCulled = true; return g; };
/** The front door for the game (house-door.js: in the units of the drawings of a house, from its middle; as ost-world.js notes it): the one nearest to the middle of the front. */
function doorOf(doors, deg) {
  if (!doors.length) return null;
  const d = doors.reduce((a, b) => (Math.hypot(a.p.x, a.p.z) <= Math.hypot(b.p.x, b.p.z) ? a : b)), k = EAST_M / Q;
  return turnDoor({ x: d.p.x * k, y: d.p.z * k, nx: d.n.x, ny: d.n.z, hw: (d.w / 2) * k, z0: d.p.y * k, z1: (d.p.y + d.h) * k, c: '#4a4038' }, deg);
}
/** A building (map-town.js eastBox: c.east its asset, c.seed, c.turn and c.rot its turn): a group round the middle of its first rectangle, turned already. It is filled as soon as the
 *  town is loaded. userData.fallAll: it comes down as one, storey by storey (house-fall.js); userData.cell: the house of the match its door is noted for (city3d.js sets it);
 *  userData.free(): gives back the pictures of its fronts. Only the first rectangle of a building is drawn, it is the whole of it. */
export function eastHouse(c) {
  const g = new THREE.Group(), a = ASSETS[c.east], deg = (c.turn ?? 0) + (c.rot ?? 0); g.userData.fallAll = 2.8; g.userData.east = true;
  if (c.part || !a?.east?.kind) return g;
  let gone = false, own = null; g.userData.free = () => { gone = true; if (own) for (const k of Object.keys(own)) { own[k].map?.dispose(); own[k].dispose(); } };
  whenEast(() => {
    if (gone) return;
    const K = new R.kit.Kit(), mats = Object.create(R.mats), C = Object.assign(R.build.makeCtx(K, mats), { doors: [] });
    R.district.BUILD[a.east.kind](C, 0, 0, 0, { ...a.east.o, seed: (c.seed ?? 1) + 1 });
    own = mats; const m = meshesOf(K, mats); m.scale.setScalar(EAST_S); m.rotation.y = (-deg * Math.PI) / 180; g.add(m);
    g.userData.door = doorOf(C.doors, deg); if (g.userData.cell) setDoor(g.userData.cell, g.userData.door);
    g.userData.onFill?.();
  });
  return g;
}

/** A painter of the ground that paints nothing: the drawings of the town mark the ground below a thing (ost/ground.js), a piece of the editor stands on the ground of its map. */
const NOG = new Proxy({}, { get: () => () => NOG });
const CAR = [[0.62, 0.6, 0.5], [0.42, 0.52, 0.6], [0.5, 0.22, 0.17], [0.24, 0.33, 0.26], [0.72, 0.71, 0.66], [0.63, 0.5, 0.25], [0.3, 0.31, 0.33], [0.66, 0.42, 0.2]];
/** What each piece of scenery draws: (K, r: its dice, v: which of its looks, 0 ..). The front of a car is +x. */
const DRAW = {
  poplar: (K, r, v) => R.trees.tree(K, 0, 0, 'poplar', 31 + v * 7), birch: (K, r, v) => R.trees.tree(K, 0, 0, 'birch', 12 + v * 5), linden: (K, r, v) => R.trees.tree(K, 0, 0, 'linden', 12 + v * 5),
  sapling: (K, r, v) => R.trees.tree(K, 0, 0, 'sapling', 5 + v * 3), dead: (K, r, v) => R.trees.tree(K, 0, 0, 'dead', 9 + v * 4), bush: (K, r, v) => { for (let i = 0; i < 3; i++) R.trees.bush(K, (r() - 0.5) * 1.2, (r() - 0.5) * 1.2, 40 + v * 9 + i, 0.9 + r() * 0.5); },
  lamp: (K, r, v) => R.props.lamp(K, 0, 0, 0, { broken: v === 3 }), bench: (K) => R.props.bench(K, 0, 0, 0), kiosk: (K, r, v) => R.props.kiosk(K, r, 0, 0, 0, [[0.36, 0.5, 0.56], [0.6, 0.5, 0.3], [0.5, 0.3, 0.26], [0.4, 0.5, 0.42]][v & 3]),
  busStop: (K, r) => R.props.busStop(K, r, 0, 0, 0), bins: (K, r) => R.props.bins(K, NOG, r, 0, 0, 0), playground: (K, r) => R.props.playground(K, NOG, r, 0, 0, 0), column: (K, r) => R.props.column(K, r, 0, 0), hydrant: (K) => R.props.hydrant(K, 0, 0),
  container: (K, r, v) => R.props.container(K, r, 0, 0, 0, [[0.5, 0.24, 0.18], [0.24, 0.36, 0.46], [0.3, 0.42, 0.3], [0.6, 0.5, 0.26]][v & 3]), drums: (K, r) => R.props.drums(K, r, 0, 0, 6), crates: (K, r) => R.props.crates(K, r, 0, 0, 0, 5),
  blocks: (K, r) => R.props.blocks(K, r, -2.5, 0, 0, 3), rubble: (K, r) => R.props.rubble(K, r, 0, 0, 1.1, 22),
};
const rng = (seed) => { let s = (seed >>> 0) || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
const kept = new Map();
/** A piece of scenery as the parts it is made of, [{ geo, mat, shadow }], in metres round its middle (scale them by EAST_S), or null while the town is not loaded. Kept: every one of
 *  its kind and look on the map uses them. */
export function eastParts(id, variant = 0) {
  if (!R) { load().catch((e) => console.warn('east: load', e)); return null; }
  const key = id + ':' + variant; let out = kept.get(key);
  if (!out) {
    const e = ASSETS[id].east, K = new R.kit.Kit(), r = rng(7919 * (variant + 1) + id.length * 131);
    if (e.car) R.props.car(K, 0, 0, 0, { type: e.car, state: e.state, seed: variant * 3 + id.length, ...(e.state === 'burnt' ? {} : e.car === 'truck' ? {} : { col: CAR[(variant * 3 + id.length) % CAR.length] }) }); else DRAW[e.draw](K, r, variant);
    out = meshesOf(K, R.mats).children.map((m) => { m.geometry.computeBoundingBox(); return { geo: m.geometry, mat: m.material, shadow: m.castShadow }; });
    kept.set(key, out);
  }
  return out;
}
/** The same as one group in three.js units (the picture of the palette, the piece under the pointer): its shapes are the kept ones (userData.kept: never disposed of). Empty while the town is not loaded. */
export function eastObject(id, variant = 0) {
  const g = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(EAST_S); g.add(inner); g.userData.kept = true;
  for (const p of eastParts(id, variant) ?? []) { const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = p.shadow; m.receiveShadow = true; m.userData.kept = true; inner.add(m); }
  return g;
}
/** The trees of the town move a little in the wind: the clock of their shader, once a picture. */
export const eastTick = (t) => R?.trees.windTick(t);
