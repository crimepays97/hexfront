// hq-fx/house-damage.js - point 14: visible damage on buildings (docs/packages/aaa-grafik.md).
// A house shows what it has taken before it falls: bullet holes, soot, chipped plaster and cracks first, from about half of its hit points on dark scorch marks above the
// windows, shortly before the fall big charred patches. Everything is ONE instanced mesh of thin quads laid just in front of the walls (one draw call, a fixed upper
// bound), their pictures come from one procedural atlas (8 motifs, drawn here, no file). The state it reads is what the simulation keeps anyway: c.hp, c.mh, c.dead
// of the town (city.js); nothing is written back. Where a mark sits comes from a hash of the house's seed and the number of the mark (no Math.random), so both
// players see the same marks; the marks of a house are a growing list (the n-th mark is always at the same place), so a house gains marks and never moves them.
// A mark is only drawn where a wall is free: not inside a neighbouring house, not across the edge of a wall, not on the grid of windows (except the scorch marks, which
// belong right above one). There is no repair in the game: the highest damage a house has shown stays on it. A fallen house (c.dead) and the market stalls get nothing.
// The geometry of the walls is the one of world-house.js buildHouse (kit units, a kit unit = Q field units): body w x d, storeys of 58, windows on the grid of storeys().
// Smoke: there is no smoke interface yet (smoke.js is empty), so no plume is reported from here.
import { register } from './index.js';
import { MAP } from '../map-theme.js';
import { Q } from '../sim.js';
import { topBox } from '../house-up.js';

let WIN = 1; // how much higher than built the windows of the desert house are drawn (world-house.js)
let FL = 58; // height of a storey as drawn: higher in the green theme (map-theme.js)
const MAXN = 40, CELL = 256, COLS = 4, ROWS = 2, OUT = 0.9; // MAXN: marks of one house at the most (the whole town at 164 houses: 6560, cap 8192); OUT: how far in front of the wall the marks lie (kit units)
const NRM = [[1, 0], [-1, 0], [0, 1], [0, -1]]; // the faces of buildHouse
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/** A number 0..1 from two integers (the same everywhere, no random generator). */
const h2 = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + 0x9e3779b9) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
// motif numbers in the atlas
const HOLE = 0, BURST = 1, SOOT = 2, CHIP = 3, CRACK = 4, FRACT = 5, SCORCH = 6, CHAR = 7;

// ---------------------------------------------------------------------------------------------------------------- the atlas
function drawAtlas(THREE) {
  const cv = document.createElement('canvas'); cv.width = CELL * COLS; cv.height = CELL * ROWS;
  const g = cv.getContext('2d'); let seed = 0x5eed1234;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; // a fixed picture: the same atlas every time
  const soft = (x, y, r, rgb, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.55, `rgba(${rgb},${a * 0.45})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };
  const blob = (x, y, r, n, j) => { g.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, rr = r * (1 - j + rnd() * j * 2); i ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); };
  const cell = (n, fn) => { g.save(); g.translate((n % COLS) * CELL + CELL / 2, Math.floor(n / COLS) * CELL + CELL / 2); fn(); g.restore(); };
  const line = (pts, w0, w1, col) => { g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; for (let i = 1; i < pts.length; i++) { g.lineWidth = w0 + (w1 - w0) * (i / (pts.length - 1)); g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); g.stroke(); } };
  const jag = (x0, y0, x1, y1, n, amp) => { const p = [[x0, y0]]; for (let i = 1; i < n; i++) { const t = i / n; p.push([x0 + (x1 - x0) * t + (rnd() - 0.5) * amp, y0 + (y1 - y0) * t + (rnd() - 0.5) * amp]); } p.push([x1, y1]); return p; };
  const crater = (x, y, r) => { // a hole in the plaster: dark bricks under a ragged rim, black core, a lit lower lip
    blob(x, y, r * 1.5, 11, 0.28); g.fillStyle = 'rgba(232,214,176,0.8)'; g.fill(); // loosened plaster round it
    blob(x, y, r * 1.1, 10, 0.25); const gr = g.createRadialGradient(x - r * 0.2, y - r * 0.25, 0, x, y, r * 1.1); gr.addColorStop(0, '#1c120b'); gr.addColorStop(1, '#5e4630'); g.fillStyle = gr; g.fill();
    g.fillStyle = 'rgba(8,5,3,0.96)'; g.beginPath(); g.ellipse(x, y, r * 0.5, r * 0.46, rnd() * 3, 0, 6.2832); g.fill();
    g.strokeStyle = 'rgba(255,238,205,0.55)'; g.lineWidth = r * 0.12; g.beginPath(); g.arc(x, y, r * 1.05, 0.2, 1.7); g.stroke(); // the lit edge below
    for (let i = 0; i < 6; i++) { const a = rnd() * 6.2832, l = r * (1.6 + rnd() * 2.4); line(jag(x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a) * l, y + Math.sin(a) * l, 4, r * 0.5), 2.6, 0.8, 'rgba(34,22,14,0.75)'); }
    for (let i = 0; i < 12; i++) { const a = rnd() * 6.2832, l = r * (1.6 + rnd() * 1.4); g.fillStyle = 'rgba(60,44,30,0.55)'; g.beginPath(); g.arc(x + Math.cos(a) * l, y + Math.sin(a) * l, 1.2 + rnd() * 2.2, 0, 6.2832); g.fill(); }
  };
  cell(HOLE, () => { soft(0, -6, 108, '30,20,13', 0.7); soft(0, -2, 62, '18,12,8', 0.7); crater(0, 4, 28); });
  cell(BURST, () => { soft(0, 0, 112, '30,20,13', 0.7); crater(-34, -18, 15); crater(30, -26, 12); crater(6, 34, 17); crater(-18, 44, 8); crater(48, 18, 8); });
  cell(SOOT, () => { // a smear rising: soft dark lobes, stretched upwards, faint streaks
    for (let i = 0; i < 14; i++) { const t = i / 13, y = 92 - t * 200, w = 52 * (0.7 + 0.5 * Math.sin(t * 3.0)) * (1 - t * 0.35); soft((rnd() - 0.5) * 34 * t, y, w, '14,9,6', 0.8 * (1 - t * 0.55)); }
    for (let i = 0; i < 9; i++) { const x = (rnd() - 0.5) * 80, y0 = 80 - rnd() * 30, y1 = y0 - 60 - rnd() * 80; const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(16,11,8,0.36)'); gr.addColorStop(1, 'rgba(16,11,8,0)'); g.strokeStyle = gr; g.lineWidth = 2 + rnd() * 4; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (rnd() - 0.5) * 12, y1); g.stroke(); }
    soft(0, 74, 60, '10,6,4', 0.75);
  });
  cell(CHIP, () => { // a patch where the plaster has come off and the dried mud brick shows
    blob(0, 0, 78, 12, 0.3); g.fillStyle = 'rgba(224,208,174,0.42)'; g.fill(); // the cracked plaster round it, lighter than the wall
    blob(0, 4, 62, 13, 0.3); const gr = g.createLinearGradient(0, -60, 0, 60); gr.addColorStop(0, '#2e1f14'); gr.addColorStop(1, '#6a4a30'); g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(14,8,4,0.85)'; g.lineWidth = 7; g.stroke();
    g.save(); blob(0, 4, 62, 13, 0.3); g.clip(); g.fillStyle = 'rgba(30,18,10,0.5)'; g.fillRect(-90, -90, 180, 38); // the thick edge of the plaster throws a shadow on the bricks
    for (let r = 0; r < 5; r++) for (let c = -2; c <= 2; c++) { const x = c * 30 + (r % 2) * 14 + (rnd() - 0.5) * 4, y = -40 + r * 22; g.strokeStyle = 'rgba(40,26,16,0.45)'; g.lineWidth = 1.6; g.strokeRect(x - 13, y - 8, 26, 16); }
    g.restore(); g.strokeStyle = 'rgba(255,240,208,0.5)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 4, 63, 0.3, 1.9); g.stroke();
    for (let i = 0; i < 9; i++) { const a = 0.4 + rnd() * 2.4, l = 70 + rnd() * 26; g.fillStyle = 'rgba(224,206,170,0.9)'; g.beginPath(); g.arc(Math.cos(a) * l, Math.sin(a) * l * 0.9 + 6, 1.8 + rnd() * 3, 0, 6.2832); g.fill(); } // crumbs on the ground below
  });
  cell(CRACK, () => { // a crack running down with two side branches
    const p = jag(-6, -112, 8, 108, 12, 26); line(p, 7, 2, 'rgba(18,11,7,0.95)'); line(p.map(([x, y]) => [x + 2.2, y + 1.4]), 1.6, 0.6, 'rgba(255,238,205,0.35)');
    for (const [k, dir] of [[3, -1], [6, 1], [8, -1]]) { const [x, y] = p[k]; line(jag(x, y, x + dir * (30 + rnd() * 36), y + 30 + rnd() * 34, 5, 16), 4.2, 1.2, 'rgba(18,11,7,0.9)'); }
    soft(p[5][0], p[5][1], 30, '30,20,14', 0.18);
  });
  cell(FRACT, () => { // a web of cracks round a heavy hit
    soft(0, 0, 100, '30,20,14', 0.22);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.2832 + rnd() * 0.5, l = 70 + rnd() * 42; line(jag(Math.cos(a) * 14, Math.sin(a) * 14, Math.cos(a) * l, Math.sin(a) * l, 6, 22), 6, 1.4, 'rgba(18,11,7,0.92)'); }
    for (const R of [38, 66]) for (let i = 0; i < 4; i++) { const a0 = rnd() * 6.2832, a1 = a0 + 0.5 + rnd() * 0.7; g.strokeStyle = 'rgba(28,18,12,0.6)'; g.lineWidth = 1.7; g.beginPath(); g.arc(0, 0, R + rnd() * 6, a0, a1); g.stroke(); }
    crater(0, 0, 14);
  });
  cell(SCORCH, () => { // soot above a window: dense at the lintel, licking upwards in soft tongues, fading out (blurred where the browser can: a hard edge reads as an awning)
    if ('filter' in g) g.filter = 'blur(6px)';
    for (let k = 0; k < 6; k++) { const x = (k - 2.5) * 20 + (rnd() - 0.5) * 8, hgt = 110 + rnd() * 110 - Math.abs(k - 2.5) * 20, top = 118 - hgt; const gr = g.createLinearGradient(0, 118, 0, top); gr.addColorStop(0, 'rgba(10,7,5,0.82)'); gr.addColorStop(0.5, 'rgba(14,10,7,0.45)'); gr.addColorStop(1, 'rgba(14,10,7,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 24, 118); g.quadraticCurveTo(x - 22, top + hgt * 0.45, x + (rnd() - 0.5) * 10, top); g.quadraticCurveTo(x + 22, top + hgt * 0.45, x + 24, 118); g.closePath(); g.fill(); }
    soft(0, 108, 80, '8,5,4', 0.55); soft(0, 60, 66, '16,11,8', 0.3);
    if ('filter' in g) g.filter = 'none';
    for (let i = 0; i < 9; i++) { const x = (rnd() - 0.5) * 100, y1 = 30 - rnd() * 70; const gr = g.createLinearGradient(0, 118, 0, y1); gr.addColorStop(0, 'rgba(4,3,2,0.42)'); gr.addColorStop(1, 'rgba(4,3,2,0)'); g.strokeStyle = gr; g.lineWidth = 1.5 + rnd() * 3; g.beginPath(); g.moveTo(x, 118); g.lineTo(x + (rnd() - 0.5) * 14, y1); g.stroke(); }
  });
  cell(CHAR, () => { // a big charred patch with the plaster burnt off in places
    blob(0, 0, 100, 16, 0.2); const gr = g.createRadialGradient(0, 10, 10, 0, 0, 106); gr.addColorStop(0, 'rgba(10,7,5,0.94)'); gr.addColorStop(0.65, 'rgba(18,12,8,0.82)'); gr.addColorStop(1, 'rgba(18,12,8,0)'); g.fillStyle = gr; g.fill();
    for (let i = 0; i < 7; i++) { const a = rnd() * 6.2832, l = 14 + rnd() * 52; blob(Math.cos(a) * l, Math.sin(a) * l, 11 + rnd() * 14, 9, 0.3); g.fillStyle = 'rgba(92,66,44,0.72)'; g.fill(); g.strokeStyle = 'rgba(20,12,8,0.8)'; g.lineWidth = 2; g.stroke(); }
    for (let i = 0; i < 5; i++) { const a = rnd() * 6.2832; line(jag(Math.cos(a) * 20, Math.sin(a) * 20, Math.cos(a) * 92, Math.sin(a) * 92, 5, 18), 3, 0.8, 'rgba(8,5,3,0.8)'); }
    soft(0, -50, 80, '10,7,5', 0.3);
  });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------------------------------------------- where the marks sit
/** The walls of a house in kit units: the lower body and, from two storeys, the smaller top storey (the same numbers as buildHouse and topBox). */
function wallsOf(c) {
  const w = (2 * c.hw) / Q - 2, d = (2 * c.hh) / Q - 2, fl = Math.max(1, c.fl || 1), nl = fl >= 2 ? fl - 1 : fl, hL = 2 + nl * FL, top = 2 + fl * FL, out = [];
  const add = (cx, cy, bw, bd, z0, z1, s0, s1) => NRM.forEach(([nx, ny]) => out.push({ nx, ny, tx: -ny, ty: nx, cx, cy, half: nx ? bw / 2 : bd / 2, len: nx ? bd : bw, z0, z1, s0, s1 }));
  add(0, 0, w, d, 10, hL - 2, 0, nl);
  if (fl >= 2) { const t = topBox(c), tw = (2 * t.hw) / Q, td = (2 * t.hh) / Q; add((t.x - c.x) / Q, (t.y - c.y) / Q, tw, td, hL + 1, top - 3, nl, fl); }
  return out;
}
const windowU = (f) => { const nn = Math.max(1, Math.floor(f.len / 34)); return Array.from({ length: nn }, (_, i) => ((i + 0.5) / nn - 0.5) * (f.len - 18)); }; // the grid of windows of storeys()
const TYPE_W = [ // by how far the house is gone: weights of [HOLE, BURST, SOOT, CHIP, CRACK, FRACT, SCORCH, CHAR]
  [0.0, [0.40, 0.00, 0.20, 0.25, 0.15, 0.00, 0.00, 0.00]],
  [0.30, [0.20, 0.08, 0.14, 0.22, 0.24, 0.06, 0.06, 0.00]],
  [0.50, [0.14, 0.06, 0.10, 0.14, 0.14, 0.06, 0.36, 0.00]],
  [0.76, [0.10, 0.06, 0.04, 0.12, 0.14, 0.10, 0.26, 0.18]],
];
const typeAt = (t0, r) => { let row = TYPE_W[0][1]; for (const [from, w] of TYPE_W) if (t0 >= from) row = w; let a = 0; for (let i = 0; i < 8; i++) { a += row[i]; if (r < a) return i; } return 0; };
const EFFW = [0.2, 0.34, 0.2, 0.3, 0.16, 0.4, 0.3, 0.42], EFFH = [0.2, 0.34, 0.4, 0.3, 0.45, 0.4, 0.45, 0.45]; // how much of the quad the motif really covers (the rest is soft halo): the part that must stay clear of a window
const SIZE = [[28, 28], [44, 44], [36, 46], [32, 32], [32, 44], [44, 44], [32, 50], [60, 60]]; // width, height of a mark in kit units, by motif

/** The marks of one house: a list that only grows with the damage (t0 = the damage from which a mark shows). Matrices in scene units, relative to the parent of the town. */
function layout(c, i, city, f2w) {
  const F = wallsOf(c), wts = F.map((f) => f.len * (f.z1 - f.z0)), tot = wts.reduce((a, b) => a + b, 0), base = f2w(c.x, c.y), S = Q * 0.01, marks = [];
  const near = []; city.forEach((o, j) => { if (j !== i && Math.abs(o.x - c.x) < c.hw + o.hw + 90 && Math.abs(o.y - c.y) < c.hh + o.hh + 90) near.push(j); });
  const wins = F.map((f) => windowU(f));
  for (let k = 0; k < MAXN; k++) {
    const t0 = 0.04 + (k / MAXN) * 0.93, type = typeAt(t0, h2(c.seed, k * 11 + 2)), big = 0.85 + 0.4 * t0;
    const sz = SIZE[type], jw = 0.85 + 0.3 * h2(c.seed, k * 11 + 3), jh = 0.85 + 0.3 * h2(c.seed, k * 11 + 4);
    let ok = false, fi = 0, u = 0, z = 0, sw = 0, sh = 0;
    for (let shrink = 0; shrink < 3 && !ok; shrink++) { // no free place for the mark: try again a smaller one
      sw = sz[0] * big * jw * (1 - shrink * 0.22); sh = sz[1] * big * jh * (1 - shrink * 0.22);
      for (let a = 0; a < 8 && !ok; a++) {
        const at = shrink * 8 + a; let r = h2(c.seed, k * 131 + at * 17 + 5) * tot; fi = 0; while (fi < F.length - 1 && r > wts[fi]) r -= wts[fi++];
        const f = F[fi], span = f.len - 2 - sw; if (span <= 0) continue;
        const nS = f.s1 - f.s0, wU = wins[fi];
        if (type === SCORCH) { // right above a window of the grid, on any storey of this face
          const s = f.s0 + Math.floor(h2(c.seed, k * 131 + at * 17 + 6) * nS), wi = Math.floor(h2(c.seed, k * 131 + at * 17 + 7) * wU.length); u = wU[wi];
          const zTop = 2 + s * FL + 44 * WIN, room = f.z1 - 1 - (zTop - 4); sh = Math.max(20, Math.min(sh, room + 6, 42)); z = Math.min(zTop + sh / 2 - 4, f.z1 - 1 - sh / 2); // the tongue starts at the lintel and ends under the roof edge, however little room there is
          if (z - sh / 2 < f.z0) z = (f.z0 + f.z1) / 2;
          if (Math.abs(u) + sw / 2 > f.len / 2 - 1) continue; ok = true; continue;
        }
        u = (h2(c.seed, k * 131 + at * 17 + 8) - 0.5) * span;
        const zr = f.z1 - f.z0 - sh; z = zr > 0 ? f.z0 + sh / 2 + h2(c.seed, k * 131 + at * 17 + 9) * zr : (f.z0 + f.z1) / 2;
        let hit = false; // not over a window of the grid (a window spans u +-7, from the sill 2+s*58+22 up 22)
        const ew = sw * EFFW[type], eh = sh * EFFH[type];
        for (let s = f.s0; s < f.s1 && !hit; s++) { const zw = 2 + s * FL + 22 * WIN; if (z + eh > zw - 3 && z - eh < zw + 25 * WIN) for (const uw of wU) if (Math.abs(u - uw) < ew + 7.5) { hit = true; break; } }
        if (!hit) ok = true;
      }
    }
    if (!ok) continue;
    const f = F[fi], px = f.cx + f.nx * (f.half + OUT) + f.tx * u, py = f.cy + f.ny * (f.half + OUT) + f.ty * u;
    const blk = []; // houses whose walls cover this place (while they stand): three points along the mark, six kit units in front of the wall
    for (const du of [-sw / 2, 0, sw / 2]) {
      const qx = c.x + (f.cx + f.nx * (f.half + 6) + f.tx * (u + du)) * Q, qy = c.y + (f.cy + f.ny * (f.half + 6) + f.ty * (u + du)) * Q;
      for (const j of near) { const o = city[j]; if (Math.abs(qx - o.x) < o.hw && Math.abs(qy - o.y) < o.hh && z < (o.stall ? 28 : 2 + Math.max(1, o.fl) * FL) + 2 && !blk.includes(j)) blk.push(j); }
    }
    const rot = type === SOOT || type === CRACK || type === SCORCH ? (h2(c.seed, k * 11 + 6) - 0.5) * 0.22 : h2(c.seed, k * 11 + 6) * 6.283, co = Math.cos(rot), si = Math.sin(rot);
    const rx = f.ny, rz = -f.nx; // across the wall (to the right when looking at it); up is +y; out of the wall is (nx, 0, ny)
    const m = new Float32Array(16); // columns: right * sw, up * sh, normal, position; rotated within the plane
    const W = sw * S, Hh = sh * S;
    m[0] = rx * co * W; m[1] = si * W; m[2] = rz * co * W; m[4] = -rx * si * Hh; m[5] = co * Hh; m[6] = -rz * si * Hh; m[8] = f.nx; m[9] = 0; m[10] = f.ny; m[15] = 1;
    m[12] = base.x + px * S; m[13] = base.y + z * S; m[14] = base.z + py * S;
    const tint = 0.88 + 0.12 * h2(c.seed, k * 11 + 10);
    marks.push({ t0, m, cell: (type % COLS) + COLS * (ROWS - 1 - Math.floor(type / COLS)), tint, blk });
  }
  return marks;
}

register('house-damage', {
  skins: ['desert'],
  cost: 0.7, // ms per frame, node test/hq-damage.mjs cost (every house at 40 %, about 2900 marks, 1600x900, 18.12.2026, under load of 6 parallel agents: three runs 2.05, 0.65, -1.15 = noise; one draw call; the main session re-measures)
  init(ctx) {
    const T = ctx.THREE, geo = new T.PlaneGeometry(1, 1), tex = drawAtlas(T);
    const mat = new T.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCell;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = vMapUv * vec2(0.25, 0.5) + vec2(mod(aCell, 4.0) * 0.25, floor(aCell / 4.0) * 0.5);\n#endif');
    };
    mat.customProgramCacheKey = () => 'hq-house-damage';
    const cap = 8192, mesh = new T.InstancedMesh(geo, mat, cap), cell = new Float32Array(cap), own = new Uint16Array(cap); // own: the house of each mark (for the tests)
    geo.setAttribute('aCell', new T.InstancedBufferAttribute(cell, 1));
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3); mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.receiveShadow = true; mesh.castShadow = false; mesh.name = 'hq-house-damage';
    ctx.lightParent.add(mesh);
    const s = { ctx, mesh, geo, mat, tex, cell, cap, key: '', own, layouts: new Map(), dmax: [], cnt: [], dead: [], frame: 0, instances: 0, houses: 0, dirty: true };
    window.__hqfx.damageStats = (owners) => ({ instances: s.instances, houses: s.houses, cap, layouts: [...s.layouts].map(([i, L]) => [i, L.length, L.filter((m) => m.blk.length).length]), ...(owners ? { owners: Array.from(s.own.subarray(0, s.instances)) } : {}) });
    return s;
  },
  update(s, frame) {
    const city = frame.st && frame.st.city; if (!city || !city.length) return;
    const last = city[city.length - 1], key = city.length + ':' + city[0].seed + ':' + last.seed + ':' + MAP.id;
    FL = 58 * MAP.lift; WIN = MAP.id === 'desert' ? MAP.lift : 1;
    if (key !== s.key) { s.key = key; s.layouts.clear(); s.dmax = city.map(() => 0); s.cnt = city.map(() => 0); s.dead = city.map(() => false); s.dirty = true; } // another town (a new match): start again
    if ((s.frame++ % 3) && !s.dirty) return;
    let changed = s.dirty;
    for (let i = 0; i < city.length; i++) {
      const c = city[i]; if (c.stall) continue;
      const dead = !!c.dead; if (dead !== s.dead[i]) { s.dead[i] = dead; changed = true; }
      if (!dead) s.dmax[i] = Math.max(s.dmax[i], clamp(1 - c.hp / Math.max(1, c.mh), 0, 1)); // the highest damage this house has shown stays
      let n = 0; if (!dead && s.dmax[i] >= 0.04) n = Math.min(MAXN, Math.floor((s.dmax[i] - 0.04) / 0.93 * MAXN) + 1);
      if (n !== s.cnt[i]) { s.cnt[i] = n; changed = true; }
    }
    s.dirty = false; if (!changed) return;
    const { mesh, ctx } = s, ia = mesh.instanceMatrix.array, ic = mesh.instanceColor.array; let n = 0, hs = 0;
    for (let i = 0; i < city.length && n < s.cap; i++) {
      const c = city[i]; if (c.stall || c.dead || !s.cnt[i]) continue;
      let L = s.layouts.get(i); if (!L) { L = layout(c, i, city, ctx.f2w); s.layouts.set(i, L); }
      let any = false;
      for (const mk of L) {
        if (mk.t0 > s.dmax[i] || n >= s.cap) continue;
        if (mk.blk.some((j) => !city[j].dead)) continue; // a neighbour's wall covers this place
        ia.set(mk.m, n * 16); s.cell[n] = mk.cell; s.own[n] = i; ic[n * 3] = ic[n * 3 + 1] = ic[n * 3 + 2] = mk.tint; n++; any = true;
      }
      if (any) hs++;
    }
    mesh.count = n; s.instances = n; s.houses = hs;
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; mesh.geometry.attributes.aCell.needsUpdate = true;
  },
  dispose(s, ctx) {
    if (s.mesh.parent) s.mesh.parent.remove(s.mesh);
    s.mesh.dispose(); s.geo.dispose(); s.mat.dispose(); s.tex.dispose(); s.layouts.clear();
    if (window.__hqfx) delete window.__hqfx.damageStats;
  },
});
