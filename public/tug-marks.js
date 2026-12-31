// tug-marks.js - what lies flat on the "Tauziehen" lane: sand blown in at the edges, a few stones, the old paved square in the middle. Looks only.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WS, f2w } from './models3d.js';
import { PERF } from './perf.js';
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
  const flat = (map, order = -2.5) => keep(mats, new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: order, polygonOffsetUnits: order }));
  const lie = (wd, dp, x, y, z, turn) => { const g = new THREE.PlaneGeometry(wd * WS, dp * WS).rotateX(-Math.PI / 2); return place(g, x, y, z, turn); };
  const laid = (parts, mat, into, order) => { const g = mergeGeometries(parts); for (const p of parts) p.dispose(); return mesh(g, mat, into, order); };
  // ---- sand blown in along both edges: a light crest with a little shade towards the lane, no closed line ----
  const drift = keep(texs, canvas(512, 128, (g) => {
    const q = seeded(44), dab = (x, y, rad, rgb, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad); };
    for (const [n, dy, rgb, a, size] of [[70, 20, '138,96,56', 0.13, 20], [120, -4, '248,214,156', 0.24, 26]]) for (let i = 0; i < n; i++) {
      const t = q(), x = 40 + t * 432, swell = Math.sin(t * Math.PI), y = 52 + dy + 14 * Math.sin(t * 7) + (q() - 0.5) * 30 * swell;
      dab(x, y, 8 + size * swell * (0.5 + q() * 0.5), rgb, a);
    }
  }));
  const drifts = [];
  for (let x = 480; x < w - 480; x += 430) for (const south of [0, 1]) if (r() < 0.8) drifts.push(lie(560 + jit(240), 190 + jit(60), x + jit(200), south ? ch - 60 + jit(40) : 60 + jit(40), 2.4, (south ? Math.PI : 0) + jit(0.08)));
  laid(drifts, flat(drift), group, 2);
  // ---- walking tracks: short winding pairs of soft dabs, broken up, never a ruled line across the field ----
  const track = keep(texs, canvas(512, 256, (g) => {
    const q = seeded(63);
    for (const off of [-22, 22]) for (let x = 40; x < 472; x += 9) {
      const y = 128 + off + 46 * Math.sin(x / 150) + (q() - 0.5) * 10, rad = 6 + q() * 8, a = 0.2 * Math.sin(((x - 40) / 432) * Math.PI), gr = g.createRadialGradient(x, y, 0, x, y, rad);
      if (q() < 0.2) continue;
      gr.addColorStop(0, `rgba(112,78,46,${a})`); gr.addColorStop(1, 'rgba(112,78,46,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad);
    }
  }));
  const tracks = [];
  for (let x = 700; x < w - 700; x += 640) tracks.push(lie(760 + jit(200), 360, x + jit(240), ch / 2 + jit(520), 2.2, (r() < 0.5 ? Math.PI : 0) + jit(0.24)));
  laid(tracks, flat(track), group, 1);
  // ---- a few real stones: small groups near the edges, the middle of the lane stays quiet ----
  const stoneMat = keep(mats, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  const painted = (geo, hex) => { const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(hex), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) c.toArray(a, i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); if (g !== geo) geo.dispose(); return g; };
  const solid = (parts) => { const m = laid(parts, stoneMat, group, 0); m.castShadow = !PERF.on; };
  const tones = [0xb89a70, 0xa38661, 0xc9ad80], stones = [];
  for (let x = 520; x < w - 520; x += PERF.on ? 1100 : 520) {
    const cx = x + jit(260), cy = r() < 0.5 ? 70 + r() * 90 : ch - 70 - r() * 90;
    for (let k = 0; k < 3; k++) { const s = k ? 5 + r() * 6 : 14 + r() * 9; stones.push(place(painted(new THREE.DodecahedronGeometry(s * WS, 0).scale(1.25, 0.65, 1).rotateY(r() * 6.3), tones[k]), cx + (k ? jit(80) : 0), cy + (k ? jit(60) : 0), s * 0.3)); }
  }
  solid(stones);
  // ---- the old square in the middle: rings of warm paving, a rosette, a low curb of dressed stones round it ----
  const square = keep(texs, canvas(512, 512, (g) => {
    const q = seeded(29), j = (n) => (q() - 0.5) * n, disc = (rad, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(0, 0, rad, 0, 7); g.fill(); };
    g.translate(256, 256);
    disc(250, 'rgba(120,90,60,0.95)'); // the joints
    for (let rad = 248, ring = 0; rad > 100; rad -= 36, ring++) {
      const n = Math.round(rad / 14), red = ring === 1;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * 6.283 + ring * 0.21, a1 = a0 + 6.283 / n - 3 / rad, v = j(20);
        g.fillStyle = red ? `rgb(${168 + v},${112 + v},${68 + v})` : `rgb(${196 + v},${166 + v},${118 + v})`;
        g.beginPath(); g.arc(0, 0, rad - 2, a0, a1); g.arc(0, 0, rad - 33, a1, a0, true); g.closePath(); g.fill();
      }
    }
    disc(102, '#d2b585');
    for (const [points, long, short, fill] of [[8, 96, 30, '#a8663f'], [4, 98, 20, '#6f5138']]) {
      g.fillStyle = fill; g.beginPath();
      for (let i = 0; i < points * 2; i++) { const a = (i / points) * 3.1416 + (points === 8 ? 0.39 : 0), rad = i % 2 ? short : long; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad); }
      g.fill();
    }
    disc(20, '#dcc397'); disc(11, '#5f7f7a');
  }));
  laid([lie(760, 760, w / 2, ch / 2, 2.8, 0)], flat(square, -2.8), group, 2);
  const curb = [];
  for (let i = 0; i < 44; i++) {
    if (i % 11 === 0) continue; // four ways in
    const a = (i / 44) * 6.283;
    curb.push(place(painted(new THREE.BoxGeometry(48 * WS, (10 + jit(4)) * WS, 24 * WS), i % 2 ? 0xcdb386 : 0xbda072), w / 2 + Math.cos(a) * 388, ch / 2 + Math.sin(a) * 388, 3, -a - Math.PI / 2));
  }
  solid(curb);
  return { group, dispose() { for (const x of [...geos, ...mats, ...texs]) x.dispose(); } };
}
