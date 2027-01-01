// headlights.js - the headlights of the ground vehicles (Bene 01.01.2027): in the morning, at dusk and at night every vehicle lights the
// ground ahead of it, and its two lamps glow. Only looks; the rules know nothing of it. No real light sources (a hundred vehicles would
// each cost a light): one instanced pool of light laid on the ground per vehicle and one cloud of points for the lamps, two draw calls in all.
// The pools are light themselves, so they are NOT multiplied with DAY_AIR (that is for things the day lights). All values chosen by the AI.
import { PERF } from './perf.js';
import * as THREE from 'three';
import { f2w, WS } from './models3d.js';
import { BODY } from './sim.js';

const MAX = 160, REACH = 340, WIDE = 250, LAMP_H = 19; // field units: how far and how wide the pool lies, how high the lamps sit
const FRONT = 0.78, SIDE = 0.42; // where the lamps sit, as parts of the hull (BODY: half length, width)
/** How much the lamps are on at this hour (0..1): on until after sunrise and from dusk on. null = no day cycle: off. */
export function lampsAt(hour) {
  if (hour === null || hour === undefined) return 0;
  const s = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  return Math.max(1 - s(7.0, 7.8, hour), s(18.4, 19.4, hour));
}

function poolTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; // x across, y from the lamps (bottom) outwards
  const g = c.getContext('2d'), img = g.createImageData(128, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) {
    const d = 1 - y / 255, a = (x - 63.5) / 63.5; // d: 0 at the vehicle, 1 at the far end
    const half = 0.16 + 0.8 * d, lobe = (o) => Math.exp(-Math.pow((a - o * (1 - d) * 0.3) / (half * 0.72), 2)); // two beams that run into one
    const along = Math.min(1, d / 0.1) * Math.pow(1 - d, 1.6) * (0.45 + 0.55 * Math.exp(-Math.pow((d - 0.22) / 0.2, 2)));
    const v = Math.min(1, (lobe(-1) + lobe(1)) * 0.62 * along * 1.7), i = (y * 128 + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255 * v; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,244,214,0.85)'); r.addColorStop(0.5, 'rgba(255,220,160,0.18)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function headlights(parent) {
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0); // lies flat, runs from the lamps along +x
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) { const a = uv.getX(i), b = uv.getY(i); uv.setXY(i, b, a); } // the picture's long side along the beam
  const pool = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: poolTex(), color: 0xffe9c0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), MAX);
  pool.count = 0; pool.frustumCulled = false; pool.renderOrder = 2; pool.userData.scenic = true; pool.visible = false; parent.add(pool);
  const pos = new Float32Array(MAX * 2 * 3), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const glow = new THREE.Points(pg, new THREE.PointsMaterial({ map: glowTex(), color: 0xfff1d0, size: 24 * WS, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  glow.frustumCulled = false; glow.renderOrder = 3; glow.userData.scenic = true; glow.visible = false; parent.add(glow);
  const o = new THREE.Object3D(); let n = 0, on = 0;
  return {
    /** Start of a picture: k = how much the lamps are on (lampsAt). */
    begin(k) { n = 0; on = PERF.on ? 0 : k; },
    /** A ground vehicle at (x, y) in field units, facing `a`, drawn at scale `sc` (1 = as the hull table says). */
    lamp(t, x, y, a, sc = 1) {
      const B = BODY[t]; if (!B || on <= 0.01 || n >= MAX) return;
      const cx = Math.cos(a), cy = Math.sin(a), f = B[0] * FRONT * sc, s = B[1] * SIDE * sc;
      const fx = x + cx * f, fy = y + cy * f, far = f2w(fx + cx * REACH, fy + cy * REACH, 1.5), near = f2w(fx, fy, 1.5);
      const dx = far.x - near.x, dz = far.z - near.z, flat = Math.hypot(dx, dz);
      o.position.copy(near); o.rotation.set(0, 0, 0); o.rotation.order = 'YZX'; o.rotation.y = -a; o.rotation.z = Math.atan2(far.y - near.y, flat); // follows the slope ahead
      o.scale.set(Math.hypot(flat, far.y - near.y), 1, WIDE * WS); o.updateMatrix(); pool.setMatrixAt(n, o.matrix);
      for (const k of [-1, 1]) { const p = f2w(fx - cy * k * s, fy + cx * k * s, LAMP_H * sc), i = (n * 2 + (k > 0 ? 1 : 0)) * 3; pos[i] = p.x; pos[i + 1] = p.y; pos[i + 2] = p.z; }
      n++;
    },
    draw() {
      const show = n > 0 && on > 0.01; pool.visible = glow.visible = show; if (!show) return;
      pool.count = n; pool.instanceMatrix.needsUpdate = true; pool.material.opacity = 0.5 * on;
      pg.setDrawRange(0, n * 2); pg.attributes.position.needsUpdate = true; glow.material.opacity = on;
    },
  };
}
