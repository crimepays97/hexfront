// base-front.js - the front of every base, one for each faction (Bene 22.12.2026). It replaces the army camp in the style of an Iraq forward base
// (desert-barracks.js, which stays for games without a faction: menu, tutorial) with a front that fits the faction's own buildings (base-hq.js, base-works-alt.js):
//   aegis   Terra Firma    a modern western base: glass and white concrete, flag row, solar car ports, curved hangars, radomes, modular housing
//   krasny  Krasny Vektor  an oil-and-gas PMC compound: panel-block barracks, glass drums, pipe racks, flare stack, red stars, wire
//   cartel  Drogenkartell  a luxury hacienda estate: arcades, terracotta, pool court, bell tower, gold gate, sports cars and SUVs
//   freedom Rebellen       an improvised shanty fort: corrugated huts, tunnel mounds, tyre walls, wrecks, technicals, scaffold towers
//   aurora  AURORA         a black site: dark monoliths, radomes, server halls with cyan light, dish field, drone pads, scanner gate
// Scenery only (no obstacle, no hit box). Units are the kit units of desert-barracks.js: a soldier is 35 tall, a door 42, a storey 58, a tank 115 x 50 x 38.
// k = kit of models3d.js (box, cyl, prism, pyr; the prism ridge runs along y), x points to the field, y along the line, z up.
// Every compound is fn(k, c, y, L, r): c = { B back, w, h, A team colour, fx, f front line }, y its middle, L its length, r the random stream.

function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const pick = (r, a) => a[Math.floor(r() * a.length)];

// ---------- shared small parts ----------
const post = (k, x, y, z, h, col = '#4a4a44', r = 1.2) => k.cyl(x, y, r, z, h, col);
const fence = (k, x, y0, y1, z, h, col = '#5a5e60') => { // chain-link fence: posts, a top rail and a mid rail
  const len = Math.abs(y1 - y0), n = Math.max(1, Math.round(len / 22)), ym = (y0 + y1) / 2;
  for (let i = 0; i <= n; i++) post(k, x, y0 + ((y1 - y0) * i) / n, z, h, col, 0.9);
  k.box(x, ym, 0.8, len, z + h - 1, 1, col); k.box(x, ym, 0.5, len, z + h * 0.5, 0.6, col); k.box(x, ym, 0.3, len, z + 1, 0.5, col);
};
const palm = (k, x, y, h, leaf = '#4f7f3a', bark = '#7a6044') => {
  for (let i = 0; i < 4; i++) k.cyl(x + i * h * 0.02, y, 2.6 - i * 0.3, 2 + (h / 4) * i, h / 4 + 0.4, bark);
  const tx = x + h * 0.08, tz = 2 + h;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, dx = Math.cos(a), dy = Math.sin(a); k.box(tx + dx * 9, y + dy * 9, 20, 3.4, tz - 1, 1.4, leaf, a); k.box(tx + dx * 21, y + dy * 21, 14, 3, tz - 7, 1.2, leaf, a); }
  k.cyl(tx, y, 2.4, tz - 3, 3.5, '#6b512c');
};
const win = (k, x, y, z, ww, wh, col) => k.box(x + 0.5, y, 1.2, ww, z, wh, col); // a flat window on a wall that faces the field
const rows = (k, x, y, W, z, nr, nc, ww, wh, pz, col, mull = null) => { // a grid of windows over a wall front
  for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) win(k, x, y - W / 2 + (W / nc) * (j + 0.5), z + i * pz, ww, wh, col);
  if (mull) for (let j = 0; j <= nc; j++) k.box(x + 0.7, y - W / 2 + (W / nc) * j, 1.4, 1.6, z - 1, nr * pz, mull);
};
const car = (k, x, y, col, o = {}) => { // a car / pickup of about 50 x 22, driving along x (v: along y)
  const { v = false, L = 50, W = 22, hh = 11, cab = '#27313a', pickup = false } = o, m = (dx, dy, l, w) => (v ? [x + dy, y + dx, w, l] : [x + dx, y + dy, l, w]);
  k.box(...m(0, 0, L, W), 3, hh, col);
  if (pickup) { k.box(...m(L * 0.18, 0, L * 0.4, W - 2), 3 + hh, 7, col); k.box(...m(-L * 0.24, 0, L * 0.46, W - 3), hh - 1, 5, col); } else k.box(...m(-L * 0.06, 0, L * 0.52, W - 3), 3 + hh, 9, cab);
  for (const dx of [-L * 0.32, L * 0.32]) for (const s of [-1, 1]) k.box(...m(dx, s * (W / 2 - 1), 9, 3), 2, 8.5, '#1a1a18');
  k.box(...m(L / 2, 0, 1, W - 4), 6, 3, '#2a2a28'); for (const s of [-1, 1]) k.box(...m(L / 2 - 0.2, s * (W / 2 - 3.5), 1, 4), 8.5, 2.5, '#f1e6b0');
};
const flagPole = (k, c, x, y, h, ph, len = 34, hgt = 20, col = '#aab0b3') => { k.cyl(x, y, 1.3, 2, h, col); k.cyl(x, y, 2.2, 2, 3, '#4a4a44'); c.fx.flag(x, y, h - 4, len, hgt, -Math.PI / 2, ph); k.cyl(x, y, 1.8, h, 2.5, '#d3a93e'); };
const lamp = (k, x, y, h = 46, col = '#4a4a44') => { k.cyl(x, y, 1.3, 2, h, col); k.box(x + 3, y, 8, 3.4, h, 1.8, col); k.box(x + 5, y, 4, 2.6, h - 1.4, 1.2, '#f0e8b8'); };
const barrel = (k, x, y, col, z = 2, hh = 17) => { k.cyl(x, y, 5.5, z, hh, col); k.cyl(x, y, 5.8, z + hh * 0.3, 1.1, '#2a2620'); k.cyl(x, y, 5.8, z + hh * 0.68, 1.1, '#2a2620'); };
const crate = (k, x, y, s, z, col, da = 0) => { k.box(x, y, s, s * 1.1, z, s, col, da); k.box(x, y, s + 0.8, s * 1.1 + 0.8, z + s - 2.2, 2.2, '#b39668', da); };
const tyre = (k, x, y, z = 2, col = '#26241f') => { k.cyl(x, y, 8, z, 5, col); k.cyl(x, y, 4, z + 5, 0.6, '#3a3834'); };
const dishOn = (k, x, y, z, r, col = '#e6e2d4') => { k.cyl(x, y, 1.6, z, 8, '#6b6f72'); k.cyl(x, y, r, z + 8, 1.6, col); k.cyl(x, y, r * 0.5, z + 9.6, 1.2, '#c8c2b0'); k.cyl(x, y, 0.6, z + 10, 6, '#4a4a44'); };
const lattice = (k, x, y, h, w0, col = '#6b6f72') => { // a lattice mast: four legs that narrow, with cross bars
  const n = Math.max(2, Math.round(h / 22));
  for (let i = 0; i < n; i++) { const w = w0 * (1 - (i / n) * 0.7), z = 2 + (h / n) * i, hh = h / n + 0.6; for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.box(x + (sx * w) / 2, y + (sy * w) / 2, 1.4, 1.4, z, hh, col); k.box(x, y, w, 1, z + hh * 0.5, 0.9, col); k.box(x, y, 1, w, z + hh * 0.5 + 3, 0.9, col); }
  k.cyl(x, y, 0.7, 2 + h, 18, col);
};
const bags = (k, x, y, L, W, z = 2, col1 = '#b9a679', col2 = '#a8956a') => { // three courses of sandbags in a bond
  const along = W >= L, len = along ? W : L, n = Math.max(1, Math.round(len / 15)), step = len / n;
  for (let c = 0; c < 3; c++) for (let i = 0; i < n - (c % 2); i++) {
    const o = -len / 2 + step * (i + 0.5 + (c % 2) * 0.5), bl = step + 1.6, bw = (along ? L : W) - c * 1.2 + 1, col = (i + c) % 2 ? col1 : col2, w = Math.sin(i * 12.9 + c * 4.1 + x + y);
    along ? k.bag(x + w * 0.7, y + o, bw, bl, z + c * 6.9, 8.6, col, w * 0.07) : k.bag(x + o, y + w * 0.7, bl, bw, z + c * 6.9, 8.6, col, w * 0.07);
  }
};

// =====================================================================================================================
// TERRA FIRMA (aegis): a modern western base
// =====================================================================================================================
const AE = { CON: '#cfd2d3', CON2: '#b3b8ba', WHT: '#ecebe4', GLS: '#4f7fa6', GLS2: '#86aecb', STL: '#868f94', DRK: '#2f373d', LAWN: '#6c8a4c', LAWN2: '#587640', ASPH: '#62666a', OLV: '#6f7452', SOL: '#1f3550', TAN: '#b8a77c' };
const aeLawn = (k, x, y, L, W) => { k.box(x, y, L, W, 2, 0.9, AE.LAWN); k.box(x + 3, y - W * 0.2, L * 0.5, W * 0.3, 2.9, 0.4, AE.LAWN2); };
const aeTruck = (k, x, y, col, v = false) => { // a boxy military truck, 80 long
  const m = (dx, dy, l, w) => (v ? [x + dy, y + dx, w, l] : [x + dx, y + dy, l, w]);
  k.box(...m(24, 0, 26, 34), 5, 24, col); k.box(...m(31, 0, 5, 30), 17, 10, '#27313a'); k.box(...m(-14, 0, 54, 36), 5, 30, AE.OLV); k.box(...m(-14, 0, 56, 38), 33, 2, AE.CON2);
  for (const dx of [-34, -8, 26]) for (const s of [-1, 1]) k.box(...m(dx, s * 18, 16, 6), 2, 15, '#1a1a18');
};
const aeApc = (k, x, y, A, v = false) => { // an eight-wheeled armoured carrier, 70 x 30
  const m = (dx, dy, l, w) => (v ? [x + dy, y + dx, w, l] : [x + dx, y + dy, l, w]);
  k.box(...m(0, 0, 70, 28), 6, 18, AE.OLV); k.box(...m(14, 0, 36, 24), 24, 5, '#5a6046'); k.box(...m(-10, 0, 16, 16), 29, 7, '#4a5038'); k.box(...m(8, 0, 22, 2.4), 32, 2.4, '#26241f'); k.box(...m(-30, 0, 3, 24), 14, 4, A);
  for (const dx of [-24, -8, 8, 24]) for (const s of [-1, 1]) k.box(...m(dx, s * 15, 11, 3.5), 2, 11, '#1a1a18');
};
const AEGIS = [
  function gatehouse(k, c, y, L) { // corner: a gate with barrier, a glass watch tower, a row of flags and jersey barriers
    const tx = c.f - 40;
    k.box(tx, y, 36, 36, 2, 84, AE.CON); k.box(tx, y, 40, 40, 86, 3, AE.WHT); k.box(tx + 0.3, y, 33, 33, 89, 26, AE.GLS); k.box(tx, y, 42, 42, 115, 3, AE.WHT);
    for (const s of [-1, 1]) { k.box(tx + 17, y + s * 11, 1, 1.4, 89, 26, AE.WHT); } k.box(tx + 18.4, y, 1, 4, 20, 22, A_(c)); k.box(tx + 18.6, y, 0.6, 20, 56, 20, AE.GLS2);
    k.cyl(tx, y, 1, 118, 22, AE.STL); k.box(tx + 3, y, 6, 1.6, 135, 1.6, AE.STL); c.fx.blink(tx, y, 142, '#ff5a3a', 1);
    k.box(c.f - 10, y + L * 0.22, 8, 52, 2, 1.2, AE.ASPH); k.box(c.f - 8, y + L * 0.22 - 28, 5, 5, 2, 12, AE.STL); // barrier arm with red and white bands
    for (let i = 0; i < 6; i++) k.box(c.f - 8, y + L * 0.22 - 22 + i * 9, 3, 4.5, 14, 2.4, i % 2 ? '#ffffff' : '#c0392b');
    for (let i = -1; i <= 1; i++) flagPole(k, c, c.B + 70, y - L * 0.3 + i * 36, 96, i + 1.2);
    for (let i = 0; i < 4; i++) { k.prism(c.f - 26, y - L * 0.42 + i * 15, 10, 10, 2, 9, AE.CON2); }
    aeLawn(k, c.B + 54, y - L * 0.3, 40, 150); lamp(k, c.f - 16, y - L * 0.44, 52); lamp(k, c.f - 16, y + L * 0.44, 52);
    car(k, c.f - 34, y + L * 0.1, AE.TAN, { v: false }); fence(k, c.B + 6, y - L * 0.45, y + L * 0.45, 2, 20);
  },
  function glassSlab(k, c, y, L) { // a three-storey glass slab with white ends, roof plant and a canopy
    const hw = c.f - c.B - 60, hx = c.B + hw / 2 + 6, W = L * 0.82, fr = hx + hw / 2;
    k.box(hx, y, hw, W, 2, 174, AE.GLS); k.box(hx, y, hw + 3, 14, 2, 178, AE.WHT, 0); for (const s of [-1, 1]) k.box(hx, y + s * (W / 2 - 3), hw + 3, 14, 2, 178, AE.WHT);
    for (let i = 1; i < 3; i++) k.box(hx, y, hw + 2, W + 2, 2 + i * 58 - 2, 4, AE.WHT); k.box(hx, y, hw + 5, W + 5, 176, 5, AE.CON);
    for (let j = 1; j < 9; j++) k.box(fr + 0.7, y - W / 2 + (W / 9) * j, 1.4, 1.6, 2, 174, AE.WHT); // mullions
    for (let i = 0; i < 3; i++) k.box(fr + 0.4, y, 0.8, W - 34, 14 + i * 58, 30, AE.GLS2);
    k.box(fr + 9, y, 18, 70, 46, 3, AE.WHT); for (const s of [-1, 1]) post(k, fr + 16, y + s * 31, 2, 46, AE.STL, 1.6); k.box(fr + 0.6, y, 2, 26, 2, 40, AE.DRK); // canopy and doors
    k.box(hx - 8, y - W * 0.2, 36, 56, 181, 14, AE.CON2); k.box(hx + 6, y + W * 0.25, 26, 30, 181, 10, AE.CON2); dishOn(k, hx - 20, y + W * 0.28, 181, 9); lattice(k, hx - 28, y - W * 0.38, 60, 8, AE.STL);
    k.box(fr + 1.6, y + W * 0.34, 0.8, 46, 150, 10, A_(c));
    aeLawn(k, c.f - 14, y, 20, W - 10); for (const s of [-1, 1]) palm(k, c.f - 12, y + s * W * 0.43, 46);
  },
  function hangar(k, c, y, L, r) { // a curved-roof hangar built from steps, a carrier and a truck in front
    const hx = c.B + 56, hl = 100, W = L * 0.78, n = 9;
    for (let i = 0; i < n; i++) { const a = (i / n) * 1.45, wy = W * Math.cos(a), z = 2 + 74 * Math.sin(a), dz = 74 * (Math.sin(((i + 1) / n) * 1.45) - Math.sin(a)) + 0.6; k.box(hx, y, hl, wy, z, dz, i % 2 ? AE.CON : AE.WHT); }
    k.box(hx, y, hl + 4, W * 0.34, 74, 5, AE.STL); k.box(hx + hl / 2 + 0.6, y, 1.4, W * 0.7, 2, 56, AE.DRK); // door opening
    for (let j = -3; j <= 3; j++) k.box(hx + hl / 2 + 1.6, y + j * W * 0.1, 1, 1.4, 2, 56, AE.STL);
    for (let i = 0; i < 4; i++) k.box(hx - 22 + i * 22, y, 6, W * (0.98 - i * 0.02), 2, 3, AE.CON2); // concrete ribs
    aeApc(k, c.f - 40, y - L * 0.18, c.A); aeTruck(k, c.f - 40, y + L * 0.22, AE.OLV); k.box(c.f - 8, y, 4, L * 0.7, 2, 0.6, '#d6d6a8'); // paint line
    for (const s of [-1, 1]) barrel(k, c.B + 8, y + s * W * 0.46, '#4d6a8a');
  },
  function solarPort(k, c, y, L, r) { // car ports with solar panels over parked cars
    const x0 = c.B + 34, depth = 120;
    for (const dy of [-0.3, 0.3]) {
      const cy = y + L * dy, W = L * 0.36;
      for (const s of [-1, 1]) for (const dx of [0, depth]) post(k, x0 + dx - depth / 2 + 6, cy + s * (W / 2 - 3), 2, 34, AE.STL, 1.4);
      k.prism(x0, cy, depth + 14, W, 36, 14, AE.SOL, Math.PI / 2); for (let j = 1; j < 6; j++) k.box(x0, cy - W / 2 + (W / 6) * j, depth + 12, 0.6, 49.6, 0.5, '#5a7fb0'); // panel gaps
      k.box(x0, cy, depth + 4, W + 2, 2, 0.8, AE.ASPH);
      for (let i = 0; i < 3; i++) car(k, x0 + (i - 1) * 34, cy + (i % 2 ? -1 : 1) * 4, pick(r, [AE.WHT, AE.OLV, AE.TAN, '#5d6e7a']), { v: true, L: 44, W: 20 });
    }
    lamp(k, c.f - 10, y, 52); lamp(k, c.f - 10, y - L * 0.45, 52); lamp(k, c.f - 10, y + L * 0.45, 52);
  },
  function comms(k, c, y, L) { // three radomes on plinths, a dish and modular containers
    for (let i = 0; i < 3; i++) {
      const cx = c.B + 54 + (i % 2) * 26, cy = y - L * 0.3 + i * L * 0.3, R = 26 - i * 2;
      k.cyl(cx, cy, R + 4, 2, 10, AE.CON); for (let j = 0; j < 8; j++) { const a = (j / 8) * 1.5708, a1 = ((j + 1) / 8) * 1.5708; k.cyl(cx, cy, R * Math.cos(a), 12 + R * Math.sin(a), R * (Math.sin(a1) - Math.sin(a)) + 0.3, AE.WHT); }
      k.cyl(cx, cy, 1, 12 + R, 8, AE.STL);
    }
    for (let i = 0; i < 2; i++) { const bx = c.f - 40, by = y - L * 0.2 + i * L * 0.4; k.box(bx, by, 60, 24, 2, 26, AE.WHT); k.box(bx, by, 62, 24, 17, 3.4, AE.GLS); k.box(bx + 30.4, by, 0.8, 8, 2, 20, AE.DRK); k.box(bx + 8, by, 14, 12, 28, 8, AE.CON2); }
    dishOn(k, c.f - 30, y + L * 0.02, 2, 13); lattice(k, c.B + 14, y + L * 0.42, 100, 10, AE.STL); c.fx.blink(c.B + 14, y + L * 0.42, 206, '#ff4a2a', 0);
  },
  function modular(k, c, y, L, r) { // modular housing: two storeys of white container units with a walkway
    const hx = c.B + 62, hl = 92, W = L * 0.82;
    for (let f = 0; f < 2; f++) { k.box(hx, y, hl, W, 2 + f * 30, 28, f ? AE.CON : AE.WHT); k.box(hx + hl / 2 + 0.6, y, 1.4, W - 6, 2 + f * 30 + 25, 3, A_(c)); }
    for (let f = 0; f < 2; f++) for (let j = 0; j < 6; j++) { const yy = y - W / 2 + (W / 6) * (j + 0.5); k.box(hx + hl / 2 + 5, yy - 9, 1.2, 2.4, 2 + f * 30, 20, AE.STL); win(k, hx + hl / 2 + 5, yy + 4, 8 + f * 30, 10, 11, AE.GLS); k.box(hx + hl / 2 + 5.4, yy - 4, 1.4, 11, 2 + f * 30, 24, j % 2 ? AE.DRK : AE.STL); } // doors and windows
    k.box(hx + hl / 2 + 6, y, 10, W + 4, 32, 1.6, AE.STL); k.box(hx + hl / 2 + 11, y, 1, W + 4, 38, 7, AE.STL); for (let j = 0; j <= 12; j++) post(k, hx + hl / 2 + 11, y - W / 2 - 2 + ((W + 4) / 12) * j, 33, 8, AE.STL, 0.6);
    for (let i = 0; i < 8; i++) k.box(hx + hl / 2 + 14 + i * 3, y + W * 0.46 + 4, 3, 12, 2 + i * 3.8, 1.6, AE.CON2); // outside stair
    for (let j = 0; j < 4; j++) k.box(hx - 14, y - W * 0.36 + j * W * 0.24, 12, 14, 62, 9, AE.CON2); // roof units
    aeLawn(k, c.f - 14, y, 22, W); for (const s of [-1, 0, 1]) bench(k, c.f - 12, y + s * W * 0.27); palm(k, c.f - 12, y - W * 0.47, 42); palm(k, c.f - 12, y + W * 0.47, 38);
  },
  function motorPool(k, c, y, L, r) { // a fuel farm with white tanks and a motor pool
    for (let i = 0; i < 3; i++) { const cx = c.B + 30, cy = y - L * 0.32 + i * L * 0.18; k.cyl(cx, cy, 18, 2, 42, AE.WHT); k.cyl(cx, cy, 19, 40, 3, AE.CON2); k.cyl(cx, cy, 8, 45, 5, AE.STL); k.box(cx + 18, cy, 3, 4, 2, 44, AE.STL); }
    k.box(c.B + 30, y - L * 0.14, 44, L * 0.6, 0, 3, AE.CON2);
    aeTruck(k, c.f - 52, y + L * 0.1, AE.TAN, true); aeApc(k, c.f - 52, y + L * 0.3, c.A, true); aeApc(k, c.f - 52, y - L * 0.1, c.A, true); aeTruck(k, c.f - 100, y + L * 0.1, AE.OLV, true);
    fence(k, c.f - 6, y - L * 0.46, y + L * 0.46, 2, 22); for (let i = 0; i < 3; i++) barrel(k, c.B + 80, y - 30 + i * 10, pick(r, ['#4d6a8a', '#7a7752', '#b8b6a8']));
  },
];
const bench = (k, x, y) => { k.box(x, y, 6, 22, 9, 1.6, '#8a6a3c'); for (const s of [-1, 1]) k.box(x, y + s * 9, 5, 2, 2, 7, '#4a4a44'); };
function A_(c) { return c.A; }

// =====================================================================================================================
// KRASNY VEKTOR: an oil-and-gas security company compound
// =====================================================================================================================
const KR = { PAN: '#a8aaa6', PAN2: '#8f9490', PAN3: '#b8b9b2', RED: '#b02a2a', OLV: '#55603f', BLU: '#4a5e72', GLS: '#5f7f96', GLS2: '#9fb8c6', STL: '#6b7378', DRK: '#262a2c', PIPE: '#7a8085', YEL: '#c9a52c', SNOW: '#dfe3e4' };
const krStar = (k, x, y, z, s = 14) => { k.box(x, y, 1.6, s, z, s, KR.RED); k.box(x + 0.4, y, 1.6, s * 0.36, z + s * 0.32, s * 0.36, '#e8d27a'); k.box(x + 0.4, y, 1.6, s * 0.7, z + s * 0.42, s * 0.14, '#e8d27a'); };
const krWire = (k, x, y0, y1, z = 2) => { const len = Math.abs(y1 - y0); for (let i = 0; i <= Math.round(len / 24); i++) k.box(x, y0 + (i * 24 * Math.sign(y1 - y0)), 1, 1, z, 14, '#3a3a34'); for (let i = 0; i < 4; i++) k.cyl(x - 1, (y0 + y1) / 2 + (i - 1.5) * len * 0.2, 4, z + 14, 1.6, '#4a4a44'); k.box(x, (y0 + y1) / 2, 0.5, len, z + 14, 0.6, '#4a4a44'); };
const krTruck = (k, x, y, col, v = false) => { const m = (dx, dy, l, w) => (v ? [x + dy, y + dx, w, l] : [x + dx, y + dy, l, w]); k.box(...m(26, 0, 24, 30), 5, 26, col); k.box(...m(33, 0, 5, 26), 20, 9, '#2a3a40'); k.box(...m(-12, 0, 58, 32), 5, 26, KR.OLV); for (const dx of [-30, -8, 28]) for (const s of [-1, 1]) k.box(...m(dx, s * 16, 15, 6), 2, 14, '#1a1a18'); };
const KRASNY = [
  function starTower(k, c, y, L) { // corner: a concrete watch tower with a red star and a searchlight, barbed wire either side
    const tx = c.f - 44;
    k.box(tx, y, 30, 30, 2, 100, KR.PAN); k.box(tx, y, 38, 38, 102, 4, KR.PAN2); k.box(tx, y, 34, 34, 106, 24, KR.GLS); for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(tx + s * 17, y + t * 17, 2, 2, 106, 24, KR.DRK);
    k.box(tx, y, 42, 42, 130, 4, KR.RED); k.box(tx, y, 4, 4, 134, 10, KR.STL); k.box(tx + 8, y, 10, 8, 135, 7, KR.DRK); k.box(tx + 14, y, 2, 6, 136, 5, '#fff4b0');
    krStar(k, tx + 16, y, 60, 22); lattice(k, tx - 4, y, 36, 5, KR.STL); c.fx.blink(tx - 4, y, 40 + 100 + 34, '#ff4a2a', 1);
    k.box(c.f - 16, y, 10, 70, 2, 2, KR.PAN2); krWire(k, c.f - 6, y - L * 0.46, y - 52); krWire(k, c.f - 6, y + 52, y + L * 0.46);
    for (let i = -1; i <= 1; i += 2) for (let j = 0; j < 3; j++) k.box(c.f - 24, y + i * (60 + j * 10), 6, 6, 2, 10 + j * 2, KR.YEL);
    barrel(k, c.B + 12, y - L * 0.35, KR.RED); barrel(k, c.B + 12, y - L * 0.35 + 14, KR.OLV); crate(k, c.B + 20, y + L * 0.36, 14, 2, KR.OLV);
  },
  function panelBlock(k, c, y, L, r) { // a four-storey prefab panel block with a red star
    const hw = c.f - c.B - 70, hx = c.B + hw / 2 + 6, W = L * 0.84, fr = hx + hw / 2;
    k.box(hx, y, hw, W, 2, 232, KR.PAN); for (let i = 1; i < 4; i++) k.box(hx, y, hw + 1.6, W + 1.6, 2 + i * 58 - 1, 2, KR.PAN2);
    k.box(hx, y, hw + 6, W + 6, 233, 5, KR.PAN2); rows(k, fr, y, W - 14, 14, 4, 9, 10, 20, 58, KR.GLS, KR.PAN2);
    for (let j = 0; j < 9; j++) { if (j % 3 === 1) continue; k.box(fr + 1.2, y - (W - 14) / 2 + ((W - 14) / 9) * (j + 0.5), 4, 14, 36, 2, KR.PAN2); } // balconies
    k.box(fr + 0.6, y, 2, 30, 2, 40, KR.DRK); k.box(fr + 5, y, 8, 40, 44, 3, KR.RED); krStar(k, fr + 1, y, 190, 30);
    for (const s of [-1, 1]) { k.box(hx - 6, y + s * W * 0.3, 16, 14, 238, 8, KR.PAN2); k.cyl(hx + 20, y + s * W * 0.18, 3, 238, 22, KR.STL); } for (let i = 0; i < 4; i++) k.box(hx - 22, y - W * 0.3 + i * 12, 2, 2, 238, 26, KR.STL);
    k.box(c.f - 8, y, 4, W, 2, 0.8, '#6c6c60'); for (let j = -2; j <= 2; j++) { k.box(c.f - 14, y + j * W * 0.18, 14, 4, 2, 8, '#5b3a22'); }
  },
  function glassDrums(k, c, y, L, r) { // two mirrored glass drums with a notch between them
    for (const s of [-1, 1]) { const cy = y + s * L * 0.22, cx = c.B + 70, R = 36; k.cyl(cx, cy, R + 4, 2, 8, KR.PAN2); k.cyl(cx, cy, R, 10, 148, KR.GLS); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; k.box(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 2, 2, 10, 148, KR.PAN2, a); } for (let f = 1; f < 5; f++) k.cyl(cx, cy, R + 0.6, 10 + f * 30, 2, KR.PAN); k.cyl(cx, cy, R + 3, 158, 4, KR.PAN2); k.cyl(cx, cy, R * 0.55, 162, 6, KR.GLS2); k.cyl(cx, cy, 1, 168, 28, KR.STL); }
    k.box(c.B + 40, y, 40, L * 0.2, 2, 52, KR.GLS2); k.box(c.B + 40, y, 42, L * 0.2 + 2, 54, 3, KR.PAN2); krStar(k, c.B + 61, y, 20, 18);
    k.box(c.f - 20, y, 28, L * 0.5, 2, 1, '#8a8f8e'); for (let i = 0; i < 4; i++) k.cyl(c.f - 20, y - L * 0.2 + i * L * 0.13, 1.2, 2, 44, KR.STL); for (let i = 0; i < 3; i++) car(k, c.f - 10, y - 30 + i * 30, pick(r, KRASNY_CARS), { v: true, L: 44, W: 20 });
  },
  function pipeRack(k, c, y, L, r) { // pipe racks, two spherical tanks and a flare stack
    const x0 = c.B + 20;
    for (let i = 0; i < 6; i++) { const px = x0 + i * 22; for (const s of [-1, 1]) k.box(px, y + s * L * 0.38, 4, 4, 2, 34, KR.STL); k.box(px, y, 4, L * 0.78, 34, 3, KR.STL); }
    for (let j = 0; j < 4; j++) k.box(x0 + 55, y + (j - 1.5) * 12, 120, 5, 38 + (j % 2) * 7, 5, j % 2 ? KR.YEL : KR.PIPE);
    for (let i = 0; i < 2; i++) { const cx = c.f - 46, cy = y - L * 0.26 + i * L * 0.34, R = 24; k.cyl(cx, cy, R * 0.5, 2, 24, KR.STL); for (let j = 0; j < 9; j++) { const a = -1.5708 + (j / 8) * 3.1416, a1 = -1.5708 + ((j + 1) / 8) * 3.1416; if (j === 8) break; const rr = R * Math.cos((a + a1) / 2), zz = 26 + R + R * Math.sin(a); k.cyl(cx, cy, Math.max(2, rr), zz, R * (Math.sin(a1) - Math.sin(a)) + 0.4, KR.SNOW); } k.cyl(cx, cy, 5, 26 + 2 * R, 5, KR.STL); k.box(cx + R, cy, 3, 4, 2, 26 + R, KR.STL); }
    const fx0 = c.B + 20, fy = y + L * 0.38; k.cyl(fx0, fy, 4, 2, 150, KR.STL); k.cyl(fx0, fy, 6, 150, 4, KR.PAN2); c.fx.steam(fx0, fy, 156, 0); c.fx.blink(fx0, fy, 160, '#ff8a2a', 2); for (let i = 0; i < 3; i++) { k.box(fx0, fy, 1, 70, 20 + i * 36, 1, KR.STL, 0.9 + i * 2.1); }
    k.box(c.f - 90, y, 34, 22, 2, 16, KR.BLU); k.box(c.f - 90, y, 36, 24, 18, 2, KR.PAN2); for (let i = 0; i < 3; i++) barrel(k, c.f - 12, y + L * 0.3 + i * 11 - 10, KR.BLU);
  },
  function garages(k, c, y, L, r) { // long steel garages with roller doors, trucks and carriers parked in front
    const hx = c.B + 50, hl = 96, W = L * 0.9;
    k.box(hx, y, hl, W, 2, 52, KR.OLV); k.prism(hx, y, hl + 4, W + 4, 54, 14, KR.PAN2); k.box(hx + hl / 2 + 0.4, y, 1.6, W - 4, 52, 3, KR.RED);
    for (let j = 0; j < 4; j++) { const yy = y - W / 2 + (W / 4) * (j + 0.5); k.box(hx + hl / 2 + 0.7, yy, 1.4, W / 4 - 9, 2, 42, KR.PAN3); for (let g = 0; g < 7; g++) k.box(hx + hl / 2 + 1.5, yy, 0.6, W / 4 - 9, 2 + g * 6, 0.8, KR.STL); }
    krTruck(k, c.f - 40, y - L * 0.3, KR.OLV, true); krTruck(k, c.f - 40, y + L * 0.05, '#7a7a52', true); aeApc(k, c.f - 40, y + L * 0.34, c.A, true);
    lattice(k, c.B + 8, y - W * 0.4, 70, 7, KR.STL); k.box(c.B + 8, y + W * 0.4, 14, 14, 2, 10, KR.STL); krStar(k, hx + hl / 2 + 1, y, 74, 18);
  },
  function parade(k, c, y, L, r) { // a parade square: flags, a star monument and billboards
    k.box(c.B + 60, y, 110, L * 0.86, 2, 0.8, '#9a9e98'); k.box(c.B + 60, y, 108, L * 0.82, 2.8, 0.3, '#8a8e88');
    const mx = c.B + 70; k.box(mx, y, 40, 40, 2, 14, KR.PAN2); k.box(mx, y, 30, 30, 16, 12, KR.RED); k.box(mx, y, 14, 14, 28, 48, KR.PAN); k.box(mx + 7.4, y, 1.6, 22, 60, 22, KR.RED); k.box(mx + 8.4, y, 1.6, 8, 68, 8, '#e8d27a'); k.box(mx, y, 20, 20, 76, 4, KR.PAN2);
    for (let i = -2; i <= 2; i++) { if (!i) continue; flagPole(k, c, c.f - 20, y + i * L * 0.18, 70, i, 26, 16); }
    for (const s of [-1, 1]) { k.box(c.f - 50, y + s * L * 0.36, 2, 56, 2, 34, KR.STL); k.box(c.f - 51, y + s * L * 0.36, 1.4, 52, 18, 26, KR.RED); krStar(k, c.f - 52, y + s * L * 0.36, 30, 16); }
    for (let i = 0; i < 5; i++) { k.box(c.B + 16, y - 40 + i * 20, 4, 14, 2, 6, KR.OLV); }
  },
  function radar(k, c, y, L) { // a big radar dish on a tower, a control hut and fuel drums
    const rx = c.B + 52; k.cyl(rx, y, 14, 2, 40, KR.PAN); k.cyl(rx, y, 22, 42, 5, KR.STL); k.box(rx + 3, y, 6, 66, 52, 56, KR.PAN3); k.box(rx + 8, y, 2, 54, 58, 44, KR.PAN2); k.cyl(rx + 12, y, 5, 76, 8, KR.STL); k.box(rx + 12, y, 2, 2, 82, 22, KR.STL);
    for (let i = -2; i <= 2; i++) k.box(rx + 8.6, y + i * 11, 0.8, 0.8, 58, 44, KR.STL); c.fx.rotor(rx + 8, y, 100, 30, 0.6, 'bar');
    k.box(c.f - 44, y - L * 0.28, 56, 40, 2, 28, KR.PAN); k.box(c.f - 44, y - L * 0.28, 58, 42, 30, 3, KR.OLV); win(k, c.f - 16, y - L * 0.28 - 10, 12, 12, 11, KR.GLS); win(k, c.f - 16, y - L * 0.28 + 10, 12, 12, 11, KR.GLS); k.box(c.f - 15.5, y - L * 0.28, 1.4, 12, 2, 24, KR.DRK);
    for (let i = 0; i < 6; i++) barrel(k, c.f - 24, y + L * 0.24 + (i % 3) * 11, i % 2 ? KR.RED : KR.BLU, 2 + Math.floor(i / 3) * 17);
    krWire(k, c.f - 4, y - L * 0.45, y + L * 0.45);
  },
];
const KRASNY_CARS = ['#2b2f33', '#c0c4c6', '#4a5e72'];

// =====================================================================================================================
// DROGENKARTELL: a luxury hacienda estate
// =====================================================================================================================
const CA = { STU: '#efe4cd', STU2: '#d9ccb0', TILE: '#b4532f', TILE2: '#964221', YEL: '#e3b94c', PINK: '#c2307a', TURQ: '#3aa8cc', TURQ2: '#2a86a8', WOOD: '#6b512c', WOOD2: '#8a6a3c', GOLD: '#d3a93e', LEAF: '#4f7f3a', BLK: '#17191a', WHT: '#f4f1e8', LIME: '#8ab04a' };
const caArch = (k, x, y, ww, hh, z, col) => { k.box(x, y, 1.6, ww, z, hh - ww * 0.4, col); for (let i = 0; i < 4; i++) { const a = (i / 4) * 1.5708, w2 = ww * Math.cos(a); k.box(x, y, 1.6, Math.max(2, w2), z + hh - ww * 0.4 + ww * 0.5 * Math.sin(a), ww * 0.5 * (Math.sin(((i + 1) / 4) * 1.5708) - Math.sin(a)) + 0.3, col); } }; // an arched opening
const caRoof = (k, x, y, L, W, z, h, col = CA.TILE) => { k.prism(x, y, L, W, z, h, col, 0); for (let i = 0; i < 4; i++) k.box(x + (i - 1.5) * (L / 4.4), y, 1, W, z + h * 0.3, 1, CA.TILE2); };
const caBush = (k, x, y, col = CA.PINK) => { k.cyl(x, y, 6, 2, 8, CA.LEAF); k.cyl(x, y, 5, 8, 5, col); k.cyl(x + 3, y - 2, 3, 12, 3, col); };
const caCar = (k, x, y, col, v = true) => car(k, x, y, col, { v, L: 52, W: 22, hh: 10 });
const caSuv = (k, x, y, v = true) => car(k, x, y, CA.BLK, { v, L: 54, W: 24, hh: 15, cab: '#222b30' });
const CARTEL = [
  function bellTower(k, c, y, L) { // corner: a chapel bell tower with a terracotta pyramid roof
    const tx = c.f - 50; k.box(tx, y, 40, 40, 2, 110, CA.STU); k.box(tx, y, 44, 44, 112, 4, CA.STU2); for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(tx + s * 16, y + t * 16, 8, 8, 116, 48, CA.STU);
    for (const a of [0, 1, 2, 3]) { const dx = Math.cos(a * 1.5708) * 20, dy = Math.sin(a * 1.5708) * 20; k.box(tx + dx, y + dy, a % 2 ? 22 : 1, a % 2 ? 1 : 22, 124, 36, CA.BLK); } k.cyl(tx, y, 4, 124, 20, CA.GOLD); k.cyl(tx, y, 6, 120, 3, CA.GOLD);
    k.pyr(tx, y, 48, 48, 164, 40, CA.TILE); k.box(tx, y, 1.4, 1.4, 202, 20, CA.GOLD); k.box(tx, y, 1.4, 10, 214, 1.4, CA.GOLD);
    caArch(k, tx + 20.6, y, 18, 40, 2, CA.BLK); win(k, tx + 20, y, 70, 12, 20, CA.BLK); k.box(tx + 21, y, 1.4, 34, 52, 3, CA.GOLD);
    k.box(c.B + 70, y - L * 0.3, 80, 64, 2, 46, CA.STU2); caRoof(k, c.B + 70, y - L * 0.3, 90, 74, 48, 16); caArch(k, c.B + 111, y - L * 0.3, 16, 34, 2, CA.WOOD);
    for (const s of [-1, 1]) palm(k, c.f - 14, y + s * L * 0.38, 70 + s * 8); caBush(k, c.f - 14, y + L * 0.2); caBush(k, c.f - 14, y - L * 0.2, CA.YEL);
  },
  function arcade(k, c, y, L, r) { // a long arcaded hacienda with terracotta roofs and a patio
    const hw = c.f - c.B - 56, hx = c.B + hw / 2 + 4, W = L * 0.86, fr = hx + hw / 2;
    k.box(hx, y, hw, W, 2, 62, CA.STU); caRoof(k, hx, y, hw + 8, W + 8, 64, 26); k.box(hx, y, hw + 3, W + 3, 62, 3, CA.STU2);
    for (let j = 0; j < 6; j++) { const yy = y - W / 2 + (W / 6) * (j + 0.5); caArch(k, fr + 10.6, yy, 18, 44, 2, CA.BLK); k.box(fr + 12, yy - W / 12, 8, 7, 2, 44, CA.STU2); win(k, fr, yy, 28, 12, 18, CA.WOOD); }
    k.box(fr + 10, y, 20, W + 2, 46, 4, CA.STU); caRoof(k, fr + 10, y, 24, W + 6, 50, 8);
    for (let j = 0; j <= 6; j++) k.box(fr + 19, y - W / 2 + (W / 6) * j, 5, 6, 2, 46, CA.STU2);
    for (let j = 0; j < 6; j++) { if (j % 2) continue; caBush(k, fr + 22, y - W / 2 + (W / 6) * (j + 0.5), pick(r, [CA.PINK, CA.YEL, '#e0502a'])); }
    k.box(c.f - 6, y, 12, W, 2, 0.8, '#c4b79b'); k.cyl(hx - 10, y, 5, 90, 20, CA.STU2); k.box(hx - 14, y + W * 0.3, 22, 12, 90, 12, CA.STU2); k.box(hx - 14, y - W * 0.3, 18, 14, 90, 18, CA.TILE2);
  },
  function poolCourt(k, c, y, L, r) { // a pool court: turquoise pool, loungers, umbrellas, a tiled bar
    const px = c.B + 66, W = L * 0.5; k.box(px, y, 90, W + 12, 2, 1.4, CA.STU2); k.box(px, y, 80, W, 3.2, 0.8, CA.TURQ); k.box(px, y, 70, W * 0.8, 3.8, 0.4, CA.TURQ2); k.box(px + 4, y + W * 0.2, 54, 3, 4.1, 0.3, '#9fe0f0');
    for (let i = 0; i < 4; i++) { const sx = c.f - 44, sy = y - W / 2 + i * (W / 3); k.box(sx, sy, 22, 8, 2, 7, CA.WHT, 0.1); k.box(sx - 8, sy, 8, 8, 6, 6, CA.WHT, 0.1); if (i % 2 === 0) { k.cyl(sx + 18, sy + 4, 0.8, 2, 36, CA.WOOD); k.cyl(sx + 18, sy + 4, 16, 36, 2, pick(r, [CA.PINK, CA.YEL, CA.TURQ])); } }
    k.box(c.B + 16, y - L * 0.34, 28, 44, 2, 40, CA.YEL); caRoof(k, c.B + 16, y - L * 0.34, 34, 52, 42, 14, CA.TILE); k.box(c.B + 30.4, y - L * 0.34, 1.4, 30, 2, 24, CA.WOOD); for (let i = 0; i < 3; i++) k.cyl(c.B + 36, y - L * 0.34 - 14 + i * 14, 3, 2, 16, CA.WOOD2); // bar
    palm(k, c.B + 12, y + L * 0.38, 76); palm(k, c.f - 16, y - L * 0.4, 66); palm(k, c.f - 16, y + L * 0.4, 70); caBush(k, c.B + 30, y + L * 0.2, CA.PINK);
    k.cyl(px + 52, y + W / 2 + 14, 8, 2, 8, CA.STU2); k.cyl(px + 52, y + W / 2 + 14, 5, 10, 4, CA.TURQ); k.cyl(px + 52, y + W / 2 + 14, 1.2, 14, 10, '#b7e6ee'); // fountain
  },
  function goldGate(k, c, y, L, r) { // the estate gate: stucco piers with gold crest, wrought iron leaves, guards, black SUVs
    for (const s of [-1, 1]) { const gy = y + s * 38; k.box(c.f - 22, gy, 22, 24, 2, 96, CA.STU); k.box(c.f - 22, gy, 26, 28, 98, 5, CA.STU2); k.pyr(c.f - 22, gy, 26, 26, 103, 18, CA.TILE); k.cyl(c.f - 22, gy, 5, 121, 8, CA.GOLD); k.box(c.f - 9.4, gy, 1.2, 14, 60, 18, CA.GOLD); }
    k.box(c.f - 22, y, 8, 56, 80, 14, CA.STU2); for (let i = 0; i < 9; i++) { k.box(c.f - 22, y - 24 + i * 6, 1.6, 1.4, 2, 78, CA.BLK); k.cyl(c.f - 22, y - 24 + i * 6, 1.4, 80, 3, CA.GOLD); }
    k.box(c.f - 22, y, 2, 56, 36, 1.6, CA.GOLD); k.box(c.f - 22, y, 2, 56, 8, 1.6, CA.GOLD);
    for (const s of [-1, 1]) { k.box(c.f - 22, y + s * (L * 0.2 + 30), 12, L * 0.34, 2, 36, CA.STU); k.box(c.f - 22, y + s * (L * 0.2 + 30), 14, L * 0.34 + 2, 38, 3, CA.STU2); for (let i = 0; i < 4; i++) k.cyl(c.f - 22, y + s * (L * 0.2 + 30) + (i - 1.5) * L * 0.08, 3, 41, 7, CA.STU2); }
    caSuv(k, c.f - 70, y - 24); caSuv(k, c.f - 70, y + 30); caCar(k, c.B + 40, y - L * 0.34, '#f4f1e8'); caCar(k, c.B + 40, y + L * 0.34, '#c9a548');
    lamp(k, c.f - 30, y - 60, 60, CA.BLK); lamp(k, c.f - 30, y + 60, 60, CA.BLK);
    for (const s of [-1, 1]) palm(k, c.f - 14, y + s * L * 0.44, 74);
  },
  function garage(k, c, y, L, r) { // a collector garage: open bays with white and gold sports cars, an orange tree
    const hx = c.B + 50, hl = 90, W = L * 0.88; k.box(hx, y, hl, W, 2, 44, CA.STU); caRoof(k, hx, y, hl + 6, W + 6, 46, 18); k.box(hx + hl / 2 + 0.5, y, 1.2, W - 6, 40, 4, CA.GOLD);
    const cols = [CA.WHT, '#c9a548', '#c0392b', CA.BLK]; for (let j = 0; j < 4; j++) { const yy = y - W / 2 + (W / 4) * (j + 0.5); k.box(hx + hl / 2 + 0.8, yy, 1.4, W / 4 - 8, 2, 34, '#1d1814'); caArch(k, hx + hl / 2 + 1.3, yy, W / 4 - 8, 34, 2, '#1d1814'); k.box(hx + 10, yy, 46, 20, 2, 9, cols[j]); k.box(hx + 6, yy, 22, 16, 11, 7, '#27313a'); }
    for (let j = 0; j < 2; j++) car(k, c.f - 30, y - L * 0.2 + j * L * 0.4, pick(r, [CA.TURQ, CA.PINK, CA.YEL, CA.WHT]), { v: true, L: 50, W: 21, hh: 8 });
    k.cyl(c.B + 8, y - L * 0.43, 4, 2, 30, CA.WOOD); k.cyl(c.B + 8, y - L * 0.43, 14, 22, 20, CA.LEAF); for (let i = 0; i < 5; i++) k.cyl(c.B + 8 + Math.cos(i * 1.3) * 10, y - L * 0.43 + Math.sin(i * 1.3) * 10, 2, 28 + i % 2 * 6, 3, '#e0902a');
  },
  function cantina(k, c, y, L, r) { // colourful cantina houses with striped awnings and string lights
    const cols = [CA.YEL, CA.PINK, CA.TURQ, CA.LIME]; for (let i = 0; i < 3; i++) { const hy = y - L * 0.3 + i * L * 0.3, hh = 48 + (i % 2) * 14, hx = c.B + 46 + (i % 2) * 14; k.box(hx, hy, 70, L * 0.26, 2, hh, cols[i]); k.box(hx, hy, 74, L * 0.26 + 4, hh + 2, 4, CA.STU2); k.prism(hx, hy, 76, L * 0.26 + 6, hh + 6, 14, CA.TILE); caArch(k, hx + 35.6, hy - 8, 16, 34, 2, CA.WOOD); win(k, hx + 35, hy + 12, 18, 10, 16, CA.BLK); for (let s = 0; s < 6; s++) k.box(hx + 44, hy - L * 0.12 + s * (L * 0.24 / 5), 16, L * 0.24 / 6, 38 + (s % 2) * 0.3, 1.2, s % 2 ? CA.WHT : CA.PINK); post(k, hx + 52, hy - L * 0.12, 2, 38, CA.WOOD); post(k, hx + 52, hy + L * 0.12, 2, 38, CA.WOOD); }
    for (let i = 0; i < 6; i++) { const ty = y - L * 0.36 + i * L * 0.13; k.cyl(c.f - 34, ty, 6, 2, 10, CA.WOOD2); k.cyl(c.f - 34, ty, 7, 12, 1.4, CA.WHT); k.cyl(c.f - 34, ty - 8, 2.4, 2, 7, CA.WOOD); }
    for (let i = 0; i < 8; i++) k.box(c.f - 40 + (i % 2) * 2, y - L * 0.44 + i * L * 0.125, 1, 3, 42 - (i % 2) * 4, 2, pick(r, ['#ffd070', '#ff7ab0', '#7ae0ff'])); // string lights
    k.box(c.f - 12, y, 12, 16, 2, 4, CA.WOOD2); k.box(c.f - 12, y, 9, 30, 6, 2, CA.GOLD); for (const s of [-1, 1]) palm(k, c.B + 8, y + s * L * 0.42, 60);
  },
];

// =====================================================================================================================
// REBELLEN (freedom): an improvised fort of scrap, tunnels and mounds
// =====================================================================================================================
const RB = { TIN: '#8a8f8e', TIN2: '#7a7f7e', RUST: '#8a5a3a', RUST2: '#7a4a28', EARTH: '#8f7650', EARTH2: '#7a6342', EARTH3: '#a38a60', OLV: '#5b6146', CAN: '#8c8663', BLU: '#3f6fa0', RED: '#a83a2a', CHAR: '#2a2620', WOOD: '#7a5a34', WOOD2: '#5e4426', WHT: '#d8d2c0' };
const rbHut = (k, x, y, L, W, h, col, tilt = 0, z0 = 2) => { k.box(x, y, L, W, z0, h, col, tilt); k.box(x, y, L + 6, W + 6, z0 + h, 2.4, pick2(x, y), tilt); for (let i = 0; i < 4; i++) k.box(x + L / 2 + 0.2, y - W / 2 + (W / 4) * (i + 0.5), 0.6, W / 4 - 1, z0 + 1, h - 2, i % 2 ? RB.TIN2 : col, tilt); k.box(x + L / 2 + 0.5, y + W * 0.2, 1.2, 14, z0, h * 0.7, RB.CHAR, tilt); };
const pick2 = (x, y) => [RB.RUST, RB.TIN2, RB.BLU, RB.CAN][Math.abs(Math.round(x + y)) % 4];
const rbScaffold = (k, x, y, h) => { for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.box(x + sx * 14, y + sy * 14, 3, 3, 2, h, RB.WOOD); for (let f = 1; f * 30 < h; f++) { k.box(x, y, 32, 32, 2 + f * 30, 2.4, RB.WOOD2); for (const s of [-1, 1]) { k.box(x + s * 14, y, 2, 30, 4 + f * 30 - 20, 1.4, RB.WOOD, 0); k.box(x, y + s * 14, 30, 2, 4 + f * 30 - 20, 1.4, RB.WOOD); } } };
const rbShip = (k, x, y, _a, _b, z, col, v = false) => { const L = 78, W = 30; const m = (l, w) => (v ? [y, x, w, l] : [x, y, l, w]); k.box(x, y, L, W, z, 30, col); for (let i = -4; i <= 4; i++) k.box(x + i * 8, y, 1.4, W + 1.6, z, 30, RB.CHAR); k.box(x, y, L + 2, W + 2, z + 30, 1.4, RB.CHAR); k.box(x + L / 2 + 0.6, y, 1, W - 6, z + 3, 24, RB.TIN2); k.box(x + L / 2 + 1.2, y, 0.6, 1, z + 3, 24, RB.CHAR); };
const rbTech = (k, x, y, col, A, v = true) => { car(k, x, y, col, { v, L: 54, W: 24, hh: 12, pickup: true, cab: '#2a2a28' }); const m = v ? [x, y - 8] : [x - 8, y]; k.box(m[0], m[1], 4, 4, 18, 14, RB.CHAR); k.box(m[0] + (v ? 0 : 8), m[1] + (v ? 8 : 0), v ? 3 : 18, v ? 18 : 3, 28, 3, RB.CHAR); k.box(x, y + (v ? 0 : 0), v ? 12 : 3, v ? 3 : 12, 24, 14, A); };
const FREEDOM = [
  function scaffoldTower(k, c, y, L) { // corner: a timber scaffold tower with a sandbag nest and a rag flag
    const tx = c.f - 46; rbScaffold(k, tx, y, 150); k.box(tx, y, 40, 40, 154, 3, RB.WOOD2); bags(k, tx, y, 40, 40, 156); k.box(tx, y, 46, 46, 178, 2, RB.TIN); for (let i = 0; i < 2; i++) rbShip(k, c.B + 56, y + (i ? 1 : -1) * L * 0.3, 0, 0, 2 + i * 0, i ? RB.BLU : RB.RUST); for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.box(tx + sx * 20, y + sy * 20, 2, 2, 156, 22, RB.WOOD);
    k.box(tx + 16, y, 10, 8, 158, 7, RB.CHAR); k.box(tx + 24, y, 22, 2.4, 161, 2.4, RB.CHAR); // a mounted gun
    k.cyl(tx - 18, y + 18, 1, 180, 40, RB.WOOD); c.fx.flag(tx - 18, y + 18, 216, 36, 22, -Math.PI / 2, 2);
    for (let i = 0; i < 4; i++) tyre(k, c.f - 14, y - L * 0.4 + i * 14, 2 + (i % 2) * 5); for (let i = 0; i < 4; i++) tyre(k, c.f - 14, y + L * 0.2 + i * 14, 2 + (i % 2) * 5);

    bags(k, c.f - 4, y - 66, 10, 36); bags(k, c.f - 4, y + 66, 10, 36);
  },
  function shanty(k, c, y, L, r) { // three leaning huts of mismatched sheet metal, tarps, a pot-lid dish
    rbHut(k, c.B + 50, y - L * 0.3, 62, L * 0.24, 56, RB.TIN, 0.06); rbHut(k, c.B + 64, y, 56, L * 0.22, 62, RB.RUST, -0.05); rbHut(k, c.B + 46, y + L * 0.3, 64, L * 0.24, 44, RB.OLV, 0.04); rbHut(k, c.B + 60, y - L * 0.3, 44, L * 0.18, 44, RB.BLU, -0.08, 62); rbHut(k, c.B + 72, y, 36, L * 0.16, 40, RB.CAN, 0.07, 68); k.cyl(c.B + 40, y + L * 0.3, 9, 46, 20, RB.BLU); k.cyl(c.B + 40, y + L * 0.3, 9.4, 56, 1.2, RB.CHAR);
    k.prism(c.f - 40, y + L * 0.05, 40, 56, 2, 26, RB.BLU); k.prism(c.f - 40, y - L * 0.22, 34, 40, 2, 22, RB.CAN); for (const s of [-1, 1]) post(k, c.f - 58, y + s * 26, 2, 22, RB.WOOD); // tarp lean-tos
    dishOn(k, c.B + 64, y, 64, 8, '#c8c8c0'); lattice(k, c.B + 12, y - L * 0.3, 70, 6, RB.WOOD); for (let i = 0; i < 3; i++) barrel(k, c.f - 14, y - 40 + i * 12, pick(r, [RB.RED, RB.BLU, RB.RUST]));
    for (let i = 0; i < 5; i++) k.box(c.f - 14, y + L * 0.25 + i * 9, 8, 8, 2, 8 + (i % 3) * 3, pick(r, [RB.WOOD, RB.WOOD2])); k.box(c.f - 24, y + L * 0.12, 1, 60, 36, 0.8, RB.CHAR); for (let i = 0; i < 4; i++) k.box(c.f - 24, y + L * 0.12 - 20 + i * 14, 1.2, 8, 22, 14, pick(r, [RB.RED, RB.WHT, RB.BLU, RB.OLV]));
  },
  function tunnelMound(k, c, y, L, r) { // an earth mound with a timber-framed tunnel mouth, sandbags and rails
    const mx = c.B + 70; for (let i = 0; i < 7; i++) k.box(mx - i * 2, y, 120 - i * 14, L * 0.82 - i * 24, 2 + i * 10, 11, i % 2 ? RB.EARTH2 : RB.EARTH);
    k.box(mx + 54, y, 10, 46, 2, 52, RB.CHAR); k.box(mx + 55, y, 2, 52, 52, 4, RB.WOOD2); for (const s of [-1, 1]) k.box(mx + 55, y + s * 25, 3, 5, 2, 54, RB.WOOD);
    for (let i = 0; i < 3; i++) k.box(mx + 66 + i * 7, y, 1.4, 22, 2.4, 0.8, RB.TIN2); k.box(mx + 66, y - 5, 90, 0.8, 2.6, 0.8, RB.RUST2); k.box(mx + 66, y + 5, 90, 0.8, 2.6, 0.8, RB.RUST2); // rails
    for (let i = 0; i < 5; i++) k.box(mx + 80 + i * 10, y, 1.6, 14, 2.6, 0.6, RB.WOOD2); // sleepers
    k.box(mx + 118, y + 8, 22, 14, 3, 11, RB.TIN); k.box(mx + 118, y + 8, 18, 12, 13, 5, RB.EARTH3); tyre(k, mx + 106, y + 2, 2); tyre(k, mx + 128, y + 2, 2); // a spoil cart with wheels
    bags(k, mx + 62, y - 44, 8, 40); bags(k, mx + 62, y + 44, 8, 40); k.box(mx - 20, y + L * 0.32, 26, 30, 2, 18, RB.EARTH3); k.box(mx - 20, y - L * 0.3, 20, 24, 2, 14, RB.EARTH3);
    c.fx.blink(mx + 56, y, 40, '#ffb04a', 3); for (let i = 0; i < 3; i++) k.box(mx + 52, y - 12 + i * 12, 3, 3, 40 + i % 2 * 4, 3, '#e8c85a');
  },
  function barricade(k, c, y, L, r) { // a tyre wall, burned-out cars, barbed wire coils and drum roadblocks
    for (let i = 0; i < 12; i++) { const ty = y - L * 0.44 + i * (L * 0.88 / 11); tyre(k, c.f - 10, ty, 2); tyre(k, c.f - 10 + 1, ty, 7); if (i % 3 === 0) tyre(k, c.f - 10, ty, 12); }
    for (let i = 0; i < 3; i++) { const cx = c.f - 60 + (i % 2) * 20, cy = y - L * 0.3 + i * L * 0.3; k.box(cx, cy, 50, 22, 3, 10, i % 2 ? RB.CHAR : RB.RUST2, 0.3 - i * 0.3); k.box(cx - 4, cy, 24, 20, 13, 8, RB.CHAR, 0.3 - i * 0.3); for (const dx of [-16, 16]) for (const s of [-1, 1]) tyre(k, cx + dx, cy + s * 12, 2, '#1a1612'); }
    for (let i = 0; i < 5; i++) { k.cyl(c.B + 40 + i * 14, y + (i % 2 ? 1 : -1) * 26, 6, 2, 3, '#4a4a44'); k.cyl(c.B + 40 + i * 14, y + (i % 2 ? 1 : -1) * 26, 6.4, 6, 1, '#4a4a44'); } // wire coils
    for (let i = 0; i < 6; i++) barrel(k, c.f - 40 + (i % 2) * 6, y + L * 0.12 + i * 7, i % 2 ? RB.RED : RB.WHT, 2 + (i % 3 === 0 ? 17 : 0));
    for (let i = 0; i < 4; i++) { rbShip(k, c.B + 44, y - L * 0.36 + i * L * 0.24, 0, 0, 2, [RB.RUST, RB.OLV, RB.BLU, RB.RUST2][i]); if (i % 2 === 0) rbShip(k, c.B + 44, y - L * 0.36 + i * L * 0.24, 0, 0, 33, [RB.TIN, RB.RED][i / 2]); } k.box(c.B + 12, y, 8, L * 0.8, 2, 16, RB.EARTH2); k.box(c.B + 12, y, 4, L * 0.8, 18, 6, RB.EARTH3);
  },
  function technicals(k, c, y, L, r) { // technicals parked in a yard of sandbags and fuel drums, flags on poles
    bags(k, c.B + 10, y, 10, L * 0.88); bags(k, c.f - 70, y - L * 0.46, 120, 10); bags(k, c.f - 70, y + L * 0.46, 120, 10);
    rbTech(k, c.f - 54, y - L * 0.26, RB.OLV, RB.CAN); rbTech(k, c.f - 54, y + L * 0.02, RB.RUST, RB.RED); rbTech(k, c.f - 54, y + L * 0.3, RB.WHT, RB.BLU);
    for (let i = 0; i < 6; i++) barrel(k, c.B + 28 + (i % 3) * 12, y + L * 0.3 + Math.floor(i / 3) * 12, pick(r, [RB.RED, RB.BLU, RB.OLV]), 2, 17); for (let i = 0; i < 4; i++) crate(k, c.B + 30, y - L * 0.34 + i * 18, 14, 2, pick(r, [RB.OLV, RB.WOOD]));
    for (const s of [-1, 1]) { k.cyl(c.f - 12, y + s * L * 0.22, 1, 2, 56, RB.WOOD); c.fx.flag(c.f - 12, y + s * L * 0.22, 54, 30, 18, -Math.PI / 2, s + 2); }
  },
  function workshop(k, c, y, L, r) { // an open-air workshop: tarp stalls, a welding bench with sparks, a generator, a water tower from barrels
    for (let i = 0; i < 3; i++) { const sy = y - L * 0.3 + i * L * 0.3; for (const s of [-1, 1]) for (const t of [-1, 1]) post(k, c.f - 48 + s * 22, sy + t * 20, 2, 34, RB.WOOD, 1.4); k.prism(c.f - 48, sy, 52, 50, 36, 12, pick(r, [RB.BLU, RB.CAN, RB.RED, RB.OLV])); k.box(c.f - 48, sy, 24, 36, 2, 12, RB.WOOD2); crate(k, c.f - 40, sy + 6, 10, 14, RB.OLV); }
    c.fx.blink(c.f - 48, y, 18, '#ffd070', 1); c.fx.blink(c.f - 48, y + L * 0.3, 18, '#ffe9a0', 2);
    k.box(c.B + 24, y - L * 0.34, 28, 18, 2, 14, RB.OLV); k.box(c.B + 24, y - L * 0.34, 30, 20, 16, 2, RB.CHAR); k.cyl(c.B + 36, y - L * 0.34, 2, 16, 10, RB.CHAR); c.fx.steam(c.B + 36, y - L * 0.34, 28, 1);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.box(c.B + 30 + sx * 12, y + L * 0.3 + sy * 12, 3, 3, 2, 44, RB.WOOD); for (let i = 0; i < 3; i++) k.cyl(c.B + 30 + (i % 2) * 10 - 5, y + L * 0.3 + (i > 1 ? 6 : -6), 7, 46, 17, i % 2 ? RB.BLU : RB.RUST);
    for (let i = 0; i < 4; i++) tyre(k, c.B + 8, y + i * 12 - 10, 2 + (i % 2) * 5);
  },
];

// =====================================================================================================================
// AURORA INTELLIGENCE: a black site
// =====================================================================================================================
const AU = { BLK: '#1b1f23', GRA: '#2f363c', GRA2: '#3d464d', MIR: '#7f98ad', MIR2: '#aec3d3', CY: '#4ad6e6', CY2: '#2a9cb0', WHT: '#e3e8ea', WHT2: '#c8d0d4', STL: '#6b7378' };
const auPlinth = (k, x, y, W, L) => { k.box(x, y, L + 6, W + 6, 2, 3, AU.GRA); k.box(x, y, L + 6, W + 6, 5, 0.8, AU.CY2); };
const auRadome = (k, x, y, R, z = 4) => { for (let j = 0; j < 8; j++) { const a = (j / 8) * 1.5708, a1 = ((j + 1) / 8) * 1.5708; k.cyl(x, y, R * Math.cos(a), z + R * Math.sin(a), R * (Math.sin(a1) - Math.sin(a)) + 0.3, AU.WHT); } for (let i = 0; i < 6; i++) k.cyl(x, y, R * 1.01 * Math.cos(i * 0.26), z + R * Math.sin(i * 0.26) - 0.4, 0.8, AU.WHT2); };
const AURORA = [
  function monolith(k, c, y, L) { // corner: a tapering black monolith with a pulsing cyan seam and an antenna crown
    const tx = c.f - 50; for (let i = 0; i < 5; i++) k.box(tx, y, 46 - i * 6, 46 - i * 6, 2 + i * 38, 39, i % 2 ? AU.GRA : AU.BLK);
    k.box(tx + 20, y, 1, 4, 6, 176, AU.CY); c.fx.pulse(tx + 21, y, 6, 4, 176, '#4ad6e6', 0); for (let i = 0; i < 5; i++) k.box(tx + 22 - i * 3, y, 0.8, 30 - i * 5, 8 + i * 38, 1, AU.CY2);
    k.cyl(tx, y, 1, 194, 40, AU.STL); for (const s of [-1, 1]) k.box(tx, y + s * 8, 1, 12, 200 + (s > 0 ? 6 : 0), 1, AU.STL); c.fx.blink(tx, y, 236, '#4ad6e6', 1);
    auPlinth(k, c.B + 60, y - L * 0.3, 50, 60); auRadome(k, c.B + 60, y - L * 0.3, 18, 8); auPlinth(k, c.B + 60, y + L * 0.3, 50, 60); auRadome(k, c.B + 60, y + L * 0.3, 14, 8);
    for (let i = 0; i < 5; i++) k.cyl(c.f - 14, y - L * 0.4 + i * L * 0.2, 2.4, 2, 12, AU.GRA2);
  },
  function serverHall(k, c, y, L, r) { // a windowless black hall with cyan edge lights, roof coolers and steam
    const hx = c.B + 60, hl = 100, W = L * 0.86; k.box(hx, y, hl, W, 2, 62, AU.BLK); k.box(hx, y, hl + 4, W + 4, 64, 3, AU.GRA); k.box(hx + hl / 2 + 0.4, y, 1.2, W, 56, 1.2, AU.CY); k.box(hx + hl / 2 + 0.4, y, 1.2, W, 6, 1.2, AU.CY2);
    for (let j = 0; j <= 6; j++) k.box(hx + hl / 2 + 0.5, y - W / 2 + (W / 6) * j, 1.4, 1.4, 2, 62, AU.GRA2);
    k.box(hx + hl / 2 + 0.7, y, 1.4, 22, 2, 34, '#0d1013'); k.box(hx + hl / 2 + 1.4, y, 0.6, 22, 36, 3, AU.CY);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { k.cyl(hx - 26 + i * 26, y - W * 0.36 + j * W * 0.24, 9, 67, 4, AU.GRA2); k.cyl(hx - 26 + i * 26, y - W * 0.36 + j * W * 0.24, 7, 71, 0.6, AU.BLK); }
    c.fx.steam(hx - 26, y - W * 0.36, 74, 0); c.fx.steam(hx + 26, y + W * 0.36, 74, 2); k.box(c.f - 20, y, 14, L * 0.7, 2, 6, AU.GRA); for (let i = 0; i < 4; i++) k.box(c.f - 14, y - L * 0.3 + i * L * 0.2, 2, 2, 8, 22, AU.GRA2);
    car(k, c.f - 36, y - L * 0.3, AU.BLK, { v: true, L: 50, W: 22, hh: 12, cab: AU.MIR }); car(k, c.f - 36, y + L * 0.3, AU.GRA, { v: true, L: 50, W: 22, hh: 12, cab: AU.MIR });
  },
  function dishField(k, c, y, L) { // three large dishes on masts, with cyan status lights
    for (let i = 0; i < 3; i++) { const dx = c.B + 52 + (i % 2) * 40, dy = y - L * 0.32 + i * L * 0.32, R = 30 - (i % 2) * 6; auPlinth(k, dx, dy, 34, 34); k.cyl(dx, dy, 5, 6, 44, AU.GRA2); k.cyl(dx, dy, 9, 50, 4, AU.STL); for (let j = 0; j < 5; j++) { const a = (j / 5); k.cyl(dx + 6 + j * 2.4, dy, R * (1 - a * 0.7), 54 + j * 4, 2.6, AU.WHT); } k.cyl(dx + 16, dy, 1, 62, 24, AU.STL); k.cyl(dx + 16, dy, 2.6, 86, 3, AU.CY); c.fx.blink(dx + 16, dy, 90, '#4ad6e6', i); }
    for (let i = 0; i < 4; i++) k.box(c.f - 12, y - L * 0.36 + i * L * 0.24, 6, 6, 2, 18, AU.GRA); k.box(c.f - 34, y, 30, 40, 2, 20, AU.GRA); k.box(c.f - 19, y, 1, 24, 6, 8, AU.CY);
  },
  function atrium(k, c, y, L, r) { // a glass pyramid in a courtyard with a long water mirror
    const px = c.B + 64, W = L * 0.5; for (let i = 0; i < 7; i++) k.box(px, y, 90 - i * 12, W - i * 14, 2 + i * 14, 14.4, i % 2 ? AU.MIR : AU.MIR2); k.box(px, y, 8, 8, 100, 28, AU.STL); c.fx.blink(px, y, 130, '#4ad6e6', 2);
    for (let i = 0; i <= 8; i++) k.box(px + 45 - 3, y - W / 2 + (W / 8) * i, 1.2, 1.2, 2, 14, AU.GRA2);
    k.box(c.f - 36, y, 40, L * 0.66, 2, 1.4, AU.GRA); k.box(c.f - 36, y, 36, L * 0.62, 3.4, 0.6, '#1a6a78'); for (let i = 0; i < 5; i++) k.box(c.f - 14, y - L * 0.3 + i * L * 0.15, 3, 3, 2, 6, AU.CY);
    for (const s of [-1, 1]) { k.box(c.B + 16, y + s * L * 0.38, 18, 30, 2, 24, AU.GRA); k.box(c.B + 25.4, y + s * L * 0.38, 0.8, 22, 6, 1, AU.CY); }
  },
  function droneBay(k, c, y, L, r) { // a drone hangar with an open bay, landing pads ringed in cyan, drones
    const hx = c.B + 50, hl = 80, W = L * 0.5; k.box(hx, y - L * 0.22, hl, W, 2, 46, AU.GRA); k.box(hx, y - L * 0.22, hl + 4, W + 4, 48, 3, AU.BLK); k.box(hx + hl / 2 + 0.5, y - L * 0.22, 1.4, W - 8, 2, 38, '#0d1013'); k.box(hx + hl / 2 + 1, y - L * 0.22, 0.6, W - 8, 40, 2, AU.CY);
    for (const dy of [0.2, 0.44]) { const px = c.f - 50, py = y + L * dy - 8; k.cyl(px, py, 24, 2, 1.2, AU.GRA); k.cyl(px, py, 22, 3.2, 0.5, AU.BLK); k.cyl(px, py, 18, 3.6, 0.6, AU.CY2); k.cyl(px, py, 16.6, 4.1, 0.6, AU.BLK); k.box(px, py, 22, 2, 4.6, 0.4, AU.CY); k.box(px, py, 2, 22, 4.6, 0.4, AU.CY); }
    for (const [dx, dy] of [[-30, 0.2], [-34, 0.44]]) { const px = c.f + dx, py = y + L * dy - 8; k.box(px, py, 16, 5, 10, 3, AU.GRA2); k.box(px, py, 5, 16, 10, 3, AU.GRA2); for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.cyl(px + sx * 8, py + sy * 8, 4, 11.6, 0.6, AU.WHT2); c.fx.rotor(px, py, 14, 12, 3, 'cross'); }
    for (let i = 0; i < 3; i++) k.box(c.B + 12, y + L * 0.2 + i * 14, 8, 8, 2, 12, AU.GRA2);
  },
  function checkpoint(k, c, y, L) { // a scanner gate with bollards, cameras and light bars
    const gx = c.f - 40; for (const s of [-1, 1]) { k.box(gx, y + s * 34, 14, 10, 2, 70, AU.GRA); k.box(gx, y + s * 34, 8, 2, 6, 60, AU.CY); } k.box(gx, y, 16, 78, 70, 8, AU.BLK); k.box(gx + 8.4, y, 0.8, 60, 74, 1.4, AU.CY); c.fx.pulse(gx + 8.6, y, 71, 60, 6, '#4ad6e6', 1);
    for (let i = 0; i < 9; i++) k.cyl(c.f - 12, y - L * 0.42 + i * (L * 0.84 / 8), 3, 2, 18, AU.GRA2);
    for (const s of [-1, 1]) { k.cyl(gx + 4, y + s * L * 0.25, 1.4, 2, 56, AU.STL); k.box(gx + 7, y + s * L * 0.25, 8, 5, 52, 5, AU.BLK); k.box(gx + 11.6, y + s * L * 0.25, 0.8, 2, 53.5, 1.6, AU.CY); }
    k.box(c.B + 40, y, 48, 56, 2, 26, AU.GRA); k.box(c.B + 40, y, 50, 58, 28, 3, AU.BLK); k.box(c.B + 64.4, y, 0.8, 40, 12, 12, AU.MIR); car(k, c.B + 34, y - L * 0.34, AU.BLK, { v: true, L: 56, W: 24, hh: 14, cab: AU.MIR }); car(k, c.B + 34, y + L * 0.34, AU.WHT, { v: true, L: 56, W: 24, hh: 14, cab: AU.MIR });
  },
];

// ---------- layout ----------
const SETS = {
  aegis: { list: AEGIS, ground: ['#a9a695', '#9c9a8b', '#b3b09f', '#8f8d80', '#a29f8e'], track: '#8f8d80', weights: [0.07, 0.1, 0.085, 0.085, 0.085, 0.08, 0.07] },
  krasny: { list: KRASNY, ground: ['#9a9a8c', '#8c8c80', '#a5a496', '#7f7f74', '#96968a'], track: '#7f7f74', weights: [0.07, 0.1, 0.09, 0.1, 0.085, 0.09, 0.075] },
  cartel: { list: CARTEL, ground: ['#c4b79b', '#b3a688', '#cdbfa3', '#a99c7e', '#bcae92'], track: '#a98c60', weights: [0.07, 0.105, 0.09, 0.08, 0.085, 0.095, 0.065] },
  freedom: { list: FREEDOM, ground: ['#a28a60', '#957d54', '#b09768', '#8a7350', '#9d855b'], track: '#8f7650', weights: [0.07, 0.085, 0.095, 0.085, 0.085, 0.09, 0.065] },
  aurora: { list: AURORA, ground: ['#5a6268', '#4f575d', '#646c72', '#474e54', '#575f65'], track: '#3d464d', weights: [0.07, 0.095, 0.085, 0.085, 0.085, 0.085, 0.07] },
};
const FRONT = [4, 8, -4, 12, 2, 10, 6, -2, 8, -6, 12, 0, 6, 10];
export const FRONT_FACTIONS = Object.keys(SETS);

/** The front of a base for a faction; same arguments as desertBarracks(k, w, d, h, A, gap, fx). */
export function factionFront(fac, k, w, d, h, A, gap, fx) {
  const S = SETS[fac], list = S.list, r = rng(1031 + fac.length * 17);
  k.box(0, 0, w + 44, d + 40, 0, 2, S.ground[0]); // the ground under everything
  k.box(w / 2 + 8 + gap / 2, 0, gap + 24, 34, 0, 2.4, S.track); // the track to the field
  k.box(w / 2 + 26, 0, 3, d + 40, 2, 0.8, A); // thin team stripe
  const n = Math.max(list.length, Math.round(d / 205)), order = [0, ...Array.from({ length: n - 2 }, (_, j) => 1 + (j % (list.length - 2))), list.length - 1];
  const wt = (ci) => S.weights[ci % S.weights.length], tot = order.reduce((a, ci) => a + wt(ci), 0);
  let y = -d / 2;
  order.forEach((ci, i0) => {
    const L = (wt(ci) / tot) * d, yc = y + L / 2, fr = FRONT[i0 % FRONT.length], f = w / 2 + fr;
    k.box(fr * 0.5, yc, w + 6 + Math.abs(fr), L - 6, 2, 0.7, S.ground[(ci + i0) % S.ground.length]);
    list[ci](k, { B: -w / 2 - 6, w, h, A, fx, f }, yc, L - 8, r);
    y += L;
  });
}
