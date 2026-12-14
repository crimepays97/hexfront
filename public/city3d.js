// city3d.js - the town in the middle of the field: sandstone houses of all sizes in groups, trodden sand instead of streets, back yards,
// rubble, and the fall of a house. Every house is ONE mesh (vertex colours), so 100 houses cost about 100 draw calls.
// SCALE as in desert-barracks.js: a soldier is 35 kit units tall, a storey 58, a door 42; 1 kit unit = Q field units.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { f2w, mat } from './models3d.js';
import { Q } from './sim.js';
import { skin } from './skin.js';

const DESERT = {
  walls: ['#c49a6c', '#b98a5f', '#a8794f', '#cfa878', '#b8895c', '#d2b088', '#9f7550', '#c8a47a', '#d8bd92'],
  roof: ['#9a7650', '#a88960', '#8f6c49'], trim: '#dcc29a', edge: '#8a6342', dark: '#2a2018', wood: '#5a3f28', shut: ['#4f6a4a', '#7a4a32', '#3f5a6a', '#8a6a3a'],
  cloth: ['#a39a6c', '#c8b98c', '#8f8a62', '#9a5a3a'], steel: '#6b6f72', char: '#3b3027',
  earth: ['#c2a676', '#b99d6e', '#cdb184', '#b3946a', '#c7ad7f'], road: '#d3b98a', yard: '#a98c60', leaf: '#6f7a4a',
};
const HOLO = {
  walls: ['#dfe6ec', '#cfd8df', '#c7d1d9', '#d6dee4', '#bcc8d1'], roof: ['#93a1ad', '#a3b0ba'], trim: '#eef2f5', edge: '#7c8a96', dark: '#22313d', wood: '#4a5864', shut: ['#4a5864', '#6a7a88'],
  cloth: ['#b4c0ca', '#cfd8df'], steel: '#93a1ad', char: '#4a5864', earth: ['#a9b6c1', '#b4c0ca', '#9fadb9'], road: '#c7d1d9', yard: '#8b9aa6', leaf: '#93a1ad',
};
const FL = 58, S = Q * 0.01;
const rng = (seed) => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
const pick = (r, a) => a[Math.floor(r() * a.length)];
const BOXG = new THREE.BoxGeometry(1, 1, 1), CYLG = new THREE.CylinderGeometry(1, 1, 1, 10);

/** A box/cylinder collector: everything added is merged into one geometry with vertex colours. */
function makeKit() {
  const parts = [], col = new THREE.Color();
  const add = (geo, sx, sy, sz, px, py, pz, ry, c) => {
    const g = geo.clone(); g.scale(sx, sy, sz); if (ry) g.rotateY(ry); g.translate(px, py, pz);
    col.set(c); const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[3 * i] = col.r; a[3 * i + 1] = col.g; a[3 * i + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g);
  };
  return {
    box(lx, ly, L, Wd, z, h, c, da = 0) { add(BOXG, L * S, h * S, Wd * S, lx * S, (z + h / 2) * S, ly * S, -da, c); },
    cyl(lx, ly, r, z, h, c) { add(CYLG, r * S, h * S, r * S, lx * S, (z + h / 2) * S, ly * S, 0, c); },
    done() { if (!parts.length) return null; const g = mergeGeometries(parts, false); for (const p of parts) p.dispose(); return g; },
  };
}

// ---------- a standing house (one rectangle of the simulation), every one different
function house(k, c, P) {
  const r = rng(c.seed), w = (2 * c.hw) / Q - 2, d = (2 * c.hh) / Q - 2, fl = c.fl;
  const wall = pick(r, P.walls), wall2 = r() < 0.5 ? wall : pick(r, P.walls), roof = pick(r, P.roof);
  const H1 = 2 + fl * FL;
  // the body; from two storeys up the top one is smaller and sits against a corner (a roof terrace is left)
  let top = H1, tx = 0, ty = 0, tw = w, td = d;
  if (fl >= 2) {
    const fw = 0.55 + r() * 0.45, fd = 0.55 + r() * 0.45;
    tw = w * fw; td = d * fd; tx = (w - tw) / 2 * (r() < 0.5 ? -1 : 1) * (fw < 0.99 ? 1 : 0); ty = (d - td) / 2 * (r() < 0.5 ? -1 : 1) * (fd < 0.99 ? 1 : 0);
    k.box(0, 0, w, d, 0, 2 + (fl - 1) * FL, wall); k.box(tx, ty, tw, td, 2 + (fl - 1) * FL, FL, wall2);
  } else k.box(0, 0, w, d, 0, H1, wall);
  const lowTop = 2 + (fl >= 2 ? fl - 1 : fl) * FL;
  // flat roofs with a rim; the lower terrace gets one as well
  const rim = (x, y, L, Wd, z, col) => { k.box(x, y - Wd / 2 + 1.5, L, 3, z, 6, col); k.box(x, y + Wd / 2 - 1.5, L, 3, z, 6, col); k.box(x - L / 2 + 1.5, y, 3, Wd - 6, z, 6, col); k.box(x + L / 2 - 1.5, y, 3, Wd - 6, z, 6, col); };
  k.box(tx, ty, tw - 1, td - 1, top, 1.5, roof);
  rim(tx, ty, tw, td, top, P.edge);
  if (fl >= 2 && (tw < w - 4 || td < d - 4)) { k.box(0, 0, w - 1, d - 1, lowTop, 1.2, roof); rim(0, 0, w, d, lowTop, P.edge); }
  // wood beam ends under the rim and a light band at the storey line
  if (r() < 0.7) for (let x = -w / 2 + 8; x < w / 2 - 6; x += 13) { k.box(x, d / 2 + 1.5, 3, 4, lowTop - 8, 3, P.wood); k.box(x, -d / 2 - 1.5, 3, 4, lowTop - 8, 3, P.wood); }
  if (fl >= 2 && r() < 0.6) { k.box(0, 0, w + 1.2, d + 1.2, 2 + FL - 3, 2, P.trim); }
  // doors (arched) and windows on every face
  const dFace = Math.floor(r() * 4), dPos = (r() - 0.5) * 0.5, faces = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  faces.forEach(([nx, ny], fi) => {
    const long = nx ? d : w, n = Math.max(1, Math.floor(long / 34));
    for (let s = 0; s < fl; s++) {
      const top0 = fl >= 2 && s === fl - 1, w0 = top0 ? tw : w, d0 = top0 ? td : d, ox = top0 ? tx : 0, oy = top0 ? ty : 0, lg = nx ? d0 : w0;
      const nn = Math.max(1, Math.floor(lg / 34));
      for (let i = 0; i < nn; i++) {
        const t = ((i + 0.5) / nn - 0.5) * (lg - 18) + (nx ? oy : ox), z = 2 + s * FL + 22, ww = r() < 0.3 ? 11 : 13, hh = r() < 0.3 ? 20 : 22; // as the windows of the base: 13 x 22
        if (fi === dFace && s === 0 && Math.abs(t - dPos * long) < 26) continue;
        if (r() < 0.14) continue; // blank wall
        const sh = r() < 0.4 ? pick(r, P.shut) : null, fx = nx ? nx * ((top0 ? tw : w) / 2) + (top0 ? tx : 0) * 0 : 0;
        if (nx) { const x = nx * w0 / 2 + ox; k.box(x, t, 1.4, ww, z, hh, P.dark); k.box(x + nx * 0.4, t, 2.2, ww + 4, z - 2, 2, P.trim); if (sh) { k.box(x + nx * 1, t - ww / 2 - 2, 1.2, 4, z, hh, sh); k.box(x + nx * 1, t + ww / 2 + 2, 1.2, 4, z, hh, sh); } }
        else { const y = ny * d0 / 2 + oy; k.box(t, y, ww, 1.4, z, hh, P.dark); k.box(t, y + ny * 0.4, ww + 4, 2.2, z - 2, 2, P.trim); if (sh) { k.box(t - ww / 2 - 2, y + ny * 1, 4, 1.2, z, hh, sh); k.box(t + ww / 2 + 2, y + ny * 1, 4, 1.2, z, hh, sh); } }
        void fx; void n;
      }
    }
  });
  { // the door: wooden, with a lintel and a worn step
    const [nx, ny] = faces[dFace], long = nx ? d : w, t = dPos * long, col = pick(r, [P.wood, P.shut[0], P.shut[Math.min(1, P.shut.length - 1)]]);
    if (nx) { k.box(nx * w / 2, t, 1.6, 24, 2, 42, col); k.box(nx * (w / 2 + 0.4), t, 2.6, 30, 42, 3, P.trim); k.box(nx * (w / 2 + 4), t, 8, 26, 0, 3, P.trim); }
    else { k.box(t, ny * d / 2, 24, 1.6, 2, 42, col); k.box(t, ny * (d / 2 + 0.4), 30, 2.6, 42, 3, P.trim); k.box(t, ny * (d / 2 + 4), 26, 8, 0, 3, P.trim); }
    for (let i = 0; i < 2; i++) { const o = (r() - 0.5) * 30; if (nx) k.box(nx * (w / 2 + 12), t + o, 11, 11, 0, 11, '#7a5a38'); else k.box(t + o, ny * (d / 2 + 12), 11, 11, 0, 11, '#7a5a38'); }
  }
  // an outside stair to the roof terrace
  if (fl >= 2 && r() < 0.4) { const fi = (dFace + 1 + Math.floor(r() * 3)) % 4, [nx, ny] = faces[fi], n = 7, run = nx ? d : w, base = (r() - 0.5) * (run - 70); for (let i = 0; i < n; i++) { const z = 3 + i * (FL / n); if (nx) k.box(nx * (w / 2 + 5 + (n - i) * 5), base, 6, 18, 0, z + 4, wall2); else k.box(base, ny * (d / 2 + 5 + (n - i) * 5), 18, 6, 0, z + 4, wall2); } }
  // roof life on the highest roof
  const px = (u) => tx + (r() - 0.5) * u * tw, py = (u) => ty + (r() - 0.5) * u * td, rz = top + 1.5;
  switch (c.roof) {
    case 0: { const x = px(0.5), y = py(0.5); for (const sx of [-5, 5]) for (const sy of [-5, 5]) k.box(x + sx, y + sy, 2, 2, rz, 9, P.steel); k.cyl(x, y, 9, rz + 9, 15, P.steel); break; } // water tank
    case 1: { const x = px(0.5), y = py(0.5); k.cyl(x, y, 1.1, rz, 46, P.steel); k.box(x, y, 14, 1.2, rz + 36, 1.2, P.steel); for (let i = 0; i < 2; i++) k.box(px(0.7), py(0.7), 13, 11, rz, 10, '#9b9788'); break; } // antenna and cooling units
    case 2: { const x = px(0.3), y = py(0.3), L = Math.min(46, tw * 0.6), Wd = Math.min(34, td * 0.6); for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.box(x + sx * L / 2, y + sy * Wd / 2, 1.8, 1.8, rz, 28, P.steel); k.box(x, y, L + 6, Wd + 6, rz + 28, 1.2, pick(r, P.cloth)); break; } // shade cloth
    case 3: { k.box(px(0.5), py(0.5), 22, 20, rz, 24, wall2); k.box(px(0.5), py(0.5), 25, 23, rz + 24, 2.5, P.trim); k.cyl(px(0.6), py(0.6), 4, rz, 18, wall); break; } // stair hut and a chimney
    default: { const x = px(0.4), y = py(0.4); k.box(x, y, 24, 1, rz + 26, 0.8, pick(r, P.cloth)); k.cyl(x - 12, y, 1, rz, 26, P.steel); k.cyl(x + 12, y, 1, rz, 26, P.steel); for (let i = 0; i < 3; i++) k.box(px(0.7), py(0.7), 11, 11, rz, 11, '#8a6a3a'); } // washing line and crates
  }
}

// ---------- what is left of it: a mound of broken walls and beams, a few wall stumps
function rubble(k, c, P) {
  const r = rng(c.seed + 77), w = (2 * c.hw) / Q, d = (2 * c.hh) / Q;
  k.box(0, 0, w + 6, d + 6, 0, 1.2, P.char);
  const cols = [...P.walls, ...P.roof, P.trim, P.char];
  const n = Math.round(10 + (w * d) / 1100);
  for (let i = 0; i < n; i++) { const x = (r() - 0.5) * w * 0.86, y = (r() - 0.5) * d * 0.86, s = 8 + r() * 22, hgt = 3 + r() * (22 - Math.hypot(x / w, y / d) * 18); k.box(x, y, s, s * (0.5 + r()), 1, hgt, pick(r, cols), r() * 3); }
  for (let i = 0; i < 6; i++) k.box((r() - 0.5) * w * 0.7, (r() - 0.5) * d * 0.7, 2 + r() * 2, 30 + r() * 40, 8 + r() * 10, 2.5, P.wood, r() * 3);
  for (let i = 0; i < 3; i++) { const sx = r() < 0.5 ? -1 : 1, sy = r() < 0.5 ? -1 : 1; if (r() < 0.5) k.box(sx * (w / 2 - 2), sy * (d / 2 - (16 + r() * 24)), 4, 24 + r() * 36, 1, 16 + r() * 40, pick(r, P.walls)); else k.box(sx * (w / 2 - (16 + r() * 30)), sy * (d / 2 - 2), 24 + r() * 36, 4, 1, 16 + r() * 40, pick(r, P.walls)); }
  for (let i = 0; i < 4; i++) k.box((r() - 0.5) * w * 0.9, (r() - 0.5) * d * 0.9, 5 + r() * 6, 5 + r() * 6, 1, 4 + r() * 6, P.dark, r() * 3);
}

// ---------- the ground of the town: patches of trodden sand in many tones, lighter avenues, darker back yards with a tree and crates
function ground(k, city, P) {
  const r = rng(4242), box = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 };
  for (const c of city) { box.x0 = Math.min(box.x0, c.x - c.hw); box.x1 = Math.max(box.x1, c.x + c.hw); box.y0 = Math.min(box.y0, c.y - c.hh); box.y1 = Math.max(box.y1, c.y + c.hh); }
  const x0 = box.x0 - 140, x1 = box.x1 + 140, y0 = 30, y1 = city.avenues ? 2 * (city.avenues[0].y) - 30 : box.y1 + 100, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const kx = (x) => (x - cx) / Q, ky = (y) => (y - cy) / Q;
  // no hard rectangle: patches thin out towards the ends of the town, so it grows out of the field ground
  for (let i = 0; i < 1100; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), e = Math.min(x - x0, x1 - x) / 190; if (r() > Math.min(1, e * e)) continue;
    k.box(kx(x), ky(y), (50 + r() * 210) / Q, (40 + r() * 170) / Q, 0.3 + r() * 0.5, 0.3, pick(r, P.earth), r() * 3);
  }
  for (const a of city.avenues || []) k.box(kx(a.x), ky(a.y), (2 * a.hw) / Q, (2 * a.hh) / Q, 0.9, 0.4, P.road);
  for (const yd of city.yards || []) {
    k.box(kx(yd.x), ky(yd.y), (2 * yd.hw) / Q, (2 * yd.hh) / Q, 1.0, 0.4, P.yard);
    const x = kx(yd.x) + (r() - 0.5) * yd.hw / Q, y = ky(yd.y) + (r() - 0.5) * yd.hh / Q; // a tree: trunk and a crown of boxes
    k.cyl(x, y, 2.2, 1, 26, '#5a4630'); for (let i = 0; i < 4; i++) k.box(x + (r() - 0.5) * 14, y + (r() - 0.5) * 14, 14 + r() * 8, 14 + r() * 8, 22 + i * 5, 6, P.leaf, r() * 3);
    for (let i = 0; i < 3; i++) k.box(kx(yd.x) + (r() - 0.5) * 2 * yd.hw / Q, ky(yd.y) + (r() - 0.5) * 2 * yd.hh / Q, 11, 11, 1, 11, '#8a6a3a');
  }
  return { cx, cy };
}

/** Builds the town from the houses of the battle (b.city); returns the root and update(tick) that plays the falls. */
export function buildCity(city) {
  const P = skin() === 'desert' ? DESERT : HOLO, root = new THREE.Group(), items = [], M = mat('vc');
  const mesh = (geo) => { const m = new THREE.Mesh(geo, M); m.castShadow = m.receiveShadow = true; return m; };
  const gk = makeKit(), { cx, cy } = ground(gk, city, P), gm = mesh(gk.done()); gm.castShadow = false; gm.position.copy(f2w(cx, cy)); root.add(gm);
  for (const c of city) {
    const k = makeKit(); house(k, c, P);
    const hb = mesh(k.done()); hb.position.copy(f2w(c.x, c.y)); root.add(hb);
    items.push({ c, hb, rb: null });
  }
  return {
    root,
    /** `tick` is the tick of the battle: a house that fell shakes, sinks and is replaced by its rubble within 1.5 s. */
    update(tick) {
      for (const it of items) {
        const c = it.c;
        if (!c.dead) { it.hb.visible = true; if (it.rb) it.rb.visible = false; it.hb.scale.set(1, 1, 1); it.hb.rotation.set(0, 0, 0); continue; }
        if (!it.rb) { const k = makeKit(); rubble(k, c, P); it.rb = mesh(k.done()); it.rb.position.copy(it.hb.position); root.add(it.rb); }
        const age = Math.max(0, (tick - c.dieTick) / 60);
        if (age >= 1.5) { it.hb.visible = false; it.rb.visible = true; it.rb.scale.set(1, 1, 1); continue; }
        const q = age / 1.5, e = q * q * (3 - 2 * q), sh = (1 - q) * 0.012, p0 = it.rb.position;
        it.hb.visible = true; it.hb.scale.set(1 + 0.04 * e, Math.max(0.06, 1 - 0.94 * e), 1 + 0.04 * e);
        it.hb.rotation.set(Math.sin(c.id * 1.7) * 0.05 * e, 0, Math.cos(c.id * 2.3) * 0.05 * e);
        it.hb.position.set(p0.x + Math.sin(age * 55 + c.id) * sh, p0.y, p0.z + Math.cos(age * 47 + c.id) * sh);
        it.rb.visible = q > 0.5; it.rb.scale.set(1, Math.min(1, (q - 0.5) * 2), 1);
      }
    },
    dispose() { root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); },
  };
}
