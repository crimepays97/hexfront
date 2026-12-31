// map-ground.js - the painted ground of a map (map editor, Bene 30.12.2026): which materials there are, how the brush lays them down and how a map keeps them.
// Pure picture: the rules never read it. No DOM and no three, so the tests and the server can load it.
//   map.ground = { key: text }: blocks of 32 x 32 points, one point every 25 field units (GP), key = column * 1000 + row of the block. A map without paint has no `ground`.
//   A point holds up to two materials with their share (0..63 each); what is left of the 63 is the sand of the map.
//   The text of a block: four rows of 1024 values (material 1, material 2, share 1, share 2), each value one character of ABC, followed by how often it repeats (none = once).
export const GP = 25, BLOCK = 32, SPAN = GP * BLOCK, FULL = 63;
const N = BLOCK * BLOCK, ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+,-.', AT = new Map([...ABC].map((c, i) => [c, i]));

/** The materials: [name in the code, de, en, photo it is made of (tools/ground-photos.mjs), field units one picture covers, mean colour, strength of its bumps, contrast, loose].
 *  loose: no pattern, so the picture may be mixed with itself turned round (nobody sees it repeat). The number of a material is its place here + 1 and stands in saved maps: only add at the end, at most 63. */
export const GROUNDS = [
  ['dune', 'Dünensand', 'Dune sand', 'coast_sand_01', 520, '#cfb283', 0.8, 0.8, 1], ['redSand', 'Roter Sand', 'Red sand', 'red_sand', 420, '#b06c46', 1.2, 1.3, 1], ['wetSand', 'Nasser Sand', 'Wet sand', 'damp_beach_sand', 460, '#83694a', 0.9, 1, 1], ['salt', 'Salzkruste', 'Salt crust', 'mud_cracked_dry_riverbed_002', 420, '#d6d0c3', 1.2, 1, 1],
  ['cracked', 'Rissiger Lehm', 'Cracked clay', 'mud_cracked_dry_03', 380, '#b28e62', 1, 1.1, 1], ['earth', 'Erde', 'Earth', 'brown_mud_dry', 360, '#755b3e', 0.9, 1, 1], ['mud', 'Schlamm', 'Mud', 'brown_mud_03', 380, '#54422f', 0.8, 1, 1], ['field', 'Ackerboden', 'Farm soil', 'farm_soil', 380, '#664a31', 1.2, 1.1, 1],
  ['gravel', 'Kies', 'Gravel', 'gravel_floor', 320, '#ab9474', 0.7, 0.9, 1], ['split', 'Dunkler Splitt', 'Dark chippings', 'gravel_stones', 340, '#5f5e5c', 1.2, 1.2, 1], ['pebbles', 'Flusskiesel', 'River pebbles', 'ganges_river_pebbles', 260, '#8b8378', 0.8, 0.95, 1], ['rubble', 'Schutt', 'Rubble', 'concrete_debris', 340, '#9a8a78', 1.2, 1.15, 1],
  ['rock', 'Heller Fels', 'Pale rock', 'rock_boulder_dry', 520, '#ae977a', 0.9, 0.9, 1], ['basalt', 'Dunkler Fels', 'Dark rock', 'dark_rock', 520, '#4d4a47', 1.4, 0.8, 1], ['grass', 'Gras', 'Grass', 'leafy_grass', 300, '#667542', 0.8, 1, 1], ['dryGrass', 'Trockenes Gras', 'Dry grass', 'withered_grass', 340, '#a48f63', 0.8, 1, 1],
  ['meadow', 'Karge Wiese', 'Sparse meadow', 'forrest_ground_01', 340, '#84835a', 1, 1, 1], ['moss', 'Moosboden', 'Mossy ground', 'sparse_grass', 320, '#4f5630', 0.9, 0.85, 1], ['forest', 'Laubboden', 'Leaf litter', 'forest_leaves_03', 320, '#66512f', 0.8, 0.9, 1], ['snow', 'Schnee', 'Snow', 'snow_02', 520, '#dfe3e6', 1, 0.45, 1],
  ['ash', 'Verbrannte Erde', 'Burned ground', 'burned_ground_01', 300, '#4b443f', 0.8, 0.95, 1], ['redClay', 'Roter Lehm', 'Red clay', 'muddy_tracks', 420, '#855238', 1.3, 1, 1], ['asphalt', 'Asphalt', 'Asphalt', 'road_damaged_clean', 420, '#55534f', 1.1, 1.3, 1], ['oldAsphalt', 'Rissiger Asphalt', 'Cracked asphalt', 'asphalt_02', 460, '#6b6963', 1, 1, 0],
  ['concrete', 'Beton', 'Concrete', 'concrete_floor_02', 460, '#98938a', 0.8, 0.8, 1], ['slabs', 'Betonpflaster', 'Concrete paving', 'concrete_pavement', 300, '#a09483', 1.1, 1.1, 0], ['cobble', 'Kopfstein', 'Cobblestone', 'cobblestone_floor_04', 260, '#8a8370', 0.8, 0.9, 0], ['brick', 'Klinker', 'Brick paving', 'brick_pavement_02', 260, '#8b6552', 1.1, 1.1, 0],
  ['terracotta', 'Terrakotta', 'Terracotta tiles', 'terracotta_floor_tiles', 260, '#a35f41', 1, 0.85, 0], ['flagstone', 'Naturstein', 'Flagstones', 'monastery_stone_floor', 340, '#948068', 1, 1, 0], ['planks', 'Alte Holzbohlen', 'Old planks', 'wood_planks_grey', 260, '#7b6c5b', 1, 1, 0], ['steel', 'Riffelblech', 'Tread plate', 'metal_plate', 140, '#6b6258', 1.2, 0.5, 0],
].map(([key, de, en, photo, size, tone, bump, contrast, loose], i) => ({ id: i + 1, key, de, en, photo, size, tone, bump, contrast, loose: !!loose }));

export const blockOf = (x, y) => Math.floor(x / SPAN) * 1000 + Math.floor(y / SPAN);
const empty = () => new Uint8Array(4 * N);
/** Text of a block -> its values (four rows of 1024), or null when it is none. */
export function unpack(text) {
  if (typeof text !== 'string') return null; const out = empty(); let n = 0;
  for (let i = 0; i < text.length;) {
    const v = AT.get(text[i++]); if (v === undefined) return null; let r = 0; while (i < text.length && text[i] >= '0' && text[i] <= '9' && r <= 4 * N) r = r * 10 + +text[i++];
    r ||= 1; if (n + r > 4 * N) return null; out.fill(v, n, n + r); n += r;
  }
  return n === 4 * N ? out : null;
}
export function pack(a) { let s = ''; for (let i = 0; i < 4 * N;) { let j = i + 1; while (j < 4 * N && a[j] === a[i]) j++; s += ABC[a[i]] + (j - i > 1 ? j - i : ''); i = j; } return s; }
/** The paint of a map as it may stand in a map of this size, or undefined: broken blocks, unknown materials and blocks outside fall away. */
export function cleanGround(g, w, h) {
  if (!g || typeof g !== 'object') return undefined; const out = {};
  for (const [key, text] of Object.entries(g)) {
    const k = +key, c = Math.floor(k / 1000), r = k % 1000; if (!Number.isInteger(k) || k < 0 || c * SPAN >= w || r * SPAN >= h) continue;
    const a = unpack(text); if (!a) continue; let any = false;
    for (let i = 0; i < N; i++) { for (const p of [0, 1]) { const m = p * N + i, s = m + 2 * N; if (a[m] > GROUNDS.length || !a[m] || !a[s]) a[m] = a[s] = 0; } if (a[2 * N + i] + a[3 * N + i] > FULL) a[3 * N + i] = FULL - a[2 * N + i]; if (!a[3 * N + i]) a[N + i] = 0; any ||= a[i] || a[N + i]; }
    if (any) out[k] = pack(a);
  }
  return Object.keys(out).length ? out : undefined;
}

/** How much of the brush arrives at distance d from its middle: 1 inside the hard part, then running out softly to the rim. Even the hardest rim is one point wide. */
export function falloff(d, radius, hard) { const inner = Math.min(radius * hard, radius - GP * 0.5), outer = Math.max(radius, inner + GP); if (d <= inner) return 1; if (d >= outer) return 0; const t = 1 - (d - inner) / (outer - inner); return t * t * (3 - 2 * t); }

/** One stroke of the brush, from pressing to letting go. id 0 takes paint away. to(x, y) goes on in a straight line and returns whether anything changed.
 *  A place takes the strongest touch of the stroke, not the sum: going to and fro does not make a soft rim hard. */
export function groundStroke(map, id, { radius, hard = 1, strength = 1, clip = null }) {
  const was = new Map(), mask = new Map(); let last = null;
  return { to(x, y) {
    const [ax, ay] = last ?? [x, y], dx = x - ax, dy = y - ay, l2 = dx * dx + dy * dy, R = radius + GP; last = [x, y]; let did = false;
    for (let c = Math.max(0, Math.floor((Math.min(x, ax) - R) / SPAN)); c * SPAN < Math.min(map.w, Math.max(x, ax) + R); c++) for (let r = Math.max(0, Math.floor((Math.min(y, ay) - R) / SPAN)); r * SPAN < Math.min(map.h, Math.max(y, ay) + R); r++) {
      const key = c * 1000 + r; let a = null, m = mask.get(key), o = was.get(key), hit = false;
      for (let j = 0; j < BLOCK; j++) for (let i = 0; i < BLOCK; i++) {
        const px = c * SPAN + (i + 0.5) * GP, py = r * SPAN + (j + 0.5) * GP; if (px > map.w || py > map.h || (clip && (px < clip[0] || py < clip[1] || px > clip[2] || py > clip[3]))) continue;
        const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0, f = falloff(Math.hypot(px - ax - t * dx, py - ay - t * dy), radius, hard) * strength; if (f <= 0) continue;
        if (!m) { mask.set(key, (m = new Float32Array(N))); was.set(key, (o = unpack(map.ground?.[key]) ?? empty())); }
        const n = j * BLOCK + i; if (f <= m[n]) continue; m[n] = f; a ??= unpack(map.ground?.[key]) ?? empty(); hit = mix(a, o, n, id, f) || hit;
      }
      if (!hit) continue; did = true; map.ground ??= {}; if (a.some((v) => v)) map.ground[key] = pack(a); else delete map.ground[key];
    }
    if (map.ground && !Object.keys(map.ground).length) delete map.ground;
    return did;
  } };
}
/** Point n: what lay there before the stroke (o), covered with material id to the share f. Two materials stay, the strongest. */
function mix(a, o, n, id, f) {
  const was = [a[n], a[N + n], a[2 * N + n], a[3 * N + n]]; let L = [[o[n], o[2 * N + n] * (1 - f)], [o[N + n], o[3 * N + n] * (1 - f)]].filter((q) => q[0] && q[1] > 0);
  if (id) { const q = L.find((e) => e[0] === id); if (q) q[1] += FULL * f; else L.push([id, FULL * f]); }
  if (L.length > 2) { const all = L.reduce((s, q) => s + q[1], 0); L = L.sort((p, q) => q[1] - p[1]).slice(0, 2); const kept = L[0][1] + L[1][1]; for (const q of L) q[1] *= all / kept; }
  L = L.map(([m, s]) => [m, Math.round(s)]).filter((q) => q[1] > 0).sort((p, q) => p[0] - q[0]); // in the order of the materials: neighbouring points look alike and the text stays short
  if (L.length === 2 && L[0][1] + L[1][1] > FULL) L[1][1] = FULL - L[0][1];
  a[n] = L[0]?.[0] ?? 0; a[N + n] = L[1]?.[0] ?? 0; a[2 * N + n] = L[0]?.[1] ?? 0; a[3 * N + n] = L[1]?.[1] ?? 0;
  return a[n] !== was[0] || a[N + n] !== was[1] || a[2 * N + n] !== was[2] || a[3 * N + n] !== was[3];
}
/** What lies at a place: [[material, share 0..1], …]. */
export function groundAt(map, x, y) {
  const a = unpack(map.ground?.[blockOf(x, y)]); if (!a) return []; const n = Math.floor((y % SPAN) / GP) * BLOCK + Math.floor((x % SPAN) / GP);
  return [0, 1].filter((p) => a[p * N + n]).map((p) => [a[p * N + n], a[(p + 2) * N + n] / FULL]);
}
