// base-oil.js - the oil field of the base yard, six upgrade levels (docs/packages/welt-stilsprache.md).
// L1 lattice derrick over a wellhead with blowout preventer, pump jack, tank, flow line, generator shed, drums.
// L2 second pump jack, big tank with stairs and rails, manifold with valves, flare stack with flame.
// L3 taller derrick with a travelling block on its cables, mud tank and pumps, separator, control cabin, pipe rack.
// L4 tank farm in a bund wall, loading station with a tanker truck on a fixed cycle, floodlight masts, third pump jack.
// L5 refinery on a second slab: distillation columns with walkways, pipe bridge, furnace with stack, cooling unit with fans, steam.
// L6 second derrick with its own block, two faceted sphere tanks, a taller flare, more pipework.
// buildOil({ P, g, A, tm, lv, S, mat, fx, machine }) - units of the old kit: x towards the barracks, y sideways, z up, pad 250 x 250,
// its top at z = 3.6. Static geometry goes into P (the caller flushes it); moving parts come through machine(make).
import * as THREE from 'three';
import { parts } from './model-parts.js';

const Z = 3.6;
const K = {
  CONC: '#a9a08a', CONC_D: '#8c846f', SAND: '#c6b68e', SAND_D: '#ab9a70',
  STEEL: '#868f94', STEEL_D: '#4f585d', DARK: '#2b3033', RUST: '#8a5230', DECK: '#6f777b',
  TANK: '#cfc5a6', TANK2: '#b0b6b0', YEL: '#d0a548', BRASS: '#c9993f', WOOD: '#8a6a3c',
  GLASS: '#3f6676', OLIVE: '#5b6146', REDP: '#8a3a2a', ROD: '#b8c0c4', LAMP: '#fff1c0', EARTH: '#b59a6e', EARTH_L: '#c4ae85',
};
const lerp = (a, b, u) => a + (b - a) * u;
const sm = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
const PI = Math.PI;

/** Helpers on top of any parts() collector; heights are relative to z0 (the pad top for static parts, 0 inside machine groups). */
const mk = (Q, z0) => ({
  bx: (x, y, L, W, z, h, col) => Q.box(x, y, L, W, z0 + z, h, col),
  bv: (x, y, L, W, z, h, col, b = 0.8) => Q.bev(x, y, L, W, z0 + z, h, col, b),
  tb: (p, q, r0, r1, col, n = 6) => Q.tube([p[0], p[1], z0 + p[2]], [q[0], q[1], z0 + q[2]], r0, r1, col, n),
  dc: (x, y, z, h, r, col, n = 8, r1 = r) => Q.disc(x, y, z0 + z, h, r, col, n, r1),
});

/** One faceted icosphere (80 faces) as tetrahedra to the centre: flat shaded triangles, no smooth sphere. */
function icoFaces() {
  const t = (1 + Math.sqrt(5)) / 2;
  let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const nrm = (p) => { const l = Math.hypot(...p); return p.map((c) => c / l); };
  v = v.map(nrm);
  const cache = new Map(), mid = (a, b) => {
    const key = a < b ? a + '_' + b : b + '_' + a;
    if (!cache.has(key)) { cache.set(key, v.length); v.push(nrm(v[a].map((c, i) => (c + v[b][i]) / 2))); }
    return cache.get(key);
  };
  const g = [];
  for (const [a, b, c] of f) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); g.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); }
  return g.map((tri) => tri.map((i) => v[i]));
}
const ICO = icoFaces();

export function buildOil({ P, g, A, tm, lv, S, mat, fx, machine }) {
  const { bx, bv, tb, dc } = mk(P, Z);

  // ---------- small shared helpers ----------
  const run = (pts, r, col, n = 6) => { for (let i = 0; i + 1 < pts.length; i++) tb(pts[i], pts[i + 1], r, r, col, n); }; // pipe polyline
  const valve = (x, y, z) => { bx(x, y, 3, 3, z, 4.5, K.STEEL_D); dc(x, y, z + 4.5, 0.6, 2.2, K.BRASS, 6); };
  const ladder = (x, y, z0, z1, ax = 0) => { // a vertical ladder on a wall, rungs across y (ax 0) or x (ax 1)
    for (const s of [-1.6, 1.6]) bx(ax ? x + s : x, ax ? y : y + s, 0.7, 0.7, z0, z1 - z0, K.STEEL);
    for (let z = z0 + 4; z < z1; z += 11) bx(x, y, ax ? 3.6 : 0.5, ax ? 0.5 : 3.6, z, 0.5, K.STEEL);
  };
  const stairs = (x, y, ang, z1, len, w = 5) => P.at(x, y, ang, 0, () => { // steps and yellow rails climbing along local +x
    const n = Math.max(4, Math.round(z1 / 3.8)), dx = len / n, dz = z1 / n;
    for (let i = 0; i < n; i++) bx(i * dx + dx / 2, 0, dx + 0.2, w, (i + 1) * dz - 0.6, 0.8, K.DECK);
    for (const s of [-1, 1]) {
      tb([0, s * w / 2, 0.8], [len, s * w / 2, z1 - 0.2], 0.7, 0.7, K.STEEL_D, 3);
      tb([0, s * (w / 2 + 0.4), 8], [len, s * (w / 2 + 0.4), z1 + 7], 0.4, 0.4, K.YEL, 3);
      for (const u of [0, 1]) tb([u * len, s * (w / 2 + 0.4), u * z1], [u * len, s * (w / 2 + 0.4), u * z1 + 7.2], 0.4, 0.4, K.YEL, 3);
    }
  });
  const ringRail = (x, y, z, r, col = K.YEL) => { // an octagonal handrail around a round walkway
    const pts = Array.from({ length: 8 }, (_, i) => [x + r * Math.cos(i * PI / 4), y + r * Math.sin(i * PI / 4)]);
    pts.forEach((p, i) => { const q = pts[(i + 1) % 8]; tb([p[0], p[1], z + 4.5], [q[0], q[1], z + 4.5], 0.35, 0.35, col, 3); if (i % 2 === 0) tb([p[0], p[1], z], [p[0], p[1], z + 4.5], 0.3, 0.3, col, 3); });
  };

  // a vertical storage tank, 8 flats: foundation, shell with a weld seam, team band, cone roof, vent, ladder
  const tank = (x, y, r, h, body, roof, ladderOn = true, weld = true, found = true) => {
    const b = found ? 1.5 : 0; // the shell sits on the foundation ring, or straight on the ground
    if (found) dc(x, y, 0, 1.5, r + 2, K.CONC_D, 8);
    dc(x, y, b, h, r, body, 8);
    if (weld) dc(x, y, b + h * 0.8, 0.8, r + 0.35, K.STEEL_D, 8);
    dc(x, y, b + h * 0.5 - 2, 4, r + 0.6, A, 8); // team band
    dc(x, y, b + h, 3.6, r + 0.3, roof, 8, r * 0.3);
    bx(x, y, 2.4, 2.4, b + h + 3.6, 2.2, K.STEEL);
    if (ladderOn) ladder(x + r + 1.4, y, b, h + b);
  };

  // ---------- lattice derrick: substructure with BOP, lattice tower, monkey board, ladder, crown with team colour ----------
  const derrick = (cx, cy, H, b0, b1, n, phase, withRack, light = false) => {
    const SH = 16, z0 = SH + 3, q = b0 + 4;
    // substructure: four concrete posts, diagonal braces, deck with a top rail
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) bx(cx + sx * q, cy + sy * q, 6, 6, 0, SH, K.CONC_D);
    for (const s of [-1, 1]) {
      tb([cx - q, cy + s * q, 2], [cx + q, cy + s * q, SH - 1], 0.9, 0.9, K.STEEL_D, 4);
      tb([cx + s * q, cy - q, 2], [cx + s * q, cy + q, SH - 1], 0.9, 0.9, K.STEEL_D, 4);
    }
    bx(cx, cy, 2 * q + 10, 2 * q + 10, SH, 3, K.DECK);
    const dr = q + 4.2;
    for (const s of [-1, 1]) { tb([cx - dr, cy + s * dr, z0 + 4.4], [cx + dr, cy + s * dr, z0 + 4.4], 0.35, 0.35, K.YEL, 3); tb([cx + s * dr, cy - dr, z0 + 4.4], [cx + s * dr, cy + dr, z0 + 4.4], 0.35, 0.35, K.YEL, 3); }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) tb([cx + sx * dr, cy + sy * dr, z0], [cx + sx * dr, cy + sy * dr, z0 + 4.4], 0.35, 0.35, K.YEL, 3);
    // wellhead and blowout preventer under the deck
    dc(cx, cy, 0, 2.2, 7, K.CONC, 8);
    tb([cx, cy, 2], [cx, cy, 7], 2.7, 2.7, K.STEEL, 6);
    if (!light) bx(cx, cy, 11, 8, 7, 5, K.REDP);                  // ram preventer
    if (!light) dc(cx, cy, 12, 4, 4.4, K.STEEL_D, 6);             // annular preventer
    tb([cx, cy, 16], [cx, cy, SH], 1.8, 1.8, K.STEEL, 6);
    if (!light) for (const s of [-1, 1]) { tb([cx, cy + s * 4, 9.5], [cx, cy + s * 11, 9.5], 1.3, 1.3, K.STEEL_D, 6); tb([cx, cy + s * 11.4, 9.5], [cx, cy + s * 12.2, 9.5], 2.6, 2.6, K.BRASS, 6); } // ram doors with handwheels
    // lattice tower: four legs, horizontal rings, diagonals (zigzag, crossed in the lowest panel)
    const bz = (u) => lerp(b0, b1, u), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const pt = (j, u) => [cx + C[j][0] * bz(u), cy + C[j][1] * bz(u), z0 + H * u];
    for (let j = 0; j < 4; j++) tb(pt(j, 0), pt(j, 1), 1.7, 1.1, K.STEEL, 6);
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      for (let j = 0; j < 4; j++) {
        if (i > 0) tb(pt(j, u), pt((j + 1) % 4, u), 0.7, 0.7, K.STEEL_D, 3);
        if (i < n) {
          const un = (i + 1) / n;
          tb(pt(j, u), pt((j + 1) % 4, un), 0.7, 0.7, K.STEEL_D, 3);
          if (i === 0) tb(pt((j + 1) % 4, u), pt(j, un), 0.7, 0.7, K.STEEL_D, 3);
        }
      }
    }
    // dead lines (cables) from the crown to the deck, the block runs between them
    const top = z0 + H;
    for (const s of [-1, 1]) tb([cx + s * 5, cy, top], [cx + s * 5, cy, z0], 0.4, 0.4, K.DARK, 3);
    // monkey board on the +x face
    const mu = 0.72, mb = bz(mu), mz = z0 + H * mu;
    if (!light) bx(cx + mb + 5, cy, 10, 2 * mb * 0.8 + 4, mz, 1.2, K.WOOD);
    if (!light) tb([cx + mb + 10, cy - mb * 0.8 - 2, mz + 4], [cx + mb + 10, cy + mb * 0.8 + 2, mz + 4], 0.35, 0.35, K.YEL, 3);
    if (!light) for (const s of [-1, 1]) tb([cx + mb + 10, cy + s * (mb * 0.8 + 2), mz], [cx + mb + 10, cy + s * (mb * 0.8 + 2), mz + 4], 0.35, 0.35, K.YEL, 3);
    if (withRack) for (const s of [-0.5, 0.5]) tb([cx + mb * 0.5, cy + s * mb, z0], [cx + mb * 0.5, cy + s * mb, mz + 14], 1, 1, K.TANK2, 6); // racked drill pipe stands
    // ladder on the -x face
    const lx0 = cx - b0 - 1.4, lx1 = cx - b1 - 1.4;
    for (const s of [-1.6, 1.6]) tb([lx0, cy + s, z0], [lx1, cy + s, z0 + H * 0.96], 0.35, 0.35, K.STEEL, 3);
    if (!light) for (let u = 0.06; u < 0.96; u += 34 / H) bx(lerp(lx0, lx1, u), cy, 0.5, 3.6, z0 + H * u, 0.5, K.STEEL);
    // crown: platform, team coloured crown block, sheaves, mast with flag
    bx(cx, cy, 2 * b1 + 6, 2 * b1 + 6, top, 2.2, K.DECK);
    bv(cx, cy, 14, 2 * b1 - 1, top + 2.2, 6, A, 1);
    for (const s of [-1, 1]) tb([cx + s * 5, cy - b1 * 0.55, top + 9.5], [cx + s * 5, cy + b1 * 0.55, top + 9.5], 3.2, 3.2, K.STEEL_D, 6);
    tb([cx + b1, cy + b1, top + 2], [cx + b1, cy + b1, top + 26], 0.7, 0.5, K.STEEL, 4);
    fx.flag(cx + b1, cy + b1, Z + top + 25, 16, 9, 0, phase);
    fx.blink(cx, cy, Z + top + 14, '#ff3b2a', phase);
    return { z0, top };
  };
  const blockMachine = (cx, cy, z0, top, ph) => machine((at) => { // the travelling block runs up and down between the cables
    const grp = new THREE.Group(); at.add(grp);
    const M = parts(S), m = mk(M, 0);
    m.bv(0, 0, 8, 14, 0, 9, K.YEL, 0.8);
    m.tb([0, -4, 5], [0, 4, 5], 2.9, 2.9, K.STEEL_D, 8);
    for (const s of [-1, 1]) m.bx(0, s * 7.4, 8, 1, 0, 9, A);
    m.tb([0, 0, 0], [0, 0, -7], 1.4, 0.9, K.STEEL_D, 6);
    for (const s of [-1, 1]) m.tb([0, s * 2.4, -1], [0, s * 2.4, -9], 0.5, 0.5, K.STEEL, 4);
    m.bx(0, 0, 3, 7, -11, 2, K.STEEL_D);
    M.flush(grp, mat);
    const lo = z0 + 20, hi = top - 22;
    return (t) => { const u = (((t + ph * 3.7) % 16) + 16) % 16 / 16; grp.position.set(cx * S, (Z + lerp(lo, hi, 0.5 - 0.5 * Math.cos(u * 2 * PI))) * S, cy * S); };
  });

  // ---------- level 7: the monument around the great derrick: red and gold bands, buttresses, gilded pylons, a star on the crown ----------
  function monument(top) {
    const GOLD = '#e0ae38', GOLD_D = '#a87c22', RED = '#a8281f', RED_D = '#771a14', STONE = '#8f8577';
    // a stepped red plinth with gilded edges round the well
    for (const [r, z, h, col] of [[62, 0, 3, STONE], [56, 3, 2.4, RED_D]]) for (const s of [-1, 1]) { bx(0, s * r, 2 * r, 7, z, h, col); bx(s * r, 0, 7, 2 * r, z, h, col); }
    for (const s of [-1, 1]) { bx(0, s * 56, 112, 1.4, 5.4, 1.2, GOLD); bx(s * 56, 0, 1.4, 112, 5.4, 1.2, GOLD); }
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      // flying buttress from a gilded pylon to the tower
      const px = sx * 56, py = sy * 56;
      bv(px, py, 13, 13, 0, 46, RED, 2); bx(px, py, 15, 15, 46, 3, GOLD); bx(px, py, 14, 14, 14, 2.4, GOLD_D);
      tb([px, py, 49], [px, py, 76], 4.6, 0.6, GOLD, 4);
      tb([px, py, 44], [sx * 33, sy * 33, 118], 2.6, 2.2, RED, 6); tb([px, py, 46], [sx * 33, sy * 33, 121], 0.9, 0.9, GOLD, 4);
      fx.pulse(px, py, Z + 80, 5, 12, '#ffae40', tm + sx + sy * 0.5);
      // gilded corner ribs up the whole tower
      tb([sx * 47, sy * 47, 0], [sx * 17.4, sy * 17.4, top - 6], 2.4, 1.6, GOLD, 6);
    }
    // two wide bands with galleries
    for (const u of [0.36, 0.68]) {
      const r = lerp(46, 16, u) + 5, z = top * u;
      for (const s of [-1, 1]) {
        bx(0, s * r, 2 * r, 3, z, 11, RED); bx(s * r, 0, 3, 2 * r, z, 11, RED);
        bx(0, s * r, 2 * r + 4, 4, z + 11, 1.8, GOLD); bx(s * r, 0, 4, 2 * r + 4, z + 11, 1.8, GOLD);
        bx(0, s * r, 2 * r + 4, 4, z - 1.8, 1.8, GOLD); bx(s * r, 0, 4, 2 * r + 4, z - 1.8, 1.8, GOLD);
        dc(s * (r + 1.8), 0, z + 2.5, 6, 3.4, GOLD, 4); dc(0, s * (r + 1.8), z + 2.5, 6, 3.4, GOLD, 4);
      }
      for (const [sx, sy] of [[-1, -1], [1, 1]]) fx.blink(sx * r, sy * r, Z + z + 17, '#ffd75a', u * 5 + sx);
    }
    // the crown: a golden drum, a spire and the red star
    dc(0, 0, top + 9, 9, 15, GOLD_D, 8); dc(0, 0, top + 18, 3, 17, GOLD, 8); dc(0, 0, top + 21, 12, 12, RED, 8, 7);
    tb([0, 0, top + 33], [0, 0, top + 58], 2.6, 1.2, GOLD, 6);
    const cz = top + 74, star = (i, r) => { const a = PI / 2 + (i * PI) / 5; return [Math.cos(a) * r, cz + Math.sin(a) * r]; };
    for (let i = 0; i < 5; i++) { // five points, each a flat wedge
      const tip = star(2 * i, 20), l = star(2 * i - 1, 8), r = star(2 * i + 1, 8);
      P.hull([[3.6, 0, Z + cz], [-3.6, 0, Z + cz], ...[tip, l, r].flatMap(([y, z]) => [[0.6, y, Z + z], [-0.6, y, Z + z]])], "#d9281e");
    }
    for (const s of [-1, 1]) dc(s * 3.6, 0, cz - 2.5, 5, 2.6, GOLD, 8);
    fx.blink(0, 0, Z + cz + 24, '#ff3b2a', 0.2);
    fx.pulse(0, 0, Z + cz, 14, 34, '#ff5a30', tm + 2.2);
  }

  // ---------- pump jack: static frame + two moving groups (walking beam with horsehead, crank with counterweights) ----------
  const PZ = 36, CZ = 13, GX = -26;
  const jack = (x, y, ang, ph) => {
    P.at(x, y, ang, 0, () => {
      bx(-8, 0, 84, 26, 0, 1.6, K.CONC);
      bx(GX, 0, 22, 14, 1.6, 13.4, K.OLIVE); bx(GX, 0, 12, 12, 15, 0.8, A);      // gearbox with team cap
      bx(-46, 0, 14, 9, 1.6, 9, K.DARK); tb([-44, 0, 8], [-33, 0, 8], 1.2, 1.2, K.STEEL_D, 4); // motor and belt guard
      bx(-46, 0, 3, 9.6, 10.6, 0.8, K.RUST);
      for (const s of [-1, 1]) for (const d of [-1, 1]) tb([d * 10, s * 5.5, 1.6], [0, s * 3, PZ - 3], 1.1, 0.8, K.STEEL, 4); // samson post
      bx(0, 0, 6, 12, PZ - 5.5, 5.5, K.DARK);
      dc(30, 0, 1.6, 4, 3.4, K.STEEL_D, 6); tb([30, 0, 5.6], [30, 0, 11], 1.7, 1.7, K.RUST, 6); // wellhead tree
      bx(30, 0, 4, 4, 11, 2.6, K.STEEL_D);
      tb([30, 0, 13.6], [30, 0, 22], 0.55, 0.55, K.ROD, 4);                           // polished rod
    });
    machine((at) => {
      const grp = new THREE.Group(); grp.position.set(x * S, Z * S, y * S); grp.rotation.y = -ang; at.add(grp);
      const beam = new THREE.Group(); beam.position.set(0, PZ * S, 0); grp.add(beam);
      const crank = new THREE.Group(); crank.position.set(GX * S, CZ * S, 0); grp.add(crank);
      const B = parts(S), b = mk(B, 0);
      b.bx(-3.5, 0, 48, 5, -2.5, 5, K.OLIVE);                                     // beam
      B.profile([[17, 2.5], [27, 3], [33, -4], [34, -10], [31, -16], [27, -16], [22, -6], [17, -2.5]], -2.8, 2.8, A); // horsehead
      b.bx(32, 0, 1.2, 4.4, -17, 0.8, K.BRASS);
      for (const s of [-1, 1]) b.tb([30, s * 1.8, -15], [30, s * 1.8, -23], 0.3, 0.3, K.DARK, 4); // bridle to the rod
      b.tb([GX, -8.5, -3], [GX, 8.5, -3], 0.9, 0.9, K.STEEL, 4);                      // equalizer
      for (const s of [-1, 1]) b.tb([GX, s * 8.5, -3], [GX, s * 8.5, -22.6], 0.7, 0.7, K.STEEL_D, 4); // pitman
      B.flush(beam, mat);
      const C = parts(S), c = mk(C, 0);
      c.tb([0, -9.5, 0], [0, 9.5, 0], 1.6, 1.6, K.STEEL, 6);
      for (const s of [-1, 1]) { c.bx(1.6, s * 8.5, 11, 2.2, -2.5, 5, K.STEEL_D); c.bx(-9.5, s * 8.5, 9, 2.8, -5, 10, A); }
      c.tb([5, -8.5, 0], [5, 8.5, 0], 0.8, 0.8, K.DARK, 6);
      C.flush(crank, mat);
      return (t) => { const c1 = (t / 6) * 2 * PI + ph * 1.3; beam.rotation.z = -0.2 * Math.sin(c1); crank.rotation.z = c1; };
    });
  };

  // =============================== LEVEL 1 ===============================
  // the derrick (levels 1 and 2: shorter, level 3 and up: taller with the block); well, jack, tank, shed, drums
  const tall = lv >= 3;
  const great = lv >= 7; // Krasny Vektor's last upgrade: the central derrick becomes a monument
  const D = great ? derrick(0, 0, 330, 46, 16, 7, tm, true) : derrick(0, 0, tall ? 170 : 112, 28, tall ? 12 : 11, tall ? 4 : 3, tm, tall);
  if (tall) blockMachine(0, 0, D.z0, D.top, tm);
  if (great) monument(D.top);
  run([[0, -6, 6], [0, -48, 6]], 1.5, K.RUST);                                              // wellhead to the tank
  jack(63, -52, PI, tm);
  run([[33, -52, 9], [33, -48, 6], [-72, -48, 6]], 1.5, K.RUST);                            // flow line to the tank
  for (const px of [20, -8, -36, -60]) bx(px, -48, 1.4, 1.4, 0, 5.2, K.STEEL_D);
  tank(-85, -48, 13, 26, K.TANK, K.STEEL, true, true, false);
  dc(-72, -48, 3, 3.4, 1.8, K.STEEL_D, 6);
  { // generator shed with exhaust, radiator and a fuel drum
    const sx = -62, sy = -24;
    bv(sx, sy, 22, 14, 0, 13, K.SAND, 1); bx(sx, sy, 23.6, 15.6, 13, 1, K.DARK); bx(sx, sy, 23.6, 15.6, 14, 0.5, A);
    bx(sx + 11.2, sy, 0.7, 6, 0, 9.5, K.STEEL_D);                                                // door
    for (const i of [-1, 0, 1]) bx(sx + i * 6, sy - 7.2, 3.6, 0.5, 5, 6, K.OLIVE);               // louvres
    bx(sx - 12.5, sy, 3, 10, 1, 9, K.OLIVE); bx(sx - 14.1, sy, 0.6, 8, 2.4, 6, K.DARK);          // radiator
    tb([sx + 5, sy + 3, 14.5], [sx + 5, sy + 3, 22], 1.1, 1.1, K.STEEL_D, 6); dc(sx + 5, sy + 3, 22, 1, 1.9, K.RUST, 6);
    dc(sx + 3, sy + 11, 0, 5, 2.5, K.RUST, 6); bx(sx + 3, sy + 11, 6.4, 6.4, 0, 0.8, K.CONC);
  }
  { // drums on a pallet
    bx(-100, -22, 14, 10, 0, 1.2, K.WOOD);
    [[-103, -24, K.RUST], [-100, -24, K.OLIVE], [-97, -24, K.RUST], [-100, -20, K.TANK2], [-97, -20, K.RUST]].forEach(([x, y, c]) => dc(x, y, 1.2, 5.4, 2.3, c, 6));
    bx(-98, -14, 8, 6, 0, 3, K.WOOD);
  }

  // =============================== LEVEL 2 ===============================
  if (lv >= 2) {
    jack(63, 52, PI, tm + 1);
    tank(-85, 60, 19, 38, K.TANK2, K.STEEL, false, true, false);
    stairs(-109, 38, PI / 2, 38, 26);
    bx(-106, 66, 7, 9, 37.4, 0.8, K.DECK);                                                        // landing onto the roof
    // manifold with valves between the jack line and the tank
    run([[33, 52, 9], [33, 56, 6], [-66, 56, 6]], 1.5, K.RUST);
    for (const px of [10, -22, -50]) bx(px, 56, 1.4, 1.4, 0, 5.2, K.STEEL_D);
    for (const px of [-12, -26, -40]) { valve(px, 56, 3); tb([px, 56, 6], [px, 48, 6], 1.1, 1.1, K.BRASS, 6); }
    run([[-42, 56, 6], [-42, -48, 6]], 1.5, K.BRASS);                                              // cross-over to the small tank
    for (const py of [30, 0, -30]) bx(-42, py, 1.4, 1.4, 0, 5.2, K.STEEL_D);
    // flare stack with flame and warning light
    const fh = lv >= 6 ? 140 : 95, fxp = 104, fyp = 112;
    bx(fxp, fyp, 16, 16, 0, 3, K.CONC_D, 1);
    tb([fxp, fyp, 3], [fxp, fyp, fh], 2.6, 1.5, K.STEEL, 6);
    tb([fxp, fyp, fh * 0.52], [fxp, fyp, fh * 0.52 + 4], 2.3, 2.3, A, 6);
    tb([fxp, fyp, fh - 4], [fxp, fyp, fh + 4], 2.2, 2.2, K.RUST, 6);
    for (const a of [0.4, 2.5, 4.6]) { tb([fxp, fyp, fh * 0.7], [fxp + 20 * Math.cos(a), fyp + 20 * Math.sin(a), 1], 0.3, 0.3, K.DARK, 4); bx(fxp + 20 * Math.cos(a), fyp + 20 * Math.sin(a), 3, 3, 0, 1.2, K.CONC); }
    tb([fxp - 22, fyp - 4, 7], [fxp - 4, fyp - 4, 7], 4.6, 4.6, K.TANK2, 8); bx(fxp - 14, fyp - 4, 4, 11, 0, 3, K.CONC); // knock-out drum
    tb([fxp - 4, fyp - 4, 7], [fxp, fyp, 7], 1, 1, K.RUST, 6);
    fx.pulse(fxp, fyp, Z + fh + 4, 7, 15, '#ffae40', tm);
    fx.blink(fxp, fyp, Z + fh * 0.52 + 6, '#ff3b2a', 1.1);
  }

  // =============================== LEVEL 3 ===============================
  if (lv >= 3) {
    // mud tank (hatches, agitators, walkway rail) and two mud pumps, standpipe to the derrick
    bv(-100, 10, 16, 44, 0, 9, K.SAND_D, 1); bx(-100, 10, 14, 42, 9, 0.8, K.DECK);
    for (const yy of [-6, 8, 22]) { bx(-100, yy, 6, 5, 9.8, 0.8, K.DARK); tb([-96, yy, 9.8], [-96, yy, 15], 0.7, 0.7, K.STEEL, 4); bx(-96, yy, 4, 3, 15, 2.4, A); }
    for (const s of [-1, 1]) tb([-107.4, 10 + s * 21, 10], [-107.4, 10 + s * 21, 14.5], 0.3, 0.3, K.YEL, 4);
    tb([-107.4, -11, 14.5], [-107.4, 31, 14.5], 0.3, 0.3, K.YEL, 4);
    for (const yy of [2, 16]) {
      bv(-72, yy, 14, 9, 0, 7, K.OLIVE, 0.8); bx(-72, yy, 10, 9.6, 7, 0.8, K.DARK);
      for (const i of [-1, 1]) tb([-72 + i * 3.6, yy, 7.8], [-72 + i * 3.6, yy, 12], 1.2, 1.2, K.STEEL, 6);
      tb([-79, yy, 3.5], [-107, yy, 3.5], 1.1, 1.1, K.RUST, 6);
    }
    run([[-65, 9, 6], [-34, 9, 6], [-34, 9, 5]], 1.5, K.RUST);
    tb([-65, 2, 8.5], [-65, 16, 8.5], 1.6, 1.6, K.BRASS, 6);
    tb([-31.4, 11, D.z0], [-lerp(28, 12, 0.8) - 2.4, 11, D.z0 + 170 * 0.8], 0.9, 0.9, K.RUST, 6); // standpipe
    // separator: horizontal vessel on saddles with nozzles, gauge ladder and a team band
    tb([-52, 26, 9], [-52, 52, 9], 6.5, 6.5, K.TANK2, 8); tb([-52, 20, 9], [-52, 26, 9], 3.4, 6.5, K.TANK2, 8); tb([-52, 52, 9], [-52, 58, 9], 6.5, 3.4, K.TANK2, 8);
    tb([-52, 36, 9], [-52, 40, 9], 7, 7, A, 8);
    for (const yy of [30, 48]) bx(-52, yy, 9, 3, 0, 4, K.CONC);
    tb([-52, 33, 15], [-52, 33, 21], 1.1, 1.1, K.STEEL_D, 6); tb([-52, 46, 15], [-52, 46, 19], 0.9, 0.9, K.BRASS, 6); valve(-52, 46, 19);
    // control cabin on a skid: windows, door, steps, roof unit with team stripe
    bx(72, -10, 30, 17, 0, 2, K.DARK); bv(72, -10, 26, 14, 2, 12, K.SAND, 1); bx(72, -10, 27.6, 15.6, 14, 0.8, K.DECK); bx(72, -10, 27.6, 15.6, 14.8, 0.8, A);
    for (const yy of [-14, -6]) bx(58.8, -10 + (yy + 10) * 0.9, 0.6, 5.4, 6.6, 5, K.GLASS);       // windows towards the derrick
    for (const xx of [64, 72, 80]) bx(xx, -2.7, 5.4, 0.6, 6.6, 5, K.GLASS);
    bx(85.2, -12, 0.7, 5, 2, 9, K.STEEL_D); bx(87, -12, 3, 6, 0, 2, K.CONC); bx(85.6, -12, 0.6, 3, 11, 1.4, K.YEL);
    bv(68, -10, 9, 7, 15.6, 5, K.OLIVE, 0.6); bx(68, -10, 7, 5, 20.6, 0.6, K.DARK);
    fx.blink(80, -10, Z + 17, '#ffb030', 0.6);
    // pipe rack with stacked drill pipes
    for (const xx of [50, 82]) { for (const s of [-1, 1]) bx(xx, 30 + s * 5.5, 1.4, 1.4, 0, 8.4, K.STEEL_D); bx(xx, 30, 1.6, 13, 8.4, 1, K.STEEL_D); }
    [[-4.2, 1.7], [0, 1.7], [4.2, 1.7], [-2.1, 4.9], [2.1, 4.9], [0, 8.1]].forEach(([yy, zz], i) => tb([48, 30 + yy, zz + 4], [84, 30 + yy, zz + 4], 1.5, 1.5, i % 3 === 2 ? A : K.STEEL, 6));
  }

  // =============================== LEVEL 4 ===============================
  if (lv >= 4) {
    jack(63, 84, PI, tm + 2);
    run([[33, 84, 9], [33, 87, 6], [-28, 87, 6], [-28, 56, 6]], 1.5, K.RUST);
    for (const px of [10, -14]) bx(px, 87, 1.4, 1.4, 0, 5.2, K.STEEL_D);
    // tank farm inside a low bund with a header and valves
    const bx0 = -93, bx1 = 30, by0 = -122, by1 = -72;
    for (const s of [by0, by1]) bx((bx0 + bx1) / 2, s, bx1 - bx0 + 3, 3, 0, 5, K.CONC);
    for (const s of [bx0, bx1]) bx(s, (by0 + by1) / 2, 3, by1 - by0, 0, 5, K.CONC);
    bx((bx0 + bx1) / 2, (by0 + by1) / 2, bx1 - bx0 - 3, by1 - by0 - 3, 0, 0.5, K.SAND_D);
    [-70, -30, 10].forEach((x, i) => {
      tank(x, -100, 17, 34, i === 1 ? K.TANK2 : K.TANK, K.STEEL, i === 1, false, false);
      tb([x, -83, 6], [x, -76.5, 6], 1.3, 1.3, K.RUST, 6);
    });
    run([[-70, -76.5, 6], [30, -76.5, 6]], 1.6, K.RUST);
    run([[30, -76.5, 6], [34, -76.5, 6], [34, -76.5, 25], [58, -76.5, 25]], 1.6, K.RUST);
    for (const px of [-50, -10]) bx(px, -76.5, 1.4, 1.4, 0, 5.2, K.STEEL_D);
    // loading station: gantry over the truck lane with a hose arm and a pump skid
    const gxp = 82;
    run([[58, -76.5, 25], [gxp, -76.5, 25]], 1.6, K.RUST);
    for (const yy of [-71, -112]) { bx(gxp, yy, 2.6, 2.6, 0, 26, K.STEEL_D); bx(gxp, yy, 6, 6, 0, 1, K.CONC); }
    tb([gxp, -71, 25], [gxp, -112, 25], 1.6, 1.6, K.RUST, 6);
    bx(gxp, -92, 3, 42, 26.6, 1.1, K.DECK); bx(gxp, -92, 3.6, 14, 27.7, 1.1, A);
    tb([gxp, -102, 25], [gxp, -102, 17], 1, 1, K.YEL, 6); bx(gxp, -102, 3, 3, 15.5, 1.6, K.STEEL_D);
    bv(70, -116, 10, 6, 0, 5, K.OLIVE, 0.8); tb([70, -116, 4], [gxp, -112, 4], 0.9, 0.9, K.RUST, 6);
    for (const [x, y] of [[88, -108], [88, -92]]) dc(x, y, 0, 6, 1.7, K.YEL, 6);                   // bollards
    bx(56, -92, 60, 0.5, 0.2, 0.3, K.YEL); bx(110, -92, 40, 0.5, 0.2, 0.3, K.YEL);                // lane marks
    // floodlight masts
    for (const [x, y, a] of [[108, -66, 3.6], [-108, -105, 0.7]]) {
      bx(x, y, 4, 4, 0, 1.2, K.CONC);
      tb([x, y, 1.2], [x, y, 56], 1.3, 0.8, K.STEEL, 6);
      P.at(x, y, a, 56, () => { bx(0, 0, 3, 14, 0, 5, K.DARK); for (const s of [-1, 1]) bx(1.7, s * 4.4, 0.8, 5, 1, 3, K.LAMP); });
    }
    machine((at) => { // the tanker truck: fixed cycle, drives in, is filled, turns round the bund corner and leaves
      const grp = new THREE.Group(); at.add(grp);
      const M = parts(S), m = mk(M, 0);
      m.tb([-20, 0, 12], [16, 0, 12], 7.2, 7.2, K.TANK2, 8); m.tb([16, 0, 12], [18.5, 0, 12], 7.2, 4.6, K.TANK2, 8); m.tb([-22.5, 0, 12], [-20, 0, 12], 4.6, 7.2, K.TANK2, 8);
      m.tb([-9, 0, 12], [-5, 0, 12], 7.7, 7.7, A, 8);                                              // team band
      m.dc(-2, 0, 19.4, 1.6, 2.2, K.STEEL_D, 6); m.bx(-14, 0, 38, 2, 5, 1, K.DARK);                // hatch, chassis frame
      m.bv(24, 0, 11, 12.4, 5, 12, K.OLIVE, 1.2); m.bx(28.4, 0, 0.7, 10, 11, 5, K.GLASS); m.bx(24, 0, 11.6, 13, 16.2, 0.8, A);
      m.bx(29.4, 0, 1.6, 12, 4.6, 1.6, K.DARK);
      for (const [wx, r] of [[-17, 4.2], [-8, 4.2], [24, 4.2]]) for (const s of [-1, 1]) m.tb([wx, s * 5.6, 4.2], [wx, s * 7.8, 4.2], r, r, K.DARK, 6);
      M.flush(grp, mat);
      const ARR = 175, STOP = 82, TURN = 46, LY = -102, OY = -82, R = 10, SEG1 = STOP - TURN, SEG2 = PI * R, SEG3 = ARR - TURN, LT = SEG1 + SEG2 + SEG3;
      return (t) => {
        const ph = (((t + tm * 7) % 26) + 26) % 26;
        let x, y, h;
        if (ph < 9) { const u = ph / 9; x = lerp(ARR, STOP, 1 - (1 - u) * (1 - u)); y = LY; h = PI; }
        else if (ph < 15) { x = STOP; y = LY; h = PI; }
        else if (ph < 25) {
          const u = (ph - 15) / 10, s = LT * u * u * (1.4 - 0.4 * u); // accelerates, ends fast
          if (s < SEG1) { x = STOP - s; y = LY; h = PI; }
          else if (s < SEG1 + SEG2) { const f = (s - SEG1) / R; x = TURN - R * Math.sin(f); y = LY + R - R * Math.cos(f); h = PI - f; }
          else { x = TURN + (s - SEG1 - SEG2); y = OY; h = 0; }
        } else { x = ARR; y = OY; h = 0; }
        grp.visible = ph < 25 && x < ARR - 0.5;
        grp.position.set(x * S, (Z + 0) * S, y * S); grp.rotation.y = -h;
      };
    });
  }

  // =============================== LEVEL 5 ===============================
  if (lv >= 5) {
    bx(-186, 0, 122, 250, -Z, Z - 0.6, K.EARTH); bx(-186, 0, 126, 254, -Z, 1.2, A); bx(-186, 0, 118, 240, -0.6, 0.6, K.EARTH_L); // second slab behind the site
    // distillation columns of three heights: skirt, shell, dome, team bands, walkway rings, ladder, vapour line
    const column = (x, y, r, h, body, ph, steam, rings) => {
      dc(x, y, 0, 5, r + 2.5, K.CONC_D, 8);
      dc(x, y, 5, h - 5, r, body, 8);
      dc(x, y, h, r * 0.9, r, body, 8, r * 0.3);
      dc(x, y, h * 0.34, 4, r + 0.6, A, 8); dc(x, y, h - 9, 3, r + 0.6, A, 8);
      if (rings.length > 1) dc(x, y, h * 0.5, 0.8, r + 0.35, K.STEEL_D, 8);
      for (const f of rings) { dc(x, y, h * f, 1, r + 5, K.DECK, 8); if (rings.length > 1) ringRail(x, y, h * f + 1, r + 4.6); }
      ladder(x + r + 1.4, y, 5, h * Math.max(...rings) + 1);
      if (rings.length > 1) { tb([x - r - 1.6, y, 8], [x - r - 1.6, y, h - 4], 1.1, 1.1, K.RUST, 6); tb([x - r - 1.6, y, h - 4], [x, y, h + r * 0.9 + 1.5], 1.1, 0.8, K.RUST, 6); }
      fx.blink(x, y, Z + h + r * 0.9 + 6, '#ff3b2a', ph);
      if (steam) fx.steam(x, y, Z + h + r * 0.9 + 4, ph);
    };
    column(-150, -75, 11, 105, K.TANK, 0.3, false, [0.7]);
    column(-196, -55, 14, 140, K.TANK2, 1.4, false, [0.58, 0.84]);
    column(-150, -30, 8, 78, K.TANK, 2.5, false, [0.7]);
    run([[-196, -55, 100], [-170, -55, 100], [-170, -75, 100], [-150, -75, 100]], 1.2, K.BRASS);   // vapour lines between the columns
    run([[-150, -30, 70], [-130, -30, 70], [-130, -75, 70], [-150, -75, 70]], 1.2, K.RUST);
    run([[-196, -40, 12], [-150, -40, 12], [-150, -30, 12]], 1.4, K.RUST);
    for (const px of [-180, -165]) bx(px, -40, 1.4, 1.4, 0, 11, K.STEEL_D);
    // pipe bridge to the site, on posts, with a tie-in at the end
    const bz = 38;
    for (const px of [-128, -84, -52]) { for (const s of [-1, 1]) { bx(px, s * 8, 2, 2, 0, bz, K.STEEL_D); } bx(px, 0, 2, 18, bz, 1.4, K.STEEL_D); }
    for (const [yy, c] of [[-3, K.RUST], [3, K.BRASS]]) tb([-150, yy, bz + 2.4], [-52, yy, bz + 2.4], 1.7, 1.7, c, 6);
    for (let px = -140; px < -52; px += 20) tb([px, -3, bz + 2.4], [px + 2.2, -3, bz + 2.4], 2.2, 2.2, A, 6);
    run([[-150, -3, bz + 2.4], [-150, -3, 12], [-150, -30, 12]], 1.7, K.RUST);
    tb([-52, 0, bz + 2.4], [-52, 0, 6], 1.7, 1.7, K.BRASS, 6); valve(-48, 0, 3); tb([-52, 0, 6], [-48, 0, 6], 1.5, 1.5, K.BRASS, 6);
    // furnace: firebox with burner ports, convection top, stack with team band and flame glow
    bv(-155, 10, 26, 22, 0, 18, K.RUST, 1.2); bx(-155, 10, 28, 24, 18, 1, K.DARK); bv(-155, 10, 20, 16, 19, 6, K.DECK, 0.8);
    for (const yy of [2, 10, 18]) bx(-141.8, yy, 0.7, 4.2, 4, 5, K.DARK);
    for (const yy of [2, 10, 18]) bx(-141.4, yy, 0.5, 2.4, 5.2, 2.6, '#ff9b3d');
    bx(-155, 10, 22, 0.7, 14, 3, A);
    tb([-163, 12, 25], [-163, 12, 80], 5, 3.4, K.TANK, 8); tb([-163, 12, 46], [-163, 12, 51], 5.4, 5.4, A, 8); tb([-163, 12, 79], [-163, 12, 82], 3.7, 3.7, K.DARK, 8);
    for (const z of [30, 60]) { dc(-163, 12, z, 0.8, 7.6, K.DECK, 8); }
    bx(-163, 12, 4, 4, 1, 24, K.STEEL_D);
    fx.pulse(-163, 12, Z + 82, 5, 11, '#ff9b3d', tm + 1.3);
    fx.blink(-163, 12, Z + 86, '#ff3b2a', 0.7);
    run([[-155, 10, 25], [-163, 10, 25]], 2, K.STEEL, 6);
    // cooling unit: plenum on legs with three fan shrouds, rotors, steam, header pipes
    for (const [px, py] of [[-222, -26], [-198, -26], [-222, 10], [-198, 10]]) bx(px, py, 2.6, 2.6, 0, 13, K.STEEL_D);
    bx(-210, -8, 28, 44, 13, 7, K.DECK); bx(-210, -8, 28.6, 44.6, 20, 0.8, K.STEEL_D);
    for (const [i, py] of [[0, -20], [1, -8], [2, 4]]) {
      dc(-210, py, 20.8, 3.4, 9.8, K.STEEL, 8); dc(-210, py, 24.2, 0.3, 8.6, K.DARK, 6);
      fx.rotor(-210, py, Z + 24.6, 16, 9 + i * 2, 'cross');
      if (i === 1) fx.steam(-210, py, Z + 26, tm + 0.6);
    }
    bx(-210, -8, 29, 1.6, 15.2, 1.6, A); bx(-210, 14.6, 29, 0.9, 14, 4, K.OLIVE);
    for (const yy of [8]) run([[-196, yy, 15], [-190, yy, 15], [-190, yy, 6], [-170, yy, 6]], 1.2, K.RUST);
    fx.blink(-196, 8, Z + 16, '#ff3b2a', 1.9);
  }

  // =============================== LEVEL 6 ===============================
  if (lv >= 6) {
    const D2 = derrick(-205, 85, 170, 28, 12, 4, tm + 1.7, false, true);
    blockMachine(-205, 85, D2.z0, D2.top, tm + 2);
    run([[-205, 79, 6], [-205, 58, 6], [-140, 58, 6]], 1.5, K.RUST);                                // well line towards the spheres
    // two faceted sphere tanks on legs: icosphere facets (80 flat triangles each), team belt, ladder, rails
    const sphere = (x, y, r, ph) => {
      const zc = 18 + r + 4, vs = [];
      for (let i = 0; i < 5; i++) { const a = (i + 0.5) * 2 * PI / 5, lx = x + (r * 0.62) * Math.cos(a), ly = y + (r * 0.62) * Math.sin(a); tb([lx, ly, 0], [x + r * 0.45 * Math.cos(a), y + r * 0.45 * Math.sin(a), zc - r * 0.62], 1.4, 1.2, K.STEEL_D, 4); }
      
      const seen = new Set();
      for (const tri of ICO) for (const [a, b, c] of tri) { const key = [a, b, c].map((q) => q.toFixed(4)).join(); if (!seen.has(key)) { seen.add(key); vs.push([x + a * r, y + b * r, Z + zc + c * r]); } }
      P.hull(vs, K.TANK);                                                   // the 42 corners of an icosphere: 80 flat facets
      dc(x, y, zc - 2.2, 4.4, r * 0.96 + 0.8, A, 8);                        // team belt round the equator
      bx(x, y, 2.4, 2.4, zc + r - 1, 5, K.STEEL_D);
      fx.blink(x, y, Z + zc + r + 7, '#ff3b2a', ph);
    };
    sphere(-148, 62, 22, 0.8); sphere(-148, 104, 22, 2.2);
    run([[-148, 62, 18], [-148, 83, 5], [-148, 104, 18]], 1.4, K.BRASS);
    run([[-148, 83, 5], [-130, 83, 5]], 1.4, K.BRASS);
    // more pipework: a rack along the slab edge to the site and a feed from the columns
    for (const yy of [-90, 0, 90]) { bx(-129, yy, 2, 8, 0, 6, K.STEEL_D); }
    for (const [oy, c] of [[-1.6, K.RUST], [1.6, K.BRASS], [0, K.STEEL]]) tb([-129, -108 + oy, 7 + oy * 0.3], [-129, 108 + oy, 7 + oy * 0.3], 1.1, 1.1, c, 6);
    run([[-129, 62, 7], [-148, 62, 7]], 1.1, K.RUST);
    run([[-150, -75, 6], [-129, -75, 6]], 1.2, K.BRASS);
  }
}
