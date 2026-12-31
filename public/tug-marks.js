// tug-marks.js - what lies flat on the "Tauziehen" lane: sand blown in, cracks, the old paved square with its star in the middle. Looks only.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WS, f2w } from './models3d.js';
import { seeded } from './tug-look.js';

const place = (g, x, y, z, turn = 0) => { if (turn) g.rotateY(turn); const p = f2w(x, y, z); return g.translate(p.x, p.y, p.z); };
function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function createMarks(w, ch) {
  const group = new THREE.Group(), geos = [], mats = [], texs = [];
  const keep = (list, x) => { list.push(x); return x; };
  const mesh = (geo, mat, into, order = 0) => { const m = new THREE.Mesh(keep(geos, geo), mat); m.renderOrder = order; m.receiveShadow = true; into.add(m); return m; };
  const r = seeded(9), jit = (n) => (r() - 0.5) * n;
  const blot = (rgb, a, seed) => keep(texs, canvas(128, 128, (g) => {
    const q = seeded(seed);
    for (let i = 0; i < 40; i++) { const x = 64 + (q() - 0.5) * 70, y = 64 + (q() - 0.5) * 70, rad = 8 + q() * 18, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad); }
  }));
  const flat = (map) => keep(mats, new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  const lie = (wd, dp, x, y, z, turn) => { const g = new THREE.PlaneGeometry(wd * WS, dp * WS).rotateX(-Math.PI / 2); return place(g, x, y, z, turn); };
  const laid = (parts, mat, into, order) => { const g = mergeGeometries(parts); for (const p of parts) p.dispose(); return mesh(g, mat, into, order); };
  // ---- marks on the lane: sand blown in, cracks, and the old paved square with its star in the middle ----
  const onLane = (map) => { const m = flat(map); m.polygonOffsetFactor = m.polygonOffsetUnits = -2.5; return m; };
  const dirtMat = onLane(blot('112,82,50', 0.17, 31)), driftMat = onLane(blot('232,196,142', 0.3, 44));
  const crackMat = onLane(keep(texs, canvas(256, 256, (g) => {
    const q = seeded(63), j = (n) => (q() - 0.5) * n; g.strokeStyle = 'rgba(74,48,28,0.55)';
    for (let i = 0; i < 7; i++) { let x = 128 + j(120), y = 128 + j(120); g.lineWidth = 1.5 + q() * 1.5; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += j(60); y += j(60); g.lineTo(x, y); } g.stroke(); }
  })));
  const dirts = [], drifts = [], cracks = [];
  for (let x = 450; x < w - 400; x += 330) { dirts.push(lie(520, 420, x + jit(120), ch / 2 + jit(560), 2.1, r() * 6)); drifts.push(lie(420, 240, x + jit(200), (r() < 0.5 ? 110 : ch - 110) + jit(90), 2.3, jit(0.5))); }
  for (let i = 0; i < w / 170; i++) cracks.push(lie(260, 260, 500 + r() * (w - 1000), 100 + r() * (ch - 200), 2.5, r() * 6));
  laid(dirts, dirtMat, group, 1); laid(drifts, driftMat, group, 2); laid(cracks, crackMat, group, 2);
  const star = keep(texs, canvas(512, 512, (g) => {
    const q = seeded(29), j = (n) => (q() - 0.5) * n; g.translate(256, 256);
    for (let rad = 236, ring = 0; rad > 30; rad -= 34, ring++) {
      const n = Math.max(6, Math.round(rad / 17));
      for (let i = 0; i < n; i++) {
        if (q() < 0.12) continue;
        const a0 = (i / n) * 6.283 + ring * 0.3, a1 = a0 + (6.283 / n) * 0.9;
        g.fillStyle = `rgba(${150 + j(40)},${124 + j(32)},${92 + j(26)},0.92)`; g.beginPath(); g.arc(0, 0, rad, a0, a1); g.arc(0, 0, rad - 29, a1, a0, true); g.closePath(); g.fill();
      }
    }
    g.fillStyle = 'rgba(92,70,48,0.95)'; g.beginPath();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, rad = i % 2 ? 24 : 82; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad); }
    g.fill();
  }));
  laid([lie(760, 760, w / 2, ch / 2, 2.8, 0)], onLane(star), group, 2);
  return { group, dispose() { for (const x of [...geos, ...mats, ...texs]) x.dispose(); } };
}
