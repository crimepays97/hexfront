// ost-world.js - the world "Ost" (docs/packages/welt-ost.md) in a match: the quarter of the style probe stands on the field of the map Vostokgorod, built by the
// same code from the same plan (ost/plan.js), so the match looks like the probe. The probe is written in metres; here it is one group, scaled to the field
// (UPM field units a metre) and moved so that the middle of the field is the middle of the picture. Picture only: no rule reads this file.
import * as THREE from 'three';
import { Kit } from './ost/kit.js';
import { loadPhotos, plainTex } from './ost/tex.js';
import { makeCtx } from './ost/build.js';
import { createGround } from './ost/ground.js';
import { districtSteps } from './ost/district.js';
import { PHOTOS, std, makeMats } from './ost/mats.js';
import { PLAN } from './ost/plan.js';
import { LOOK } from './ost/look.js';
import { UPM, Z0, Z1, fromField } from './maps/vostokgorod.js';
import { addMist, addPlume, addBurst, WRECK_FIRE } from './ost/volume.js';
import { rng } from './ost/kit.js';
import * as river from './ost/river.js';
import { setDoor } from './house-door.js';
import { Q, UNITS } from './sim.js';

const AVENUE_Z = 60; // where the town is parted for the joined meshes, metres of the quarter
const WS = 0.01; // three.js units per field unit (models3d.js)
/** unit: three.js units per metre; zMid: the z of the quarter that lies on the middle line of the field; air and sun as in the probe (ost-lab.js). */
export const OST = { unit: UPM * WS, zMid: (Z0 + Z1) / 2, air: LOOK.air, sun: [-0.62, 0.42, 0.55], fog: LOOK.fog, clear: 170, apron: 260 }; // apron: the wasteland round the quarter in metres, the approaches and the bases stand on it // fog: thickness near the ground, how fast it thins upwards, thickness everywhere (ost/post.js); clear: camera height in metres up to which the air is as in the probe
/** The look of the theme for render3d.js: a low sun behind thin cloud, cool light from the sky, grey air. */
export const LOOK_OST = { fog: OST.air, veil: 0x0a0d12, veilA: 0.8, mist: 0x1a1e23, mistLit: 0x605f58, /* the picture of this world is brightened afterwards */ fogOfWar: OST.air, sun: LOOK.sunCol, sunInt: LOOK.sun, sunDir: OST.sun, sky: LOOK.sky, ground: LOOK.earth, hemi: LOOK.hemi, track: 0x47443d };

let REN = null, WARM = null;
/** The renderer of the page, told once (render3d.js). warm(meshes): builds their shaders ahead of time and settles when they are ready. */
export const ostUse = (r, warm) => { REN = r; WARM = warm; };
let made = null; // the quarter, built once a page: its ground, what stands on it, and every house on its own
function world() {
  return (made ??= (async () => {
    await loadPhotos(PHOTOS);
    const mats = makeMats(), [props, trees] = await Promise.all([import('./ost/props.js'), import('./ost/trees.js')]);
    const ground = createGround(REN); ground.uniforms.uApron.value = OST.apron; const K = new Kit(), C = makeCtx(K, mats); props.materials?.(mats, std, plainTex); trees.materials?.(mats); river.materials(mats, std);
    const houses = PLAN.map(() => { const own = Object.create(mats); return { K: new Kit(), mats: own, doors: [] }; }); // (a house paints its fronts into materials of its own)
    const steps = districtSteps(C, ground, props, trees, 7, { near: true, ctxOf: (p, i) => Object.assign(makeCtx(houses[i].K, houses[i].mats), { doors: houses[i].doors }) });
    let st, t0 = performance.now(); while (!(st = steps.next()).done) if (performance.now() - t0 > (HURRY ? 80 : 7)) { await breath(); t0 = performance.now(); } // a few thousandths of a second at a time: the page goes on drawing meanwhile
    const town = st.value; ground.done(); await breath();
    const land = K.build(mats), w = { mats, ground, land, houses, town, wind: trees.windTick }; joinHouses(w); land.add(w.joined);
    const all = []; for (const g of [ground.mesh, land, ...houses.map((h) => h.own)]) g.traverse((o) => { if (o.isMesh && o.material?.isMaterial) all.push(o); }); await WARM?.(all).catch((e) => console.warn('ost: warm', e));
    const pics = new Set(Object.values(ground.uniforms).map((u) => u.value).filter((v) => v?.isTexture && !v.isRenderTargetTexture)); for (const o of all) for (const k of ['map', 'roughnessMap', 'metalnessMap', 'normalMap', 'alphaMap']) if (o.material[k]?.isTexture) pics.add(o.material[k]);
    let np = 0; for (const t of pics) { try { REN.initTexture(t); } catch { /* it is sent with the first picture then */ } if (!HURRY || ++np % 4 === 0) await breath(); } // the pictures go to the graphics card one a frame, not all with the first picture of the town // (a failure there only means the shaders are built when first drawn)
    return w;
  })());
}
/** The houses that stand are drawn together: whatever they are made of alike (concrete, frames, panes, rooms ...) is one mesh per material and part of the town, instead of some ten
 *  meshes a house: seen from far above they were most of the draw calls of the map. A house that falls, or that is looked at on its own, is taken out (its corners all become corner 0)
 *  and shows its own meshes, which read the very same numbers. h.own: its fronts, h.rest: the rest of it, h.cuts: where it lies in the joined meshes. */
function joinHouses(w) {
  const cells = new Map(), F = ['position', 'normal', 'uv', 'color'], KEY = { position: 'p', normal: 'n', uv: 'u', color: 'c' }, SIZE = { position: 3, normal: 3, uv: 2, color: 3 };
  w.houses.forEach((h, i) => {
    h.own = new THREE.Group(); h.rest = new THREE.Group(); h.cuts = []; const only = new Kit(); // (a house paints its fronts into materials of its own: those stay meshes of their own)
    for (const [name, o] of h.K.bufs) { if (Object.hasOwn(h.mats, name)) { only.bufs.set(name, o); continue; } const k = name + (PLAN[i].x < 0 ? 'w' : 'e') + (PLAN[i].z < AVENUE_Z ? 'n' : 's'); if (!cells.has(k)) cells.set(k, { name, list: [] }); cells.get(k).list.push([h, o]); }
    h.own = only.build(h.mats); h.K = null;
  });
  w.joined = new THREE.Group();
  for (const { name, list } of cells.values()) {
    const n = list.reduce((a, [, o]) => a + o.p.length / 3, 0), arr = Object.fromEntries(F.map((f) => [f, new Float32Array(n * SIZE[f])])), geo = new THREE.BufferGeometry(), mat = w.mats[name], shade = !mat.transparent && !mat.userData.noShadow; let at = 0;
    const mesh = new THREE.Mesh(geo, mat); mesh.name = name; mesh.castShadow = shade; mesh.receiveShadow = true;
    for (const [h, o] of list) {
      const cnt = o.p.length / 3, g = new THREE.BufferGeometry(); for (const f of F) { arr[f].set(o[KEY[f]], at * SIZE[f]); g.setAttribute(f, new THREE.BufferAttribute(arr[f].subarray(at * SIZE[f], (at + cnt) * SIZE[f]), SIZE[f])); }
      const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = shade; m.receiveShadow = true; h.rest.add(m); h.cuts.push({ geo, at, cnt }); at += cnt;
    }
    for (const f of F) geo.setAttribute(f, new THREE.BufferAttribute(arr[f], SIZE[f])); geo.setIndex(new THREE.BufferAttribute(Uint32Array.from({ length: n }, (_, i) => i), 1)); w.joined.add(mesh);
  }
  w.houses.forEach((h) => { h.joined = true; join(h, false); });
}
/** Puts a house into the joined meshes or takes it out. */
function join(h, yes) {
  if (h.joined === yes) return; h.joined = yes; h.rest.visible = !yes;
  for (const { geo, at, cnt } of h.cuts) { const ix = geo.index; for (let i = at; i < at + cnt; i++) ix.array[i] = yes ? i : 0; ix.addUpdateRange(at, cnt); ix.needsUpdate = true; }
}
/** Is this house just standing there, untouched (city3d.js, house-fall.js move, bend and hide it)? */
function stands(h) { const g = h.hb; if (!g?.parent || !g.visible || g.scale.x !== 1 || g.scale.y !== 1 || g.rotation.x || g.rotation.z) return false; const m = h.own.children[0] ?? h.rest.children[0]; return !!m && m.geometry === h.geo0; }
const live = { ground: null, wind: null, houses: [], ready: false };
/** Until the next picture (or 50 ms in a tab nobody looks at). */
const breath = () => new Promise((r) => { const t = setTimeout(r, 50); requestAnimationFrame(() => { clearTimeout(t); r(); }); });
/** The quarter is wanted soon (a match on it is being set up, game.js): it is built now, bit by bit, not when the match begins. Nothing happens before the renderer is known. */
export const ostPrepare = (hurry = false) => { HURRY = hurry; if (REN) world().catch(() => {}); };
let HURRY = false; // the match is already running and waits for the quarter behind a ring: then it is built in long strides (the ring turns on its own), else in strides too short to notice
/** Is the quarter built and are its shaders ready? */
export const ostReady = () => live.ready;
/** The surroundings of the theme, as render3d.js keeps them: { field, env }. The quarter appears in it as soon as it is built. */
export function buildOstLand() {
  const field = new THREE.Group(), env = new THREE.Group(), land = new THREE.Group();
  land.scale.setScalar(OST.unit); land.position.z = -OST.zMid * OST.unit; land.name = 'ost'; env.add(land);
  world().then((w) => { land.add(w.ground.mesh, w.land); live.ground = w.ground; live.wind = w.wind; live.houses = w.houses; live.ready = true; }).catch((e) => console.warn('ost: world', e));
  return { field, env, update() {} };
}
/** A house of the town (city3d.js): a group with its middle on the ground at the middle of the building. Only part 0 of a building is drawn, it is the whole of it. */
/** The front door of a house for the game (house-door.js: in the units of its drawings, from the middle of the house; the knocking racketeer goes there). The one nearest to the middle of the front. */
function doorOf(doors, p) {
  if (!doors.length) return null;
  const d = doors.reduce((a, b) => (Math.hypot(a.p.x - p.x, a.p.z - p.z) <= Math.hypot(b.p.x - p.x, b.p.z - p.z) ? a : b)), k = UPM / Q;
  return { x: (d.p.x - p.x) * k, y: (d.p.z - p.z) * k, nx: d.n.x, ny: d.n.z, hw: (d.w / 2) * k, z0: d.p.y * k, z1: (d.p.y + d.h) * k, c: '#4a4038' };
}
export function ostHouse(c) {
  const g = new THREE.Group(), p = PLAN[c.ost]; if (c.part || !p) return g;
  g.userData.fallAll = 2.8; // it comes down as one, storey by storey (house-fall.js): its meshes are in metres, a storey is 2.8 m
  world().then((w) => { const h = w.houses[c.ost], m = new THREE.Group(); m.add(h.own, h.rest); h.hb = g; h.geo0 = (h.own.children[0] ?? h.rest.children[0]).geometry; m.scale.setScalar(OST.unit); m.position.set(-p.x * OST.unit, 0, -p.z * OST.unit); g.add(m); setDoor(c, doorOf(w.houses[c.ost].doors, p)); }).catch((e) => console.warn('ost: house', e));
  return g;
}
/** Before each picture: the time the ground moves by (puddles, wet), and the tracks drawn since the last one. apart: every house on its own (the model view asks for single houses). */
export function ostTick(t, apart = false) { const g = live.ground; if (!g) return; for (const h of live.houses) join(h, !apart && stands(h)); g.uniforms.uTime.value = t; live.wind?.(t); river.waterTick(t); g.tracks.flush(); }

// ---- what the battle throws into the air: clouds with real depth (ost/volume.js), the same as in the style probe ----
/** How big the cloud of an event of the battle is (1: a heavy shell; addBurst). An event that is not here, or gives 0, throws nothing up. */
const BLAST = {
  nade: (e) => (e.fire ? 0 : 0.3), impact: (e) => (e.air ? 0.3 : 0.6), bmbhit: () => 1, javhit: () => 0.45, gunhit: (e) => (e.gun ? 0.8 : 0), ground: () => 0.3,
  rkthit: (e) => (e.nuke ? 0 : e.big ? 1.6 : e.cruise ? 1.2 : e.c4 ? 0.7 : 0.5),
};
/** At most this many clouds of each sort at once: every one is walked through pixel by pixel; the oldest goes first. */
const CLOUDS = { burst: 8, smoke: 4, dust: 6 };
/** The clouds of a match in the world Ost. post: the picture of ost/post.js. events(ev): the events of a step; dust(house): a house is coming down; update(dt). */
export function createOstFx(post) {
  const vol = post.volumes, wind = post.shared.uWind.value, r = rng(41), sets = { burst: [], smoke: [], dust: [] }, fell = new WeakSet();
  addMist(vol, r); addPlume(vol, wind, ...WRECK_FIRE); // the standing air of the probe: mist in the yards, the wreck that still burns
  const keep = (sort, v, fade) => { const s = sets[sort]; for (let i = s.length - 1; i >= 0; i--) if (!vol.list.includes(s[i])) s.splice(i, 1); while (s.length >= CLOUDS[sort]) s.shift().remove(); v.fade = fade; v.dens0 = v.U.uDens.value; s.push(v); return v; };
  function burst(x, y, s) {
    const [qx, qz] = fromField(x, y), T = live.ground?.tracks;
    keep('burst', addBurst(vol, wind, qx, qz, s, { seed: r() * 9, life: 14 + 10 * s, rise: 3.2 * Math.sqrt(s) }), 5);
    if (T) { T.stamp('blast', qx, qz, r() * 6.28, 17 * s, 17 * s, [0.25, 0.85, 0.55]); T.stamp('soft', qx, qz, 0, 8.5 * s, 8.5 * s, [0.75, 1, 0.3]); T.stamp('soft', qx, qz, 0, 3.2 * s, 3.2 * s, [1, 0.3, 0]); } // the burnt, churned patch that stays in the ground
  }
  return {
    events(ev) {
      for (const e of ev) {
        const s = BLAST[e.k]?.(e); if (s) { burst(e.x, e.y, s); continue; }
        if (e.k === 'death' && e.u && UNITS[e.u.t]?.armor && !UNITS[e.u.t].air) { const [qx, qz] = fromField(e.u.x, e.u.y); keep('smoke', addPlume(vol, wind, qx, 0.8, qz, 38, { r0: 1.2, r1: 10, rise: 5, col: '#161514', col2: '#55524e', dens: 0.95, age: 0, life: 45 }), 8); } // a vehicle burns out
      }
    },
    /** A house comes down (once a house): the dust of its storeys rolls out along its whole length. */
    dust(c) {
      if (fell.has(c)) return; fell.add(c);
      const [qx, qz] = fromField(c.x, c.y), long = Math.max(c.hw, c.hh) / UPM, short = Math.min(c.hw, c.hh) / UPM, n = long > 2.2 * short ? 2 : 1, s = Math.max(1, Math.min(2.4, long / 13)), dx = c.hw >= c.hh ? 1 : 0;
      for (let i = 0; i < n; i++) { const o = n > 1 ? (i * 2 - 1) * long * 0.45 : 0; keep('dust', addBurst(vol, wind, qx + dx * o, qz + (1 - dx) * o, s, { seed: r() * 9, fire: 0.001, col: '#5f5a52', col2: '#7d786f', dens: 0.65, life: 45, rise: 1.2 }), 12); } // grey-brown concrete dust, low and wide
    },
    update(dt) {
      vol.update(dt);
      for (const v of vol.list) if (v.fade) { const rest = v.life - v.U.uAge.value; if (rest < v.fade) v.U.uDens.value = v.dens0 * Math.max(0, rest / v.fade); } // a cloud thins out at its end, it does not vanish at once
    },
  };
}
