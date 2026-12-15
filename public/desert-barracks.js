// desert-barracks.js - the barracks of the desert skin (skin.js): a lived-in army camp in the style of a forward base in Iraq.
// No two sections look alike: each is its own little compound and each sits a bit further forward or back.
// SCALE: the units are the yardstick. A soldier is SOL = 35 kit units tall (about 1.8 m, so M = 19 units per metre), a tank 115 x 50 x 38.
// Doors are 42 high, a storey is 58, a sandbag wall 23, a crate 14, a barrel 17, a truck 95 long - everything is measured against that.
// k = kit of models3d.js (box, cyl, prism, pyr), w deep (x, towards the field = +) and d long (y), h height in kit units,
// A = team colour, gap = free space in front, fx = { flag, rotor, blink, steam } for the moving parts (made after baking).
const DK = '#3b2f24', SD = '#cdb086', SD2 = '#bf9f74', SD3 = '#d9c096', SD4 = '#b39668', POLE = '#4a4a44';
const CV = ['#a39a6c', '#7d7a52', '#c8b98c', '#8f8a62', '#b2a57a'], BAG = '#b9a679', BAG2 = '#a8956a', EARTH = ['#b89a6c', '#a98c60', '#c2a676', '#9c8157', '#b3996d'];
const OLV = '#6f6c4a', RUST = '#8a5a3a', GRN = '#4d5a3a', STEEL = '#6b6f72';
const DOOR = 42, FLOOR = 58;

function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const pick = (r, a) => a[Math.floor(r() * a.length)];

// ---------- small parts (all in the unit scale above)
// a sandbag wall, 23 high: single bags in two courses, the upper one shifted by half a bag (colours only from the palette above, so no extra draw call)
const bags = (k, x, y, L, W, z = 2) => {
  const along = W >= L, len = along ? W : L, n = Math.max(1, Math.round(len / 15)), step = len / n;
  for (let c = 0; c < 2; c++) for (let i = 0; i < n - c; i++) {
    const o = -len / 2 + step * (i + 0.5 + c * 0.5), bl = step - 1.2, bw = (along ? L : W) - c * 3, col = (i + c) % 2 ? BAG : BAG2;
    along ? k.box(x, y + o, bw, bl, z + c * 12, c ? 10 : 12, col) : k.box(x + o, y, bl, bw, z + c * 12, c ? 10 : 12, col);
  }
};
const crate = (k, x, y, s, z, col) => { k.box(x, y, s, s * 1.1, z, s, col); k.box(x, y, s + 0.8, s * 1.1 + 0.8, z + s - 2.2, 2.2, SD4); for (const d of [-0.3, 0.3]) k.box(x, y + d * s * 1.1, s + 0.7, 1.4, z, s - 2.2, DK); }; // s about 14: a lid and two battens
const barrel = (k, x, y, z, col) => { k.cyl(x, y, 5.5, z, 17, col); for (const h of [3.5, 8, 12.5]) k.cyl(x, y, 5.8, z + h, 1.1, '#2a2620'); k.cyl(x, y, 4.6, z + 17, 0.5, '#2a2620'); k.cyl(x + 2.4, y + 1.2, 0.9, z + 17.4, 0.9, POLE); }; // three hoops, a sunk lid, a bung
const pole = (k, x, y, z, hh, r = 1.4) => k.cyl(x, y, r, z, hh, POLE);
const door = (k, x, y, wd = 24, hh = DOOR, z = 2) => { // a plank door in a frame, with a lintel, a step and a handle
  k.box(x, y, 1.6, wd, z, hh, DK); k.box(x + 0.4, y, 1.8, wd + 6, z + hh, 4, SD4);
  for (const s of [-1, 1]) k.box(x + 0.5, y + s * (wd / 2 + 1.6), 2, 3.2, z, hh, SD4);
  for (const d of [-0.25, 0, 0.25]) k.box(x + 0.9, y + d * wd, 0.5, 0.9, z + 1, hh - 2, '#2a2620');
  for (const h of [0.2, 0.72]) k.box(x + 1.1, y, 0.5, wd - 2, z + hh * h, 2.2, '#2a2620');
  k.box(x + 1.6, y + wd * 0.33, 1.2, 1.6, z + hh * 0.46, 1.6, POLE); k.box(x + 4, y, 8, wd + 10, z - 1.5, 2.6, SD4);
};
const win = (k, x, y, z, wd = 13, hh = 22) => { // a window: dark opening, sill, lintel, a cross bar, and on some a shutter left ajar
  k.box(x, y, 1.4, wd, z, hh, '#2a2620'); k.box(x + 0.5, y, 2.4, wd + 5, z - 2.5, 2.5, SD4); k.box(x + 0.4, y, 1.8, wd + 3, z + hh, 2.2, SD4);
  k.box(x + 0.9, y, 0.5, 0.9, z, hh, POLE); k.box(x + 0.9, y, 0.5, wd, z + hh * 0.55, 0.9, POLE);
  const pick3 = Math.abs(Math.round(x * 3 + y * 7 + z)) % 4;
  if (pick3 < 2) { const s = pick3 ? 1 : -1, col = pick3 ? GRN : RUST; k.box(x + 1.3, y + s * (wd / 2 + wd * 0.24), 0.9, wd * 0.48, z, hh, col); for (const h of [0.25, 0.7]) k.box(x + 1.8, y + s * (wd / 2 + wd * 0.24), 0.5, wd * 0.48, z + hh * h, 1, DK); }
};
function stairs(k, x, y, n, wd, rise = 7.5) { for (let i = 0; i < n; i++) k.box(x + (n - i) * 6, y, 6, wd, 2, 4 + i * rise, SD4); }
function camoNet(k, x, y, L, W, z, r) { // a net on poles: patches in three colours
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) pole(k, x + sx * (L / 2 - 2), y + sy * (W / 2 - 2), 2, z - 2);
  for (let i = 0; i < 5; i++) k.box(x + (r() - 0.5) * L * 0.3, y + (r() - 0.5) * W * 0.3, L * (0.5 + r() * 0.5), W * (0.5 + r() * 0.5), z + i * 0.6, 0.7, ['#7a7752', '#a39a6c', '#5d6046'][i % 3]);
}
// a tent: low walls and a gable roof (ridge along y, or along x with ridgeX); door on the front
function tent(k, x, y, L, Wd, h, col, ridgeX = false, trim = null) {
  const wh = h * 0.42;
  k.box(x, y, L, Wd, 2, wh, col);
  if (ridgeX) k.prism(x, y, Wd + 3, L + 3, 2 + wh, h - wh, col, Math.PI / 2); else k.prism(x, y, L + 3, Wd + 3, 2 + wh, h - wh, col);
  const dh = Math.min(DOOR - 4, h - 6);
  k.box(x + L / 2, y, 1.2, Math.min(24, Wd * 0.4), 2, dh, '#2d2519');
  if (trim) k.box(x, y, L + 0.8, Wd + 0.8, 2 + wh - 2, 2, trim);
  for (const sy of [-1, 1]) pole(k, x + L / 2 + 4, y + sy * (Wd / 2 + 4), 2, 8, 0.7);
}
// the game's tank is 115 x 50 x 38; v = lying across (along y)
function tank(k, x, y, A, v = false) {
  const m = (dx, dy, L, W) => (v ? [x + dy, y + dx, W, L] : [x + dx, y + dy, L, W]);
  k.box(...m(0, -20, 108, 11), 2, 14, '#4a4636'); k.box(...m(0, 20, 108, 11), 2, 14, '#4a4636');
  k.box(...m(-2, 0, 100, 32), 8, 10, OLV); k.box(...m(-8, 0, 54, 32), 18, 11, '#7a7752');
  k.box(...m(46, 0, 74, 4.5), 24, 4.5, '#3a3a34'); k.box(...m(-2, 0, 8, 18), 29, 3, A);
}
// a truck: 95 long, cab and bed under a tarp
function truck(k, x, y, col, v = false, tarp = '#8f8a62') {
  const m = (dx, dy, L, W) => (v ? [x + dy, y + dx, W, L] : [x + dx, y + dy, L, W]);
  k.box(...m(30, 0, 32, 40), 8, 30, col); k.box(...m(40, 0, 6, 34), 24, 12, '#2a3a40');
  k.box(...m(-16, 0, 66, 40), 8, 6, '#4a4636'); k.prism(...m(-16, 0, 66, 40), 14, 26, tarp);
  for (const dx of [-38, -10, 30]) for (const dy of [-21, 21]) k.box(...m(dx, dy, 18, 7), 2, 16, '#26241f');
}
function dome(k, x, y, r, z, col) { for (let i = 0; i < 4; i++) k.cyl(x, y, r * (1 - i * 0.2), z + i * 6, 6.2, col); }
function lamp(k, fx, x, y, z, ph) { k.cyl(x, y, 1.2, z, 30, POLE); fx.blink(x, y, z + 31, '#ffd070', ph); }

// ---------- the compounds: c = { B back, w, h, A, fx, f front line of this compound }
const COMPOUNDS = [
  function roundTower(k, c, y) { // corner: a round sandstone tower, a sandbag nest and two small tents
    const th = 170, tx = c.f - 52;
    k.cyl(tx, y, 36, 2, th, SD); k.cyl(tx, y, 41, th + 2, 7, SD2);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; k.box(tx + Math.cos(a) * 39, y + Math.sin(a) * 39, 8, 8, th + 9, 14, SD3); }
    door(k, tx + 35, y, 22); for (const a of [0.8, 2.4, 4.1]) win(k, tx + Math.cos(a) * 36, y + Math.sin(a) * 36, 100, 11, 22);
    win(k, tx + 35, y, 100, 11, 22); k.box(tx + 36, y, 1.5, 32, 60, 3, c.A);
    pole(k, tx, y, th + 9, 56, 1.8); c.fx.flag(tx, y, th + 60, 52, 30, -Math.PI / 2, 2); c.fx.blink(tx, y, th + 68, '#ff4a2a', 1);
    bags(k, c.f - 4, y - 56, 12, 40); bags(k, c.f - 4, y + 52, 12, 40);
    tent(k, c.B + 44, y - 66, 80, 60, 50, CV[0]); tent(k, c.B + 42, y + 64, 74, 54, 46, CV[1]);
    crate(k, c.f - 20, y - 88, 14, 2, RUST); crate(k, c.f - 20, y + 86, 13, 2, GRN);
  },
  function tentRow(k, c, y, L, r) { // three tents of different size and colour, gear between them
    tent(k, c.f - 52, y - L * 0.33, 96, 58, 54, CV[2], false, c.A);
    tent(k, c.f - 70, y + 2, 88, 54, 58, CV[1], true);
    tent(k, c.f - 46, y + L * 0.34, 80, 46, 48, CV[3], false);
    for (let i = 0; i < 3; i++) crate(k, c.f - 6, y - 24 + i * 22 + r() * 4, 13 + r() * 4, 2, pick(r, [RUST, GRN, '#7a6a48']));
    barrel(k, c.B + 10, y - L * 0.4, 2, RUST); barrel(k, c.B + 10, y - L * 0.4 + 14, 2, GRN); barrel(k, c.B + 24, y - L * 0.4 + 6, 2, STEEL);
    pole(k, c.f - 10, y - L * 0.16, 2, 36); pole(k, c.f - 10, y + L * 0.1, 2, 36); k.box(c.f - 10, y - L * 0.03, 1.5, L * 0.26, 36, 1, '#2a2620'); // clothes line with washing
    for (let i = 0; i < 4; i++) k.box(c.f - 10, y - L * 0.14 + i * 11, 1.5, 7, 22, 14, ['#dcd5c0', c.A, '#8f8a62', '#cfc7b0'][i]);
  },
  function sandHouse(k, c, y, L) { // two storeys, an outside stair, a roof terrace with a water tank and a dish
    const hw = c.f - c.B - 36, hx = c.B + hw / 2 + 4, W = L * 0.78;
    k.box(hx, y, hw, W, 2, FLOOR, SD); k.box(hx, y, hw + 4, W + 4, FLOOR + 2, 4, SD2);
    k.box(hx - 16, y - W * 0.1, hw * 0.55, W * 0.55, FLOOR + 6, FLOOR - 4, SD3); k.box(hx - 16, y - W * 0.1, hw * 0.55 + 4, W * 0.55 + 4, 2 * FLOOR + 2, 4, SD2);
    door(k, hx + hw / 2, y + W * 0.3, 24); for (const dy of [-0.3, -0.05, 0.14]) win(k, hx + hw / 2, y + W * dy, 24);
    for (const dy of [-0.3, -0.1, 0.1]) win(k, hx - 16 + hw * 0.275, y - W * 0.1 + W * dy * 0.9, FLOOR + 22);
    stairs(k, hx + hw / 2 + 2, y - W * 0.46, 8, 14);
    k.cyl(hx + 14, y + W * 0.3, 11, FLOOR + 6, 26, STEEL);
    k.cyl(hx - 16, y + W * 0.34, 8, 2 * FLOOR + 6, 2, '#c8c2b0'); k.box(hx - 16, y + W * 0.34, 12, 2, 2 * FLOOR + 8, 12, '#c8c2b0'); // dish
    for (const sy of [-1, 1]) pole(k, c.f - 8, y + W * 0.05 + sy * 26, 2, 38); k.box(c.f - 8, y + W * 0.05, 38, 60, 40, 2.5, CV[2]); // awning
    barrel(k, c.f - 22, y - W * 0.42, 2, GRN);
  },
  function vehicleYard(k, c, y, L, r) { // a yard with sandbag walls, a tank under a camo net and a truck
    bags(k, c.B + 14, y, 10, L * 0.86); bags(k, c.f - 56, y - L * 0.46, 108, 10); bags(k, c.f - 56, y + L * 0.46, 108, 10);
    tank(k, c.f - 66, y - L * 0.24, c.A); camoNet(k, c.f - 66, y - L * 0.24, 128, 66, 52, r);
    truck(k, c.f - 60, y + L * 0.26, '#6f6c4a', true, '#7d7a52');
    for (let i = 0; i < 3; i++) crate(k, c.B + 30, y - 18 + i * 18, 14, 2, i === 1 ? GRN : RUST);
  },
  function hangar(k, c, y, L) { // a half-round tarp hangar, open at the front, a tank inside
    const hx = c.f - 86, hw = 150, W = L * 0.84;
    for (const sy of [-1, 1]) k.box(hx, y + sy * (W / 2 - 5), hw, 10, 2, 76, '#8f8a62');
    k.box(hx - hw * 0.46, y, hw * 0.08, W, 2, 76, '#7a7752');
    [[1, 78, 10], [0.88, 88, 10], [0.68, 98, 10], [0.4, 108, 6]].forEach(([f, z, hh], i) => k.box(hx, y, hw, W * f, z, hh, i % 2 ? '#a39a6c' : '#8f8a62'));
    tank(k, hx + 4, y, c.A); k.box(hx - 8, y, 22, 22, 115, 0.8, c.A);
    bags(k, c.f - 6, y - L * 0.44, 12, 22); barrel(k, c.f - 14, y + L * 0.44, 2, RUST); barrel(k, c.f - 14, y + L * 0.44 - 13, 2, GRN);
  },
  function command(k, c, y, L) { // the big stone block with a dome, antennas and the flag mast
    const hx = c.B + 70, W = L * 0.6;
    k.box(hx, y, 130, W, 2, FLOOR + 6, SD); k.box(hx, y, 134, W + 4, FLOOR + 8, 4, SD2);
    k.box(hx + 14, y, 96, W * 0.66, FLOOR + 12, 50, SD3); k.box(hx + 14, y, 100, W * 0.66 + 4, FLOOR + 62, 4, SD2);
    dome(k, hx - 36, y - W * 0.22, 26, FLOOR + 12, SD3); dome(k, hx - 36, y + W * 0.22, 18, FLOOR + 12, SD2);
    door(k, hx + 65, y, 30, 46); k.box(hx + 66, y, 3, 44, 50, 5, c.A);
    for (const s of [-1, 1]) for (let i = 1; i <= 2; i++) { win(k, hx + 65, y + s * (i * 34 + 16), 22, 14, 24); win(k, hx + 62, y + s * (i * 30 + 12), FLOOR + 22, 12, 22); }
    for (const sy of [-1, 1]) { pole(k, c.f - 14, y + sy * 52, 2, 96, 2.2); c.fx.rotor(c.f - 14, y + sy * 52, 100, 24, 2.2, 'arm'); }
    pole(k, hx + 20, y + W * 0.4, FLOOR + 62, 120, 2.4); c.fx.flag(hx + 20, y + W * 0.4, FLOOR + 62 + 112, 84, 48, -Math.PI / 2, 1.3); k.cyl(hx + 20, y + W * 0.4, 5.5, FLOOR + 62 + 120, 5.5, '#c9a548');
    k.box(c.f - 12, y - W * 0.46, 34, 22, 2, 24, STEEL); barrel(k, c.f - 14, y - W * 0.46 + 24, 2, RUST); // generator
    bags(k, c.f - 4, y + W * 0.52, 12, 40);
  },
  function gate(k, c, y, L) { // the base gate: pillars, a barrier, a guard house, wings of hesco
    const gx = c.f - 12, hw = L * 0.22;
    k.box(c.f - 50, y, 100, hw * 2 + 30, 2, 1, '#9c8157'); // road
    for (const sy of [-1, 1]) { k.box(gx, y + sy * hw, 24, 22, 2, 104, SD); k.box(gx, y + sy * hw, 28, 26, 106, 6, SD2); k.box(gx + 13, y + sy * hw, 2, 16, 50, 14, c.A); }
    k.box(gx, y, 24, hw * 2 + 22, 112, 10, SD3); k.box(gx + 2, y, 3, hw * 1.4, 122, 8, c.A); // arch beam with team sign
    k.box(gx + 6, y - hw * 0.4, 4, hw * 0.8, 24, 4, '#efe8d6'); k.box(gx + 6, y - hw * 0.4 + 8, 4.2, 10, 24, 4, '#c0392b'); // barrier arm
    k.box(c.f - 62, y - L * 0.38, 44, 34, 2, 62, SD); k.box(c.f - 62, y - L * 0.38, 48, 38, 64, 5, SD2); win(k, c.f - 40, y - L * 0.38, 28, 16, 22); door(k, c.f - 40, y - L * 0.38 + 10, 14, 42);
    for (const sy of [-1, 1]) for (let i = 0; i < 4; i++) k.box(c.B + 22 + i * 26, y + sy * (L * 0.44), 22, 11, 2, 23, i % 2 ? SD4 : '#c9b27f'); // hesco wings
    lamp(k, c.fx, c.f - 4, y - L * 0.26, 2, 0); lamp(k, c.fx, c.f - 4, y + L * 0.3, 2, 2);
  },
  function longBarracks(k, c, y, L) { // a long adobe block with a row of windows, an arcade and tarps on the roof
    const hx = c.f - 58, W = L * 0.88;
    k.box(hx, y, 100, W, 2, FLOOR + 4, SD); k.box(hx, y, 104, W + 4, FLOOR + 6, 5, SD2);
    for (let i = 0; i < 5; i++) win(k, hx + 50, y - W * 0.38 + i * (W * 0.19), 26, 13, 22);
    door(k, hx + 50, y - W * 0.38 + W * 0.095, 26);
    for (let i = 0; i < 6; i++) k.box(hx + 56, y - W * 0.46 + i * (W * 0.184), 5, 6, 2, 44, SD3); // arcade pillars
    k.box(hx + 58, y, 18, W * 0.96, 46, 3, CV[2]); // arcade roof
    k.prism(hx - 10, y - W * 0.22, 44, 58, FLOOR + 11, 18, CV[0]); k.prism(hx + 8, y + W * 0.26, 36, 62, FLOOR + 11, 16, CV[1]);
    for (let i = 0; i < 3; i++) k.box(hx - 38, y - W * 0.3 + i * 52, 14, 22, FLOOR + 11, 14, '#d8d2c0'); // roof units
    c.fx.blink(hx - 38, y, FLOOR + 30, '#ff6a2a', 1);
    crate(k, c.f - 4, y + L * 0.42, 14, 2, GRN); barrel(k, c.f - 6, y - L * 0.44, 2, STEEL);
  },
  function courtyardHouse(k, c, y, L) { // a sandstone courtyard house: three wings round an open yard with a well and a shade roof
    const x0 = c.B + 6, x1 = c.f - 14, W = L * 0.9, T = 34, hgt = FLOOR + 6;
    const xm = (x0 + x1) / 2, depth = x1 - x0;
    k.box(x0 + T / 2, y, T, W, 2, hgt, SD); k.box(x0 + T / 2, y, T + 4, W + 4, hgt + 2, 4, SD2); // back wing
    for (const sy of [-1, 1]) { k.box(xm, y + sy * (W / 2 - T / 2), depth, T, 2, hgt - 8, SD3); k.box(xm, y + sy * (W / 2 - T / 2), depth + 4, T + 4, hgt - 6, 4, SD2); } // side wings
    for (let i = -2; i <= 2; i++) { win(k, x0 + T + 0.6, y + i * (W * 0.17), 22, 14, 24); k.box(x0 + T - 2, y + i * (W * 0.17), 2, 14, 2 + hgt * 0.7, 3, SD4); } // windows on the yard side
    for (const sy of [-1, 1]) for (let i = 0; i < 3; i++) win(k, xm - depth * 0.3 + i * depth * 0.28, y + sy * (W / 2 - T - 0.6), 22, 14, 24); // inner faces of the side wings
    k.box(x1 - 4, y - W * 0.3, 8, W * 0.22, 2, 36, SD); k.box(x1 - 4, y + W * 0.3, 8, W * 0.22, 2, 36, SD); k.box(x1 - 4, y, 10, W * 0.4, 36, 8, SD2); // a low front wall with a gate arch
    k.cyl(xm + 20, y - 24, 11, 2, 15, SD4); k.cyl(xm + 20, y - 24, 8, 17, 0.6, '#2a3a40'); for (const s of [-1, 1]) pole(k, xm + 20, y - 24 + s * 11, 17, 30, 1.1); k.box(xm + 20, y - 24, 3, 26, 46, 2, POLE); // the well with a beam
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) pole(k, xm - 26 + sx * 28, y + 28 + sy * 22, 2, 52, 1.8);
    k.box(xm - 26, y + 28, 70, 56, 54, 2.5, CV[4]); k.box(xm - 26, y + 28, 24, 12, 2, 12, '#8a7650'); k.box(xm - 26, y + 28 - 18, 24, 5, 2, 8, '#6b5a3a'); // shade roof and a bench
    c.fx.flag(x0 + T / 2, y + W * 0.4, hgt + 4 + 40, 36, 20, -Math.PI / 2, 3); pole(k, x0 + T / 2, y + W * 0.4, hgt + 4, 42, 1.3);
  },
  function containerBlock(k, c, y, L, r) { // stacked shipping containers as quarters: two high, a walkway with rails and stairs
    const cl = 94, cw = 44, ch = 49, cols = ['#a9946a', '#8f8a62', '#9b6a4a', '#5f6f78', '#7d7a52', '#b0a078'];
    const bx = c.f - 70;
    for (let i = 0; i < 2; i++) for (let lv = 0; lv < 2; lv++) {
      const yy = y - cl / 2 - 2 + i * (cl + 4) - (L * 0.06), col = pick(r, cols);
      k.box(bx, yy, cw, cl, 2 + lv * ch, ch, col); k.box(bx, yy, cw + 1, cl + 1, 2 + lv * ch, 3, '#3a3a34'); k.box(bx, yy, cw + 1, cl + 1, 2 + (lv + 1) * ch - 3, 3, '#3a3a34'); // frame rails
      k.box(bx + cw / 2, yy + 22, 1.4, 20, 2 + lv * ch + 2, DOOR, DK); k.box(bx + cw / 2, yy - 20, 1.4, 14, 2 + lv * ch + 16, 18, '#2a2620'); // a door and a small window
      if (lv === 0 && i === 0) k.box(bx + cw / 2 + 0.5, yy + 22, 1.6, 20, 2 + DOOR - 6, 4, c.A);
    }
    const wy = y - L * 0.06;
    k.box(bx + cw / 2 + 11, wy, 20, 2 * cl + 8, 2 + ch, 3, '#3a3a34'); for (let i = 0; i <= 8; i++) pole(k, bx + cw / 2 + 20, wy - cl - 4 + i * (cl / 4 + 1), 2 + ch + 3, 22, 0.9); // walkway and rail posts
    k.box(bx + cw / 2 + 20, wy, 1, 2 * cl + 8, 2 + ch + 24, 1.2, POLE);
    stairs(k, bx + cw / 2 + 14, wy + cl + 14, 6, 14, 8.2);
    for (const dy of [-0.3, 0.3]) k.box(bx - cw / 2 - 6, y + L * dy, 12, 22, 12, 14, '#d8d2c0'); // air conditioners on the back
    k.box(bx, y - L * 0.06, cw - 4, 2 * cl, 2 + 2 * ch, 3, '#7a7752'); camoNet(k, bx, y - L * 0.06, 40, 120, 2 + 2 * ch + 14, r);
    bags(k, c.f - 4, y - L * 0.4, 12, 46); bags(k, c.f - 4, y + L * 0.38, 12, 40); barrel(k, c.B + 12, y + L * 0.38, 2, STEEL);
  },
  function fieldHospital(k, c, y, L) { // a pale tent with a red cross and an ambulance
    tent(k, c.f - 76, y - L * 0.14, 110, 72, 66, '#d8d0b8', false, '#c0392b');
    k.box(c.f - 76 + 56, y - L * 0.14, 1.5, 8, 28, 28, '#c0392b'); k.box(c.f - 76 + 56, y - L * 0.14, 1.6, 28, 38, 8, '#c0392b');
    truck(k, c.f - 52, y + L * 0.36, '#e8e2d0', true, '#d8d0b8'); bags(k, c.f - 4, y - L * 0.42, 12, 36);
    k.box(c.B + 22, y - L * 0.14, 36, 44, 2, 44, '#bfb59a'); crate(k, c.B + 18, y + L * 0.2, 14, 2, '#cfc7b0');
  },
  function radioPost(k, c, y, L) { // masts with turning dishes and lights, containers and a shed
    for (const [dy, hh] of [[-0.34, 190], [0, 230], [0.34, 150]]) { pole(k, c.f - 76, y + L * dy, 2, hh, 2.2); k.box(c.f - 76, y + L * dy, 22, 2.5, hh - 20, 2.5, POLE); c.fx.blink(c.f - 76, y + L * dy, hh + 4, '#ff3b2a', dy * 5); }
    c.fx.rotor(c.f - 76, y, 150, 32, 1.8, 'arm');
    for (const dy of [-0.3, 0.3]) for (const dz of [0, 1]) k.box(c.f - 28, y + L * dy, 70, 30, 2 + dz * 42, 40, dz ? '#4a5d6a' : '#8a7a58');
    k.box(c.B + 34, y, 52, 58, 2, FLOOR, SD); k.box(c.B + 34, y, 56, 62, FLOOR + 2, 4, SD2); door(k, c.B + 60, y - 14, 22); win(k, c.B + 60, y + 14, 24);
  },
  function padHouse(k, c, y, L) { // a building with a helipad on the roof (empty), stairs and a wind sock
    const hx = c.f - 66, W = L * 0.8, top = 2 * FLOOR + 6;
    k.box(hx, y, 120, W, 2, 2 * FLOOR, SD); k.box(hx, y, 124, W + 4, 2 * FLOOR + 2, 5, SD2);
    k.box(hx, y, 104, W * 0.8, top + 2, 1.5, '#9a9282'); k.box(hx - 2, y, 10, 50, top + 4, 0.8, '#efe8d6'); k.box(hx - 2, y - 24, 10, 8, top + 4, 0.8, '#efe8d6'); k.box(hx - 2, y + 24, 10, 8, top + 4, 0.8, '#efe8d6');
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.box(hx + sx * 46, y + sy * W * 0.36, 10, 10, top + 3, 1, c.A);
    for (let i = -1; i <= 1; i++) { win(k, hx + 60, y + i * 44, 26); win(k, hx + 60, y + i * 44, FLOOR + 26); }
    door(k, hx + 60, y + W * 0.36, 24); stairs(k, hx + 62, y - W * 0.46, 8, 14, 14);
    pole(k, hx + 44, y + W * 0.42, top + 2, 30, 1.2); c.fx.flag(hx + 44, y + W * 0.42, top + 32, 24, 11, -Math.PI / 2, 4);
    truck(k, c.B + 34, y - L * 0.34, '#7d7a52', true, '#7d7a52'); barrel(k, c.B + 12, y + L * 0.42, 2, RUST);
  },
  function squareTower(k, c, y) { // the other corner: a square tower with a guard house, a searchlight and a flag
    const tx = c.f - 56, th = 150;
    k.box(tx, y, 76, 76, 2, th, SD); k.box(tx, y, 86, 86, th + 2, 6, SD2);
    for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) { k.box(tx + s * 40, y + i * 17, 7, 9, th + 8, 13, SD3); k.box(tx + i * 17, y + s * 40, 9, 7, th + 8, 13, SD3); }
    door(k, tx + 38, y, 24); for (let i = 0; i < 3; i++) { win(k, tx + 38, y + (i - 1) * 22, 70, 12, 22); win(k, tx + 38, y + (i - 1) * 22, 110, 12, 22); }
    k.box(tx, y, 44, 44, th + 8, 38, SD); k.box(tx, y, 50, 50, th + 46, 4, SD2); win(k, tx + 22, y, th + 20, 20, 16); // guard house on top
    pole(k, tx, y, th + 50, 56, 1.8); c.fx.flag(tx, y, th + 102, 52, 30, -Math.PI / 2, 5); c.fx.blink(tx + 24, y - 24, th + 12, '#fff2b0', 1);
    bags(k, c.f - 6, y - 56, 12, 40); bags(k, c.f - 6, y + 58, 12, 34);
    tent(k, c.B + 38, y - 56, 62, 48, 44, CV[3]); crate(k, c.B + 34, y + 58, 14, 2, RUST);
  },
];
const WEIGHTS = [0.07, 0.08, 0.075, 0.08, 0.075, 0.1, 0.07, 0.085, 0.08, 0.08, 0.065, 0.06, 0.075, 0.055];
const FRONT = [4, 12, -6, 16, 6, 0, 18, -4, 8, -8, 14, 2, 8, 6]; // how far each compound sits forward or back of the base line

/** build(k, w, d, h, A, gap, fx) */
// Every plain wall block of the camp gets the marks of a plastered mud house: a darker foot, beam ends under the roof, patches of newer
// plaster and a crack. The compounds stay as they are; this only adds to the big sand-coloured boxes they draw. Own random stream, palette colours only.
function dressWalls(k) {
  const q = rng(4177), box = k.box;
  return { ...k, box(lx, ly, L, Wd, z, hh, col, da = 0) {
    const m = box(lx, ly, L, Wd, z, hh, col, da);
    if (da || (col !== SD && col !== SD3) || hh < 40 || L < 30 || Wd < 30) return m;
    const fxp = lx + L / 2, other = col === SD ? SD3 : SD;
    if (z <= 6) box(lx, ly, L + 1.4, Wd + 1.4, z, 5 + q() * 3, SD4); // the foot, darkened by splashing rain and sand
    for (let i = 0, n = Math.max(2, Math.floor(Wd / 17)); i < n; i++) box(fxp + 1, ly - Wd / 2 + (Wd / n) * (i + 0.5), 2.2, 2.4, z + hh - 9, 2.4, DK); // beam ends on the front
    for (let i = 0, n = Math.max(2, Math.floor(L / 17)); i < n; i++) for (const sd of [-1, 1]) box(lx - L / 2 + (L / n) * (i + 0.5), ly + sd * (Wd / 2 + 1), 2.4, 2.2, z + hh - 9, 2.4, DK); // and on both sides
    for (let i = 0, n = 2 + Math.floor(q() * 3); i < n; i++) { const pw = 10 + q() * 22, ph = 7 + q() * 16; box(fxp + 0.2, ly + (q() - 0.5) * (Wd - pw - 4), 0.5, pw, z + 7 + q() * Math.max(1, hh - ph - 18), ph, q() < 0.6 ? other : SD2); } // plaster patches
    for (const sd of [-1, 1]) { const pw = 10 + q() * 20, ph = 8 + q() * 14; box(lx + (q() - 0.5) * (L - pw - 4), ly + sd * (Wd / 2 + 0.2), pw, 0.5, z + 8 + q() * Math.max(1, hh - ph - 18), ph, other); }
    if (q() < 0.6) { let cy = ly + (q() - 0.5) * Wd * 0.7, cz = z + hh - 10; for (let i = 0; i < 4; i++) { const len = 5 + q() * 6; cz -= len; box(fxp + 0.3, cy, 0.5, 0.7, cz, len + 0.6, DK); cy += (q() - 0.5) * 5; } } // a crack running down from the roof
    return m;
  } };
}
export function desertBarracks(k0, w, d, h, A, gap, fx) {
  const k = /[?&]oldworld=1/.test(typeof location !== 'undefined' ? location.search : '') ? k0 : dressWalls(k0); // ?oldworld=1 (development): the camp as it was
  const r = rng(77);
  k.box(0, 0, w + 44, d + 40, 0, 2, '#b89a6c'); // packed earth under everything
  k.box(w / 2 + 8 + gap / 2, 0, gap + 24, 34, 0, 2.4, '#a98c60'); // the track to the field
  k.box(w / 2 + 26, 0, 3, d + 40, 2, 0.8, A); // thin team stripe
  // one compound per 205 kit units of width: the two towers stay at the corners, the ones between repeat (a wider field gets more of them, each differently arranged by the random stream)
  const n = Math.max(COMPOUNDS.length, Math.round(d / 205)), order = [0, ...Array.from({ length: n - 2 }, (_, j) => 1 + (j % (COMPOUNDS.length - 2))), COMPOUNDS.length - 1];
  const tot = order.reduce((a, i) => a + WEIGHTS[i], 0);
  let y = -d / 2;
  order.forEach((ci, i0) => {
    const fn = COMPOUNDS[ci], i = ci + (i0 >= COMPOUNDS.length ? 3 : 0);
    const L = (WEIGHTS[ci] / tot) * d, yc = y + L / 2;
    const f = w / 2 + FRONT[ci], tone = EARTH[i % EARTH.length];
    k.box(FRONT[ci] * 0.5, yc, w + 6 + Math.abs(FRONT[ci]), L - 6, 2, 0.7, tone); // a ground patch of its own tone, shifted with the compound
    k.box(f - 10, yc + (r() - 0.5) * L * 0.2, 26 + r() * 20, 30 + r() * 30, 2.7, 0.4, '#9c8157'); // worn spot
    fn(k, { B: -w / 2 - 6, w, h, A, fx, f }, yc, L - 8, r);
    y += L;
  });
}
