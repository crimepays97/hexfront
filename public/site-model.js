// site-model.js - one building on its own as a 3D model (Bene 27.12.2026): for the info window, the wiki cards (card-model.js) and the show room of the wiki (render3d.js).
// The models are the ones of the field: a yard building of a faction at its level (models3d.js siteSection), a bonus house of the town (map-models.js), the boss hideout and the emplacements without a weapon.
import * as THREE from 'three';
import { UNITS } from './sim.js';
import { buildUnit, poseUnit, siteSection } from './models3d.js';
import { wholeItem } from './map-models.js';
import { windMaterial } from './world-plants.js';
import { animateBases } from './base-anim.js';
import { isTown, SITE_KEYS, townAsset } from './site-info.js';
import { ASSETS } from './map-assets.js';
import { eastReady, whenEast } from './east-assets.js';

let plain = null;
/** -> { group, men: [], pose(ms) }: the building round (0, 0), looking along +x, at work. fac: whose, lv: its level, foe: in the colours of the enemy. */
export function buildSite(key, fac = null, lv = 1, foe = false, small = false) { // small: for a canvas of its own (card-model.js): the pictures of the surfaces of the high-quality mode live in the big one only, a house would be black there
  if (isTown(key)) {
    const g = new THREE.Group(), id = townAsset(key), fill = () => { const o = wholeItem({ a: id, x: 0, y: 0, r: 0, s: 3, fl: ASSETS[id].fl ?? 2 }); o.rotation.y = Math.PI / 2; g.add(o); if (small && !ASSETS[id].east) { // (the eastern houses carry their own pictures)
      plain ??= windMaterial(); g.traverse((q) => { if (q.isMesh) q.material = plain; }); } };
    if (ASSETS[id].east && !eastReady()) whenEast(fill); else fill(); // the models of the eastern town are loaded when they are asked for
    return { group: g, men: [], pose() {} };
  }
  if (!SITE_KEYS.includes(key) || UNITS[key]) { const o = buildUnit(key, foe, false, true, `@${fac ?? 'none'}`); return { ...o, men: [], pose: (ms) => poseUnit(o, { t: key, ang: 0, ta: 0, rc: 0 }, ms) }; }
  const m = siteSection(key, fac, foe, undefined, lv)(); let t0 = 0; m.root.updateMatrixWorld(true); m.root.children[0].position.y -= new THREE.Box3().setFromObject(m.root).min.y; // the yard lies on uneven ground: down to 0
  return { group: m.root, men: [], pose(ms) { const dt = Math.min(0.1, Math.max(0, (ms - t0) / 1000)); t0 = ms; animateBases(m.pumps, ms / 1000, [true, true], dt); for (const o of m.spins) o.rotation.y = -ms * o.userData.rate; } };
}
