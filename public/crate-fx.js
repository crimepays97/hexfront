// crate-fx.js - the supply crate of Classic (probe.js) on the field: it comes down on a parachute, then stands there with a thin plume of orange signal
// smoke until it is taken. Looks only, all from b.drop and the tick, so a rebuild or a late join draws it right. No ring on the ground.
import * as THREE from 'three';
import { DT } from './sim.js';
import { f2w, WS } from './models3d.js';
import { DAY_AIR } from './day-cycle.js';

const FALL = 9, FROM = 1500, PUFFS = 9; // seconds of the way down, height it is let go at
const box = (g, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };

function buildCrate() {
  const g = new THREE.Group(), wood = new THREE.MeshLambertMaterial({ color: 0x8a6b42 }), slat = new THREE.MeshLambertMaterial({ color: 0x6d5230 }), steel = new THREE.MeshLambertMaterial({ color: 0x3c3f3d }), cloth = new THREE.MeshLambertMaterial({ color: 0x59603f });
  box(g, 58, 6, 48, steel, 0, 3, 0); // the pallet
  box(g, 52, 34, 42, wood, 0, 23, 0);
  for (const y of [11, 23, 35]) { box(g, 53.5, 2.4, 43.5, slat, 0, y, 0); }
  for (const x of [-25, 25]) for (const z of [-20, 20]) box(g, 5, 36, 5, slat, x, 23, z);
  for (const x of [-13, 13]) { box(g, 4, 1.4, 44.6, cloth, x, 40.6, 0); for (const z of [-21.9, 21.9]) box(g, 4, 35, 1.2, cloth, x, 23, z); } // straps
  box(g, 30, 9, 24, cloth, 0, 45, 0); // a rolled tarpaulin on top
  return g;
}
function buildChute() {
  const g = new THREE.Group(), canopy = new THREE.Mesh(new THREE.SphereGeometry(120, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), new THREE.MeshLambertMaterial({ color: 0xb9b08f, side: THREE.DoubleSide }));
  canopy.position.y = 110; canopy.castShadow = true; g.add(canopy);
  const pts = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; pts.push(0, 44, 0, Math.cos(a) * 116, 139, Math.sin(a) * 116); }
  const lines = new THREE.BufferGeometry(); lines.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.add(new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ color: 0x55503f })));
  return g;
}
function puffTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  q.addColorStop(0, 'rgba(255,255,255,.85)'); q.addColorStop(0.5, 'rgba(255,255,255,.34)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/** Returns update(drop, tick, now): drop = b.drop or null. Everything is built with the first crate, so a match outside Classic costs nothing. */
export function createCrateFx(scene) {
  let S = null;
  const make = () => {
    const root = new THREE.Group(), crate = buildCrate(), chute = buildChute(), map = puffTexture();
    crate.scale.setScalar(1.35 * WS); chute.scale.setScalar(1.35 * WS); root.add(crate, chute);
    const puffs = Array.from({ length: PUFFS }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })); root.add(s); return s; });
    scene.add(root); return { root, crate, chute, puffs };
  };
  return function update(d, tick, now) {
    const left = d ? (d.at - tick) * DT : 1e9, on = !!d && left <= FALL;
    if (!on) { if (S) S.root.visible = false; return; }
    S ??= make(); S.root.visible = true;
    S.root.position.copy(f2w(d.x, d.y, 0));
    const h = left > 0 ? FROM * (left / FALL) : 0, sway = left > 0 ? Math.sin(tick * 0.03) * 0.09 : 0;
    S.crate.position.y = S.chute.position.y = h * WS; S.crate.rotation.set(0, 0.5, sway); S.chute.rotation.set(0, 0.5, sway);
    S.chute.visible = left > -1.2; // it folds up on the ground
    if (left <= 0) S.chute.scale.set(1.35 * WS, 1.35 * WS * Math.max(0.05, 1 + left / 1.2), 1.35 * WS); else S.chute.scale.setScalar(1.35 * WS);
    for (let i = 0; i < PUFFS; i++) {
      const s = S.puffs[i], q = (now / 5200 + i / PUFFS) % 1; s.visible = left <= 0;
      s.position.set((24 + q * 95) * WS, (40 + q * 300) * WS, (-14 + Math.sin(i * 2.4 + q * 3) * 16 * q) * WS);
      s.scale.setScalar((26 + q * 105) * WS); s.material.opacity = 0.75 * Math.min(1, q * 8) * (1 - q);
      s.material.color.setRGB(0.95 * DAY_AIR.value.x, 0.45 * DAY_AIR.value.y, 0.14 * DAY_AIR.value.z);
    }
  };
}
