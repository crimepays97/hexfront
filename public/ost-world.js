// ost-world.js - the world "Ost" (docs/packages/welt-ost.md) in a match: the quarter of the style probe stands on the field of the map Vostokgorod, built by the
// same code from the same plan (ost/plan.js), so the match looks like the probe. The probe is written in metres; here it is one group, scaled to the field
// (UPM field units a metre) and moved so that the middle of the field is the middle of the picture. Picture only: no rule reads this file.
import * as THREE from 'three';
import { Kit } from './ost/kit.js';
import { loadPhotos, plainTex } from './ost/tex.js';
import { makeCtx } from './ost/build.js';
import { createGround } from './ost/ground.js';
import { buildDistrict } from './ost/district.js';
import { PHOTOS, std, makeMats } from './ost/mats.js';
import { PLAN } from './ost/plan.js';
import { UPM, Z0, Z1, fromField } from './maps/vostokgorod.js';
import { addMist, addPlume, addBurst, WRECK_FIRE } from './ost/volume.js';
import { rng } from './ost/kit.js';
import * as river from './ost/river.js';
import { setDoor } from './house-door.js';
import { Q, UNITS } from './sim.js';

const WS = 0.01; // three.js units per field unit (models3d.js)
/** unit: three.js units per metre; zMid: the z of the quarter that lies on the middle line of the field; air and sun as in the probe (ost-lab.js). */
export const OST = { unit: UPM * WS, zMid: (Z0 + Z1) / 2, air: 0xa3a8a6, sun: [-0.62, 0.42, 0.55], fog: [0.0042, 0.06, 0.00042], clear: 170, apron: 260 }; // apron: the wasteland round the quarter in metres, the approaches and the bases stand on it // fog: thickness near the ground, how fast it thins upwards, thickness everywhere (ost/post.js); clear: camera height in metres up to which the air is as in the probe
/** The look of the theme for render3d.js: a low sun behind thin cloud, cool light from the sky, grey air. */
export const LOOK_OST = { fog: OST.air, fogOfWar: OST.air, sun: 0xffe6c8, sunInt: 1.5, sunDir: OST.sun, sky: 0xb4bfca, ground: 0x4b4439, hemi: 1.25, track: 0x47443d };

let REN = null;
/** The renderer of the page, told once (render3d.js). */
export const ostUse = (r) => { REN = r; };
let made = null; // the quarter, built once a page: its ground, what stands on it, and every house on its own
function world() {
  return (made ??= (async () => {
    await loadPhotos(PHOTOS);
    const mats = makeMats(), [props, trees] = await Promise.all([import('./ost/props.js'), import('./ost/trees.js')]);
    const ground = createGround(REN); ground.uniforms.uApron.value = OST.apron; const K = new Kit(), C = makeCtx(K, mats); props.materials?.(mats, std, plainTex); trees.materials?.(mats); river.materials(mats, std);
    const houses = PLAN.map(() => { const own = Object.create(mats); return { K: new Kit(), mats: own, doors: [] }; }); // (a house paints its fronts into materials of its own)
    const town = buildDistrict(C, ground, props, trees, 7, { near: true, ctxOf: (p, i) => Object.assign(makeCtx(houses[i].K, houses[i].mats), { doors: houses[i].doors }) }); ground.done();
    return { mats, ground, K, houses, town, wind: trees.windTick };
  })());
}
const live = { ground: null, wind: null };
/** The surroundings of the theme, as render3d.js keeps them: { field, env }. The quarter appears in it as soon as it is built. */
export function buildOstLand() {
  const field = new THREE.Group(), env = new THREE.Group(), land = new THREE.Group();
  land.scale.setScalar(OST.unit); land.position.z = -OST.zMid * OST.unit; land.name = 'ost'; env.add(land);
  world().then((w) => { land.add(w.ground.mesh, w.K.build(w.mats)); live.ground = w.ground; live.wind = w.wind; }).catch((e) => console.warn('ost: world', e));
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
  world().then((w) => { const m = w.houses[c.ost].K.build(w.houses[c.ost].mats); m.scale.setScalar(OST.unit); m.position.set(-p.x * OST.unit, 0, -p.z * OST.unit); g.add(m); setDoor(c, doorOf(w.houses[c.ost].doors, p)); }).catch((e) => console.warn('ost: house', e));
  return g;
}
/** Before each picture: the time the ground moves by (puddles, wet), and the tracks drawn since the last one. */
export function ostTick(t) { const g = live.ground; if (!g) return; g.uniforms.uTime.value = t; live.wind?.(t); river.waterTick(t); g.tracks.flush(); }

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
