// base-roads.js - the roads and paths of a base, each faction in its own paving. Looks only: no obstacle, no rule reads them.
//   aegis (and games without a faction)  asphalt with curbs, dashed middle line, street lamps
//   krasny   concrete slabs with seams, red and white kerb stones, concrete lamp posts
//   cartel   terracotta paving with cream borders, black lanterns and palms; the boss's country road is paved the same way
//   freedom  packed earth tracks with wheel ruts, plank patches and stones, lanterns on wooden posts
// Coordinates here are those of a team: depth = field units behind the own end line, v = across. In the kit frame of models3d.js
// x = -depth / Q and y = lane(v) / Q (lane moves a partner of two against two into his half).
import * as THREE from 'three';
import { Q } from './sim.js';
import { YARD } from './rt.js';
import { AIRFIELD } from './sim.js';
import { ESTATE_ROAD, ESTATE_WIDTH, roadOf } from './estate.js';

const hsh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- one straight stretch in each paving: along x of the rotated frame, L long and W wide (kit units), z = its height class ----------
export const PAVE = { // n: how many lanes (cells of the map editor) lie side by side; 1 everywhere else
  aegis(k, L, W, z, n = 1) {
    k.box(0, 0, L, W + 5, z, 0.5, '#b7b1a1'); // shoulder
    k.box(0, 0, L, W, z + 0.5, 0.45, '#4c4b47');
    for (const s of [-1, 1]) k.box(0, s * (W / 2 - 1), L, 1.4, z + 0.95, 0.12, '#d8d2bd'); // edge lines
    for (let j = 1, lanes = n + 1; j < lanes; j++) { const y = -W / 2 + (W * j) / lanes; if (lanes >= 4 && j === lanes >> 1) { for (const s of [-1, 1]) k.box(0, y + s * 1.8, L, 1.5, z + 0.95, 0.12, '#e8d27a'); continue; } for (let x = -L / 2 + 16; x < L / 2 - 10; x += 46) k.box(x, y, 20, 1.6, z + 0.95, 0.12, lanes >= 4 ? '#d8d2bd' : '#e8d27a'); } // one cell is two lanes, every further cell one more; from four lanes on a double line divides the two ways
    for (let x = -L / 2 + 40, i = 0; x < L / 2 - 20; x += 150, i++) k.box(x, (hsh(i, L) - 0.5) * W * 0.5, 22, 9, z + 0.96, 0.1, '#45443f'); // patched tar
  },
  krasny(k, L, W, z, n = 1, kerb = true) { // kerb: false in the map editor, which sets the stones itself and leaves junctions open
    k.box(0, 0, L, W + 4, z, 0.5, '#76736a');
    k.box(0, 0, L, W, z + 0.5, 0.45, '#969287');
    for (let x = -L / 2 + 34, i = 0; x < L / 2; x += 62, i++) { k.box(x, 0, 1.4, W, z + 0.95, 0.12, '#5e5b52'); if (i % 3 === 1) k.box(x - 24, (hsh(i, W) - 0.5) * W * 0.5, 16, 1, z + 0.96, 0.1, '#5e5b52'); } // slab joints and cracks
    for (let j = 1; j < 2 * n; j++) k.box(0, -W / 2 + (W * j) / (2 * n), L, j % 2 ? 0.9 : 1.6, z + 0.96, 0.1, '#6c695f');
    if (kerb) for (let x = -L / 2 + 20, i = 0; x < L / 2 - 8; x += 40, i++) for (const s of [-1, 1]) k.box(x, s * (W / 2 + 3), 12, 3.4, z, 3.2, i % 2 ? '#a8352b' : '#d8d4c8'); // kerb stones
  },
  cartel(k, L, W, z, n = 1) {
    k.box(0, 0, L, W + 7, z, 0.5, '#e0cfae'); // cream border
    k.box(0, 0, L, W, z + 0.5, 0.45, '#b4684a');
    for (const s of [-1, 1]) k.box(0, s * (W / 2 - 3), L, 1.6, z + 0.95, 0.12, '#e0cfae');
    for (let x = -L / 2 + 8, i = 0; x < L / 2 - 4; x += 15, i++) for (let l = 0, w = W / n; l < n; l++) for (let j = -1; j <= 1; j++) if ((i + j + l + 2) % 2) k.box(x, -W / 2 + w * (l + 0.5) + j * w * 0.25, 13, w * 0.2, z + 0.95, 0.1, i % 7 === 3 ? '#c27a55' : '#9c563c'); // pavers
    if (n > 1) for (let j = 1; j < n; j++) k.box(0, -W / 2 + (W * j) / n, L, 2.2, z + 0.96, 0.12, '#e0cfae');
    for (let x = -L / 2 + 50; x < L / 2 - 30; x += 160) { k.box(x, 0, 14, 14, z + 1.05, 0.12, '#e0cfae', Math.PI / 4); k.box(x, 0, 7, 7, z + 1.17, 0.12, '#2e8a9a', Math.PI / 4); } // tiled stars
  },
  freedom(k, L, W, z, lanes = 1) {
    const n = Math.max(1, Math.round(L / 46)), l = L / n, W1 = W / lanes;
    for (let i = 0; i < n; i++) { const w = W - W1 + W1 * (0.82 + 0.34 * hsh(i, L)); k.box(-L / 2 + l * (i + 0.5), (hsh(i, 3) - 0.5) * 7, l + 5, w, z + (i % 2) * 0.06, 0.55, i % 3 ? '#8e6f49' : '#86683f'); } // uneven earth
    for (let q = 0; q < lanes; q++) for (const s of [-1, 1]) for (let i = 0; i < n; i++) k.box(-L / 2 + l * (i + 0.5), -W / 2 + W1 * (q + 0.5) + s * W1 * 0.22 + (hsh(i, s + 5 + q * 7) - 0.5) * 4, l + 2, 4.6, z + 0.62, 0.12, '#6a5034'); // two ruts
    for (let x = -L / 2 + 70, i = 0; x < L / 2 - 30; x += 190, i++) for (let j = 0; j < 6; j++) k.box(x + j * 6.4, (hsh(i, j) - 0.5) * 3, 5, W * (0.9 + 0.2 * hsh(j, i)), z + 0.75, 0.9, j % 2 ? '#7d5d38' : '#6d5030'); // planks over the mud
    for (let i = 0; i < L / 34; i++) k.box((hsh(i, 11) - 0.5) * L, (i % 2 ? 1 : -1) * (W / 2 + 2 + 3 * hsh(i, 12)), 3 + 4 * hsh(i, 13), 3 + 3 * hsh(i, 14), z, 2 + 2 * hsh(i, 15), '#9a8f7c', hsh(i, 16) * 3); // stones at the edge
  },
};

// ---------- lights along the roads (kit units; a soldier is 35 tall) ----------
export const LAMP = {
  aegis(k) { k.cyl(0, 0, 2.6, 0, 3, '#8b8f8c'); k.cyl(0, 0, 1.1, 3, 66, '#5b605c'); k.box(5, 0, 11, 2, 67, 1.6, '#5b605c'); k.box(9, 0, 8, 4.6, 65.4, 2.6, '#3b3f3c'); k.box(9, 0, 6, 3.4, 64.6, 0.9, '#ffe7a8'); },
  krasny(k) { k.box(0, 0, 6, 6, 0, 8, '#7d7a70'); k.box(0, 0, 3.4, 3.4, 8, 52, '#a39f93'); k.box(0, 0, 3, 14, 60, 2, '#6c695f'); for (const s of [-1, 1]) { k.box(0, s * 7, 5, 5, 56, 4, '#4a4a44'); k.box(0, s * 7, 3.6, 3.6, 55.2, 0.9, '#fff0c0'); } },
  cartel(k) { k.cyl(0, 0, 3, 0, 4, '#d9ccb0'); k.cyl(0, 0, 1.2, 4, 40, '#22221f'); k.box(0, 0, 8, 8, 44, 1.2, '#22221f'); k.box(0, 0, 6, 6, 45, 8, '#ffd890'); for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(s * 3.2, t * 3.2, 0.9, 0.9, 45, 8, '#22221f'); k.pyr(0, 0, 10, 10, 53, 5, '#22221f'); k.cyl(0, 0, 0.9, 58, 3, '#d3a93e'); },
  freedom(k) { k.cyl(0, 0, 1.8, 0, 42, '#5a4128'); k.box(4, 0, 10, 1.6, 40, 1.6, '#5a4128'); k.box(8, 0, 0.5, 0.5, 34, 6, '#2a2620'); k.box(8, 0, 5, 5, 28, 6, '#e8a84a'); k.box(8, 0, 6, 6, 34, 1, '#2a2620'); k.box(8, 0, 6, 6, 27, 1, '#2a2620'); },
};
const palmAt = (k, h, lean) => { // a road palm
  for (let i = 0; i < 5; i++) k.cyl(i * lean, 0, 3.4 - i * 0.35, (h / 5) * i, h / 5 + 0.5, i % 2 ? '#7a6044' : '#86694a');
  const tx = 5 * lean;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, dx = Math.cos(a), dy = Math.sin(a); k.box(tx + dx * 11, dy * 11, 23, 4.2, h - 1, 1.4, i % 2 ? '#4f7f3a' : '#5b8f42', a); k.box(tx + dx * 26, dy * 26, 17, 3.4, h - 8, 1.1, '#46722f', a); }
  k.cyl(tx, 0, 3, h - 5, 5, '#6b512c');
};

/** ctx: { add, kit, lane, duo, built: { oil, chip, lab, sat, meth }, air } - see buildBasesInner in models3d.js. */
export function drawRoads(fac, { add, kit, lane, duo, air = 0 }) {
  const style = PAVE[fac] ? fac : 'aegis', pave = PAVE[style], limit = duo ? 1690 : 2440, clip = (v) => Math.max(-limit, Math.min(limit, v));
  const inside = (v) => Math.abs(v) <= limit;
  /** A stretch from (d0, v0) to (d1, v1) in team coordinates, W field units wide. */
  const seg = (d0, v0, d1, v1, W, z) => {
    const x0 = -d0 / Q, y0 = lane(v0) / Q, x1 = -d1 / Q, y1 = lane(v1) / Q, L = Math.hypot(x1 - x0, y1 - y0), phi = Math.atan2(y1 - y0, x1 - x0);
    if (L < 4) return;
    add((x0 + x1) / 2, (y0 + y1) / 2, (k, g) => { const r = new THREE.Group(); r.rotation.y = -phi; g.add(r); pave(kit(r, false), L, W / Q, z); });
  };
  const across = (d, v0, v1, W, z) => seg(d, clip(v0), d, clip(v1), W, z), along = (v, d0, d1, W, z) => { if (inside(v)) seg(d0, v, d1, v, W, z); };

  across(326, -2440, 2440, 58, 0.3); // the front street behind the barracks
  across(858, -1420, 1850, 46, 0.32); // between the yard and the head quarters
  across(1505, -1420, 1850, 58, 0.34); // the back street in front of the works
  along(-1240, 326, 1505, 42, 0.4); // between the oil field and the depot
  along(1850, 326, 1505, 42, 0.42);
  along(-35, 326, 858, 36, 0.44);
  if (fac !== 'cartel') along(-800, 326, 900, 76, 0.5); // the avenue to the head quarters (the Cartel has its country road there)
  for (const key of ['oil', 'chip', 'lab', 'sat', 'meth']) if (key !== 'meth' || fac === 'cartel') along(YARD[key].side, 340, 400, 40, 0.48);
  const works = duo ? [-900, 760] : [-1500, -900, 250, 1150];
  for (const v of works) along(v, 1505, 1580, 56, 0.48);
  if (fac !== 'cartel' && fac !== 'freedom') for (let i = 0; i <= air && i < AIRFIELD.pads.length; i++) along(AIRFIELD.pads[i].side, 1340, 1505, 44, 0.46); // taxi ways to the landing places

  // the country road of the Cartel boss: from the gate of the hacienda through the estate gate in the front row to the field (estate.js)
  // the VIPs of the others leave the avenue and take the same way (vip.js); AURORA has none
  const way = fac === 'cartel' ? ESTATE_ROAD : ['aegis', 'krasny', 'freedom'].includes(fac) ? roadOf(fac).slice(2) : [];
  for (let i = 0; i + 1 < way.length; i++) {
    const [u0, v0] = way[i], [u1, v1] = way[i + 1], over = u1 > -300 && u0 < -40;
    seg(-u0, v0, -u1, v1, ESTATE_WIDTH + 8, over ? 3.1 : 0.55);
  }

  // lights: along the front street and the back street, palms along the hacienda's avenue
  const lamp = LAMP[style];
  const at = (d, v, fn, turn = 0) => { if (inside(v)) add(-d / Q, lane(v) / Q, (k, g) => { const r = new THREE.Group(); r.rotation.y = -turn; g.add(r); fn(kit(r, false)); }); };
  for (let v = -2250, i = 0; v <= 2250; v += 500, i++) at(362, v, lamp, Math.PI);
  for (let v = -1150, i = 0; v <= 1650; v += 560, i++) at(1541, v, lamp, Math.PI);
  for (const d of [500, 700]) { at(d, -857, lamp, -Math.PI / 2); if (!way.length || (d === 700 && fac !== 'cartel')) at(d + 90, -743, lamp, Math.PI / 2); } // (the other one would stand in the way of the VIP)
  if (fac === 'cartel') for (const [d, v, h] of [[420, -790, 92], [560, -852, 104], [690, -862, 88], [420, -560, 96], [560, -610, 84], [760, -700, 100]]) at(d, v, (k) => palmAt(k, h, 1.6 * (hsh(d, v) - 0.5)));
}
