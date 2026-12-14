// desert-barracks.js - the barracks of the desert skin (skin.js): a lived-in army camp in the style of a forward base in Iraq.
// No two sections look alike: each is its own little compound (tents, sandstone houses, vehicle yards, a hangar, a command post,
// a gate, an ammo depot, a field hospital, a radio post, a rooftop helipad, towers) and each sits a bit further forward or back.
// k = kit of models3d.js (box, cyl, prism, pyr), w deep (x, towards the field = +) and d long (y), h height in kit units,
// A = team colour, gap = free space in front, fx = { flag, rotor, blink, steam } for the moving parts (made after baking).
const DK = '#3b2f24', SD = '#cdb086', SD2 = '#bf9f74', SD3 = '#d9c096', SD4 = '#b39668', POLE = '#4a4a44';
const CV = ['#a39a6c', '#7d7a52', '#c8b98c', '#8f8a62', '#b2a57a'], BAG = '#b9a679', BAG2 = '#a8956a', EARTH = ['#b89a6c', '#a98c60', '#c2a676', '#9c8157', '#b3996d'];
const OLV = '#6f6c4a', RUST = '#8a5a3a', GRN = '#4d5a3a', STEEL = '#6b6f72';

function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const pick = (r, a) => a[Math.floor(r() * a.length)];

// ---------- small parts
const bags = (k, x, y, L, W, z = 2) => { k.box(x, y, L, W, z, 6, BAG); k.box(x, y, L - 2, W - 1.5, z + 6, 4, BAG2); };
const crate = (k, x, y, s, z, col) => k.box(x, y, s, s * 1.1, z, s * 0.8, col);
const barrel = (k, x, y, z, col) => { k.cyl(x, y, 4, z, 9, col); k.cyl(x, y, 4.2, z + 4, 1, '#2a2620'); };
const pole = (k, x, y, z, hh, r = 1.2) => k.cyl(x, y, r, z, hh, POLE);
const door = (k, x, y, wd, hh, z = 2) => { k.box(x, y, 1.6, wd, z, hh, DK); k.box(x + 0.4, y, 1.8, wd + 4, z + hh, 3, SD4); };
const win = (k, x, y, z, wd = 11, hh = 13) => { k.box(x, y, 1.4, wd, z, hh, '#2a2620'); k.box(x + 0.5, y, 2.2, wd + 4, z - 2, 2, SD4); };
function stairs(k, x, y, n, wd) { for (let i = 0; i < n; i++) k.box(x + (n - i) * 5, y, 5, wd, 2, 4 + i * 4, SD4); }
function camoNet(k, x, y, L, W, z, r) { // a net on poles: patches in three colours
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) pole(k, x + sx * (L / 2 - 2), y + sy * (W / 2 - 2), 2, z - 2);
  for (let i = 0; i < 5; i++) k.box(x + (r() - 0.5) * L * 0.4, y + (r() - 0.5) * W * 0.4, L * (0.45 + r() * 0.5), W * (0.45 + r() * 0.5), z + i * 0.5, 0.6, ['#7a7752', '#a39a6c', '#5d6046'][i % 3]);
}
// a tent: low walls and a gable roof (ridge along y, or along x with ridgeX); door on the front
function tent(k, x, y, L, Wd, h, col, ridgeX = false, trim = null) {
  const wh = h * 0.4;
  k.box(x, y, L, Wd, 2, wh, col);
  if (ridgeX) k.prism(x, y, Wd + 3, L + 3, 2 + wh, h - wh, col, Math.PI / 2); else k.prism(x, y, L + 3, Wd + 3, 2 + wh, h - wh, col);
  k.box(x + L / 2, y, 1.2, Math.min(14, Wd * 0.4), 2, wh * 0.95, '#2d2519');
  if (trim) k.box(x, y, L + 0.8, Wd + 0.8, 2 + wh - 1.6, 1.6, trim);
  for (const sy of [-1, 1]) pole(k, x + L / 2 + 3, y + sy * (Wd / 2 + 3), 2, 5, 0.6); // guy poles at the front corners
}
// vehicles; v = lying across (along y)
function tank(k, x, y, A, v = false) {
  const m = (dx, dy, L, W) => (v ? [x + dy, y + dx, W, L] : [x + dx, y + dy, L, W]);
  k.box(...m(0, -14, 60, 8), 2, 9, '#4a4636'); k.box(...m(0, 14, 60, 8), 2, 9, '#4a4636');
  k.box(...m(0, 0, 56, 24), 5, 8, OLV); k.box(...m(-4, 0, 26, 20), 13, 8, '#7a7752');
  k.box(...m(24, 0, 44, 3), 17, 3, '#3a3a34'); k.box(...m(6, 0, 4, 8), 13, 2, A);
}
function truck(k, x, y, col, v = false, tarp = '#8f8a62') {
  const m = (dx, dy, L, W) => (v ? [x + dy, y + dx, W, L] : [x + dx, y + dy, L, W]);
  k.box(...m(14, 0, 22, 22), 6, 15, col); k.box(...m(19, 0, 5, 18), 14, 6, '#2a3a40'); // cab and windscreen
  k.box(...m(-14, 0, 40, 22), 5, 4, '#4a4636'); k.prism(...m(-14, 0, 40, 22), 9, 14, tarp); // load bed with a tarp
  for (const dx of [-24, -6, 16]) for (const dy of [-12, 12]) k.box(...m(dx, dy, 9, 4), 2, 8, '#26241f');
}
function dome(k, x, y, r, z, col) { for (let i = 0; i < 4; i++) k.cyl(x, y, r * (1 - i * 0.2), z + i * 4, 4.2, col); }
function lamp(k, fx, x, y, z, ph) { k.cyl(x, y, 1, z, 12, POLE); fx.blink(x, y, z + 13, '#ffd070', ph); }

// ---------- the compounds: c = { F front (x), B back, w, h, A, fx, f front line of this compound }
const COMPOUNDS = [
  function roundTower(k, c, y, L) { // corner: a round sandstone tower, crenels, a flag, a sandbag nest and two small tents
    const th = c.h * 1.5, tx = c.f - 56;
    k.cyl(tx, y, 46, 2, th, SD); k.cyl(tx, y, 52, th + 2, 6, SD2);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; k.box(tx + Math.cos(a) * 49, y + Math.sin(a) * 49, 9, 9, th + 8, 9, SD3); }
    k.box(tx + 45, y, 1.5, 16, 2, 26, DK); for (const a of [0.7, 2.4, 4]) win(k, tx + Math.cos(a) * 46, y + Math.sin(a) * 46, th * 0.6, 8, 14);
    pole(k, tx, y, th + 8, 48, 1.8); c.fx.flag(tx, y, th + 50, 52, 30, -Math.PI / 2, 2); c.fx.blink(tx, y, th + 58, '#ff4a2a', 1);
    bags(k, c.f - 4, y - 50, 14, 52); bags(k, c.f - 4, y + 56, 14, 36);
    tent(k, c.B + 34, y - 62, 44, 36, 28, CV[0]); tent(k, c.B + 36, y + 58, 40, 34, 26, CV[1]);
    crate(k, c.f - 24, y - 88, 12, 2, RUST); crate(k, c.f - 24, y + 90, 10, 2, GRN);
  },
  function tentRow(k, c, y, L, r) { // three tents of different size and colour, gear between them
    tent(k, c.f - 44, y - L * 0.3, 70, 52, 34, CV[2], false, c.A);
    tent(k, c.f - 62, y + 2, 56, 56, 38, CV[1], true);
    tent(k, c.f - 40, y + L * 0.3, 74, 46, 30, CV[3], false);
    for (let i = 0; i < 4; i++) crate(k, c.f - 6, y - 44 + i * 26 + r() * 6, 10 + r() * 4, 2, pick(r, [RUST, GRN, '#7a6a48']));
    barrel(k, c.B + 12, y - 70, 2, RUST); barrel(k, c.B + 12, y - 58, 2, GRN); barrel(k, c.B + 22, y - 64, 2, STEEL);
    k.box(c.f - 10, y - L * 0.16, 3, 26, 2, 2, '#6b5a3a'); // a clothes line with washing
    for (let i = 0; i < 4; i++) k.box(c.f - 10, y - L * 0.16 + 4 + i * 5, 1.5, 4, 5, 6, ['#dcd5c0', c.A, '#8f8a62', '#cfc7b0'][i]);
  },
  function sandHouse(k, c, y, L) { // two storeys, an outside stair, a roof terrace with a water tank and a dish
    const hw = c.f - c.B - 40, hx = c.B + hw / 2 + 6;
    k.box(hx, y, hw, L * 0.78, 2, 50, SD); k.box(hx, y, hw + 4, L * 0.78 + 4, 52, 4, SD2);
    k.box(hx - 14, y - L * 0.06, hw * 0.55, L * 0.5, 56, 30, SD3); k.box(hx - 14, y - L * 0.06, hw * 0.55 + 4, L * 0.5 + 4, 86, 4, SD2);
    door(k, hx + hw / 2, y + L * 0.2, 18, 30); for (let i = -1; i <= 1; i++) win(k, hx + hw / 2, y - L * 0.22 + i * 28, 28); win(k, hx + hw / 2, y + L * 0.05, 28);
    for (let i = -1; i <= 1; i++) win(k, hx - 14 + hw * 0.275, y - L * 0.06 + i * 36, 66, 11, 14);
    stairs(k, hx + hw / 2 + 4, y - L * 0.36, 5, 12);
    k.cyl(hx + 8, y + L * 0.22, 9, 56, 20, STEEL);
    k.cyl(hx - 14, y + L * 0.28, 6, 90, 2, '#c8c2b0'); k.box(hx - 14, y + L * 0.28, 8, 2, 92, 8, '#c8c2b0');
    k.box(c.f - 8, y + L * 0.1, 34, 50, 26, 2, CV[2]); for (const sy of [-1, 1]) pole(k, c.f - 8, y + L * 0.1 + sy * 22, 2, 24); // awning
    barrel(k, c.f - 22, y - L * 0.38, 2, GRN);
  },
  function vehicleYard(k, c, y, L, r) { // a yard with a U of sandbags, two tanks across each other, a camo net
    bags(k, c.B + 24, y, 8, L * 0.8); bags(k, c.f - 40, y - L * 0.42, 70, 8); bags(k, c.f - 40, y + L * 0.42, 70, 8);
    tank(k, c.f - 52, y - L * 0.2, c.A); tank(k, c.f - 70, y + L * 0.18, c.A, true);
    camoNet(k, c.f - 52, y - L * 0.2, 74, 50, 24, r);
    for (let i = 0; i < 3; i++) crate(k, c.B + 14, y - 24 + i * 22, 12, 2, i === 1 ? GRN : RUST);
  },
  function hangar(k, c, y, L) { // a half-round tarp hangar, open at the front, a truck inside
    const hx = c.f - 70, hw = 120;
    for (const sy of [-1, 1]) k.box(hx, y + sy * (L * 0.4), hw, 10, 2, 46, '#8f8a62');
    k.box(hx - hw * 0.45, y, hw * 0.1, L * 0.8, 2, 46, '#7a7752');
    [[1, 46], [0.86, 56], [0.66, 64], [0.4, 68]].forEach(([f, z], i) => k.box(hx, y, hw, L * 0.8 * f, z, i === 3 ? 4 : 10, i % 2 ? '#a39a6c' : '#8f8a62'));
    truck(k, hx + 4, y, '#6f6c4a'); k.box(hx - 8, y, 20, 20, 72, 0.8, c.A);
    bags(k, c.f - 6, y - L * 0.42, 12, 18); barrel(k, c.f - 12, y + L * 0.44, 2, RUST);
  },
  function command(k, c, y, L) { // the big stone block with a dome, antennas and the flag mast
    const hx = c.B + 62;
    k.box(hx, y, 110, L * 0.62, 2, 52, SD); k.box(hx, y, 114, L * 0.62 + 4, 54, 4, SD2);
    k.box(hx + 16, y, 80, L * 0.42, 58, 22, SD3); k.box(hx + 16, y, 84, L * 0.42 + 4, 80, 3, SD2);
    dome(k, hx - 24, y - L * 0.14, 20, 58, SD3); dome(k, hx - 24, y + L * 0.14, 14, 58, SD2);
    door(k, hx + 55, y, 22, 34); k.box(hx + 56, y, 3, 34, 38, 4, c.A);
    for (const s of [-1, 1]) for (let i = 1; i <= 2; i++) win(k, hx + 55, y + s * (i * 30 + 14), 30);
    for (const sy of [-1, 1]) { pole(k, c.f - 12, y + sy * 36, 2, 70, 2); c.fx.rotor(c.f - 12, y + sy * 36, 74, 18, 2.2, 'arm'); }
    pole(k, hx + 20, y + L * 0.3, 80, 90, 2.2); c.fx.flag(hx + 20, y + L * 0.3, 160, 80, 46, -Math.PI / 2, 1.3); k.cyl(hx + 20, y + L * 0.3, 5, 168, 5, '#c9a548');
    k.box(c.f - 8, y - L * 0.36, 20, 14, 2, 12, STEEL); barrel(k, c.f - 12, y - L * 0.44, 2, RUST); // generator
    bags(k, c.f - 4, y + L * 0.38, 12, 40);
  },
  function gate(k, c, y, L) { // the base gate: pillars, a barrier, a guard house, wings of hesco
    const gx = c.f - 14;
    k.box(c.f - 48, y, 96, L * 0.22, 2, 1, '#9c8157'); // road
    for (const sy of [-1, 1]) { k.box(gx, y + sy * L * 0.17, 20, 16, 2, 62, SD); k.box(gx, y + sy * L * 0.17, 24, 20, 64, 5, SD2); k.box(gx + 11, y + sy * L * 0.17, 2, 14, 40, 10, c.A); }
    k.box(gx, y, 22, L * 0.4, 66, 8, SD3); k.box(gx + 2, y, 3, L * 0.2, 74, 6, c.A); // arch beam with team sign
    k.box(gx + 6, y - L * 0.08, 3, L * 0.16, 28, 2.5, '#efe8d6'); k.box(gx + 6, y - L * 0.08 + 4, 3.2, 8, 28, 2.5, '#c0392b'); // barrier arm
    k.box(c.f - 54, y - L * 0.34, 34, 24, 2, 30, SD); k.box(c.f - 54, y - L * 0.34, 38, 28, 32, 4, SD2); win(k, c.f - 37, y - L * 0.34, 14, 14, 12);
    for (const sy of [-1, 1]) for (let i = 0; i < 4; i++) k.box(c.B + 20 + i * 22, y + sy * (L * 0.42), 18, 10, 2, 22, i % 2 ? SD4 : '#c9b27f'); // hesco wings
    lamp(k, c.fx, c.f - 4, y - L * 0.3, 2, 0); lamp(k, c.fx, c.f - 4, y + L * 0.3, 2, 2);
  },
  function longBarracks(k, c, y, L) { // a long adobe block with a row of windows, an arcade and tarps on the roof
    const hx = c.f - 54;
    k.box(hx, y, 86, L * 0.86, 2, 44, SD); k.box(hx, y, 90, L * 0.86 + 4, 46, 4, SD2);
    for (let i = 0; i < 5; i++) win(k, hx + 43, y - L * 0.34 + i * (L * 0.17), 24, 11, 14);
    door(k, hx + 43, y - L * 0.34 + L * 0.085 + 1, 16, 26);
    for (let i = 0; i < 5; i++) k.box(hx + 47, y - L * 0.42 + i * (L * 0.2), 4, 5, 2, 20, SD3); // arcade pillars
    k.box(hx + 52, y, 14, L * 0.84, 24, 2.5, CV[2]); // arcade roof
    k.prism(hx - 8, y - L * 0.2, 36, 50, 50, 10, CV[0]); k.prism(hx + 8, y + L * 0.24, 30, 56, 50, 9, CV[1]);
    for (let i = 0; i < 3; i++) k.box(hx - 34, y - L * 0.3 + i * 40, 4, 9, 50, 7, '#d8d2c0'); // roof units
    c.fx.blink(hx - 34, y, 60, '#ff6a2a', 1);
    crate(k, c.f - 4, y + L * 0.4, 9, 2, GRN); barrel(k, c.f - 6, y - L * 0.44, 2, STEEL);
  },
  function messTent(k, c, y) { // a big pyramid tent, tables with benches and a field kitchen
    k.box(c.f - 62, y - 6, 66, 66, 2, 16, CV[2]); k.pyr(c.f - 62, y - 6, 74, 74, 18, 34, CV[2]); k.box(c.f - 62 + 33, y - 6, 1.2, 22, 2, 14, '#2d2519');
    for (let i = 0; i < 3; i++) { k.box(c.f - 14, y - 52 + i * 24, 14, 8, 6, 2, '#8a7650'); k.box(c.f - 14, y - 52 + i * 24 - 6, 14, 3, 2, 4, '#6b5a3a'); k.box(c.f - 14, y - 52 + i * 24 + 6, 14, 3, 2, 4, '#6b5a3a'); }
    k.box(c.B + 16, y + 52, 22, 26, 2, 14, STEEL); k.cyl(c.B + 22, y + 52, 3, 16, 24, '#2a2620'); // kitchen with a chimney
    for (let i = 0; i < 4; i++) k.box(c.B + 34, y + 44 + i * 6, 8, 5, 2, 5, '#7a5a38'); // firewood
    barrel(k, c.B + 14, y - 56, 2, GRN); barrel(k, c.B + 26, y - 56, 2, STEEL); c.fx.steam(c.B + 22, y + 52, 40, 0.6);
  },
  function ammoDepot(k, c, y, L) { // an earth-banked depot with containers and hesco walls
    k.box(c.B + 44, y, 80, L * 0.82, 2, 14, '#9c8157'); k.box(c.B + 44, y, 56, L * 0.62, 16, 10, '#a98c60'); k.box(c.B + 44, y, 30, L * 0.4, 26, 6, '#b39668'); // mound in steps
    const cols = [RUST, '#4a5d6a', GRN, '#8a7a58'];
    for (let i = 0; i < 4; i++) { k.box(c.f - 56, y - L * 0.36 + i * (L * 0.24), 36, 16, 2, 14, cols[i]); if (i % 2 === 0) k.box(c.f - 56, y - L * 0.36 + i * (L * 0.24), 36, 16, 16, 14, cols[(i + 1) % 4]); }
    for (let i = 0; i < 5; i++) k.box(c.f - 14, y - L * 0.4 + i * (L * 0.2), 10, 18, 2, 18, i % 2 ? SD4 : '#c9b27f'); // hesco front
    for (let i = 0; i < 3; i++) crate(k, c.f - 30, y - 2 + i * 6, 8, 2, '#7a6a48');
    pole(k, c.f - 30, y + L * 0.4, 2, 28, 1); c.fx.blink(c.f - 30, y + L * 0.4, 30, '#ff3b2a', 3);
  },
  function fieldHospital(k, c, y, L) { // a pale tent with a red cross and an ambulance
    tent(k, c.f - 64, y - L * 0.1, 84, 66, 40, '#d8d0b8', false, '#c0392b');
    k.box(c.f - 64 + 42, y - L * 0.1, 1.5, 6, 22, 22, '#c0392b'); k.box(c.f - 64 + 42, y - L * 0.1, 1.6, 22, 30, 6, '#c0392b');
    truck(k, c.f - 40, y + L * 0.36, '#e8e2d0', false, '#d8d0b8'); bags(k, c.f - 4, y - L * 0.38, 10, 40);
    k.box(c.B + 16, y - L * 0.1, 24, 30, 2, 18, '#bfb59a'); crate(k, c.B + 14, y + L * 0.3, 10, 2, '#cfc7b0');
  },
  function radioPost(k, c, y, L) { // masts with turning dishes and lights, containers and a shed
    for (const [dy, hh] of [[-0.32, 120], [0, 150], [0.32, 100]]) { pole(k, c.f - 70, y + L * dy, 2, hh, 1.8); k.box(c.f - 70, y + L * dy, 14, 2, hh - 14, 2, POLE); c.fx.blink(c.f - 70, y + L * dy, hh + 3, '#ff3b2a', dy * 5); }
    c.fx.rotor(c.f - 70, y, 100, 24, 1.8, 'arm');
    for (const dy of [-0.3, 0.3]) for (const dz of [0, 1]) k.box(c.f - 30, y + L * dy, 40, 16, 2 + dz * 15, 14, dz ? '#4a5d6a' : '#8a7a58');
    k.box(c.B + 26, y, 34, 44, 2, 26, SD); k.box(c.B + 26, y, 38, 48, 28, 3, SD2); win(k, c.B + 43, y, 10, 12, 12);
  },
  function padHouse(k, c, y, L) { // a building with a helipad on the roof (empty), stairs and a wind sock
    const hx = c.f - 62;
    k.box(hx, y, 100, L * 0.8, 2, 56, SD); k.box(hx, y, 104, L * 0.8 + 4, 58, 5, SD2);
    k.box(hx, y, 88, L * 0.66, 63, 1.5, '#9a9282'); k.box(hx - 4, y, 8, 40, 65, 0.8, '#efe8d6'); k.box(hx - 4, y - 20, 8, 7, 65, 0.8, '#efe8d6'); k.box(hx - 4, y + 20, 8, 7, 65, 0.8, '#efe8d6');
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.box(hx + sx * 38, y + sy * L * 0.3, 8, 8, 65, 1, c.A);
    for (let i = -1; i <= 1; i++) win(k, hx + 50, y + i * 40, 26, 12, 14);
    door(k, hx + 50, y + L * 0.3, 16, 26); stairs(k, hx + 54, y - L * 0.34, 8, 12);
    pole(k, hx + 36, y + L * 0.34, 64, 20, 1); c.fx.flag(hx + 36, y + L * 0.34, 82, 18, 8, -Math.PI / 2, 4);
    truck(k, c.B + 22, y - L * 0.4, '#7d7a52', true, '#7d7a52'); barrel(k, c.B + 10, y + L * 0.4, 2, RUST);
  },
  function squareTower(k, c, y) { // the other corner: a square tower with a guard house, a searchlight and a flag
    const tx = c.f - 50, th = c.h * 1.4;
    k.box(tx, y, 80, 80, 2, th, SD); k.box(tx, y, 90, 90, th + 2, 6, SD2);
    for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) { k.box(tx + s * 43, y + i * 18, 6, 9, th + 8, 9, SD3); k.box(tx + i * 18, y + s * 43, 9, 6, th + 8, 9, SD3); }
    k.box(tx + 40, y, 1.5, 18, 2, 28, DK); for (let i = 0; i < 3; i++) win(k, tx + 40, y + (i - 1) * 24, th * 0.62, 9, 14);
    k.box(tx, y, 40, 40, th + 8, 20, SD); k.box(tx, y, 46, 46, th + 28, 4, SD2); // guard house on top
    pole(k, tx, y, th + 32, 50, 1.8); c.fx.flag(tx, y, th + 78, 52, 30, -Math.PI / 2, 5); c.fx.blink(tx + 20, y - 20, th + 30, '#fff2b0', 1);
    bags(k, c.f - 6, y - 56, 14, 40); bags(k, c.f - 6, y + 58, 14, 34);
    tent(k, c.B + 30, y - 48, 38, 32, 24, CV[3]); crate(k, c.B + 30, y + 54, 12, 2, RUST);
  },
];
const WEIGHTS = [0.07, 0.08, 0.075, 0.08, 0.075, 0.1, 0.07, 0.085, 0.07, 0.07, 0.065, 0.06, 0.075, 0.055];
const FRONT = [4, 12, -6, 16, 6, 0, 18, -4, 10, -10, 14, 2, 8, 6]; // how far each compound sits forward or back of the base line

/** build(k, w, d, h, A, gap, fx) */
export function desertBarracks(k, w, d, h, A, gap, fx) {
  const r = rng(77);
  k.box(0, 0, w + 44, d + 40, 0, 2, '#b89a6c'); // packed earth under everything
  k.box(w / 2 + 8 + gap / 2, 0, gap + 24, 34, 0, 2.4, '#a98c60'); // the track to the field
  k.box(w / 2 + 26, 0, 3, d + 40, 2, 0.8, A); // thin team stripe
  const tot = WEIGHTS.reduce((a, b) => a + b, 0);
  let y = -d / 2;
  COMPOUNDS.forEach((fn, i) => {
    const L = (WEIGHTS[i] / tot) * d, yc = y + L / 2;
    const f = w / 2 + FRONT[i], tone = EARTH[i % EARTH.length];
    k.box(FRONT[i] * 0.5, yc, w + 6 + Math.abs(FRONT[i]), L - 6, 2, 0.7, tone); // a ground patch of its own tone, shifted with the compound
    k.box(f - 10, yc + (r() - 0.5) * L * 0.2, 26 + r() * 20, 30 + r() * 30, 2.7, 0.4, '#9c8157'); // worn spot
    fn(k, { F: w / 2, B: -w / 2 - 6, w, h, A, fx, f }, yc, L - 8, r);
    y += L;
  });
}
