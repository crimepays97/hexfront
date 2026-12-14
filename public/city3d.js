// city3d.js - the town in the middle of the field: houses in the size of the base buildings, streets, rubble, and the fall of a house.
// SCALE as in desert-barracks.js: a soldier is 35 kit units tall, a storey 58, a door 42, a window 22 high; 1 kit unit = Q field units.
import * as THREE from 'three';
import { bake, kit, f2w } from './models3d.js';
import { Q } from './sim.js';
import { skin } from './skin.js';

const DESERT = {
  walls: ['#cdb086', '#bf9f74', '#d9c096', '#c9ad84', '#b8996d', '#d3b98f'], roof: '#a99068', trim: '#b39668', dark: '#2a2620', pad: '#b59a6e',
  doors: ['#3b2f24', '#4d5a3a', '#6a4a30', '#5a4a3a'], awn: ['#8a5a3a', '#7d7a52', '#a3502f', '#6e6a4a', '#b8863c'], steel: '#6b6f72', road: '#8c7f6c', line: '#d9cdb0', char: '#3b3027', cloth: ['#a39a6c', '#c8b98c', '#8f8a62'],
};
const HOLO = {
  walls: ['#dfe6ec', '#cfd8df', '#c7d1d9', '#d6dee4'], roof: '#93a1ad', trim: '#93a1ad', dark: '#22313d', pad: '#b4c0ca',
  doors: ['#4a5864', '#4a5864'], awn: ['#4a5864', '#93a1ad'], steel: '#93a1ad', road: '#6f7e8b', line: '#cfd8df', char: '#4a5864', cloth: ['#b4c0ca', '#cfd8df'],
};
const FL = 58, DOOR = 42;
const rng = (seed) => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
const pick = (r, a) => a[Math.floor(r() * a.length)];

// ---------- a standing house
function house(k, c, P) {
  const r = rng(c.seed), w = (2 * c.hw) / Q, d = (2 * c.hh) / Q, fl = c.fl, top = 2 + fl * FL;
  const wall = pick(r, P.walls), wall2 = pick(r, P.walls);
  k.box(0, 0, w + 16, d + 16, 0, 2.2, P.pad); // the plot
  const lowTop = fl === 3 ? 2 + 2 * FL : top; // three storeys: the top one steps back
  k.box(0, 0, w, d, 2, lowTop - 2, wall);
  let tw = w, td = d, tx = 0, ty = 0;
  if (fl === 3) { tw = w * 0.74; td = d * 0.78; tx = (r() - 0.5) * (w - tw); ty = (r() - 0.5) * (d - td); k.box(tx, ty, tw, td, lowTop, FL, wall2); }
  const para = (x, y, L, Wd, z) => { // parapet round a roof
    k.box(x + L / 2, y, 3, Wd, z, 7, P.trim); k.box(x - L / 2, y, 3, Wd, z, 7, P.trim); k.box(x, y + Wd / 2, L, 3, z, 7, P.trim); k.box(x, y - Wd / 2, L, 3, z, 7, P.trim);
  };
  para(0, 0, w, d, lowTop);
  if (fl === 3) para(tx, ty, tw, td, top);
  // windows on all four faces, door on one
  const doorFace = Math.floor(r() * 4), dp = (r() - 0.5) * 0.5;
  const faces = [[1, 0, w, d], [-1, 0, w, d], [0, 1, w, d], [0, -1, w, d]];
  faces.forEach(([nx, ny], fi) => {
    const long = nx ? d : w, n = Math.max(2, Math.floor(long / 40));
    for (let s = 0; s < fl; s++) {
      const z = 2 + s * FL + 18, z2 = z + 22;
      if (fl === 3 && s === 2 && (nx ? Math.abs(nx * w / 2) : 0) > -1) { /* top floor windows sit on the setback box, see below */ }
      for (let i = 0; i < n; i++) {
        const t = ((i + 0.5) / n - 0.5) * (long - 24);
        if (fi === doorFace && s === 0 && Math.abs(t - dp * long) < 26) continue;
        if (fl === 3 && s === 2) continue;
        const open = r() < 0.12; // some shutters hang or stand open
        if (nx) { k.box(nx * (w / 2), t, 1.4, 13, z, 22, P.dark); k.box(nx * (w / 2 + 0.5), t, 2.4, 18, z - 2.5, 2.5, P.trim); if (open) k.box(nx * (w / 2 + 2), t + 9, 1.2, 8, z, 20, pick(r, P.awn)); }
        else { k.box(t, ny * (d / 2), 13, 1.4, z, 22, P.dark); k.box(t, ny * (d / 2 + 0.5), 18, 2.4, z - 2.5, 2.5, P.trim); if (open) k.box(t + 9, ny * (d / 2 + 2), 8, 1.2, z, 20, pick(r, P.awn)); }
        void z2;
      }
    }
  });
  if (fl === 3) { // windows of the setback storey
    for (const [nx, ny] of faces) {
      const long = nx ? td : tw, n = Math.max(2, Math.floor(long / 40));
      for (let i = 0; i < n; i++) {
        const t = ((i + 0.5) / n - 0.5) * (long - 24), z = lowTop + 18;
        if (nx) k.box(tx + nx * (tw / 2), ty + t, 1.4, 13, z, 22, P.dark); else k.box(tx + t, ty + ny * (td / 2), 13, 1.4, z, 22, P.dark);
      }
    }
  }
  // door with an awning, two steps
  {
    const [nx, ny] = faces[doorFace], long = nx ? d : w, t = dp * long, col = pick(r, P.doors), aw = pick(r, P.awn);
    if (nx) { k.box(nx * (w / 2), t, 1.6, 26, 2, DOOR, col); k.box(nx * (w / 2 + 6), t, 12, 40, DOOR + 4, 3, aw); k.box(nx * (w / 2 + 4), t, 8, 30, 2, 3, P.trim); k.box(nx * (w / 2 + 8), t, 6, 34, 2, 1.5, P.trim); }
    else { k.box(t, ny * (d / 2), 26, 1.6, 2, DOOR, col); k.box(t, ny * (d / 2 + 6), 40, 12, DOOR + 4, 3, aw); k.box(t, ny * (d / 2 + 4), 30, 8, 2, 3, P.trim); k.box(t, ny * (d / 2 + 8), 34, 6, 2, 1.5, P.trim); }
  }
  // a balcony on the first floor of another face
  if (r() < 0.6) {
    const fi = (doorFace + 1 + Math.floor(r() * 3)) % 4, [nx, ny] = faces[fi], t = (r() - 0.5) * 30, z = 2 + FL;
    if (nx) { k.box(nx * (w / 2 + 6), t, 12, 42, z, 3, P.trim); for (const e of [-1, 1]) k.box(nx * (w / 2 + 11), t + e * 20, 1.5, 1.5, z + 3, 11, P.steel); k.box(nx * (w / 2 + 11), t, 1.5, 42, z + 12, 1.5, P.steel); }
    else { k.box(t, ny * (d / 2 + 6), 42, 12, z, 3, P.trim); for (const e of [-1, 1]) k.box(t + e * 20, ny * (d / 2 + 11), 1.5, 1.5, z + 3, 11, P.steel); k.box(t, ny * (d / 2 + 11), 42, 1.5, z + 12, 1.5, P.steel); }
  }
  // the roof
  const z0 = top + 7 - 7, rx = tx, ry = ty;
  const lx = (u) => rx + (r() - 0.5) * u, ly = (u) => ry + (r() - 0.5) * u;
  if (c.roof === 0) { // water tank on legs and a stair hut
    const x = lx(tw * 0.5), y = ly(td * 0.5);
    for (const sx of [-5, 5]) for (const sy of [-5, 5]) k.box(x + sx, y + sy, 2, 2, z0, 9, P.steel);
    k.cyl(x, y, 9, z0 + 9, 15, '#6b6f72'); k.cyl(x, y, 9.4, z0 + 24, 1.5, P.dark);
    k.box(rx + tw * 0.25, ry - td * 0.22, 24, 22, z0, 26, wall2); k.box(rx + tw * 0.25 + 12.2, ry - td * 0.22, 1.4, 12, z0, 20, P.dark); k.box(rx + tw * 0.25, ry - td * 0.22, 27, 25, z0 + 26, 2.5, P.trim);
  } else if (c.roof === 1) { // antennas and cooling units
    const x = lx(tw * 0.4), y = ly(td * 0.4);
    k.cyl(x, y, 1.1, z0, 48, P.steel); k.box(x, y, 14, 1.2, z0 + 38, 1.2, P.steel); k.box(x, y, 9, 1.2, z0 + 28, 1.2, P.steel);
    for (let i = 0; i < 3; i++) k.box(lx(tw * 0.6), ly(td * 0.6), 14, 12, z0, 10 + r() * 4, pick(r, ['#9b9788', '#7d7a6a', '#aaa595']));
    const a = lx(tw * 0.3), b = ly(td * 0.3); k.box(a, b, 22, 1, z0 + 30, 0.8, pick(r, P.cloth)); k.cyl(a - 11, b, 1, z0, 30, P.steel); k.cyl(a + 11, b, 1, z0, 30, P.steel); // washing line
  } else { // shade cloth on poles and crates
    const x = lx(tw * 0.3), y = ly(td * 0.3), L = 46, Wd = 34;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.box(x + sx * L / 2, y + sy * Wd / 2, 1.8, 1.8, z0, 30, P.steel);
    k.box(x, y, L + 6, Wd + 6, z0 + 30, 1.2, pick(r, P.cloth));
    for (let i = 0; i < 3; i++) k.box(lx(tw * 0.5), ly(td * 0.5), 12, 12, z0, 12, '#8a6a3a');
  }
  // life on the street: crates and a barrel by the wall, sandbags at one corner
  const [dnx, dny] = faces[doorFace];
  for (let i = 0; i < 2; i++) { const o = (r() - 0.5) * 50; if (dnx) k.box(dnx * (w / 2 + 14), o + dp * d, 13, 13, 2, 13, '#8a6a3a'); else k.box(o + dp * w, dny * (d / 2 + 14), 13, 13, 2, 13, '#8a6a3a'); }
  if (r() < 0.5) { const sx = r() < 0.5 ? -1 : 1, sy = r() < 0.5 ? -1 : 1; k.box(sx * (w / 2 + 10), sy * (d / 2 - 20), 14, 32, 2, 13, '#b9a679'); k.box(sx * (w / 2 + 10), sy * (d / 2 - 20), 11, 29, 15, 10, '#a8956a'); }
}

// ---------- what is left of it: a mound of broken walls, beams and a few wall stumps
function rubble(k, c, P) {
  const r = rng(c.seed + 77), w = (2 * c.hw) / Q, d = (2 * c.hh) / Q;
  k.box(0, 0, w + 8, d + 8, 0, 1.2, P.char); // scorched plot
  const cols = [...P.walls, P.roof, P.trim, P.char];
  for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * w * 0.86, y = (r() - 0.5) * d * 0.86, s = 8 + r() * 24, hgt = 3 + r() * (22 - Math.hypot(x / w, y / d) * 18); k.box(x, y, s, s * (0.5 + r()), 1, hgt, pick(r, cols), r() * 3); }
  for (let i = 0; i < 8; i++) { const x = (r() - 0.5) * w * 0.7, y = (r() - 0.5) * d * 0.7; k.box(x, y, 2 + r() * 2, 36 + r() * 34, 8 + r() * 10, 2.5, P.dark, r() * 3); } // beams
  for (let i = 0; i < 3; i++) { // stumps of the outer walls
    const sx = r() < 0.5 ? -1 : 1, sy = r() < 0.5 ? -1 : 1, along = r() < 0.5;
    if (along) k.box(sx * (w / 2 - 2) * 0.98, sy * (d / 2 - (20 + r() * 30)), 4, 28 + r() * 40, 1, 18 + r() * 44, pick(r, P.walls)); else k.box(sx * (w / 2 - (20 + r() * 40)), sy * (d / 2 - 2), 28 + r() * 40, 4, 1, 18 + r() * 44, pick(r, P.walls));
  }
  for (let i = 0; i < 4; i++) k.box((r() - 0.5) * w * 0.9, (r() - 0.5) * d * 0.9, 5 + r() * 6, 5 + r() * 6, 1, 4 + r() * 6, P.dark, r() * 3); // dark charred bits
}

// ---------- streets: asphalt strips along the lanes and across, with dashes down the middle
function streets(k, city, P) {
  const ys = [...new Set(city.map((c) => c.y))].sort((a, b) => a - b), xs = [...new Set(city.map((c) => c.x))].sort((a, b) => a - b);
  const hhm = Math.max(...city.map((c) => c.hh)), hwm = Math.max(...city.map((c) => c.hw));
  const x0 = xs[0] - hwm - 80, x1 = xs[xs.length - 1] + hwm + 80, y0 = ys[0] - hhm - 70, y1 = ys[ys.length - 1] + hhm + 70, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const lanesY = [y0 + 40, ...ys.slice(1).map((y, i) => (y + ys[i]) / 2), y1 - 40], lanesX = [x0 + 30, ...xs.slice(1).map((x, i) => (x + xs[i]) / 2), x1 - 30];
  for (const y of lanesY) { k.box(cx / Q * 0, 0, 0, 0, 0, 0, P.road); }
  const kx = (x) => (x - cx) / Q, ky = (y) => (y - cy) / Q;
  for (const y of lanesY.slice(1, -1)) { k.box(0, ky(y), (x1 - x0) / Q, 130 / Q, 0, 0.5, P.road); for (let x = x0 + 40; x < x1 - 60; x += 110) k.box(kx(x), ky(y), 38 / Q, 4 / Q, 0.5, 0.2, P.line); }
  for (const x of lanesX.slice(1, -1)) { k.box(kx(x), 0, 150 / Q, (y1 - y0) / Q, 0, 0.5, P.road); for (let y = y0 + 40; y < y1 - 60; y += 110) k.box(kx(x), ky(y), 4 / Q, 38 / Q, 0.5, 0.2, P.line); }
  return { cx, cy };
}

/** Builds the town from the houses of the battle (b.city); returns the root and update(city, tick) that plays the falls. */
export function buildCity(city) {
  const P = skin() === 'desert' ? DESERT : HOLO, root = new THREE.Group(), items = [];
  const sg = new THREE.Group(), sk = kit(sg, false);
  const { cx, cy } = streets(sk, city, P);
  const sb = bake(sg); sb.position.copy(f2w(cx, cy)); root.add(sb);
  for (const c of city) {
    const g = new THREE.Group(); g.position.copy(f2w(c.x, c.y)); root.add(g);
    const hg = new THREE.Group(), rg = new THREE.Group();
    house(kit(hg, false), c, P); rubble(kit(rg, false), c, P);
    const hb = bake(hg), rb = bake(rg); rb.visible = false;
    g.add(hb, rb); items.push({ c, g, hb, rb });
  }
  return {
    root,
    /** `tick` is the tick of the battle: a house that fell shakes, sinks and is replaced by its rubble within 1.5 s. */
    update(tick) {
      for (const it of items) {
        const c = it.c;
        if (!c.dead) { it.hb.visible = true; it.rb.visible = false; it.hb.scale.set(1, 1, 1); it.hb.position.set(0, 0, 0); it.hb.rotation.set(0, 0, 0); continue; }
        const age = Math.max(0, (tick - c.dieTick) / 60);
        if (age >= 1.5) { it.hb.visible = false; it.rb.visible = true; it.rb.scale.set(1, 1, 1); continue; }
        const q = age / 1.5, e = q * q * (3 - 2 * q), sh = (1 - q) * 0.012;
        it.hb.visible = true; it.hb.scale.set(1 + 0.04 * e, Math.max(0.06, 1 - 0.94 * e), 1 + 0.04 * e);
        it.hb.position.set(Math.sin(age * 55 + c.id) * sh, 0, Math.cos(age * 47 + c.id) * sh);
        it.hb.rotation.set(Math.sin(c.id * 1.7) * 0.05 * e, 0, Math.cos(c.id * 2.3) * 0.05 * e);
        it.rb.visible = q > 0.5; it.rb.scale.set(1, Math.min(1, (q - 0.5) * 2), 1);
      }
    },
    dispose() { root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); },
  };
}
