// map-citadel.mjs - builds "Citadel", the prototype of the final Classic map (Bene 31.12.2026): a map of the Classic and a template of the map editor (public/maps/citadel.json). Tool only, no part of the game.
//   node tools/map-citadel.mjs [out.json] [seed]
// "The valley under the citadel": a rock massif in the north carries the great citadel; at its foot a spring lake, from there the river winds through a green belt of fields and palm groves to the
// harbour in the south. Not mirrored: walled old town (north west), new town (south east), garden estate (south west), farm village (north east); hospital, radio tower and business park in the middle.
// What each side reaches is balanced by value and distance (the ground is computed from water, slope, houses and roads, not painted by hand).
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { ASSETS } from '../public/map-assets.js';
import { cleanMap, newMap, roadWidth, keyOf } from '../public/map-data.js';
import { setHeights, levelUnder, heightField, heightAt, slopeAt, HP } from '../public/map-height.js';
import { GROUNDS, GP, BLOCK, pack } from '../public/map-ground.js';
import { roadPath } from '../public/road-line.js';

const W = 20000, H = 10000, map = newMap(W, H); map.name = 'Citadel';
let seed = +(process.argv[3] ?? 40); const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (l) => l[Math.floor(rnd() * l.length)], clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const lineGap = (l, x, y) => { let best = Infinity; for (let i = 0; i + 1 < l.length; i++) { const [ax, ay] = l[i], dx = l[i + 1][0] - ax, dy = l[i + 1][1] - ay, q = dx * dx + dy * dy, t = q ? clamp(((x - ax) * dx + (y - ay) * dy) / q) : 0; best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t)); } return best; };
const hash = (i, j, k = 0) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k + 7, 1597334677); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Smooth noise -0.5 .. 0.5, s: size of its bumps, k: another pattern. Does not depend on the seed: the landscape stays while the houses are drawn anew. */
const noise = (x, y, s, k = 0) => { const u = x / s, v = y / s, i = Math.floor(u), j = Math.floor(v), a = ease(u - i), b = ease(v - j); return (hash(i, j, k) * (1 - a) + hash(i + 1, j, k) * a) * (1 - b) + (hash(i, j + 1, k) * (1 - a) + hash(i + 1, j + 1, k) * a) * b - 0.5; };
const fbm = (x, y, s, k = 0) => noise(x, y, s, k) * 0.6 + noise(x, y, s / 2.1, k + 1) * 0.28 + noise(x, y, s / 4.3, k + 2) * 0.16;

// ---- water: spring lake, river, harbour ----
const RIVER = roadPath([[12600, 900], [12600, 1500], [12600, 2000], [12600, 2300], [12600, 2600], [12490, 3100], [12480, 3500], [12480, 3850], [12100, 4400], [11200, 4720], [10500, 4750], [9900, 4750], [9300, 4750], [8600, 4920], [8160, 5320], [8050, 5650], [8050, 5900], [8050, 6150], [8080, 6750], [8000, 7400], [8000, 7700], [8000, 7980], [7850, 8650], [8150, 9250], [8500, 9750]], 50);
const RIVER_HALF = 190, ISLAND = [8110, 6850, 95];
const riverHalf = (x, y) => 180 + 150 * ease(1 - Math.hypot(x - ISLAND[0], y - ISLAND[1]) / 520) + 40 * ease((y - 8300) / 700);
const POOLS = [[2750, 7950, 330, 210], [17150, 2150, 330, 210]], QUAY = 9400; // an oasis before each base; the quay is straight
const pool = (x, y) => POOLS.some(([a, b, rx, ry]) => Math.hypot((x - a) / (rx + 120 * noise(x, y, 260, 5)), (y - b) / (ry + 90 * noise(x, y, 240, 6))) < 1);
const lake = (x, y) => pool(x, y) || (x >= 8450 && x <= 11950 && y > QUAY) || Math.hypot((x - 12720) / (500 + 160 * noise(x, y, 400, 5)), (y - 880) / (400 + 140 * noise(x, y, 380, 6))) < 1 || (x > 7700 && x < 12900 && (x < 8450 || x > 11950) && y > 9440 + 260 * noise(x, 0, 900, 8) + 380 * ease((x - 12000) / 900) + 380 * ease((8300 - x) / 700) - 230 * ease(1 - Math.abs(x - 8450) / 500));
const BRIDGES = [ // the straight stretch of a road over the water: x0, y0, x1, y1 in cells, kind; the water below is cut straight
  [123, 22, 129, 24, 'stone', 1], [122, 34, 128, 36, 'wood', 1], [98, 45, 100, 50, 'stone', 0], [78, 57, 83, 61, 'stone', 1], [78, 76, 82, 78, 'stone', 1],
];
for (let c = 0; c < W / 100; c++) for (let r = 0; r < H / 100; r++) { const x = c * 100 + 50, y = r * 100 + 50; if ((lineGap(RIVER, x, y) < riverHalf(x, y) && Math.hypot(x - ISLAND[0], (y - ISLAND[1]) * 0.6) > ISLAND[2]) || lake(x, y)) map.layers.water[keyOf(c, r)] = 'water'; }
for (const [a, b, c, d, kind, flat] of BRIDGES) { // the banks beside a bridge run straight, so that road and deck meet flush
  const wet = (i, j) => keyOf(i, j) in map.layers.water; let lo = Infinity, hi = -1;
  for (let i = a - 2; i < c + 2; i++) for (let j = b - 2; j < d + 2; j++) if (wet(i, j)) { const v = flat ? i : j; lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const [mid0, mid1] = flat ? [b, d] : [a, c], q = flat ? Math.round((RIVER.reduce((s, p) => (Math.abs(p[1] - (b + d) * 50) < s[0] ? [Math.abs(p[1] - (b + d) * 50), p[0]] : s), [1e9, 0])[1]) / 100) : 47.5;
  if (flat) { lo = q - 2; hi = q + 1; } else { lo = 46; hi = 48; }
  for (let u = mid0 - 1; u < mid1 + 1; u++) for (let v = lo - 4; v <= hi + 4; v++) { const k = flat ? keyOf(v, u) : keyOf(u, v); if (v >= lo && v <= hi) { map.layers.water[k] = 'water'; if (u >= mid0 && u < mid1) map.layers.bridge[k] = kind; } else delete map.layers.water[k]; }
}
for (const [c, r0, r1] of [[92, 94, 98], [101, 94, 98], [112, 94, 98]]) for (let r = r0; r < r1; r++) for (const i of [c, c + 1]) if (keyOf(i, r) in map.layers.water) map.layers.bridge[keyOf(i, r)] = 'wood'; // jetties of the harbour
const wetCells = Object.keys(map.layers.water).map((k) => [Math.floor(+k / 1000), +k % 1000]);
/** How far a place lies from the water, in a grid of 50 (up to 2600). */
const DW = (() => { const n = 401, m = 201, g = new Float32Array(n * m).fill(2600); for (const [c, r] of wetCells) { if ([[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => keyOf(c + a, r + b) in map.layers.water)) { for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 0], [0, 2], [2, 1], [1, 2], [2, 2]]) g[(r * 2 + b) * n + c * 2 + a] = 0; continue; } for (let j = Math.max(0, r * 2 - 52); j <= Math.min(m - 1, r * 2 + 54); j++) for (let i = Math.max(0, c * 2 - 52); i <= Math.min(n - 1, c * 2 + 54); i++) { const d = Math.hypot(Math.max(0, c * 2 - i, i - c * 2 - 2), Math.max(0, r * 2 - j, j - r * 2 - 2)) * 50, k = j * n + i; if (d < g[k]) g[k] = d; } } return g; })();
const dWater = (x, y) => { const u = clamp(x / 50, 0, 399.999), v = clamp(y / 50, 0, 199.999), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * 401 + i; return (DW[k] * (1 - a) + DW[k + 1] * a) * (1 - b) + (DW[k + 401] * (1 - a) + DW[k + 402] * a) * b; };

// ---- roads (k null: a paved lane that is only painted) ----
const roads = []; const road = (k, n, p, z = '', paint = '') => { roads.push({ k, n, p, z, paint, line: roadPath(p, 50), half: k ? roadWidth(n) / 2 : n }); };
const A = 'A', B = 'B', C = 'C', D = 'D';
road('aegis', 3, [[0, 5000], [1800, 5000], [3600, 5150], [5400, 5300], [6700, 5780], [7300, 5900], [7700, 5900], [8050, 5900], [8400, 5900], [8800, 5950], [9500, 6330], [10300, 6500], [11300, 6330], [12300, 5700], [13300, 5120], [14700, 4850], [16500, 4900], [18200, 5000], [20000, 5000]]);
road('aegis', 2, [[3600, 5150], [4150, 4350], [4950, 3560], [6200, 3080], [7150, 2560], [7900, 2200], [8700, 2110], [10000, 2100], [11150, 2110], [11900, 2290], [12300, 2300], [12600, 2300], [12950, 2300], [13500, 2330], [14600, 2500], [15800, 3300], [16500, 4900]]);
road('aegis', 2, [[3600, 5150], [4200, 6000], [5000, 6900], [6100, 7480], [7000, 7690], [7500, 7700], [8000, 7700], [8500, 7700], [9800, 7740], [11300, 7740], [12300, 7550], [13200, 7300], [13900, 7220], [15100, 6900], [15900, 6000], [16500, 4900]]);
road('aegis', 1, [[7920, 2200], [7950, 2900], [7970, 3700], [8300, 4300], [8900, 4440], [9400, 4450], [9900, 4450], [11000, 4430], [11700, 4180], [12000, 3500], [12030, 2900], [11980, 2300]], 'H'); // round the hospital
road('aegis', 1, [[9900, 4450], [9900, 4600], [9900, 4750], [9900, 4950], [9830, 5080], [9350, 5130], [8950, 5350], [8800, 5930]]);
road('krasny', 1, [[7700, 2290], [7760, 1840], [8110, 1540], [8750, 1500], [9500, 1560], [10300, 1560], [11050, 1500], [11600, 1540], [11850, 1840], [11880, 2290]], 'M'); // up to the citadel
road('dirt', 1, [[8780, 5880], [9100, 5700], [9800, 5650]]); road('dirt', 1, [[11650, 6180], [11250, 5750], [10500, 5650]]);
road('dirt', 1, [[12010, 3500], [12250, 3500], [12480, 3500], [12750, 3500], [13250, 3480], [13800, 3400]], D);
const lane = (w, p, paint = 'cobble') => road(null, w, p, A, paint); // the lanes of the old town
lane(62, [[5300, 3400], [5650, 2350], [5500, 1650], [5850, 1080]]); lane(62, [[6430, 2960], [6650, 2200], [6500, 1600], [6700, 1080]]); lane(56, [[7230, 2500], [7230, 1950], [7300, 1400]]);
lane(62, [[4450, 1780], [5500, 1650], [6500, 1600], [7290, 1560]]); lane(56, [[5650, 2350], [6640, 2220], [7230, 2000]]); lane(62, [[5120, 3480], [5600, 4000], [5500, 5280]]);
lane(56, [[6100, 3100], [6350, 3850], [6850, 4550], [6900, 5780]]); lane(56, [[4500, 3980], [5600, 4000], [6350, 3850], [7080, 3500], [7230, 2540]]);
road('aegis', 1, [[13000, 7360], [12950, 8300], [13000, 9250]], B); road('aegis', 2, [[14000, 7210], [14000, 8250], [14000, 9400]], B); road('aegis', 1, [[15000, 6930], [15050, 8200], [15000, 9300]], B);
road('aegis', 1, [[12350, 8300], [14000, 8250], [15750, 8300]], B); road('aegis', 1, [[12700, 9150], [14000, 9100], [15700, 9150]], B);
road('aegis', 1, [[13900, 7220], [13850, 6200], [13700, 5010]], B); road('aegis', 1, [[12800, 7410], [12800, 6300], [12750, 5430]], B);
road('aegis', 1, [[12800, 6250], [13850, 6200], [14850, 6100], [15850, 6100]], B); road('aegis', 1, [[14950, 6940], [14850, 6100], [14900, 4850]], B);
road('aegis', 1, [[5000, 6900], [4550, 7700], [4900, 8600], [5900, 9050], [6800, 8800], [7050, 8200], [6850, 7670]], C); road('aegis', 1, [[5650, 7270], [5750, 8000], [5900, 9050]], C); road('aegis', 1, [[6000, 7440], [6300, 6700], [6100, 6000], [5800, 5420]], C); road('aegis', 1, [[5750, 8000], [6400, 8150], [7050, 8200]], C);
road('dirt', 1, [[13300, 2310], [13400, 1700], [14100, 1200], [15100, 1300], [15500, 2000], [15250, 2880]], D); road('dirt', 1, [[14300, 2440], [14250, 1850], [14100, 1200]], D); road('dirt', 1, [[14000, 2390], [13800, 3400], [14200, 4100], [14500, 4870]], D); road('dirt', 1, [[13800, 3400], [15000, 3500], [15930, 3500]], D);
road('dirt', 1, [[2200, 4990], [2500, 6200], [3200, 7300], [4560, 7750]]); road('dirt', 1, [[17800, 4970], [17500, 3700], [16700, 2700], [15480, 2050]]); // tracks through the open land before the bases
map.roads = roads.filter((q) => q.k).map(({ k, n, p }) => ({ k, n, p }));
const roadGapAt = (x, y) => { let g = Infinity; for (const q of roads) g = Math.min(g, lineGap(q.line, x, y) - q.half); return g; };

// ---- heights ----
const HILL = [10150, 5650], MESA = { x0: 8750, x1: 11250, y0: 120, y1: 1730, z: 316 };
const dome = (x, y, cx, cy, rx, ry, h) => h * ease(1 - Math.hypot((x - cx) / rx, (y - cy) / ry));
const BUTTES = [[2150, 1500, 230, 260], [2620, 1130, 150, 170], [1900, 6650, 170, 190], [17800, 8450, 230, 260], [17330, 8830, 150, 170], [18050, 3350, 170, 190]]; // lonely rocks in the open land
const DUNES = [[3000, 2400, 1150, 1500], [17150, 7500, 1150, 1500], [2700, 8800, 900, 900], [17400, 1300, 800, 800]];
const duneAt = (x, y) => Math.max(...DUNES.map(([a, b, rx, ry]) => ease(1.5 * (1 - Math.hypot((x - a) / rx, (y - b) / ry)))));
setHeights(map, (x, y) => {
  const shore = ease((dWater(x, y) - 70) / 420), home = ease((Math.min(x, W - x) - 1500) / 800);
  const mx = Math.max(MESA.x0 - x, x - MESA.x1, 0), my = Math.max(MESA.y0 - y, y - MESA.y1, 0), md = Math.hypot(mx, my) + 90 * noise(x, y, 260, 3) * ease(mx / 60);
  const mesa = MESA.z * clamp(1 - md / (190 + 150 * ease((420 - Math.abs(x - 10000)) / 160) * (y > 1700 ? 1 : 0)));
  const deep = 620 + 420 * noise(x, 0, 1500, 11) + 160 * noise(x, 0, 420, 12), crag = ease((deep - y) / deep) * (560 + 700 * noise(x, y, 700, 13) + 260 * noise(x, y, 240, 14)); // the mountains along the northern rim
  const north = Math.max(0, crag) * home * ease((dWater(x, y) - 30) / 260) * (x > MESA.x0 - 250 && x < MESA.x1 + 250 && y > 60 ? 0 : 1);
  const hill = 250 * clamp(1 - Math.hypot(Math.max(0, Math.abs(x - HILL[0]) - 300) / 950, Math.max(0, Math.abs(y - HILL[1]) - 270) / 420)) * ease((dWater(x, y) - 40) / 200);
  const wind = (x * 0.86 + y * 0.5 + 420 * noise(x, y, 1300, 21)) / 620, w = wind - Math.floor(wind), ridge = w < 0.68 ? ease(w / 0.68) : ease((1 - w) / 0.32); // dunes: a long slope to the wind, a short one behind
  const dunes = duneAt(x, y) * (30 + 78 * ridge * (0.75 + 0.5 * noise(x, y, 900, 22)));
  const wide = dome(x, y, 5900, 2500, 2600, 2300, 130) + dome(x, y, 14100, 7900, 2500, 2100, 130) + dome(x, y, 14700, 1900, 1900, 1700, 70) + dome(x, y, 5700, 8000, 1900, 1700, 70) + dome(x, y, 3300, 6300, 900, 800, 150) + dome(x, y, 16900, 3900, 900, 800, 150);
  const butte = Math.max(...BUTTES.map(([a, b, r, h]) => h * clamp((1.25 - Math.hypot(x - a, y - b) / (r + 150 * noise(x, y, 230, 17))) * 1.9)));
  const calm = 1 - clamp((hill + mesa) / 40);
  return Math.max(north, mesa, hill, butte) + shore * home * calm * (wide + dunes + 60 * fbm(x, y, 1100, 31) + 12 * noise(x, y, 300, 35)) * (north > 60 ? 0.3 : 1);
});
/** The bed of every road: along the road the ground is evened out and never steeper than a vehicle climbs, across it lies level. */
{ const f = heightField(map), z0 = Float32Array.from(f.z), sum = new Float32Array(z0.length), wt = new Float32Array(z0.length), top = new Float32Array(z0.length), MAX = 0.27;
  for (const q of roads) {
    const n = q.line.length, at = [0]; for (let i = 1; i < n; i++) at.push(at[i - 1] + Math.hypot(q.line[i][0] - q.line[i - 1][0], q.line[i][1] - q.line[i - 1][1]));
    let h = q.line.map(([x, y]) => heightAt(f, x, y)); for (let r = 0; r < 6; r++) h = h.map((v, i) => (h[Math.max(0, i - 1)] + 2 * v + h[Math.min(n - 1, i + 1)]) / 4);
    const up = h.slice(), lo = h.slice(); for (let i = 1; i < n; i++) { const s = MAX * (at[i] - at[i - 1]); up[i] = Math.min(up[i], up[i - 1] + s); lo[i] = Math.max(lo[i], lo[i - 1] - s); } for (let i = n - 2; i >= 0; i--) { const s = MAX * (at[i + 1] - at[i]); up[i] = Math.min(up[i], up[i + 1] + s); lo[i] = Math.max(lo[i], lo[i + 1] - s); }
    const lift = h.map((v, i) => (q.z === 'M' ? lo[i] : (up[i] + lo[i]) / 2)); q.lift = lift; const R = q.half + 75, S = q.z === 'M' ? 330 : 190;
    for (let i = 0; i < n; i++) { const [x, y] = q.line[i]; for (let b = Math.max(0, Math.floor((y - R - S) / HP)); b <= Math.min(f.rows - 1, (y + R + S) / HP); b++) for (let a = Math.max(0, Math.floor((x - R - S) / HP)); a <= Math.min(f.cols - 1, (x + R + S) / HP); a++) { const d = Math.hypot(a * HP - x, b * HP - y), t = d <= R ? 1 : ease(1 - (d - R) / S); if (t <= 0) continue; const k = b * f.cols + a, w = t * t * Math.exp(-((d / 60) ** 2) / 2) + t * 1e-4; sum[k] += w * lift[i]; wt[k] += w; if (t > top[k]) top[k] = t; } }
  }
  setHeights(map, (x, y) => { const k = Math.round(y / HP) * f.cols + Math.round(x / HP); return wt[k] ? z0[k] + (sum[k] / wt[k] - z0[k]) * top[k] : z0[k]; });
}

// ---- buildings ----
const boxes = []; // { x, y, w, h, r } of all that stands
const rot = (x, y, deg) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
const cornersOf = (b, pad = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const [x, y] = rot(i * (b.w / 2 + pad), j * (b.h / 2 + pad), b.r); return [b.x + x, b.y + y]; });
const hits = (a, b, pad) => { const P = cornersOf(a, pad), Q = cornersOf(b); for (const c of [a, b]) for (const n of [rot(1, 0, c.r), rot(0, 1, c.r)]) { const p = P.map((v) => v[0] * n[0] + v[1] * n[1]), q = Q.map((v) => v[0] * n[0] + v[1] * n[1]); if (Math.max(...p) <= Math.min(...q) || Math.max(...q) <= Math.min(...p)) return false; } return true; };
const boxGap = (b, x, y) => { const [u, v] = rot(x - b.x, y - b.y, -b.r); return Math.hypot(Math.max(0, Math.abs(u) - b.w / 2), Math.max(0, Math.abs(v) - b.h / 2)); };
const BASES = [{ y: 4800, w: 7000 }, { y: 5200, w: 7000 }]; // where the two sides stand and how wide they spawn (base-place.js); the start nests stand at a quarter and three quarters of it
const NESTS = BASES.flatMap((q, t) => [0.25, 0.75].map((f) => [t ? 14947 : 5053, q.y - q.w / 2 + q.w * f])), keep = []; // keep: places that stay open { x, y, rad }
for (const [x, y] of NESTS) keep.push({ x, y, rad: 300 });
const clearOfRoads = (b, pad) => { const R = Math.hypot(b.w, b.h) / 2 + 400; for (const q of roads) for (const [x, y] of q.line) if (Math.abs(x - b.x) < R && Math.abs(y - b.y) < R && boxGap(b, x, y) < q.half + pad) return false; return true; };
const free = (b, { gap = 20, street = 22, water = 60 } = {}) => b.x > 200 && b.y > 200 && b.x < W - 200 && b.y < H - 200 && !boxes.some((q) => Math.hypot(q.x - b.x, q.y - b.y) < Math.hypot(q.w, q.h) / 2 + Math.hypot(b.w, b.h) / 2 + gap && hits(b, q, gap))
  && slopeAt(heightField(map), b.x, b.y) < 0.36 && keep.every((k) => boxGap(b, k.x, k.y) > k.rad) && clearOfRoads(b, street) && [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]].every(([i, j]) => { const [u, v] = rot((i * b.w) / 2, (j * b.h) / 2, b.r); return dWater(b.x + u, b.y + v) > 30 + water; });
const list = []; // houses of the quarters, to be balanced afterwards
const put = (a, x, y, r = 0, more = {}, zone = '') => { const q = ASSETS[a]; if (!q) throw new Error(a); const i = { a, x: Math.round(x), y: Math.round(y), r: ((Math.round(r) % 360) + 360) % 360, s: Math.floor(rnd() * 1000), ...more }; if (q.col === 'house' || q.col === 'low' || q.col === 'wall' || q.w >= 200) boxes.push({ x: i.x, y: i.y, w: q.w, h: q.h, r: i.r }); map.items.push(i); if (zone) list.push({ i, zone }); return i; };
const tryPut = (a, x, y, r, more, zone, o) => { const q = ASSETS[a]; return free({ x: Math.round(x), y: Math.round(y), w: q.w, h: q.h, r }, o) ? put(a, x, y, r, more, zone) : null; };

// ---- landmarks ----
put('bigMast', ...HILL); keep.push({ x: HILL[0], y: HILL[1], rad: 420 });
put('citadel', 10000, 760, 0, {}, 'M'); for (const [x, y] of [[8900, 1670], [9620, 1690], [10380, 1690], [11100, 1660], [8810, 1120], [11190, 1120]]) put('wallTower', x, y);
for (const x of [9850, 9950, 10050, 10150]) for (const y of [1740, 1940]) put('stairs', x, y); // the great stairs down to the hospital
for (const [a, x, y] of [['statueEmir', 9330, 1365], ['statueMarshal', 10670, 1365]]) put(a, x, y);
put('caravanserai', 9050, 420, 0, {}, 'M'); put('waterTower', 10950, 380, 0, {}, 'M'); put('radioStation', 10950, 700, 0, {}, 'M');
// the hospital and its grounds
const HOS = [10000, 3200]; put('eastHospital', ...HOS, 0, {}, 'H'); put('clinic', 8290, 2500, 0, {}, 'H'); put('fireStation', 11720, 2500, 0, {}, 'H'); put('pharmacy', 8280, 3960, 0, {}, 'H');
for (const [x, y] of [[8320, 3200], [11690, 3240]]) put('bigFountain', x, y); for (const [x, y] of [[8320, 2900], [8320, 3500], [11690, 2940], [11690, 3540]]) put('flowerBed', x, y); for (const [x, y] of [[8320, 3700], [11690, 3780]]) put('pergola', x, y);
// the business park and its harbour
const PARK = [['sawHall', 8720, 7330, 0], ['logistics', 9380, 7280, 0], ['foundry', 10080, 7280, 0], ['factory', 10770, 7330, 0], ['store', 11420, 7230, 0], ['tinStore', 11900, 7180, 0], ['supermarket', 8880, 8270, 0], ['factory', 9640, 8180, 0], ['logistics', 10440, 8200, 0], ['eastBoiler', 10060, 8880, 0], ['garage', 9240, 8900, 0], ['tinStore', 8700, 8900, 0], ['store', 11980, 8820, 90], ['shishaBar', 12050, 8250, 90]];
for (const [a, x, y, r] of PARK) put(a, x, y, r, {}, 'P'); for (const [x, y] of [[8980, 6800], [10900, 6930]]) put('parking', x, y); put('fuelStation', 11780, 7990, 0); for (const x of [10560, 10900, 11240]) put('parking', x, 4040);
for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (hash(i, j, 77) > 0.18) put('container', 10960 + i * 218 + (hash(i, j, 78) - 0.5) * 16, 8560 + j * 190, 0); // the container yard, aisles between the rows
// walls of the old town: a broken ring with towers, open wherever a street comes through
{ const ring = roadPath([[4380, 2100], [4700, 1330], [5500, 1010], [6500, 1000], [7350, 1230], [7560, 1900], [7480, 2280]], 25), ring2 = roadPath([[4380, 2100], [4400, 2800], [4560, 3480]], 25), ring3 = roadPath([[4560, 4250], [5050, 4800], [5900, 4950], [6700, 4800], [7300, 4250], [7480, 3500], [7470, 2760]], 25); let n = 0;
  for (const l of [ring, ring2, ring3]) for (let i = 0; i + 12 < l.length; i += 12) { const [ax, ay] = l[i], [bx, by] = l[i + 12], x = (ax + bx) / 2, y = (ay + by) / 2, r = Math.round((Math.atan2(by - ay, bx - ax) * 180) / Math.PI), g = roadGapAt(ax, ay); n++;
    if (roadGapAt(ax, ay) > 45 && roadGapAt(ax, ay) < 420 || n % 4 === 0) { const b = { x: ax, y: ay, w: 100, h: 100, r: 0 }; if (free(b, { gap: -40, street: 30 })) put('wallTower', ax, ay); }
    if (hash(n, 3, 9) < 0.72 && free({ x, y, w: 300, h: 70, r }, { gap: -46, street: 60 })) put('cityWall', x, y, r); else if (g > 90) list.push({ ruin: [x, y] }); } }
const ruins = list.splice(0).filter((q) => (q.ruin ? true : (list.push(q), false))).map((q) => q.ruin);

// squares of the quarters
const square = (x, y, rad) => keep.push({ x, y, rad });
tryPut('market', 6010, 3480, 0, {}, ''); tryPut('market', 4980, 2480, 0, {}, ''); tryPut('market', 14700, 2900, 0, {}, ''); square(14480, 7600, 260); square(6350, 7830, 190);
tryPut('bazaar', 6080, 2620, 0, {}, A); tryPut('library', 6060, 1880, 0, {}, A, { gap: 10, street: 14 }); tryPut('townhall', 5050, 4300, 0, {}, A); tryPut('hammam', 6900, 3150, 0, {}, A);
{ const spots = []; for (let x = 12600; x <= 15800; x += 50) for (let y = 5500; y <= 9400; y += 50) for (const r of [0, 180]) spots.push([x, y, r, Math.hypot(x - (W - 6050), y - (H - 2600))]); spots.sort((a, b) => a[3] - b[3]); if (!spots.some(([x, y, r]) => tryPut('bazaar', x, y, r, {}, B))) throw new Error('no room for the market hall'); }
tryPut('cinema', 14400, 6500, 0, {}, B); tryPut('hotel', 13350, 5800, 180, { fl: 5 }, B); tryPut('ministry', 14480, 7990, 0, { fl: 4 }, B);
tryPut('school', 5250, 8050, 0, {}, C); tryPut('fireStation', 6650, 6300, 90, {}, C); tryPut('school', 14750, 1950, 0, {}, D); tryPut('police', 14500, 3180, 0, {}, D);

const PAL = {
  A: [['house11', 3], ['house21', 5], ['house22', 5], ['house32', 3], ['riad', 1.5], ['rowClay', 1], ['clayTower', 1.4], ['terraces', 0.7], ['teaHouse', 0.8], ['bakery', 0.7], ['spiceShop', 0.7], ['carpetShop', 0.5], ['goldsmith', 0.5], ['barber', 0.5]],
  B: [['modern21', 3], ['modern22', 5], ['modern32', 5], ['slab', 2.2], ['tower', 2], ['courtBlock', 1], ['shopRow', 1], ['bank', 0.4], ['phoneShop', 0.6], ['grillHouse', 0.5], ['pharmacy', 0.4]],
  C: [['cottage', 4], ['bungalow', 4], ['semi', 4], ['gardenHome', 6], ['rowHomes', 2]],
  D: [['house21', 3], ['house22', 3], ['gardenHome', 3], ['cottage', 2], ['house32', 1], ['bungalow', 1.5], ['semi', 1.5]],
};
const draw = (z) => { const l = PAL[z]; let v = rnd() * l.reduce((s, q) => s + q[1], 0); for (const [a, w] of l) if ((v -= w) < 0) return a; return l[0][0]; };
const floorsOf = (a, z) => { const q = ASSETS[a]; if (!q.floors) return {}; const lo = q.minFl ?? 1; return { fl: q.model ? q.fl : clamp(Math.round(lo + rnd() * (z === B ? 2 : 1.4)), lo, q.floors) }; };
const inZone = { A: (x, y) => x > 4100 && x < 7900 && y > 1050 && y < 4900, B: (x, y) => x > 12100 && x < 15900 && y > 5250 && y < 9600, C: (x, y) => x > 4100 && x < 7300 && y > 5600 && y < 9500, D: (x, y) => x > 12950 && x < 15950 && y > 850 && y < 4600 };
for (const z of [A, B, C, D]) for (const q of roads) { // both sides of every street of the quarter, fronts to the street
  if (!(q.z === z || (!q.z && q.k === 'aegis' && q.n === 2))) continue;
  for (const side of [1, -1]) for (let at = 60 + rnd() * 60; at < (q.line.length - 1) * 50 - 40;) {
    const k = Math.min(q.line.length - 2, Math.floor(at / 50)), [ax, ay] = q.line[k], [bx, by] = q.line[k + 1], l = Math.hypot(bx - ax, by - ay) || 1, nx = (-(by - ay) / l) * side, ny = ((bx - ax) / l) * side, x = ax + (bx - ax) * ((at / 50) % 1), y = ay + (by - ay) * ((at / 50) % 1);
    if (!inZone[z](x, y)) { at += 100; continue; }
    let done = null;
    for (let n = 0; n < 5 && !done; n++) {
      const a = draw(z), as = ASSETS[a], set = q.half + as.h / 2 + 34 + (z === C ? 40 : z === B ? 60 : rnd() * 16), turn = (Math.atan2(nx, -ny) * 180) / Math.PI, r = ((Math.round(turn / 5) * 5) % 360 + 360) % 360;
      const ox = -Math.sin((r * Math.PI) / 180), oy = Math.cos((r * Math.PI) / 180); if (ox * nx + oy * ny > 0) throw new Error('front away from the street');
      if (tryPut(a, x + nx * set, y + ny * set, r, floorsOf(a, z), z, { gap: rnd() < 0.55 ? 14 : 70 })) done = as;
    }
    at += done ? done.w / 2 + 50 : 45;
  }
}
// lonely farms before the bases: something to take early
for (const [x, y, set] of [[3300, 9050, ['gardenHome', 'cottage', 'bungalow']], [3450, 1000, ['house22', 'house21', 'house11']], [16700, 950, ['gardenHome', 'cottage', 'bungalow']], [16550, 9000, ['house22', 'house21', 'house11']]]) { set.forEach((a, n) => tryPut(a, x + [0, 330, 60][n], y + [0, 60, 300][n], [0, 90, 180][n], ASSETS[a].floors ? { fl: 2 } : {}, 'F')); for (const s of [-1, 1]) { const b = { x: x + (s < 0 ? -480 : 760), y: y + 60, w: 400, h: 300, r: 0 }; if (free(b)) put('cropField', b.x, b.y); } }

// ---- balance: every quarter pair ends up with the same number of houses and nearly the same value ----
const { houseValue } = await import('../public/houses.js'), { houseOf } = await import('../public/map-town.js');
const worth = (i) => { const c = houseOf(i); return ASSETS[i.a].zone === 'industry' || ['sawHall', 'factory', 'foundry', 'logistics'].includes(i.a) ? 3 : houseValue([], c); };
const drop = (z) => { const l = list.filter((q) => q.zone === z && ASSETS[q.i.a].g === 'house'), q = l[Math.floor(rnd() * l.length)]; list.splice(list.indexOf(q), 1); map.items.splice(map.items.indexOf(q.i), 1); boxes.splice(boxes.findIndex((b) => b.x === q.i.x && b.y === q.i.y), 1); };
const LIMIT = { A: 82, B: 82, C: 40, D: 40 }, count = (z) => list.filter((q) => q.zone === z).length, sum = (z) => list.filter((q) => q.zone === z).reduce((s, q) => s + worth(q.i), 0);
for (const [a, b] of [[A, B], [C, D]]) {
  const n = Math.min(count(a), count(b), LIMIT[a]); for (const z of [a, b]) while (count(z) > n) drop(z);
  for (let guard = 0; guard < 400 && sum(a) !== sum(b); guard++) { // the richer one gets a storey less, the poorer one more
    const rich = sum(a) > sum(b) ? a : b, l = list.filter((q) => q.zone === rich && q.i.fl >= 3 && (ASSETS[q.i.a].minFl ?? 1) < 3); if (l.length) { pick(l).i.fl = 2; continue; }
    const poor = rich === a ? b : a, m = list.filter((q) => q.zone === poor && q.i.fl === 2 && ASSETS[q.i.a].floors >= 3); if (!m.length) break; pick(m).i.fl = 3;
  }
}

// a building levels the ground under it, as in the editor (before the ground is worked out: rock shows where it is steep)
const PALOMA = { a: 'paloma', x: 9700, y: 5420, r: 0, s: 412 }; // Café La Paloma beside the radio tower (Bene 02.01.2027, docs/features/cafe-la-paloma.md): added at the very end, so that no other item changes its number
for (const i of map.items) if (ASSETS[i.a].col === 'house' || ['bigMast', 'market', 'bigFountain', 'container'].includes(i.a)) { const a = ASSETS[i.a], c = Math.abs(Math.cos((i.r * Math.PI) / 180)), s = Math.abs(Math.sin((i.r * Math.PI) / 180)); levelUnder(map, { x: i.x, y: i.y, hw: (a.w * c + a.h * s) / 2, hh: (a.w * s + a.h * c) / 2 }); }

// ---- the ground: worked out for every point (25 apart) from water, slope, houses and roads. Picture only ----
const G = Object.fromEntries(GROUNDS.map((g) => [g.key, g.id])), GW = W / GP, GH = H / GP, FLD = heightField(map);
const roadD = new Float32Array(GW * GH).fill(999), roadI = new Int16Array(GW * GH).fill(-1), houseD = new Float32Array(GW * GH).fill(999); // distance to the edge of the nearest road / to the nearest wall
const around = (x, y, R, f) => { for (let j = Math.max(0, Math.floor((y - R) / GP)); j < Math.min(GH, (y + R) / GP); j++) for (let i = Math.max(0, Math.floor((x - R) / GP)); i < Math.min(GW, (x + R) / GP); i++) f(j * GW + i, (i + 0.5) * GP, (j + 0.5) * GP); };
roads.forEach((q, n) => { for (let s = 0; s + 1 < q.line.length; s++) { const [a, b] = [q.line[s], q.line[s + 1]], seg = [a, b]; around((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 420, (k, x, y) => { const d = lineGap(seg, x, y) - q.half; if (d < roadD[k]) { roadD[k] = d; roadI[k] = n; } }); } });
for (const b of boxes) around(b.x, b.y, Math.hypot(b.w, b.h) / 2 + 360, (k, x, y) => { const d = boxGap(b, x, y); if (d < houseD[k]) houseD[k] = d; });
const inBox = (x, y, x0, y0, x1, y1, soft = 0) => { const d = Math.max(x0 - x, x - x1, y0 - y, y - y1); return soft ? ease(0.5 - d / soft) : d <= 0 ? 1 : 0; };
const zoneAt = (x, y) => Object.keys(inZone).find((z) => inZone[z](x, y)) ?? '';
// the fields of the oasis: parcels in three directions of the plough
const FIELDS = [{ x: 7300, y: 4700, a: -14 }, { x: 11900, y: 5000, a: 17 }, { x: 14600, y: 2700, a: 8 }, { x: 5600, y: 8000, a: -8 }, { x: 11700, y: 3300, a: 4 }], PW = 446, PH = 346;
const parcels = new Map();
const parcelAt = (x, y) => {
  let near = 0, nd = Infinity; FIELDS.forEach((f, n) => { const d = Math.hypot(x - f.x, y - f.y); if (d < nd) { nd = d; near = n; } });
  const f = FIELDS[near], [u, v] = rot(x - f.x, y - f.y, -f.a), i = Math.floor(u / PW), j = Math.floor(v / PH), key = near + ':' + i + ':' + j; let p = parcels.get(key);
  if (!p) {
    const [cx, cy] = rot((i + 0.5) * PW, (j + 0.5) * PH, f.a), X = f.x + cx, Y = f.y + cy, h = hash(i, j, near + 40), w = dWater(X, Y); parcels.set(key, (p = { x: X, y: Y, a: f.a, kind: '', h, i, j }));
    const wet = w > 230 ? clamp(1.35 - w / 1500) : 0, village = clamp(1.3 - Math.hypot(X - 14700, Y - 2700) / 2000), estate = clamp(1.15 - Math.hypot(X - 5700, Y - 7900) / 2300);
    let same = Infinity, other = 0; FIELDS.forEach((o) => { const d = Math.hypot(X - o.x, Y - o.y); if (d < same) { same = d; other = FIELDS.indexOf(o); } });
    const no = X < 3700 || X > 16300 || Y < 1250 || Y > 9350 || other !== near || slopeAt(FLD, X, Y) > 0.22 || inBox(X, Y, 7850, 1000, 12150, 4600) || inBox(X, Y, 8250, 6650, 12500, 9500) || Math.hypot((X - HILL[0]) / 1500, (Y - HILL[1]) / 800) < 1;
    if (!no && h < Math.max(wet, village, estate) * 1.7) p.kind = pick2(hash(i, j, near + 60));
  }
  const [a, b] = [u - i * PW, v - j * PH]; p.edge = Math.min(a, PW - a, b, PH - b); return p;
};
const pick2 = (h) => (h < 0.26 ? 'crop' : h < 0.42 ? 'field' : h < 0.6 ? 'green' : h < 0.72 ? 'orchard' : h < 0.86 ? 'hay' : 'fallow');
const PLOT = { crop: ['field', 'mud'], field: ['field', 'earth'], green: ['grass', 'moss'], orchard: ['grass', 'meadow'], hay: ['dryGrass', 'gravel'], fallow: ['meadow', 'earth'] };
const parcelFree = (p) => { let ok = p.free; if (ok === undefined) { ok = true; for (const [a, b] of [[0, 0], [-0.44, -0.44], [0.44, -0.44], [0.44, 0.44], [-0.44, 0.44], [0, 0.44], [0, -0.44], [0.44, 0], [-0.44, 0]]) { const [u, v] = rot(a * PW, b * PH, p.a), k = Math.floor((p.y + v) / GP) * GW + Math.floor((p.x + u) / GP); if (!(roadD[k] > 30 && houseD[k] > 45 && dWater(p.x + u, p.y + v) > 110)) ok = false; } p.free = ok; } return ok; };
const squares = [[14480, 7600, 270], [6350, 7830, 0]];
/** What lies on top of what at a place: over(material, share 0..1) from the bottom to the top. */
function layers(x, y, k, over) {
  const n1 = fbm(x, y, 900, 50), n2 = fbm(x, y, 260, 55), n3 = noise(x, y, 80, 58), dw = dWater(x, y) + 90 * n2, rd = roadD[k], hd = houseD[k], sl = slopeAt(FLD, x, y), z = heightAt(FLD, x, y), q = roads[roadI[k]], zone = zoneAt(x, y), home = ease((Math.min(x, W - x) - 700) / 1500);
  // desert: dunes, gravel plains, dry clay, red sand under the rocks
  const dune = duneAt(x, y); over('dune', 0.75 * dune); over('redSand', 0.5 * ease(dune * 1.4 - 0.55 + n1));
  over('gravel', 0.85 * ease((n1 + 0.08) * 3.2) * (1 - dune)); over('cracked', ease((fbm(x, y, 1300, 61) - 0.13) * 6) * (1 - dune) * (sl < 0.14 ? 1 : 0.2) * (zone ? 0 : ease((dw - 1100) / 500))); over('redSand', 0.3 * ease((2100 - y) / 1300 + n1 * 1.4) * home); over('gravel', 0.4 * ease((2100 - y) / 1300 + n2) * home);
  // parks and dry meadows in and between the quarters
  { const oval = (a, b, rx, ry) => ease(1.7 * (1.05 - Math.hypot((x - a) / rx, (y - b) / ry)) + n2 * 0.9); over('dryGrass', 0.85 * Math.max(oval(14250, 6900, 2300, 2900), oval(14600, 2600, 2300, 2200), oval(5700, 7600, 2400, 2400), oval(10400, 6800, 2500, 420))); over('meadow', 0.75 * Math.max(oval(14250, 6900, 1900, 2500), oval(10400, 6800, 2100, 330)) * ease(n2 * 3 + 0.6)); over('earth', 0.4 * oval(5900, 2850, 2100, 2300)); }
  // the green belt
  const wet = clamp(1.12 - dw / 2100 + n1 * 0.5) * home; over('dryGrass', ease((wet - 0.18) * 2.3) * 0.92); over('meadow', ease((wet - 0.52) * 3 + n2) * 0.9); over('grass', ease((wet - 0.74) * 4 + n2 * 1.6)); over('moss', ease((n2 - 0.12) * 5) * ease((wet - 0.8) * 5) * 0.7);
  const p = parcelAt(x, y); if (p.kind && parcelFree(p)) { const [m, o] = PLOT[p.kind], in1 = ease((p.edge - 14 + 8 * n3) / 18); over('earth', 0.75 * ease((p.edge + 26) / 20) * (1 - in1)); over(m, in1); over(o, in1 * ease((n2 + p.h - 0.55) * 3) * 0.6); }
  over('wetSand', ease((78 - dw * 0.9 + 30 * n3) / 45)); over('pebbles', ease((52 - dw + 60 * n1) / 30) * ease(n1 * 4 + 0.4) * 0.9);
  // rock where it is steep, in bands of colour
  const steep = ease((sl - 0.2 + 0.12 * n2) / 0.2) * (1 - ease(dune * 3)), band = y < 2400 || Math.hypot((x - HILL[0]) / 1500, (y - HILL[1]) / 800) < 1 || z > 110 ? 1 : 0; over('rock', steep); if (z > 40) over('redClay', band * steep * ease(Math.sin(z / 34 + n1 * 5) * 1.5 - 0.35) * 0.8); if (z > 200) over('basalt', steep * ease(Math.sin(z / 61 + 1.7 + n2 * 4) * 2 - 1.3) * 0.55); if (z > 330 && y < 1900 && sl < 0.4) over('rock', 0.7);
  over('rubble', ease((sl > 0.05 && sl < 0.25 && z < 90 && y < 2300 ? 1 : 0) * (0.5 + n2)) * 0.5);
  // quarters
  if (zone === 'A') { const t = ease((230 - hd + 260 * n2) / 130); over('earth', t * 0.9); over('gravel', t * ease(n2 * 4 + 0.35) * 0.8); over('flagstone', ease((42 - hd + 30 * n3) / 26) * 0.95); }
  if (zone === 'B') { const t = ease((260 - hd + 160 * n2) / 90); over('gravel', t); over('grass', t * ease((hd - 60) / 30) * ease((n1 + n2) * 4 + 0.35)); over('concrete', ease((48 - hd) / 25)); }
  if (zone === 'C') { const t = Math.max(ease((250 - hd + 260 * n2) / 120), ease((230 - rd + 220 * n2) / 110)); over('grass', t); over('moss', t * ease(n1 * 5) * 0.6); over('slabs', ease((22 - hd) / 20) * 0.9); }
  if (zone === 'D') { const t = ease((210 - hd + 240 * n2) / 120); over('dryGrass', t * 0.8); over('earth', ease((85 - hd + 60 * n3) / 50)); }
  // hospital: lawns, a paved court, garden paths
  { const g = inBox(x, y, 8040, 2230, 11960, 4320, 40) * (q && q.z === 'H' ? 1 : 1); if (g > 0) { over('grass', g); over('moss', g * ease(n2 * 5) * 0.35); const px = Math.min(Math.abs(x - 8320), Math.abs(x - 11690)), way = Math.min(px, Math.abs(y - 3200) + (px < 260 ? 0 : 999), Math.abs(y - 2730) + (px < 260 ? 0 : 999), Math.abs(y - 3690) + (px < 260 ? 0 : 999)); over('flagstone', g * ease((42 - way) / 16)); over('flagstone', g * ease((150 - Math.min(Math.hypot(x - 8320, y - 3200), Math.hypot(x - 11690, y - 3240))) / 16)); over('slabs', inBox(x, y, 8600, 2230, 11400, 4320, 26)); over('asphalt', inBox(x, y, 10380, 3830, 11420, 4300, 26)); { const d = Math.hypot(x - 10080, (y - 4110) * 1.15); over('grass', ease((165 - d) / 16)); over('flagstone', ease((70 - d) / 14)); } } }
  // business park: concrete, worn asphalt, soot, the quay
  { const g = inBox(x + 80 * n2, y + 80 * n2, 8330, 6980, 12230, 9460, 90) * (y > 9100 && x > 8700 && x < 11900 ? 1 : ease((dw - 60) / 60)); if (g > 0) { over('concrete', g); over('oldAsphalt', g * Math.max(inBox(x, y, 10820, 8440, 11860, 9250, 40), inBox(x, y, 8450, 7480, 12100, 7580, 30), inBox(x, y, 9280, 8480, 10750, 8640, 40))); over('ash', g * ease((230 - Math.min(Math.hypot(x - 10080, y - 7420), Math.hypot(x - 9900, y - 8560)) + 200 * n2) / 160) * 0.65); over('steel', g * inBox(x, y, 9000, 9350, 11700, 9390, 20) * 0.8); } }
  // citadel: a paved court before the gate
  { const g = Math.max(inBox(x, y, 9150, 1270, 10850, 1720, 50), ease((95 - Math.hypot(Math.max(0, Math.abs(x - 10000) - 600), Math.max(0, Math.abs(y - 760) - 500))) / 40)); if (g > 0 && z > 300) { over('flagstone', g); over('terracotta', inBox(x, y, 9890, 1270, 10110, 1500, 24)); } over('slabs', inBox(x, y, 9790, 1625, 10210, 2045, 20)); }
  { const d = Math.hypot(x - HILL[0], y - HILL[1]) + 60 * n2; over('rock', ease((420 - d) / 200) * 0.8); over('gravel', ease((260 - d) / 80)); }
  for (const [a, b, r] of squares) if (r && Math.abs(x - a) < r + 40 && Math.abs(y - b) < r + 40) over('flagstone', inBox(x, y, a - r, b - r, a + r, b + r, 24));
  // beside the roads
  if (q) {
    if (q.z === B) over('slabs', ease((54 - rd) / 14)); else if (q.z === C) over('slabs', ease((34 - rd) / 14) * 0.95); else if (q.k === null) { over('flagstone', ease((26 - rd + 26 * n3) / 26)); over(q.paint, ease((2 - rd) / 16)); }
    else if (q.k === 'dirt') over('earth', ease((46 - rd + 60 * n2) / 50) * 0.7); else { over('gravel', ease((70 - rd + 90 * n2) / 50) * 0.9); if (zone === 'B' || zone === 'A') over('slabs', ease((46 - rd) / 14)); }
  }
}
{ const w = new Float32Array(GROUNDS.length + 1), g = {}, STEP = 21, N = BLOCK * BLOCK;
  for (let c = 0; c * BLOCK < GW; c++) for (let r = 0; r * BLOCK < GH; r++) {
    const a = new Uint8Array(4 * N); let any = false;
    for (let j = 0; j < BLOCK; j++) for (let i = 0; i < BLOCK; i++) {
      const u = c * BLOCK + i, v = r * BLOCK + j; if (u >= GW || v >= GH) continue; w.fill(0); w[0] = 1;
      layers((u + 0.5) * GP, (v + 0.5) * GP, v * GW + u, (m, s) => { s = clamp(s); if (s <= 0.08) return; for (let n = 0; n < w.length; n++) w[n] *= 1 - s; w[G[m]] += s; });
      let m1 = 0, m2 = 0; for (let n = 1; n < w.length; n++) if (w[n] > (m1 ? w[m1] : 0)) { m2 = m1; m1 = n; } else if (w[n] > (m2 ? w[m2] : 0)) m2 = n;
      const rest = w[0], sum = rest + w[m1] * (m1 ? 1 : 0) + (m2 ? w[m2] : 0), q = (s) => Math.min(63, Math.round((s / sum) * 63 / STEP) * STEP), n = j * BLOCK + i; let s1 = m1 ? q(w[m1]) : 0, s2 = m2 ? Math.min(63 - s1, q(w[m2])) : 0;
      if (!s1) continue; any = true; a[n] = m1; a[2 * N + n] = s1; if (s2) { a[N + n] = m2; a[3 * N + n] = s2; }
    }
    if (any) g[c * 1000 + r] = pack(a);
  }
  map.ground = g; }

// ---- scenery ----
const small = []; // what is placed here keeps its distance
const deco = (a, x, y, r = Math.floor(rnd() * 24) * 15, room = 0, { wet = 60, road = 14 } = {}) => { const rad = ASSETS[a].w / 2; if (map.items.length > 3900 || x < 60 || y < 60 || x > W - 60 || y > H - 60 || dWater(x, y) < wet + rad * 0.5 || boxes.some((b) => Math.abs(b.x - x) < 1700 && Math.abs(b.y - y) < 1700 && boxGap(b, x, y) < rad + 12) || small.some((q) => Math.abs(q[0] - x) < 200 && Math.hypot(q[0] - x, q[1] - y) < q[2] + rad + room)) return false; const k = Math.floor(y / GP) * GW + Math.floor(x / GP); if (roadD[k] < rad + road) return false; small.push([x, y, rad]); map.items.push({ a, x: Math.round(x), y: Math.round(y), r, s: Math.floor(rnd() * 1000) }); return true; };
const scatter = (assets, n, x0, y0, x1, y1, room = 60, ok = () => true) => { for (let k = 0, t = 0; k < n && t < n * 14; t++) { const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0); if (ok(x, y) && deco(pick(assets), x, y, undefined, room)) k++; } };
const along = (a, q, step, off, filter = () => true, sides = [1, -1]) => { let c = 0; for (const side of sides) for (let k = side > 0 ? 3 : 3 + step / 100; k < q.line.length - 3; k += step / 50) { const i = Math.floor(k), [x, y] = q.line[i], [u, v] = q.line[i + 1], l = Math.hypot(u - x, v - y) || 1, px = x - ((v - y) / l) * side * (q.half + off), py = y + ((u - x) / l) * side * (q.half + off), id = typeof a === 'string' ? a : a[c++ % a.length]; if (filter(px, py)) deco(id, px, py, ((Math.round((Math.atan2(v - y, u - x) * 180) / Math.PI) + (side > 0 ? 180 : 0)) % 360 + 360) % 360, 6, { road: 4 }); } };
const steepAt = (x, y) => slopeAt(FLD, x, y);
// parcels: crops, rows of trees, hay
for (let y = 1300; y < 9400; y += 90) for (let x = 3700; x < 16300; x += 90) parcelAt(x, y);
for (const p of parcels.values()) if (p.kind && parcelFree(p) && !boxes.some((b) => boxGap(b, p.x, p.y) < 60)) {
  const at = (u, v) => { const [a, b] = rot(u, v, p.a); return [p.x + a, p.y + b]; }, r = ((p.a % 360) + 360) % 360;
  if (p.kind === 'crop') { map.items.push({ a: 'cropField', x: Math.round(p.x), y: Math.round(p.y), r, s: Math.floor(p.h * 1000) }); small.push([p.x, p.y, 150]); }
  if (p.kind === 'orchard') { const t = p.h < 0.4 ? 'datePalm' : p.h < 0.7 ? 'leafTree' : 'tree'; for (const u of [-150, -50, 50, 150]) for (const v of [-100, 0, 100]) deco(t, ...at(u, v), undefined, 10); }
  if (p.kind === 'hay') for (const [u, v] of [[-120, -60], [40, 70], [130, -80]]) if (hash(p.i, p.j, Math.round(u)) < 0.75) deco(p.h < 0.5 ? 'roundBale' : 'hayStack', ...at(u, v));
  if (hash(p.i, p.j, 91) < 0.5) for (let u = -190; u <= 190; u += 95) deco(p.h < 0.55 ? 'cypress' : 'shrub', ...at(u, -PH / 2 + 6), undefined, 4); if (hash(p.i, p.j, 92) < 0.25) deco(pick(['well', 'cart', 'trough', 'pavilion', 'coop']), ...at(-PW / 2 + 40, PH / 2 - 40));
}
// palms and thickets along the water, dense at the spring and on the island
const near = (a, b) => (x, y) => { const d = dWater(x, y); return d > a && d < b && !(x > 8330 && x < 12230 && y > 6980); };
for (const [a, b] of POOLS) { scatter(['grove'], 9, a - 800, b - 600, a + 800, b + 600, 20, near(70, 300)); scatter(['palm', 'datePalm', 'bushes', 'grass', 'shrub', 'boulders'], 46, a - 900, b - 700, a + 900, b + 700, 14, near(50, 330)); deco('camp', a + 520, b + 330); deco('firePit', a + 430, b + 380); }
for (const [n, x0, y0, x1, y1] of [[14, 12000, 350, 13500, 2100], [26, 7300, 4300, 13100, 6400], [12, 7300, 6400, 8800, 9300], [8, 12000, 8900, 13400, 9900]]) scatter(['grove'], n, x0, y0, x1, y1, 30, near(70, 420));
scatter(['palm', 'datePalm', 'palm', 'bigTree'], 170, 7300, 300, 13500, 9900, 24, near(60, 380)); scatter(['bushes', 'shrub', 'grass', 'bush', 'flowers'], 260, 7300, 300, 13500, 9950, 12, near(50, 330)); scatter(['boulders', 'rocks'], 60, 7300, 300, 13500, 9900, 40, near(50, 200));
for (const [dx, dy, a] of [[0, 0, 'datePalm'], [30, 70, 'palm'], [-30, -60, 'palm'], [20, -110, 'bush'], [-20, 120, 'shrub']]) map.items.push({ a, x: ISLAND[0] + dx, y: ISLAND[1] + dy, r: 0, s: Math.floor(rnd() * 1000) });
// streets
for (const q of roads) {
  if (q.k === 'aegis' && q.n >= 2 && q.z !== B) along('lampModern', q, 420, 26, (x) => x > 3600 && x < 16400);
  if (q.n === 3) along(['palm', 'datePalm'], q, 300, 74, (x, y) => (x > 12300 && x < 16300) || (x > 3700 && x < 7300));
  if (q.z === B) { along(['leafTree', 'lampModern', 'planter', 'leafTree', 'bench'], q, 190, 30); along(['car'], q, 260, 78, (x, y) => rnd() < 0.5); }
  if (q.z === C) { along(['leafTree', 'hedge', 'tree', 'shrub', 'lampAegis'], q, 170, 40); along('car', q, 420, 80, () => rnd() < 0.5); }
  if (q.z === A) along(['lantern', 'jars', 'potPlants', 'sacks', 'lantern', 'rugStand', 'baskets'], q, 170, 10); if (q.z === D) along(['cypress', 'woodFence', 'woodFence', 'cypress', 'hayStack'], q, 200, 30);
  if (q.z === 'H') along(['cypress', 'cypress', 'lampAegis', 'cypress'], q, 130, 26); if (q.z === 'M') along(['lantern', 'boulders', 'cypress'], q, 240, 26, (x, y) => steepAt(x, y) < 0.6);
}
// hospital gardens and court
for (const X of [8320, 11690]) for (const y of [2800, 3000, 3400, 3600, 3830]) for (const s of [-1, 1]) { deco('leafTree', X + s * 150, y, undefined, 0); deco('bench', X + s * 64, y + 60, s > 0 ? 270 : 90, 0); }
for (const X of [8120, 8560, 11440, 11900]) for (let y = 2700; y < 4150; y += 82) deco('hedge', X, y, 90, -4); for (let i = 0; i < 9; i++) if (i !== 4) { deco(i < 3 ? 'eastVan' : 'car', 10020 + i * 150, 4240, 90, 0); if (i % 2) deco('car', 10060 + i * 150, 3960, 270, 0); }
scatter(['leafTree', 'tree', 'flowers', 'shrub', 'flowers'], 60, 8060, 2300, 8580, 4250, 30); scatter(['leafTree', 'tree', 'flowers', 'shrub', 'flowers'], 60, 11430, 2300, 11950, 4250, 30);
// business park, quay
scatter(['palletStack', 'oilDrums', 'crateStack', 'barrelRow', 'crateRow', 'eastCrates', 'eastDrums', 'barrels'], 80, 8420, 7050, 12150, 9250, 40); for (let x = 9050; x < 11700; x += 210) { deco('lampModern', x, 9300, 0, 0, { wet: 8 }); deco(pick(['crateStack', 'crateRow', 'barrels', 'cargo']), x + 100, 9270, undefined, 0, { wet: 8 }); } for (let y = 7000; y < 9300; y += 104) { deco('hedgeRow', 8330, y, 90, -2); deco('hedgeRow', 12260, y, 90, -2); } scatter(['car', 'eastTruck'], 16, 8450, 7480, 12100, 7620, 60);
// squares
{ const [x, y] = squares[0]; put('starMosaic', x, y); put('bigFountain', x, y); for (const s of [-1, 1]) for (const t of [-1, 1]) { deco('palmBed', x + s * 195, y + t * 195, 0); deco('bench', x + s * 120, y + t * 205, 0); deco('cafe', x + s * 205, y + t * 80); } }
map.items.push({ a: 'obelisk', x: 10080, y: 4110, r: 0, s: 1 }); for (let i = 0; i < 8; i++) map.items.push({ a: i % 2 ? 'cypress' : 'flowers', x: Math.round(10080 + 118 * Math.cos((i * Math.PI) / 4)), y: Math.round(4110 + 100 * Math.sin((i * Math.PI) / 4)), r: 0, s: i });
{ const [x, y] = squares[1]; deco('playground', x - 80, y - 50); deco('pavilion', x + 90, y - 60); deco('bigTree', x, y + 60); for (const s of [-1, 1]) deco('bench', x + s * 60, y + 130, 0); } for (const [x, y] of [[14420, 2780], [14980, 3010]]) deco('well', x, y); for (const [x, y] of [[5680, 3330], [6340, 3330], [5690, 3640]]) deco('palmBed', x, y, 0);
scatter(['sunSail'], 5, 4700, 1500, 7200, 4500, 60); scatter(['datePalm', 'potPlants', 'cart', 'crate', 'jars', 'camp', 'clayOven', 'clothesLine', 'stall', 'well', 'coop'], 120, 4300, 1100, 7500, 4800, 40); scatter(['leafTree', 'bin', 'planter', 'bikes', 'cafe', 'kiosk', 'billboard', 'car'], 110, 12300, 5400, 15850, 9450, 50, (x, y) => houseD[Math.floor(y / GP) * GW + Math.floor(x / GP)] < 160);
scatter(['leafTree', 'tree', 'leafTree', 'flowers', 'shrub', 'bench'], 90, 12300, 5000, 16200, 9500, 50, (x, y) => { const k = Math.floor(y / GP) * GW + Math.floor(x / GP); return houseD[k] > 110 && roadD[k] > 60; }); scatter(['acacia', 'tree', 'grove', 'bushes', 'dryShrub', 'palm', 'hayStack'], 70, 8650, 6480, 12300, 6960, 40);
scatter(['leafTree', 'tree', 'flowers', 'grill', 'clothesLine', 'shrub', 'bigTree', 'potPlants'], 130, 4300, 5700, 7300, 9400, 40, (x, y) => houseD[Math.floor(y / GP) * GW + Math.floor(x / GP)] < 240); scatter(['tree', 'hayStack', 'trough', 'cypress', 'coop', 'cart', 'firePit', 'acacia'], 80, 13000, 950, 15900, 4600, 50);
for (const [x, y] of ruins) { deco(pick(['debris', 'boulders', 'mudWall']), x, y); deco('rocks', x + 60, y + 30); }
// rock and desert
scatter(['boulders', 'rocks', 'boulders', 'deadTree', 'agave', 'debris'], 150, 1700, 80, 18300, 2300, 30, (x, y) => { const s = steepAt(x, y); return s > 0.06 && s < 0.9; }); scatter(['boulders', 'rocks', 'acacia', 'dryShrub', 'agave'], 60, 8900, 4900, 11400, 6350, 50, (x, y) => Math.hypot(x - HILL[0], y - HILL[1]) > 420);
for (const s of [0, 1]) { const X = (x) => (s ? W - x : x); scatter(['acacia', 'dryShrub', 'dryShrub', 'rocks', 'boulders', 'agave', 'opuntia', 'grass', 'bushes'], 260, Math.min(X(1300), X(4500)), 150, Math.max(X(1300), X(4500)), 9850, 50, (x, y) => duneAt(x, y) < 0.35 || rnd() < 0.15); } scatter(['acacia', 'dryShrub', 'grass', 'bush', 'rocks'], 200, 3700, 900, 16300, 9800, 60, (x, y) => houseD[Math.floor(y / GP) * GW + Math.floor(x / GP)] > 200);
for (const [x, y] of [[2300, 4000], [17700, 6100]]) { deco('camp', x, y); deco('camp', x + 110, y + 60); deco('firePit', x + 40, y + 90); deco('carWreck', x - 160, y + 40); } // nomads before each base

map.bases = BASES;
for (const i of map.items) if (Math.abs(i.x - 12560) < 200 && i.y < 520) i.x = 12560 + (i.x < 12560 ? -1 : 1) * (205 + Math.round(Math.abs(i.x - 12560) * 0.4)); // nothing grows in the waterfall
for (const i of map.items) if (Math.abs(i.x - PALOMA.x) < ASSETS.paloma.w / 2 + 10 && Math.abs(i.y - PALOMA.y) < ASSETS.paloma.h / 2 + 10) i.y = PALOMA.y + (i.y < PALOMA.y ? -1 : 1) * (ASSETS.paloma.h / 2 + 30 + (i.s % 40)); // nothing grows in the café: moved to its walls, not removed, so that every item keeps its number
levelUnder(map, { x: PALOMA.x, y: PALOMA.y, hw: ASSETS.paloma.w / 2, hh: ASSETS.paloma.h / 2 }); boxes.push({ x: PALOMA.x, y: PALOMA.y, w: ASSETS.paloma.w, h: ASSETS.paloma.h, r: 0 }); map.items.push(PALOMA); // levelled only now: the scattering above reads the slopes and must not see it
map.items.push({ a: 'waterfall', x: 12560, y: 12, r: 0, s: 5 }); // last, so that nothing else changes its number (Bene 01.01.2027)
const out = cleanMap(map), file = process.argv[2] ?? 'public/maps/citadel.json';
mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, JSON.stringify(out));
for (const b of boxes) for (const q of roads) { const p = q.line.find(([x, y]) => boxGap(b, x, y) < q.half); if (p) console.log('road through', Math.round(b.x), Math.round(b.y), b.w, b.h, q.k, q.z, p.map(Math.round)); }
for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (!(boxes[i].w === 300 && boxes[i].h === 100) && !(boxes[j].w === 300 && boxes[j].h === 100) && Math.hypot(boxes[i].x - boxes[j].x, boxes[i].y - boxes[j].y) < 3000 && hits(boxes[i], boxes[j], 0)) console.log('overlap', Object.values(boxes[i]).join(), '|', Object.values(boxes[j]).join());
const f = heightField(out), bad = []; for (const q of roads) for (const [x, y] of q.line) if (slopeAt(f, x, y) > 0.4) bad.push([q.k ?? 'lane', q.z, Math.round(x), Math.round(y), +slopeAt(f, x, y).toFixed(2)].join(' '));
console.log(JSON.stringify({ file, kb: Math.round(JSON.stringify(out).length / 1024), groundKb: Math.round(JSON.stringify(out.ground).length / 1024), heightKb: Math.round(JSON.stringify(out.height).length / 1024), items: out.items.length, of: map.items.length, roads: out.roads.length, steepRoadPoints: bad.length }), bad.slice(0, 8));
for (const z of ['A', 'B', 'C', 'D', 'H', 'P', 'M', 'F']) console.log(z, 'houses', count(z), 'value', sum(z));
