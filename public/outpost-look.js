// outpost-look.js - at each filling station and radio mast (outpost.js) in the picture: a dashed circle on the ground, as far as a unit counts as standing there, and a flag in the colour of the holder (none while nobody holds it). Only a display.
import * as THREE from 'three';
import { WS, f2w } from './models3d.js';
import { postR } from './outpost.js';
import { areaRim } from './take-area.js';

const DASH = 22, WAVE = 7; // dashes of a circle, pieces of the cloth
const POLE = { fuel: [-190, 60], mast: [80, 70], tower: [-175, 150] }; // where the pole stands, from the middle of the post (the east side is the mirror image)
export function createPostLook(parent) {
  const flat = (o) => ({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, ...o });
  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), pole = new THREE.CylinderGeometry(3 * WS, 4 * WS, 190 * WS, 8).translate(0, 95 * WS, 0), poleM = new THREE.MeshLambertMaterial({ color: '#8c8f8c' });
  let list = [], from = null;
  function build(posts) {
    for (const q of list) { parent.remove(q.root); q.ring.dispose(); q.ring.material.dispose(); q.flag.geometry.dispose(); q.flag.material.dispose(); }
    list = posts.map((z) => {
      const rim = z.area ? areaRim(z.area, 60) : null; // the map shapes the area itself (take-area.js): the dashes follow its rim
      const root = new THREE.Group(), ring = new THREE.InstancedMesh(plane, new THREE.MeshBasicMaterial(flat({ opacity: 0.75 })), rim ? rim.length : DASH), m = new THREE.Matrix4(), t = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), R = postR(z), size = new THREE.Vector3(12 * WS, 1, ((2 * Math.PI * R) / DASH) * 0.55 * WS);
      if (rim) rim.forEach((p, i) => { const q = rim[(i + 1) % rim.length], dx = q[0] - p[0], dy = q[1] - p[1]; m.compose(f2w((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 3), t.setFromAxisAngle(up, Math.PI / 2 - Math.atan2(dy, dx)), new THREE.Vector3(12 * WS, 1, Math.hypot(dx, dy) * 0.55 * WS)); ring.setMatrixAt(i, m); });
      else for (let i = 0; i < DASH; i++) { const a = (i / DASH) * 2 * Math.PI; m.compose(f2w(z.x + Math.cos(a) * R, z.y + Math.sin(a) * R, 3), t.setFromAxisAngle(up, -a), size); ring.setMatrixAt(i, m); }
      ring.frustumCulled = false; ring.renderOrder = 4;
      const [px, py] = POLE[z.kind], at = f2w(z.x + (z.home ? -px : px), z.y + py), stick = new THREE.Mesh(pole, poleM), flag = new THREE.Mesh(new THREE.PlaneGeometry(74 * WS, 44 * WS, WAVE, 1).translate(37 * WS, 0, 0), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }));
      stick.position.copy(at); stick.castShadow = flag.castShadow = true; flag.position.copy(at); flag.position.y += 164 * WS;
      ring.userData.real = flag.userData.real = true; /* the analysis view shows both as they are: here is something to take */ root.add(ring, stick, flag); parent.add(root); return { root, ring, flag, rest: flag.geometry.attributes.position.array.slice() };
    });
  }
  /** Before each picture. posts: b.posts or null; colors: of side 0 and 1. */
  return function sync(posts, colors, now) {
    const key = posts ? posts.map((z) => z.x + ',' + z.y).join() : null;
    if (key !== from) { from = key; build(posts ?? []); }
    list.forEach((q, i) => {
      const z = posts[i], c = colors[z.own] ?? '#d8d0bf'; q.flag.visible = z.own >= 0; q.ring.material.color.set(z.both ? '#ffd21f' : c); q.flag.material.color.set(c);
      const p = q.flag.geometry.attributes.position; for (let v = 0; v < p.count; v++) { const x = q.rest[v * 3]; p.setZ(v, Math.sin(now / 260 - x / (11 * WS) + i) * 5 * WS * Math.min(1, x / (30 * WS))); } p.needsUpdate = true;
    });
  };
}
