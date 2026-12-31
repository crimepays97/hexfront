// hq-base.js - real surfaces for the buildings of the bases in the high-quality mode (hq-tex.js, docs/packages/hq-texturen.md).
// The bases are made of one-colour parts (models3d.js mat()) and of vertex-coloured parts (base-*.js), without a word about what a part is
// made of. So the material is read from the colour: first from the names of the palettes of the base files (STEEL, CONC, GLASS ...), then
// by a rule of thumb (grey and dark = steel, grey and light = concrete, brown = wood, olive = canvas, sand = plaster, strong colour = paint).
// This is a choice of the AI (CLAUDE.md, "von der KI gewählt"); a wrong guess only puts the wrong grain on a part, never another colour.
//   hqBases(root, on)   swaps the materials of everything under root for their high-quality copies, or back
import * as THREE from 'three';
import { M } from './world-mats.js';
import { hqMatFor, hqMatAttr } from './hq-tex.js';

const NAMED = {
  steel: '5d6a52 46503e 868f94 4a5257 4f585d 6f777b b8c0c4 98a3ab 6f7a83 2b3033 2b2e30',
  concrete: '77706a 5a544f 948c83 a59d8a b9b19c a29b88 857f6e a9a08a 8c846f',
  wallBase: 'c6b68e b6a67e a39470 c6b58a ab9a70 d5c6a0 b3a37b',
  concreteFloor: '938b79 4b4f52',
  corrugated: '8f8062 9e8f6f 7a6d54',
  glass: '3f6676 5a8394 2f4b58 4a6e7c 34506a',
  metalPaint: 'c9c2ab a6b1b0 cfc5a6 b0b6b0 e6e9ea e6e2d3 5b7f93 c9993f d0a548 c9a640 e0a030 6c7248 535938 5b6146 5d6a4a',
  woodPlank: '8a6a3c 6b512c',
  rust: '8a5230 8a3a2a',
  sand: '8f7650 7a6342 a38a60 756f63 8b8374 5f594e b59a6e c4ae85',
  none: 'fff1c0',
};
// the barracks row of the desert (desert-barracks.js): its sand tones lie so close together that the rule of thumb below took adobe walls, sandbags and
// heaped earth for painted metal and the tents for steel. Named here by what the part is (walls SD.., tents and bags CV/BAG, earth EARTH, containers).
const CAMP = {
  plaster: 'cdb086 bf9f74 d9c096 b39668',
  canvas: 'a39a6c 7d7a52 c8b98c 8f8a62 b2a57a b9a679 a8956a 7a7752 5d6046 c9b27f',
  sand: 'b89a6c a98c60 c2a676 9c8157 b3996d 7d6a48', // the last: oil stains on the ground, they keep the grain of the ground under them
  corrugated: 'a9946a 9b6a4a b0a078 5f6f78 4a5d6a 8a7a58',
  rust: '8a5a3a',
  woodOld: '6b5a3a',
  steel: '2a2620',
  clay: 'a8643c', // clay pots
  none: 'e8d9a0', // lamp glass: no picture
};
for (const [k, v] of Object.entries(CAMP)) for (const h of v.split(' ')) if (M[k] !== undefined && !Object.values(NAMED).join(' ').split(' ').includes(h)) NAMED[k] = NAMED[k] ? NAMED[k] + ' ' + h : h;
const BY_HEX = new Map(Object.entries(NAMED).flatMap(([k, v]) => v.split(' ').map((h) => [h, M[k]])));
const _c = new THREE.Color(), _h = {};
/** What a part of this colour (sRGB hex without #) is most likely made of. */
export function guess(hex) {
  const named = BY_HEX.get(hex); if (named !== undefined) return named;
  _c.set('#' + hex).getHSL(_h); const { h, s, l } = _h;
  if (h > 0.45 && h < 0.7 && s > 0.2 && s < 0.5 && l < 0.42) return M.glass;
  if (s > 0.45) return M.metalPaint; // the team colours and warning paint
  if (s < 0.12) return l < 0.36 ? M.steel : M.concrete;
  if (h > 0.03 && h < 0.12 && l < 0.42) return M.woodOld;
  if (h >= 0.14 && h < 0.42) return M.canvas; // olive and khaki: tents, tarpaulins, bags
  if (h > 0.05 && h < 0.16) return l < 0.3 ? M.steel : M.plaster; // sand tones: walls, bags of sand
  return l < 0.3 ? M.steel : M.concrete;
}
function tag(g) { // a vertex-coloured part: the material of every corner from its colour (once per geometry)
  const col = g.attributes.color, a = new Uint8Array(col.count), memo = new Map();
  for (let i = 0; i < col.count; i++) {
    const r = col.getX(i), gr = col.getY(i), bl = col.getZ(i), k = ((r * 4095 + 0.5) | 0) * 16777216 + ((gr * 4095 + 0.5) | 0) * 4096 + ((bl * 4095 + 0.5) | 0); // a number per colour: the text of the colour only once each (a text per corner was most of the time of a new building)
    let id = memo.get(k); if (id === undefined) memo.set(k, id = guess(_c.setRGB(r, gr, bl).getHexString()));
    a[i] = id;
  }
  g.setAttribute('aMat', new THREE.BufferAttribute(a, 1));
}
/** A fused section of a base (models3d.js fuse): the material of every corner from the colour name of its part, as the part by itself was read. */
function tagRuns(g) {
  const a = new Uint8Array(g.attributes.position.count);
  for (const [at, n, src] of g.userData.runs) a.fill(guess(src.replace('#', '').toLowerCase()), at, at + n);
  g.setAttribute('aMat', new THREE.BufferAttribute(a, 1));
}
export function hqBases(root, on) {
  if (!root) return;
  root.traverse((o) => {
    if (!o.isMesh || (o.isInstancedMesh && !o.userData.hqInst)) return; // of the instanced meshes only the parked units (base-units.js)
    const inst = !!o.isInstancedMesh;
    if (!on) { if (o.userData.hqWas) { o.material = o.userData.hqWas; o.userData.hqWas = null; } return; }
    const m = o.material;
    if (o.userData.hqWas || !m || !m.isMeshLambertMaterial || m.transparent || m.map) return;
    if (Math.abs(o.scale.x - 1) > 1e-6 || Math.abs(o.scale.y - 1) > 1e-6 || Math.abs(o.scale.z - 1) > 1e-6) return; // turning parts are unit shapes blown up: the grain would be stretched, they stay plain
    let copy;
    if (m.vertexColors) { if (!o.geometry.attributes.color) return; if (!o.geometry.attributes.aMat) (o.geometry.userData.runs ? tagRuns : tag)(o.geometry); copy = hqMatAttr(m, inst); }
    else copy = hqMatFor(m, guess(String(m.userData.src || '#' + m.color.getHexString()).replace('#', '').toLowerCase()), inst);
    o.userData.hqWas = m; o.material = copy;
  });
}
